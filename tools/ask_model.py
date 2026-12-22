"""Pack all-MiniLM-L6-v2 (Apache 2.0) for home/ask/engine.js: 8-bit weights, one scale per row.
    uv run --with numpy python tools/ask_model.py <folder with model.safetensors and vocab.txt>
Writes home/ask/model.bin and home/ask/vocab.txt."""
import json, pathlib, shutil, struct, sys
import numpy as np

src, out = pathlib.Path(sys.argv[1]), pathlib.Path('home/ask')
raw = (src / 'model.safetensors').read_bytes()
n = struct.unpack('<Q', raw[:8])[0]
head = json.loads(raw[8:8 + n])
def get(k):
    a, b = head[k]['data_offsets']
    return np.frombuffer(raw[8 + n + a:8 + n + b], '<f4').reshape(head[k]['shape'])

tensors, blob = {}, bytearray()
def put(name, a):
    tensors[name] = [len(blob), a.nbytes]
    blob.extend(a.tobytes())
    blob.extend(b'\0' * (-len(blob) % 4))
def q8(name, w):
    s = np.abs(w).max(1).clip(1e-9)
    put(name + '.q', np.round(w / s[:, None] * 127).astype(np.int8))
    put(name + '.s', s.astype('<f4'))

MAX = 64                                       # tokens in a question; positions beyond it are dropped
q8('words', get('embeddings.word_embeddings.weight'))
put('positions', get('embeddings.position_embeddings.weight')[:MAX] + get('embeddings.token_type_embeddings.weight')[0])
def norm(name, k): put(name + '.g', get(k + '.weight')); put(name + '.b', get(k + '.bias'))
def dense(name, k): q8(name, get(k + '.weight')); put(name + '.b', get(k + '.bias'))
norm('n', 'embeddings.LayerNorm')
for i in range(6):
    p = f'encoder.layer.{i}.'
    for a, k in (('q', 'attention.self.query'), ('k', 'attention.self.key'), ('v', 'attention.self.value'), ('o', 'attention.output.dense'),
                 ('up', 'intermediate.dense'), ('down', 'output.dense')): dense(f'{i}.{a}', p + k)
    norm(f'{i}.n1', p + 'attention.output.LayerNorm'); norm(f'{i}.n2', p + 'output.LayerNorm')
h = json.dumps({'max': MAX, 'tensors': tensors}).encode(); h += b' ' * (-len(h) % 4)
(out / 'model.bin').write_bytes(struct.pack('<I', len(h)) + h + blob)
shutil.copy(src / 'vocab.txt', out / 'vocab.txt')
print(f'{(out / "model.bin").stat().st_size / 1e6:.1f} MB')
