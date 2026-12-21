"""Procedural three-GPU open-frame AI rig: build, animate (exploded view), render.

Run headless (Blender 5.2+):

    blender -b -P tools/rig/build_rig.py -- --out <dir> [--frames 1,32,64,96]

Writes <dir>/rig-0001.png ... (1600x900 RGBA, transparent film, shadow catcher)
and <dir>/manifest.json with the label anchors for all 96 frames.

Everything is generated from the numbers in this file: no external assets.
Units are metres. The rig faces -Y, the cards' fans face -X, the camera orbits
on the -X / -Y side.
"""
import argparse
import json
import math
import os
import sys
import time

import bmesh
import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

# --------------------------------------------------------------------------
# Arguments
# --------------------------------------------------------------------------


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--out", required=True, help="output folder for PNG frames + manifest.json")
    p.add_argument("--frames", default="all", help="'all', '1,32,64,96' or '1-96'")
    p.add_argument("--samples", type=int, default=96)
    p.add_argument("--scale", type=int, default=100, help="resolution percentage")
    p.add_argument("--engine", default="CYCLES", choices=["CYCLES", "BLENDER_EEVEE"])
    p.add_argument("--accent", default="rings", choices=["rings", "strip"],
                   help="where the per-card yellow goes: fan hub rings or a strip on the shroud")
    p.add_argument("--no-render", action="store_true")
    p.add_argument("--check", action="store_true", help="run the intersection and framing checks")
    p.add_argument("--save-blend", default="", help="optional path to save the .blend")
    return p.parse_args(argv)


def parse_frames(spec):
    if spec in ("all", ""):
        return list(range(1, N_FRAMES + 1))
    out = []
    for part in spec.split(","):
        if "-" in part:
            a, b = part.split("-")
            out += list(range(int(a), int(b) + 1))
        else:
            out.append(int(part))
    return out


# --------------------------------------------------------------------------
# Constants
# --------------------------------------------------------------------------

N_FRAMES = 96
EXPLODE_END = 64
RES = (1600, 900)
LENS, SENSOR = 80.0, 36.0

# palette (sRGB hex)
PAPER, INK, YELLOW = "#ECEEEF", "#15202B", "#FFC628"

# camera path: azimuth measured from the front (-Y) toward -X, degrees
CAM_AZ = (59.0, 25.0)
CAM_EL = (16.5, 23.0)
FILL_HEIGHT = 0.70          # rig height / frame height at frame 1
MARGIN = 0.06               # free border at the widest explosion
CENTER_START = (0.535, 0.50)
CENTER_END = (0.50, 0.50)

# frame (2020 extrusion)
EX = 0.010                  # half profile
X_POST, Y_REAR, Y_MID, Y_FRONT = 0.34, 0.26, 0.0, -0.26
Z_BASE, Z_DECK, Z_TOP = 0.022, 0.140, 0.250      # rail centre heights
Y_RISER_RAIL = 0.10

# graphics card (local: X thickness, Y length, Z height; fans face -X)
CARD_L, CARD_H = 0.330, 0.135
SH_X0, SH_T = -0.030, 0.018
FIN_X0, FIN_X1 = -0.011, 0.014
PCB_X0, PCB_T = 0.019, 0.0016
BP_X0, BP_T = 0.0225, 0.003
FAN_HOLE_R, FAN_TIP_R, HUB_R = 0.0485, 0.0440, 0.0165
FAN_Y = (-0.11, 0.0, 0.11)
PLUG_Y = -0.13
CARD_X = (-0.22, 0.0, 0.22)
CARD_Y = 0.12
RISER_TOP = Z_TOP + EX + 0.013
CARD_Z = RISER_TOP + 0.001 + CARD_H / 2

# exploded pose
CARD_RISE = (0.060, 0.150, 0.060)
CARD_SPREAD = (-0.385, 0.045, 0.345)            # added to CARD_X
#               shroud   heatsink  pcb     backplate   (added to local x)
LAYER_OFF = ((-0.085, -0.030, 0.020, 0.065),
             (-0.210, -0.085, 0.030, 0.140),
             (-0.085, -0.030, 0.020, 0.065))
FAN_OUT = (-0.030, -0.045, -0.030)
PSU_SLIDE = -0.200
RAM_LIFT = (0.036, 0.050, 0.064, 0.078)

# timeline (start, end) frames; bezier ease between the two keys
T_RISE = ((1, 20), (3, 25), (5, 24))
T_SPREAD = ((11, 38), (13, 38), (13, 40))
T_LAYERS = ((30, 22), (26, 30), (32, 22))        # (start, length); +2 frames per layer
T_FANS = ((44, 14), (44, 16), (46, 14))          # (start, length); +2 frames per fan
T_PSU = (6, 34)
T_RAM = (12, 20)                                 # +3 frames per stick

S = None                    # scene
MAT = {}
GROUPS = {}                 # rigid group name -> list of mesh objects
ROOTS = {}                  # rigid group name -> animated root object


# --------------------------------------------------------------------------
# Small helpers
# --------------------------------------------------------------------------


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_lin(h):
    h = h.lstrip("#")
    return tuple(srgb_to_linear(int(h[i:i + 2], 16) / 255.0) for i in (0, 2, 4))


def make_mat(name, hexcol, rough, metallic=0.0, emission=0.0, base_scale=1.0, spec=0.5):
    m = bpy.data.materials.new(name)
    if m.node_tree is None or not m.node_tree.nodes:
        m.use_nodes = True
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    col = hex_lin(hexcol)
    bsdf.inputs["Base Color"].default_value = (col[0] * base_scale, col[1] * base_scale, col[2] * base_scale, 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Specular IOR Level"].default_value = spec
    if emission > 0:
        bsdf.inputs["Emission Color"].default_value = (*col, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission
    m.diffuse_color = (*col, 1.0)
    return m


def reg(ob, group):
    if group:
        GROUPS.setdefault(group, []).append(ob)
    return ob


def new_obj(name, data, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), group=None, scale=None):
    ob = bpy.data.objects.new(name, data)
    S.collection.objects.link(ob)
    if parent is not None:
        ob.parent = parent
    ob.location = loc
    ob.rotation_euler = rot
    if scale is not None:
        ob.scale = (scale, scale, scale)
    if isinstance(data, bpy.types.Mesh):
        reg(ob, group)
    return ob


def mesh_from_bm(name, bm, mats, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    if smooth:
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    me.update()
    return me


def mod_solid(ob, thickness, offset=1.0):
    m = ob.modifiers.new("Solidify", "SOLIDIFY")
    m.thickness = thickness
    m.offset = offset
    m.use_rim = True
    return m


def mod_bevel(ob, width=0.001, segments=2, angle=30.0):
    m = ob.modifiers.new("Bevel", "BEVEL")
    m.width = width
    m.segments = segments
    m.limit_method = "ANGLE"
    m.angle_limit = math.radians(angle)
    wn = ob.modifiers.new("WeightedNormal", "WEIGHTED_NORMAL")
    wn.keep_sharp = False
    wn.weight = 60
    return m


class MB:
    """Accumulates boxes / cylinders (separate islands) into one mesh."""

    def __init__(self):
        self.bm = bmesh.new()
        self.mats = []

    def _paint(self, verts, mat):
        if mat not in self.mats:
            self.mats.append(mat)
        mi = self.mats.index(mat)
        for v in verts:
            for f in v.link_faces:
                f.material_index = mi

    def box(self, lo, hi, mat):
        c = [(lo[i] + hi[i]) / 2 for i in range(3)]
        s = [abs(hi[i] - lo[i]) for i in range(3)]
        M = Matrix.Translation(c) @ Matrix.Diagonal((s[0], s[1], s[2], 1.0))
        r = bmesh.ops.create_cube(self.bm, size=1.0, matrix=M)
        self._paint(r["verts"], mat)

    def cyl(self, radius, p0, p1, mat, seg=32):
        p0, p1 = Vector(p0), Vector(p1)
        d = p1 - p0
        M = Matrix.Translation((p0 + p1) / 2) @ d.to_track_quat("Z", "Y").to_matrix().to_4x4()
        r = bmesh.ops.create_cone(self.bm, cap_ends=True, cap_tris=False, segments=seg,
                                  radius1=radius, radius2=radius, depth=d.length, matrix=M)
        self._paint(r["verts"], mat)

    def mesh(self, name, smooth=True):
        return mesh_from_bm(name, self.bm, self.mats, smooth)

    def obj(self, name, parent=None, loc=(0, 0, 0), group=None, bevel=0.0008, seg=2):
        ob = new_obj(name, self.mesh(name, smooth=bevel > 0), parent, loc, group=group)
        if bevel > 0:
            mod_bevel(ob, bevel, seg)
        return ob


# ---- 2D outline with round holes -----------------------------------------


def outline_rect(cu, cv, hw, hh, chamfer=None):
    """CCW outline of a rectangle; chamfer = {'++': c, '-+': c, ...} cuts corners."""
    ch = chamfer or {}
    pts = []
    for su, sv in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        c = ch.get(("+" if su > 0 else "-") + ("+" if sv > 0 else "-"), 0.0)
        x, y = cu + su * hw, cv + sv * hh
        if c <= 0:
            pts.append((x, y))
            continue
        a, b = (x - su * c, y), (x, y - sv * c)
        pts += [b, a] if su * sv > 0 else [a, b]
    return pts


def add_cell(bm, cu, cv, hw, hh, r, nseg=64, chamfer=None, fill=False, to3d=None):
    """Rectangle (cu±hw, cv±hh) with a centred round hole of radius r, as a fan of
    quads between the hole and the outline. Neighbouring cells share edge vertices
    after remove_doubles. fill=True closes the hole with an n-gon."""
    to3d = to3d or (lambda u, v: (0.0, u, v))
    outline = outline_rect(cu, cv, hw, hh, chamfer)
    m = len(outline)

    def hit(ca, sa):
        best = 1e9
        for i in range(m):
            ax, ay = outline[i]
            bx, by = outline[(i + 1) % m]
            ex, ey = bx - ax, by - ay
            den = ca * ey - sa * ex
            if abs(den) < 1e-12:
                continue
            dx, dy = ax - cu, ay - cv
            t = (dx * ey - dy * ex) / den
            s = (dx * sa - dy * ca) / den
            if t > 1e-9 and -1e-9 <= s <= 1 + 1e-9:
                best = min(best, t)
        return best

    da = 2 * math.pi / nseg
    circ, bnd = [], []
    for k in range(nseg):
        ca, sa = math.cos(k * da), math.sin(k * da)
        t = hit(ca, sa)
        circ.append(bm.verts.new(to3d(cu + r * ca, cv + r * sa)))
        bnd.append(bm.verts.new(to3d(cu + t * ca, cv + t * sa)))
    oang = [(math.atan2(y - cv, x - cu) % (2 * math.pi), x, y) for x, y in outline]
    for k in range(nseg):
        k2 = (k + 1) % nseg
        extra = []
        for ang, x, y in oang:
            d = (ang - k * da) % (2 * math.pi)
            if 1e-7 < d < da - 1e-7:
                extra.append((d, x, y))
        extra.sort()
        loop = [circ[k], bnd[k]] + [bm.verts.new(to3d(x, y)) for _, x, y in extra] + [bnd[k2], circ[k2]]
        bm.faces.new(loop)
    if fill:
        bm.faces.new(circ)


def add_annulus(bm, r0, r1, nseg=64, to3d=None):
    to3d = to3d or (lambda u, v: (0.0, u, v))
    a = [bm.verts.new(to3d(r0 * math.cos(2 * math.pi * k / nseg), r0 * math.sin(2 * math.pi * k / nseg))) for k in range(nseg)]
    b = [bm.verts.new(to3d(r1 * math.cos(2 * math.pi * k / nseg), r1 * math.sin(2 * math.pi * k / nseg))) for k in range(nseg)]
    for k in range(nseg):
        k2 = (k + 1) % nseg
        bm.faces.new((a[k], b[k], b[k2], a[k2]))


def add_torus_y(bm, R, r, y, seg=72, mseg=8):
    """Torus around the Y axis (lies in the XZ plane) at height y."""
    rings = []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        ring = []
        for j in range(mseg):
            b = 2 * math.pi * j / mseg
            rr = R + r * math.cos(b)
            ring.append(bm.verts.new((rr * math.cos(a), y + r * math.sin(b), rr * math.sin(a))))
        rings.append(ring)
    for i in range(seg):
        for j in range(mseg):
            i2, j2 = (i + 1) % seg, (j + 1) % mseg
            bm.faces.new((rings[i][j], rings[i2][j], rings[i2][j2], rings[i][j2]))


# ---- shared meshes --------------------------------------------------------

_EXTR = {}


def extrusion_mesh(length):
    """2020 T-slot profile, extruded along local Z, centred."""
    key = round(length, 5)
    if key in _EXTR:
        return _EXTR[key]
    a, s, d = EX, 0.0031, 0.0042
    prof = [(-a, -a), (-s, -a), (-s, -a + d), (s, -a + d), (s, -a), (a, -a), (a, -s), (a - d, -s),
            (a - d, s), (a, s), (a, a), (s, a), (s, a - d), (-s, a - d), (-s, a), (-a, a),
            (-a, s), (-a + d, s), (-a + d, -s), (-a, -s)]
    bm = bmesh.new()
    v0 = [bm.verts.new((x, y, -length / 2)) for x, y in prof]
    v1 = [bm.verts.new((x, y, length / 2)) for x, y in prof]
    n = len(prof)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((v0[i], v0[j], v1[j], v1[i]))
    bm.faces.new(v0[::-1])
    bm.faces.new(v1)
    me = mesh_from_bm("extrusion_%d" % round(length * 1000), bm, [MAT["metal"]])
    _EXTR[key] = me
    return me


def rail(name, p0, p1, parent):
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0
    if abs(d.x) > 1e-6:
        rot = (0, math.pi / 2, 0)
    elif abs(d.y) > 1e-6:
        rot = (math.pi / 2, 0, 0)
    else:
        rot = (0, 0, 0)
    ob = new_obj(name, extrusion_mesh(d.length), parent, (p0 + p1) / 2, rot, group="static")
    mod_bevel(ob, 0.0007, 2)
    return ob


def fan_blades_mesh(name, n=9, r_hub=0.015, r_tip=FAN_TIP_R, ring=True):
    """Swept, pitched blades around the X axis plus the outer ring; a single
    surface (Solidify gives it thickness). The intake side faces -X."""
    bm = bmesh.new()
    nr, nc = 8, 5
    for b in range(n):
        a0 = 2 * math.pi * b / n
        rows = []
        for i in range(nr + 1):
            u = i / nr
            r = r_hub + (r_tip - r_hub) * u
            sweep = 0.85 * (u ** 1.25)
            half = (math.pi / n) * (0.82 - 0.22 * u)
            row = []
            for j in range(nc + 1):
                w = j / nc * 2 - 1
                ang = a0 + sweep + w * half
                ax = w * 0.0042 * (1.0 - 0.35 * u) - 0.0012 * (1 - w * w)
                row.append(bm.verts.new((ax, r * math.cos(ang), r * math.sin(ang))))
            rows.append(row)
        for i in range(nr):
            for j in range(nc):
                bm.faces.new((rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]))
    if ring:
        seg, rr, hd = 72, r_tip + 0.0004, 0.0042
        ra = [bm.verts.new((-hd, rr * math.cos(2 * math.pi * k / seg), rr * math.sin(2 * math.pi * k / seg))) for k in range(seg)]
        rb = [bm.verts.new((hd, rr * math.cos(2 * math.pi * k / seg), rr * math.sin(2 * math.pi * k / seg))) for k in range(seg)]
        for k in range(seg):
            k2 = (k + 1) % seg
            bm.faces.new((ra[k], rb[k], rb[k2], ra[k2]))
    return mesh_from_bm(name, bm, [MAT["ink_satin"]])


def build_fan(name, parent, loc, group, meshes, rot=(0, 0, 0), scale=None, accent=False):
    """Fan = empty (rigid group root) with blades, hub and (optionally) a yellow hub ring."""
    root = new_obj(name, None, parent, loc, rot, scale=scale)
    ROOTS[group] = root
    blades = new_obj(name + "_blades", meshes["fan_blades"], root, group=group)
    mod_solid(blades, 0.0011, 0.0)
    hub = new_obj(name + "_hub", meshes["fan_hub"], root, group=group)
    mod_bevel(hub, 0.0012, 3)
    if accent:
        ring = new_obj(name + "_ring", meshes["hub_ring"], root, (-0.0063, 0, 0), group=group)
        mod_solid(ring, 0.0009, 1.0)
    else:
        cap = new_obj(name + "_cap", meshes["hub_cap"], root, (-0.0061, 0, 0), group=group)
        mod_solid(cap, 0.0006, 1.0)
    return root


def build_shared_meshes(accent):
    M = {}
    # fan
    M["fan_blades"] = fan_blades_mesh("fan_blades")
    mb = MB()
    mb.cyl(HUB_R, (-0.0055, 0, 0), (0.0055, 0, 0), MAT["ink_satin"], seg=48)
    M["fan_hub"] = mb.mesh("fan_hub")
    bm = bmesh.new()
    add_annulus(bm, 0.0088, 0.0128, 48)
    M["hub_ring"] = mesh_from_bm("hub_ring", bm, [MAT["yellow"]])
    bm = bmesh.new()
    add_annulus(bm, 0.0, 0.0105, 48)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    M["hub_cap"] = mesh_from_bm("hub_cap", bm, [MAT["ink"]])

    # shroud: three cells with fan openings, chamfered outer corners
    bm = bmesh.new()
    cw = CARD_L / 3
    for i in range(3):
        ch = {}
        if i == 0:
            ch = {"-+": 0.014, "--": 0.014}
        if i == 2:
            ch = {"++": 0.014, "+-": 0.014}
        add_cell(bm, -CARD_L / 2 + cw * (i + 0.5), 0.0, cw / 2, CARD_H / 2, FAN_HOLE_R, chamfer=ch)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    M["shroud"] = mesh_from_bm("gpu_shroud", bm, [MAT["ink"]])
    bm = bmesh.new()
    add_annulus(bm, FAN_HOLE_R, FAN_HOLE_R + 0.0042, 64)
    M["bezel"] = mesh_from_bm("gpu_bezel", bm, [MAT["ink_gloss"]])

    # heatsink fins (flat shaded, no modifiers: true instances)
    mb = MB()
    mb.box((FIN_X0, -0.001, -0.0625), (FIN_X1, 0.001, 0.0625), MAT["metal"])
    M["fin"] = mb.mesh("gpu_fin", smooth=False)
    bm = bmesh.new()
    prof = [(FIN_X0, -0.0625), (FIN_X1, -0.0625), (FIN_X1, 0.050), (0.004, 0.050), (0.004, 0.0625), (FIN_X0, 0.0625)]
    a = [bm.verts.new((x, -0.001, z)) for x, z in prof]
    b = [bm.verts.new((x, 0.001, z)) for x, z in prof]
    n = len(prof)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((a[i], a[j], b[j], b[i]))
    bm.faces.new(a[::-1])
    bm.faces.new(b)
    M["fin_notch"] = mesh_from_bm("gpu_fin_notch", bm, [MAT["metal"]], smooth=False)
    mb = MB()
    for z in (-0.042, -0.014, 0.014, 0.042):
        mb.cyl(0.003, (0.007, -0.161, z), (0.007, 0.161, z), MAT["metal_dark"], seg=20)
    mb.box((0.0125, -0.090, -0.030), (0.0162, -0.030, 0.030), MAT["metal"])
    M["pipes"] = mb.mesh("gpu_pipes")

    # pcb + parts (component side faces -X)
    mb = MB()
    mb.box((PCB_X0, -0.163, -0.060), (PCB_X0 + PCB_T, 0.075, 0.060), MAT["pcb"])
    mb.box((PCB_X0, -0.115, -0.0755), (PCB_X0 + PCB_T, -0.025, -0.0595), MAT["metal_dark"])   # PCIe edge
    M["pcb"] = mb.mesh("gpu_pcb")
    mb = MB()
    x = PCB_X0
    mb.box((x - 0.0012, -0.081, -0.021), (x, -0.039, 0.021), MAT["grey_mid"])                  # package
    mb.box((x - 0.0025, -0.072, -0.012), (x - 0.0012, -0.048, 0.012), MAT["metal"])            # die
    for cy in (-0.094, -0.026):
        for cz in (-0.022, 0.0, 0.022):
            mb.box((x - 0.001, cy - 0.0055, cz - 0.0065), (x, cy + 0.0055, cz + 0.0065), MAT["ink_satin"])
    for cz in (-0.035, 0.035):
        for cy in (-0.075, -0.045):
            mb.box((x - 0.001, cy - 0.0065, cz - 0.0055), (x, cy + 0.0065, cz + 0.0055), MAT["ink_satin"])
    for cy in (-0.125, 0.005):                                                               # VRM chokes
        for k in range(7):
            cz = -0.0405 + 0.0135 * k
            mb.box((x - 0.004, cy - 0.0045, cz - 0.0045), (x, cy + 0.0045, cz + 0.0045), MAT["grey_mid"])
    for cy in (-0.1435, 0.0215):                                                             # capacitors
        for k in range(8):
            cz = -0.042 + 0.012 * k
            mb.cyl(0.0028, (x - 0.0035, cy, cz), (x, cy, cz), MAT["metal"], seg=16)
    for cy, cz in ((0.040, 0.030), (0.055, 0.030), (0.045, -0.02), (0.062, -0.035), (0.040, -0.04)):
        mb.box((x - 0.001, cy - 0.004, cz - 0.004), (x, cy + 0.004, cz + 0.004), MAT["ink_satin"])
    mb.box((0.0075, PLUG_Y - 0.011, 0.0545), (x, PLUG_Y + 0.011, 0.0675), MAT["grey_mid"])     # power socket
    mb.box((0.0085, PLUG_Y - 0.010, 0.0680), (0.018, PLUG_Y + 0.010, 0.0820), MAT["ink"])      # cable plug
    M["pcb_parts"] = mb.mesh("gpu_pcb_parts")
    mb = MB()
    mb.box((-0.024, -0.1675, -0.072), (0.0215, -0.1663, 0.0705), MAT["metal"])                 # I/O bracket
    for k in range(3):
        cz = -0.035 + 0.030 * k
        mb.box((0.000, -0.1679, cz - 0.008), (0.006, -0.1675, cz + 0.008), MAT["ink_satin"])   # ports
    mb.box((0.000, -0.1679, 0.047), (0.006, -0.1675, 0.061), MAT["ink_satin"])
    for k in range(9):
        cz = -0.048 + 0.012 * k
        mb.box((-0.019, -0.1679, cz - 0.0035), (-0.007, -0.1675, cz + 0.0035), MAT["ink_satin"])  # vents
    M["bracket"] = mb.mesh("gpu_bracket")

    # backplate with a flow-through opening at the tail
    bm = bmesh.new()
    bl, bh = 0.326, 0.131
    cw = bl / 3
    for i in range(3):
        ch = {}
        if i == 0:
            ch = {"-+": 0.008, "--": 0.008}
        if i == 2:
            ch = {"++": 0.008, "+-": 0.008}
        add_cell(bm, -bl / 2 + cw * (i + 0.5), 0.0, cw / 2, bh / 2, 0.043, chamfer=ch, fill=(i < 2))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    M["backplate"] = mesh_from_bm("gpu_backplate", bm, [MAT["ink"]])

    # accent strip (only used with --accent strip)
    mb = MB()
    mb.box((-0.0012, -0.150, -0.0016), (0.0, 0.150, 0.0016), MAT["yellow"])
    M["strip"] = mb.mesh("gpu_strip")

    # tower cooler fin
    mb = MB()
    mb.box((-0.0625, -0.025, -0.00075), (0.0625, 0.025, 0.00075), MAT["metal"])
    M["tower_fin"] = mb.mesh("tower_fin", smooth=False)
    return M


# --------------------------------------------------------------------------
# Scene parts
# --------------------------------------------------------------------------


def build_frame(root):
    xp, zb, zd, zt = X_POST, Z_BASE, Z_DECK, Z_TOP
    e = EX
    # base
    for sx in (-1, 1):
        rail("base_side", (sx * xp, Y_FRONT - e, zb), (sx * xp, Y_REAR + e, zb), root)
    for y in (Y_FRONT, Y_MID, Y_REAR):
        rail("base_cross", (-xp + e, y, zb), (xp - e, y, zb), root)
    rail("base_divider", (0.0, Y_FRONT + e, zb), (0.0, Y_MID - e, zb), root)
    # posts
    z0 = zb + e
    caps = MB()
    for sx in (-1, 1):
        for y in (Y_MID, Y_REAR):
            rail("post_tall", (sx * xp, y, z0), (sx * xp, y, zt + e), root)
            caps.box((sx * xp - e, y - e, zt + e), (sx * xp + e, y + e, zt + e + 0.0025), MAT["ink"])
    for x in (-xp, 0.0):
        rail("post_deck", (x, Y_FRONT, z0), (x, Y_FRONT, zd + e), root)
        caps.box((x - e, Y_FRONT - e, zd + e), (x + e, Y_FRONT + e, zd + e + 0.0025), MAT["ink"])
    # deck (board terrace)
    rail("deck_front", (-xp + e, Y_FRONT, zd), (-e, Y_FRONT, zd), root)
    rail("deck_rear", (-xp + e, Y_MID, zd), (xp - e, Y_MID, zd), root)
    rail("deck_left", (-xp, Y_FRONT + e, zd), (-xp, Y_MID - e, zd), root)
    rail("deck_divider", (0.0, Y_FRONT + e, zd), (0.0, Y_MID - e, zd), root)
    # top (card tier)
    for y in (Y_MID, Y_RISER_RAIL, Y_REAR):
        rail("top_cross", (-xp + e, y, zt), (xp - e, y, zt), root)
    for sx in (-1, 1):
        rail("top_side", (sx * xp, Y_MID + e, zt), (sx * xp, Y_REAR - e, zt), root)
    # feet, end caps, shelf, tray
    for sx in (-1, 1):
        for y in (Y_FRONT, Y_MID, Y_REAR):
            caps.cyl(0.013, (sx * xp, y, 0.0), (sx * xp, y, zb - e - 0.0003), MAT["ink"], seg=32)
        for y, sy in ((Y_FRONT - e, -1), (Y_REAR + e, 1)):
            caps.box((sx * xp - e, y, zb - e), (sx * xp + e, y + sy * 0.0025, zb + e), MAT["ink"])
    caps.box((0.012, Y_FRONT + 0.012, zb + e), (xp - 0.012, Y_MID - 0.012, zb + e + 0.003), MAT["ink"])        # PSU shelf
    caps.box((-xp + 0.002, Y_FRONT + 0.002, zd + e), (-0.018, Y_MID - 0.002, zd + e + 0.003), MAT["ink"])      # board tray
    caps.obj("frame_caps", root, group="static", bevel=0.0009)


def build_board(root, M):
    zb = Z_DECK + EX + 0.003 + 0.006 + 0.002      # board top surface
    bx0, bx1, by0, by1 = -0.340, -0.035, -0.255, -0.011
    mb = MB()
    mb.box((bx0, by0, zb - 0.002), (bx1, by1, zb), MAT["pcb"])
    board = mb.obj("board_pcb", root, group="static", bevel=0.0005)
    mb = MB()
    for x in (bx0 + 0.012, (bx0 + bx1) / 2, bx1 - 0.012):                                    # standoffs
        for y in (by0 + 0.012, by1 - 0.012):
            mb.cyl(0.003, (x, y, zb - 0.008), (x, y, zb - 0.002), MAT["metal_dark"], seg=12)
    cx, cy = -0.250, -0.130
    mb.box((cx - 0.030, cy - 0.030, zb), (cx + 0.030, cy + 0.030, zb + 0.004), MAT["grey_mid"])       # socket
    mb.box((cx - 0.021, cy - 0.021, zb + 0.004), (cx + 0.021, cy + 0.021, zb + 0.018), MAT["metal"])  # cold plate
    for k in range(4):                                                                       # RAM slots
        y = -0.193 - 0.0095 * k
        mb.box((cx - 0.070, y - 0.004, zb), (cx + 0.070, y + 0.004, zb + 0.006), MAT["ink_satin"])
    mb.box((-0.336, -0.050, zb), (-0.200, -0.016, zb + 0.042), MAT["ink"])                    # rear I/O block
    mb.box((-0.336, -0.0152, zb + 0.002), (-0.200, -0.0140, zb + 0.044), MAT["metal"])        # I/O shield
    mb.box((-0.337, -0.200, zb), (-0.319, -0.070, zb + 0.028), MAT["ink_satin"])              # VRM heatsinks
    mb.box((-0.305, -0.088, zb), (-0.200, -0.066, zb + 0.026), MAT["ink_satin"])
    for x in (-0.165, -0.125, -0.085):                                                       # PCIe slots
        mb.box((x - 0.004, -0.135, zb), (x + 0.004, -0.045, zb + 0.011), MAT["ink_satin"])
    mb.box((-0.112, -0.238, zb), (-0.060, -0.186, zb + 0.008), MAT["metal_dark"])             # chipset
    mb.box((-0.154, -0.240, zb), (-0.132, -0.155, zb + 0.004), MAT["metal"])                  # M.2 cover
    mb.box((-0.110, -0.170, zb), (-0.066, -0.148, zb + 0.004), MAT["metal"])
    mb.box((-0.052, -0.200, zb), (-0.040, -0.148, zb + 0.013), MAT["grey_mid"])               # 24-pin
    mb.box((-0.180, -0.030, zb), (-0.150, -0.018, zb + 0.012), MAT["grey_mid"])               # EPS
    for k in range(6):
        mb.cyl(0.0035, (-0.190, -0.185 + 0.016 * k, zb), (-0.190, -0.185 + 0.016 * k, zb + 0.009), MAT["metal"], seg=16)
    for k in range(5):
        mb.cyl(0.0035, (-0.300 + 0.018 * k, -0.058, zb), (-0.300 + 0.018 * k, -0.058, zb + 0.009), MAT["metal"], seg=16)
    mb.obj("board_parts", root, group="static", bevel=0.0007)

    # tower cooler
    z_f0 = zb + 0.045
    n_fins, pitch = 20, 0.0055
    for k in range(n_fins):
        new_obj("tower_fin", M["tower_fin"], root, (cx, cy, z_f0 + pitch * k), group="static")
    z_top = z_f0 + pitch * (n_fins - 1) + 0.0015
    mb = MB()
    for dx in (-0.045, -0.015, 0.015, 0.045):
        mb.cyl(0.003, (cx + dx, cy, zb + 0.012), (cx + dx, cy, z_top + 0.0065), MAT["metal_dark"], seg=20)
    mb.box((cx - 0.0625, cy - 0.025, z_top), (cx + 0.0625, cy + 0.025, z_top + 0.003), MAT["ink"])
    mb.obj("tower_body", root, group="static", bevel=0.0008)
    bm = bmesh.new()
    add_cell(bm, 0.0, 0.0, 0.060, 0.060, 0.0555, nseg=64, to3d=lambda u, v: (u, 0.0, v),
             chamfer={"++": 0.006, "+-": 0.006, "-+": 0.006, "--": 0.006})
    fz = z_f0 + pitch * (n_fins - 1) / 2
    frame = new_obj("tower_fan_frame", mesh_from_bm("tower_fan_frame", bm, [MAT["ink"]]), root,
                    (cx, cy - 0.025 - 0.001 - 0.025, fz), group="static")
    mod_solid(frame, 0.025, -1.0)
    mod_bevel(frame, 0.0012, 2)
    fan = build_fan("tower_fan", root, (cx, cy - 0.025 - 0.001 - 0.0125, fz), "static", M,
                    rot=(0, 0, math.pi / 2), scale=0.052 / FAN_TIP_R)
    ROOTS.pop("static", None)

    # RAM: four sticks, each its own rigid group
    rams = []
    for k in range(4):
        y = -0.193 - 0.0095 * k
        mb = MB()
        mb.box((-0.0665, -0.00325, 0.0), (0.0665, 0.00325, 0.030), MAT["ink"])
        mb.box((-0.0665, -0.0035, 0.030), (0.0665, 0.0035, 0.034), MAT["metal"])
        g = "ram%d" % k
        ob = mb.obj("ram_%d" % k, root, (cx, y, zb + 0.0064), group=g, bevel=0.0008)
        ROOTS[g] = ob
        rams.append(ob)
    anchor = new_obj("anchor_board", None, root, ((bx0 + bx1) / 2 + 0.03, (by0 + by1) / 2 + 0.01, zb + 0.01))
    return rams, anchor, zb


def build_psu(root, M):
    sx, sy, sz = 0.150, 0.086, 0.160
    z0 = Z_BASE + EX + 0.003 + 0.0005
    psu = new_obj("psu", None, root, (0.210, -0.195, z0 + sz / 2))
    ROOTS["psu"] = psu
    mb = MB()
    mb.box((-sx / 2, -sy / 2 + 0.0185, -sz / 2), (sx / 2, sy / 2, sz / 2), MAT["ink"])
    mb.obj("psu_body", psu, group="psu", bevel=0.002, seg=3)
    bm = bmesh.new()
    c = 0.004
    add_cell(bm, 0.0, 0.0, sx / 2, sz / 2, 0.062, nseg=72, to3d=lambda u, v: (u, 0.0, v),
             chamfer={"++": c, "+-": c, "-+": c, "--": c})
    panel = new_obj("psu_panel", mesh_from_bm("psu_panel", bm, [MAT["ink"]]), psu, (0, -sy / 2, 0), group="psu")
    mod_solid(panel, 0.018, -1.0)
    mod_bevel(panel, 0.0014, 2)
    fan = build_fan("psu_fan", psu, (0, -sy / 2 + 0.010, 0), "psu", M, rot=(0, 0, math.pi / 2), scale=0.057 / FAN_TIP_R)
    ROOTS["psu"] = psu
    bm = bmesh.new()
    for R in (0.016, 0.031, 0.046, 0.0605):
        add_torus_y(bm, R, 0.0011, -sy / 2 - 0.0002)
    grille = new_obj("psu_grille", mesh_from_bm("psu_grille", bm, [MAT["metal"]]), psu, group="psu")
    mb = MB()
    for a in (45, 135):
        ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
        mb.cyl(0.0011, (-0.062 * ca, -sy / 2 - 0.0016, -0.062 * sa), (0.062 * ca, -sy / 2 - 0.0016, 0.062 * sa), MAT["metal"], seg=8)
    mb.cyl(0.006, (0, -sy / 2 - 0.0030, 0), (0, -sy / 2 + 0.0004, 0), MAT["metal"], seg=24)
    mb.obj("psu_spokes", psu, group="psu", bevel=0)
    # modular sockets on top; three carry the yellow GPU cables
    mb = MB()
    xs = (-0.045, -0.015, 0.015, 0.045)
    for y in (0.004, 0.026):
        for x in xs:
            mb.box((x - 0.011, y - 0.006, sz / 2), (x + 0.011, y + 0.006, sz / 2 + 0.002), MAT["ink_satin"])
    sockets = []
    for i, x in enumerate(xs[:3]):
        mb.box((x - 0.010, 0.026 - 0.0055, sz / 2 + 0.0024), (x + 0.010, 0.026 + 0.0055, sz / 2 + 0.0150), MAT["ink"])
        sockets.append(new_obj("psu_socket_%d" % i, None, psu, (x, 0.026, sz / 2 + 0.0150)))
    mb.obj("psu_sockets", psu, group="psu", bevel=0.0007)
    anchor = new_obj("anchor_psu", None, psu, (0, 0, 0))
    return psu, sockets, anchor


def build_card(idx, root, M, accent):
    xc = CARD_X[idx]
    card = new_obj("gpu%d" % (idx + 1), None, root, (xc, CARD_Y, CARD_Z))
    P = {"card": card}
    g = lambda part: "gpu%d_%s" % (idx + 1, part)

    # shroud (+ bezels) and fans
    sh = new_obj(g("shroud"), M["shroud"], card, (SH_X0, 0, 0), group=g("shroud"))
    mod_solid(sh, SH_T, 1.0)
    mod_bevel(sh, 0.0014, 3)
    ROOTS[g("shroud")] = sh
    for fy in FAN_Y:
        bz = new_obj(g("bezel"), M["bezel"], sh, (-0.0014, fy, 0), group=g("shroud"))
        mod_solid(bz, 0.0016, 1.0)
        mod_bevel(bz, 0.0005, 2)
    if accent == "strip":
        new_obj(g("strip"), M["strip"], sh, (0.0, 0.0, CARD_H / 2 - 0.0085), group=g("shroud"))
    P["shroud"] = sh
    P["fans"] = []
    for k, fy in enumerate(FAN_Y):
        fg = g("fan%d" % k)
        fan = build_fan(fg, sh, (SH_T / 2, fy, 0), fg, M, accent=(accent == "rings"))
        P["fans"].append(fan)
    P["anchor"] = new_obj("anchor_gpu%d" % (idx + 1), None, sh, (SH_T / 2, 0, 0))

    # heatsink: instanced fins + heat pipes + cold plate
    hs = new_obj(g("heatsink"), None, card)
    ROOTS[g("heatsink")] = hs
    for k in range(40):
        y = -0.156 + 0.008 * k
        notch = abs(y - PLUG_Y) < 0.0145
        new_obj(g("fin"), M["fin_notch" if notch else "fin"], hs, (0, y, 0), group=g("heatsink"))
    pipes = new_obj(g("pipes"), M["pipes"], hs, group=g("heatsink"))
    mod_bevel(pipes, 0.0006, 2)
    P["heatsink"] = hs

    # pcb with parts, bracket, power socket
    pcb = new_obj(g("pcb"), M["pcb"], card, group=g("pcb"))
    mod_bevel(pcb, 0.0004, 2)
    ROOTS[g("pcb")] = pcb
    parts = new_obj(g("pcb_parts"), M["pcb_parts"], pcb, group=g("pcb"))
    mod_bevel(parts, 0.0004, 2)
    br = new_obj(g("bracket"), M["bracket"], pcb, group=g("pcb"))
    mod_bevel(br, 0.0003, 2)
    P["pcb"] = pcb
    P["plug"] = new_obj(g("plug"), None, pcb, (0.01325, PLUG_Y, 0.0820))

    # backplate
    bp = new_obj(g("backplate"), M["backplate"], card, (BP_X0, 0, 0), group=g("backplate"))
    mod_solid(bp, BP_T, 1.0)
    mod_bevel(bp, 0.0009, 2)
    ROOTS[g("backplate")] = bp
    P["backplate"] = bp

    # riser on the rails (static): board + open slot + tail rest
    mb = MB()
    px = xc + PCB_X0 + PCB_T / 2
    zr = Z_TOP + EX
    y0 = CARD_Y - 0.120
    mb.box((px - 0.013, y0 - 0.012, zr), (px + 0.013, y0 + 0.112, zr + 0.002), MAT["pcb"])
    for sx in (-1, 1):
        mb.box((px + sx * 0.0020, y0, zr + 0.002), (px + sx * 0.0046, y0 + 0.100, zr + 0.013), MAT["ink_satin"])
    for y in (y0, y0 + 0.098):
        mb.box((px - 0.0046, y, zr + 0.002), (px + 0.0046, y + 0.002, zr + 0.013), MAT["ink_satin"])
    mb.box((xc - 0.028, Y_REAR - 0.010, zr), (xc + 0.012, Y_REAR + 0.010, zr + 0.0135), MAT["ink"])
    mb.obj("riser_%d" % (idx + 1), root, group="static", bevel=0.0006)
    return P


# --------------------------------------------------------------------------
# Animation
# --------------------------------------------------------------------------


def key2(ob, axis, f0, f1, delta):
    """Two location keys on one axis: bezier ease from the rest value to rest+delta."""
    v = ob.location[axis]
    ob.keyframe_insert("location", index=axis, frame=f0)
    ob.location[axis] = v + delta
    ob.keyframe_insert("location", index=axis, frame=f1)
    ob.location[axis] = v


def animate(cards, psu, rams):
    for i, P in enumerate(cards):
        key2(P["card"], 2, *T_RISE[i], CARD_RISE[i])
        key2(P["card"], 0, *T_SPREAD[i], CARD_SPREAD[i])
        start, length = T_LAYERS[i]
        for j, part in enumerate(("shroud", "heatsink", "pcb", "backplate")):
            key2(P[part], 0, start + 2 * j, start + 2 * j + length, LAYER_OFF[i][j])
        fs, fl = T_FANS[i]
        for k, fan in enumerate(P["fans"]):
            key2(fan, 0, fs + 2 * k, fs + 2 * k + fl, FAN_OUT[i])
    key2(psu, 1, *T_PSU, PSU_SLIDE)
    for k, r in enumerate(rams):
        key2(r, 2, T_RAM[0] + 3 * k, T_RAM[0] + 3 * k + T_RAM[1], RAM_LIFT[k])


def smooth(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


# ---- cables ---------------------------------------------------------------


def cable_ctrl(p0, p1):
    """Bezier anchors (co, handle_left, handle_right) for a cable from a card's
    plug (p0, leaves upward) to a PSU socket (p1, enters from above)."""
    q0 = p0 + Vector((0.0, -0.060, 0.045))
    q1 = p1 + Vector((0.0, 0.0, 0.150))
    span = (q1 - q0).length
    m = q0.lerp(q1, 0.52)
    m.z -= 0.020 + 0.050 * span
    m.y = min(m.y, p0.y - 0.095)
    t = q1 - q0
    t.z *= 0.35
    t.normalize()
    k = 0.26 * span
    up0 = Vector((0.0, -0.028, 0.052))
    up1 = Vector((0.0, 0.0, min(0.16, 0.10 + 0.25 * span)))
    return [(p0, p0 - up0, p0 + up0), (m, m - t * k, m + t * k), (p1, p1 + up1, p1 - up1)]


def bezier_samples(ctrl, n=40):
    pts = []
    for s in range(len(ctrl) - 1):
        a, _, ar = ctrl[s]
        b, bl, _ = ctrl[s + 1]
        for i in range(n + (1 if s == len(ctrl) - 2 else 0)):
            t = i / n
            pts.append((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * ar + 3 * (1 - t) * t ** 2 * bl + t ** 3 * b)
    return pts


def build_cables(n):
    cables = []
    for i in range(n):
        cu = bpy.data.curves.new("cable_%d" % (i + 1), "CURVE")
        cu.dimensions = "3D"
        cu.resolution_u = 32
        cu.bevel_depth = 0.0038
        cu.bevel_resolution = 5
        cu.use_fill_caps = True
        sp = cu.splines.new("BEZIER")
        sp.bezier_points.add(2)
        for bp in sp.bezier_points:
            bp.handle_left_type = bp.handle_right_type = "FREE"
        cu.materials.append(MAT["yellow"])
        ob = bpy.data.objects.new("cable_%d" % (i + 1), cu)
        S.collection.objects.link(ob)
        cables.append(ob)
    return cables


def set_cable(ob, ctrl, frame=None):
    for bp, (co, hl, hr) in zip(ob.data.splines[0].bezier_points, ctrl):
        bp.co, bp.handle_left, bp.handle_right = co, hl, hr
        if frame is not None:
            for path in ("co", "handle_left", "handle_right"):
                bp.keyframe_insert(path, frame=frame)


# --------------------------------------------------------------------------
# Per-frame state cache, camera fit, checks
# --------------------------------------------------------------------------


def collect_group_geometry():
    """World-space vertices/triangles of every rigid group at the current frame,
    stored relative to the group's root so later frames only need the root matrix."""
    dg = bpy.context.evaluated_depsgraph_get()
    geo = {}
    for g, obs in GROUPS.items():
        root = ROOTS.get(g)
        inv = root.matrix_world.inverted() if root else Matrix.Identity(4)
        V, T, base = [], [], 0
        for ob in obs:
            oe = ob.evaluated_get(dg)
            me = oe.to_mesh()
            me.calc_loop_triangles()
            n = len(me.vertices)
            co = np.empty(n * 3, dtype=np.float64)
            me.vertices.foreach_get("co", co)
            co = co.reshape(n, 3)
            Mw = np.array(inv @ ob.matrix_world)
            co = co @ Mw[:3, :3].T + Mw[:3, 3]
            tri = np.empty(len(me.loop_triangles) * 3, dtype=np.int32)
            me.loop_triangles.foreach_get("vertices", tri)
            V.append(co)
            T.append(tri.reshape(-1, 3) + base)
            base += n
            oe.to_mesh_clear()
        geo[g] = (np.vstack(V), np.vstack(T))
    return geo


def cache_frames(cards, sockets):
    """Root matrices and cable end points for every frame."""
    state = {}
    for f in range(1, N_FRAMES + 1):
        S.frame_set(f)
        st = {"roots": {g: np.array(r.matrix_world) for g, r in ROOTS.items()},
              "plugs": [P["plug"].matrix_world.translation.copy() for P in cards],
              "sockets": [s.matrix_world.translation.copy() for s in sockets]}
        state[f] = st
    return state


def world_verts(geo, state, f, g):
    V, _ = geo[g]
    M = state[f]["roots"].get(g)
    if M is None:
        return V
    return V @ M[:3, :3].T + M[:3, 3]


def cam_pose(f, fit):
    """Camera position and target for frame f (linear orbit; target and distance
    ease with the explosion)."""
    a = (f - 1) / (N_FRAMES - 1)
    az = math.radians(CAM_AZ[0] + (CAM_AZ[1] - CAM_AZ[0]) * a)
    el = math.radians(CAM_EL[0] + (CAM_EL[1] - CAM_EL[0]) * a)
    e = smooth((f - 1) / (EXPLODE_END - 1))
    h = (f - EXPLODE_END) / (N_FRAMES - EXPLODE_END) if f > EXPLODE_END else 0.0
    tgt = fit["t1"].lerp(fit["t64"], e).lerp(fit["t96"], h) if f > EXPLODE_END else fit["t1"].lerp(fit["t64"], e)
    R = fit["r1"] + (fit["r64"] - fit["r1"]) * e
    pos = tgt + R * Vector((-math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
    return pos, tgt


def project(P, pos, tgt):
    """Numpy pinhole projection matching Blender's (sensor fit horizontal)."""
    fwd = (tgt - pos).normalized()
    right = fwd.cross(Vector((0, 0, 1))).normalized()
    up = right.cross(fwd)
    d = P - np.array(pos)
    x, y, z = d @ np.array(right), d @ np.array(up), d @ np.array(fwd)
    k = LENS / SENSOR
    return 0.5 + k * x / z, 0.5 + k * (RES[0] / RES[1]) * y / z


def frame_points(geo, state, f, cable_pts):
    P = [world_verts(geo, state, f, g) for g in geo]
    P.append(np.array([tuple(p) for c in cable_pts[f] for p in c]))
    return np.vstack(P)


def bounds(P, pos, tgt):
    u, v = project(P, pos, tgt)
    return float(u.min()), float(u.max()), float(v.min()), float(v.max())


def fit_camera(geo, state, cable_pts):
    """Solve target + distance: frame 1 fills FILL_HEIGHT of the frame height;
    frames 64..96 keep MARGIN free on every side."""
    c0 = Vector((0.0, 0.0, 0.22))
    fit = {"t1": c0.copy(), "t64": c0.copy(), "t96": c0.copy(), "r1": 3.8, "r64": 3.8}
    P1 = frame_points(geo, state, 1, cable_pts)
    P64 = frame_points(geo, state, EXPLODE_END, cable_pts)
    P96 = frame_points(geo, state, N_FRAMES, cable_pts)

    def recentre(key, f, P, centre):
        pos, tgt = cam_pose(f, fit)
        u0, u1, v0, v1 = bounds(P, pos, tgt)
        fwd = (tgt - pos).normalized()
        right = fwd.cross(Vector((0, 0, 1))).normalized()
        up = right.cross(fwd)
        R = (tgt - pos).length
        fw = R * SENSOR / LENS
        fh = fw * RES[1] / RES[0]
        fit[key] = fit[key] + right * ((u0 + u1) / 2 - centre[0]) * fw + up * ((v0 + v1) / 2 - centre[1]) * fh
        return u1 - u0, v1 - v0

    for _ in range(8):
        w, h = recentre("t1", 1, P1, CENTER_START)
        fit["r1"] *= h / FILL_HEIGHT
        w64, h64 = recentre("t64", EXPLODE_END, P64, CENTER_END)
        w96, h96 = recentre("t96", N_FRAMES, P96, CENTER_END)
        need = max(w64, h64, w96, h96) / (1 - 2 * MARGIN)
        fit["r64"] = max(fit["r1"], fit["r64"] * need) if need > 1 or fit["r64"] > fit["r1"] else fit["r64"]
        fit["r64"] = max(fit["r1"], fit["r64"] * min(need, 1.0) if need < 1 else fit["r64"])
    return fit


def check_framing(geo, state, cable_pts, fit):
    worst = 1.0
    rows = []
    for f in range(1, N_FRAMES + 1):
        pos, tgt = cam_pose(f, fit)
        u0, u1, v0, v1 = bounds(frame_points(geo, state, f, cable_pts), pos, tgt)
        m = min(u0, 1 - u1, v0, 1 - v1)
        worst = min(worst, m)
        rows.append((f, round(u0, 3), round(u1, 3), round(v0, 3), round(v1, 3)))
    return worst, rows


def check_intersections(geo, state, cable_pts, step=1):
    """Triangle-level overlap test between every pair of rigid groups, and a
    clearance test of the cables against everything, on frames 1..EXPLODE_END."""
    names = list(geo)
    hits = {}
    cable_hits = {}
    static_tree = None
    for f in range(1, EXPLODE_END + 1, step):
        trees, boxes = {}, {}
        for g in names:
            V = world_verts(geo, state, f, g)
            boxes[g] = (V.min(axis=0), V.max(axis=0))
            if g == "static" and static_tree is not None:
                trees[g] = static_tree
                continue
            trees[g] = BVHTree.FromPolygons([tuple(v) for v in V], [tuple(int(i) for i in t) for t in geo[g][1]])
            if g == "static":
                static_tree = trees[g]
        for i, a in enumerate(names):
            for b in names[i + 1:]:
                (alo, ahi), (blo, bhi) = boxes[a], boxes[b]
                if np.any(alo > bhi) or np.any(blo > ahi):
                    continue
                n = len(trees[a].overlap(trees[b]))
                if n:
                    hits.setdefault((a, b), []).append(f)
        for ci, pts in enumerate(cable_pts[f]):
            for j, p in enumerate(pts):
                if j < 8 or j > len(pts) - 6:      # inside its own plugs at both ends
                    continue
                for g in names:
                    lo, hi = boxes[g]
                    if np.any(np.array(p) < lo - 0.01) or np.any(np.array(p) > hi + 0.01):
                        continue
                    hitp = trees[g].find_nearest(p, 0.0062)
                    if hitp[0] is not None:
                        cable_hits.setdefault((ci + 1, g), []).append(f)
                        break
        for a in range(len(cable_pts[f])):
            for b in range(a + 1, len(cable_pts[f])):
                A = np.array([tuple(p) for p in cable_pts[f][a]])
                B = np.array([tuple(p) for p in cable_pts[f][b]])
                d = np.sqrt(((A[:, None, :] - B[None, :, :]) ** 2).sum(-1)).min()
                if d < 0.0075:
                    cable_hits.setdefault((a + 1, "cable_%d" % (b + 1)), []).append(f)
    return hits, cable_hits


# --------------------------------------------------------------------------
# Lighting, camera, render settings
# --------------------------------------------------------------------------


def add_area(name, loc, tgt, size, power, size_y=None, color=(1, 1, 1)):
    L = bpy.data.lights.new(name, "AREA")
    L.shape = "RECTANGLE" if size_y else "SQUARE"
    L.size = size
    if size_y:
        L.size_y = size_y
    L.energy = power
    L.color = color
    ob = bpy.data.objects.new(name, L)
    S.collection.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    ob.visible_camera = False
    return ob


def build_lighting():
    tgt = (0.0, 0.0, 0.28)
    key = add_area("key", (-3.1, -1.9, 3.4), tgt, 2.2, 300.0)         # big soft key, upper left of the camera
    fill = add_area("fill", (1.4, -3.6, 1.5), tgt, 3.2, 70.0)         # soft fill from the front right
    rim = add_area("rim", (2.6, 3.0, 2.6), tgt, 1.8, 260.0)           # rim from behind
    top = add_area("top", (0.0, 0.3, 3.6), tgt, 2.4, 45.0)
    w = bpy.data.worlds.new("studio")
    S.world = w
    if w.node_tree is None or not w.node_tree.nodes:
        w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (0.82, 0.86, 0.90, 1.0)
    bg.inputs["Strength"].default_value = 0.40
    # shadow-catcher floor: only the key and the world reach it, so the page
    # gets one soft shadow instead of four overlapping ones
    mb = MB()
    mb.box((-9, -9, -0.01), (9, 9, 0.0), MAT["paper"])
    floor = new_obj("floor", mb.mesh("floor", smooth=False), None)
    floor.is_shadow_catcher = True
    no_floor = bpy.data.collections.new("lights_skip_floor")
    no_floor.objects.link(floor)
    no_floor.collection_objects[0].light_linking.link_state = "EXCLUDE"
    for L in (fill, rim, top):
        L.light_linking.receiver_collection = no_floor
    return floor


def build_camera(fit):
    cd = bpy.data.cameras.new("cam")
    cd.lens = LENS
    cd.sensor_width = SENSOR
    cd.clip_start, cd.clip_end = 0.5, 40.0
    cam = bpy.data.objects.new("cam", cd)
    tgt = bpy.data.objects.new("cam_target", None)
    S.collection.objects.link(cam)
    S.collection.objects.link(tgt)
    con = cam.constraints.new("TRACK_TO")
    con.target = tgt
    con.track_axis = "TRACK_NEGATIVE_Z"
    con.up_axis = "UP_Y"
    for f in range(1, N_FRAMES + 1):
        pos, t = cam_pose(f, fit)
        cam.location, tgt.location = pos, t
        cam.keyframe_insert("location", frame=f)
        tgt.keyframe_insert("location", frame=f)
    S.camera = cam
    return cam


def setup_render(args):
    r = S.render
    r.engine = args.engine
    r.resolution_x, r.resolution_y = RES
    r.resolution_percentage = args.scale
    r.film_transparent = True
    r.fps = 24
    r.use_persistent_data = True
    S.frame_start, S.frame_end = 1, N_FRAMES
    try:
        r.image_settings.media_type = "IMAGE"
    except Exception:
        pass
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGBA"
    r.image_settings.color_depth = "8"
    r.image_settings.compression = 40
    S.display_settings.display_device = "sRGB"
    S.view_settings.view_transform = "Standard"
    S.view_settings.look = "None"
    S.view_settings.exposure = 0.0
    S.view_settings.gamma = 1.0
    if args.engine == "CYCLES":
        c = S.cycles
        prefs = bpy.context.preferences.addons["cycles"].preferences
        try:
            prefs.compute_device_type = "METAL"
            prefs.get_devices()
            for d in prefs.devices:
                d.use = d.type == "METAL"
            c.device = "GPU"
        except Exception as ex:                     # no Metal: stay on CPU
            print("GPU setup failed, using CPU:", ex)
        c.samples = args.samples
        c.use_adaptive_sampling = True
        c.adaptive_threshold = 0.02
        c.use_denoising = True
        c.denoiser = "OPENIMAGEDENOISE"
        c.denoising_input_passes = "RGB_ALBEDO_NORMAL"
        c.max_bounces = 6
        c.diffuse_bounces = 3
        c.glossy_bounces = 3
        c.transmission_bounces = 0
        c.transparent_max_bounces = 4
        c.sample_clamp_indirect = 6.0
        c.filter_width = 1.5
    else:
        S.eevee.taa_render_samples = args.samples
        try:
            S.eevee.use_raytracing = True
        except Exception:
            pass


# --------------------------------------------------------------------------
# Main
# --------------------------------------------------------------------------


def main():
    global S
    args = parse_args()
    t0 = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    S = bpy.context.scene

    MAT.update(
        ink=make_mat("ink_clay", "#22313F", 0.62),
        ink_satin=make_mat("ink_satin", "#1B2733", 0.42),
        ink_gloss=make_mat("ink_gloss", "#22313F", 0.30),
        pcb=make_mat("pcb", "#131D27", 0.48),
        metal=make_mat("satin_metal", "#B4BBC1", 0.36, metallic=1.0),
        metal_dark=make_mat("satin_metal_dark", "#7D8994", 0.40, metallic=1.0),
        grey_mid=make_mat("grey_mid", "#4A5560", 0.55),
        yellow=make_mat("signal_yellow", YELLOW, 0.60, emission=0.30, base_scale=0.45, spec=0.25),
        paper=make_mat("paper", PAPER, 0.90),
    )
    M = build_shared_meshes(args.accent)

    root = new_obj("rig", None)
    build_frame(root)
    rams, a_board, _ = build_board(root, M)
    psu, sockets, a_psu = build_psu(root, M)
    cards = [build_card(i, root, M, args.accent) for i in range(3)]
    animate(cards, psu, rams)
    cables = build_cables(3)
    build_lighting()
    setup_render(args)

    # ---- per-frame state: rigid transforms, cable shapes, camera fit ----
    S.frame_set(1)
    bpy.context.view_layer.update()
    geo = collect_group_geometry()
    state = cache_frames(cards, sockets)
    cable_pts = {}
    for f in range(1, N_FRAMES + 1):
        ctrls = [cable_ctrl(state[f]["plugs"][i], state[f]["sockets"][i]) for i in range(3)]
        for ob, ctrl in zip(cables, ctrls):
            set_cable(ob, ctrl, frame=f)
        cable_pts[f] = [bezier_samples(c) for c in ctrls]
    fit = fit_camera(geo, state, cable_pts)
    cam = build_camera(fit)
    worst, rows = check_framing(geo, state, cable_pts, fit)
    print("@@FIT@@", json.dumps({k: (list(v) if hasattr(v, "x") else v) for k, v in fit.items()}))
    print("@@FRAMING@@ worst margin %.3f | f1 %s | f64 %s | f96 %s" % (worst, rows[0], rows[EXPLODE_END - 1], rows[-1]))
    if worst < MARGIN - 0.012:
        print("@@WARN@@ margin below target at:", [r for r in rows if min(r[1], 1 - r[2], r[3], 1 - r[4]) < MARGIN - 0.012][:6])

    if args.check:
        hits, cable_hits = check_intersections(geo, state, cable_pts)
        print("@@INTERSECT@@", json.dumps({"%s|%s" % k: [v[0], v[-1], len(v)] for k, v in hits.items()}))
        print("@@CABLES@@", json.dumps({"%s|%s" % k: [v[0], v[-1], len(v)] for k, v in cable_hits.items()}))

    # ---- anchors for the page's labels ----
    anchors = {"gpu1": [], "gpu2": [], "gpu3": [], "psu": [], "board": []}
    empties = {"gpu1": cards[0]["anchor"], "gpu2": cards[1]["anchor"], "gpu3": cards[2]["anchor"],
               "psu": a_psu, "board": a_board}
    for f in range(1, N_FRAMES + 1):
        S.frame_set(f)
        for k, e in empties.items():
            co = world_to_camera_view(S, cam, e.matrix_world.translation)
            anchors[k].append([round(co.x, 4), round(1.0 - co.y, 4)])
    os.makedirs(args.out, exist_ok=True)
    manifest = {"count": N_FRAMES, "width": RES[0], "height": RES[1], "pattern": "rig-%04d.webp",
                "mobilePattern": "m/rig-%04d.webp", "anchors": anchors}
    with open(os.path.join(args.out, "manifest.json"), "w") as fh:
        json.dump(manifest, fh, separators=(",", ":"))

    stats = {"objects": len(bpy.data.objects), "meshes": len(bpy.data.meshes),
             "tris": int(sum(len(t) for _, t in geo.values())), "build_s": round(time.time() - t0, 1)}
    print("@@BUILD@@", json.dumps(stats))
    if args.save_blend:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(args.save_blend))

    if args.no_render:
        return
    frames = parse_frames(args.frames)
    times = []
    for f in frames:
        S.frame_set(f)
        S.render.filepath = os.path.join(os.path.abspath(args.out), "rig-%04d.png" % f)
        t1 = time.time()
        bpy.ops.render.render(write_still=True)
        times.append(time.time() - t1)
        print("@@FRAME@@ %d %.2fs" % (f, times[-1]), flush=True)
    print("@@RENDER@@", json.dumps({"frames": len(frames), "total_s": round(sum(times), 1),
                                    "mean_s": round(sum(times) / len(times), 2), "max_s": round(max(times), 2),
                                    "samples": args.samples, "engine": args.engine}))


if __name__ == "__main__":
    main()
