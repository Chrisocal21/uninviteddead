"""Keeps the clips of a body and nothing else: no mesh, no picture, no skin. For `game/public/assets/animations/source`.
Run: python library.py strip <body.glb> <out.glb> [Clip ...]     only these clips, or all. Bone lengths and sizes that never change are dropped
     python library.py same <a.glb> <b.glb> ...                  which clips are copies of one another (same bones, within a degree all the way)"""
import json, struct, sys
import numpy as np
WIDE = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}

def load(f):
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; return json.loads(b[20:20 + n]), b[28 + n:]
KIND = {5126: ('<f4', 1), 5122: ('<i2', 32767), 5120: ('i1', 127), 5123: ('<u2', 65535), 5121: ('u1', 255)}
def get(j, b, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; w = WIDE[a['type']]; kind, most = KIND[a['componentType']]; row = np.dtype(kind).itemsize * w; at = v.get('byteOffset', 0) + a.get('byteOffset', 0); step = v.get('byteStride', row)
    rows = np.stack([np.frombuffer(b, kind, w, at + k * step) for k in range(a['count'])]); return np.maximum(rows / most, -1).astype('<f4') if most > 1 else rows
def short(j, c): return j['nodes'][c['target']['node']].get('name', '').split(':')[-1]

def strip(src, out, *names):
    j, b = load(src); data, views, acc, anims, seen = b'', [], [], [], {}
    def put(a, kind):
        nonlocal data
        key = (kind, a.tobytes())
        if key not in seen:
            views.append({'buffer': 0, 'byteOffset': len(data), 'byteLength': len(key[1])}); acc.append({'bufferView': len(views) - 1, 'componentType': 5126, 'count': len(a), 'type': kind, 'min': [float(x) for x in a.min(0)], 'max': [float(x) for x in a.max(0)]}); data += key[1]; seen[key] = len(acc) - 1
        return seen[key]
    lost = set(names) - {a['name'] for a in j['animations']}; assert not lost, f'no clip called {lost}'
    for a in j['animations']:
        if names and a['name'] not in names: continue
        made = {'name': a['name'], 'samplers': [], 'channels': []}
        for c in a['channels']:
            path, q = c['target']['path'], a['samplers'][c['sampler']]; v = get(j, b, q['output'])
            if path != 'rotation' and np.ptp(v, 0).max() < 1e-4 * max(1, np.abs(v).max()): continue
            made['channels'].append({'sampler': len(made['samplers']), 'target': c['target']}); made['samplers'].append({'input': put(get(j, b, q['input']), 'SCALAR'), 'output': put(v, 'VEC4' if path == 'rotation' else 'VEC3'), 'interpolation': q.get('interpolation', 'LINEAR')})
        anims.append(made)
    nodes = [{k: v for k, v in n.items() if k not in ('mesh', 'skin')} for n in j['nodes']]
    t = json.dumps({'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': j['scenes'][0]['nodes']}], 'nodes': nodes, 'animations': anims, 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(data)}]}, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
    open(out, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(data)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(data), b'BIN\0') + data); print(out, len(anims), 'clips', (28 + len(t) + len(data)) // 1024, 'KB')

def same(*files):
    known = []
    for f in files:
        j, b = load(f)
        for a in j.get('animations', []):
            tr = {short(j, c): (get(j, b, a['samplers'][c['sampler']]['input'])[:, 0], get(j, b, a['samplers'][c['sampler']]['output'])) for c in a['channels'] if c['target']['path'] == 'rotation'}; end = max(t[-1] for t, _ in tr.values()); T = np.linspace(0, end, 40)
            pose = {k: (lambda v: v / np.linalg.norm(v, axis=1, keepdims=True))(np.stack([np.interp(T, t, v[:, i]) for i in range(4)], 1)) for k, (t, v) in tr.items()}; twin = ''
            for who, e2, p2 in known:
                if abs(end - e2) < 0.02 and set(pose) == set(p2) and max(np.degrees(2 * np.arccos(np.clip(np.abs((pose[k] * p2[k]).sum(1)), 0, 1))).max() for k in pose) < 1: twin = who; break
            me = f"{f.replace(chr(92), '/').split('/')[-1]} | {a['name']}"; known.append((me, end, pose)); print(f'{me}  {end:.2f} s' + (f'   = {twin}' if twin else ''))

if __name__ == '__main__': {'strip': strip, 'same': same}[sys.argv[1]](*sys.argv[2:])
