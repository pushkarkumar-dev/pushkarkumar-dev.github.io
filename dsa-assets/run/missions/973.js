export default {
  tempt: 'Skip the squares. For each point take the larger of its two coordinates, without the sign, and compare those.',
  swap: [['b[0]*b[0]+b[1]*b[1] - a[0]*a[0]-a[1]*a[1]', 'Math.max(Math.abs(b[0]),Math.abs(b[1])) - Math.max(Math.abs(a[0]),Math.abs(a[1]))']],
  breaks: [[[[3, 3], [4, 0]], 1]],
  hint: 'Compare a point on an axis with a point on the diagonal.',
  why: 'Both coordinates add to the distance. The shortcut drops the smaller one, so a point like (3, 3) looks closer than (4, 0), but it is farther away.',
  legal: (points, k) => {
    if (!points.length || points.length > 8) return 'Use 1 to 8 points.';
    if (!points.every((p) => Array.isArray(p) && p.length === 2 && p.every((x) => Number.isInteger(x) && Math.abs(x) <= 99))) return 'Each point needs two whole numbers from -99 to 99.';
    if (!Number.isInteger(k) || k < 1 || k > points.length) return 'Keep k between 1 and the number of points.';
    const d = points.map(([x, y]) => x * x + y * y).sort((a, b) => a - b);
    return k === d.length || d[k - 1] !== d[k] || 'Two points are equally far, so there is more than one right answer.';
  },
};
