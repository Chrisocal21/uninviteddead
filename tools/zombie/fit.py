"""Makes new bodies and moves run on the one set of bones all the dead share (the bones in moves.glb). Costs nothing: no Meshy.
Run: python fit.py picture <boned.glb> <plain.glb> <out.glb>            the same body in other clothes: the bones of one, the picture of the other
     python fit.py bones <body.glb> <walker2.glb> <out.glb>   a body with other bones (52, fingers and all) put on ours
     python fit.py move <source.glb> <Clip> <Name> <walker2.glb> <moves.glb> <out.glb> [from to]   a move made for other bones, turned into one for ours and added.
                                                                    With from and to (s): that part only, on the spot, going round and round
     python fit.py tidy <moves.glb> <out.glb>                           drop what no body needs from the moves: bone lengths, and bones at the very ends
Then make a body small with shrink.py body."""
import json, struct, sys
import numpy as np
KINDS = {5126: '<f4', 5121: 'u1', 5123: '<u2', 5125: '<u4'}; WIDE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

class Glb:
    def __init__(s, f):
        b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; s.j = json.loads(b[20:20 + n]); s.b = b[28 + n:]
    def get(s, i):
        a = s.j['accessors'][i]; v = s.j['bufferViews'][a['bufferView']]; w = WIDE[a['type']]; assert 'byteStride' not in v
        return np.frombuffer(s.b, KINDS[a['componentType']], a['count'] * w, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, w)
    def picture(s): m = s.j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']; im = s.j['images'][s.j['textures'][m]['source']]; v = s.j['bufferViews'][im['bufferView']]; o = v.get('byteOffset', 0); return im['mimeType'], s.b[o:o + v['byteLength']]
    def view(s, d): s.b += b'\0' * (-len(s.b) % 4); s.j['bufferViews'].append({'buffer': 0, 'byteOffset': len(s.b), 'byteLength': len(d)}); s.b += d; return len(s.j['bufferViews']) - 1
    def put(s, a, kind, code=5126):
        a = np.asarray(a, KINDS[code]).reshape(-1, WIDE[kind]); s.j['accessors'].append({'bufferView': s.view(a.tobytes()), 'componentType': code, 'count': len(a), 'type': kind, 'min': a.min(0).tolist(), 'max': a.max(0).tolist()}); return len(s.j['accessors']) - 1
    def save(s, f):
        """Only what is still used, numbered again."""
        j = s.j; uses = [(p['attributes'], k) for m in j.get('meshes', []) for p in m['primitives'] for k in p['attributes']] + [(p, 'indices') for m in j.get('meshes', []) for p in m['primitives']]
        uses += [(k, 'inverseBindMatrices') for k in j.get('skins', [])] + [(q, k) for a in j.get('animations', []) for q in a['samplers'] for k in ('input', 'output')]
        for name, refs in (('accessors', uses), ('bufferViews', None)):
            if refs is None: refs = [(o, 'bufferView') for o in j['accessors'] + j.get('images', [])]
            keep = sorted({o[k] for o, k in refs}); new = {old: i for i, old in enumerate(keep)}
            for o, k in refs: o[k] = new[o[k]]
            j[name] = [j[name][i] for i in keep]
        out = b''
        for v in j['bufferViews']: o = v.get('byteOffset', 0); d = s.b[o:o + v['byteLength']]; out += b'\0' * (-len(out) % 4); v['byteOffset'] = len(out); out += d
        out += b'\0' * (-len(out) % 4); j['buffers'] = [{'byteLength': len(out)}]; t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
        open(f, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(out)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(out), b'BIN\0') + out)

def mat(q): x, y, z, w = np.asarray(q, float) / np.linalg.norm(q); return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def quat(m):
    k = np.array([[m[0, 0] - m[1, 1] - m[2, 2], 0, 0, 0], [m[0, 1] + m[1, 0], m[1, 1] - m[0, 0] - m[2, 2], 0, 0], [m[0, 2] + m[2, 0], m[1, 2] + m[2, 1], m[2, 2] - m[0, 0] - m[1, 1], 0], [m[2, 1] - m[1, 2], m[0, 2] - m[2, 0], m[1, 0] - m[0, 1], np.trace(m)]]) / 3
    return np.linalg.eigh(k)[1][:, 3]
def swing(a, b):
    """The least turn that brings direction a onto b."""
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); c = np.cross(a, b); return mat([*c, 1 + a @ b])
short = lambda n: n.replace('mixamorig:', '')
def bones(g):
    """Name -> its place in the T-pose, and the parents by name."""
    s = g.j['skins'][0]; inv = g.get(s['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); N = g.j['nodes']
    return {short(N[n]['name']): np.linalg.inv(inv[i].astype(float)) for i, n in enumerate(s['joints'])}, {short(N[c]['name']): short(n['name']) for n in N for c in n.get('children', [])}
# these must point the same way on both; the rest (back, head, feet) must only turn as far from their own T-pose, so feet stay flat and backs keep their shape
AIM = {f'{s}{a}': f'{s}{b}' for s in ('Left', 'Right') for a, b in (('UpLeg', 'Leg'), ('Leg', 'Foot'), ('Arm', 'ForeArm'), ('ForeArm', 'Hand'), ('Hand', 'HandMiddle4'))}
def spots(b): return {k: m[:3, 3] for k, m in b.items()} | {f'{s}HandMiddle4': b[f'{s}HandMiddle3'][:3, 3] for s in ('Left', 'Right') if f'{s}HandMiddle4' not in b}
def between(a, b, k): return swing(a[AIM[k]] - a[k], b[AIM[k]] - b[k]) if k in AIM else np.eye(3)
def leg(p): return np.linalg.norm(p['LeftUpLeg'] - p['LeftLeg']) + np.linalg.norm(p['LeftLeg'] - p['LeftFoot'])

def picture(boned, plain, out):
    a, b = Glb(boned), Glb(plain); pa, pb = (g.j['meshes'][0]['primitives'][0] for g in (a, b))
    corners = lambda g, p, k: g.get(p['attributes'][k])[g.get(p['indices'])[:, 0]].astype(float); fit = lambda v: (v - v.min(0)) / np.ptp(v, 0)[1]
    apart, uv = np.abs(fit(corners(a, pa, 'POSITION')) - fit(corners(b, pb, 'POSITION'))).max(), np.abs(corners(a, pa, 'TEXCOORD_0') - corners(b, pb, 'TEXCOORD_0')).max()
    print('apart, as a share of the height:', apart, ' on the picture:', uv); assert apart < 1e-5 and uv < 1e-5, 'not the same body'
    kind, d = b.picture(); im = a.j['images'][0]; im['mimeType'] = kind; im['bufferView'] = a.view(d); pa['attributes'].pop('TANGENT', None); a.save(out)

def refit(body, ours, out):
    g, r = Glb(body), Glb(ours); have, up = bones(g); ref, tree = bones(r); at, to = spots(have), spots(ref)
    names = [k for k in ref if k not in ('headfront', 'LeftToe_End', 'RightToe_End')]; k = leg(to) / leg(at)
    p = g.j['meshes'][0]['primitives'][0]; P = g.get(p['attributes']['POSITION']) * k; at = {n: v * k for n, v in at.items()}
    at['HeadTop_End'] = np.array([at['Head'][0], P[:, 1].max(), at['Head'][2]])
    rest = {n: between(to, at, n) @ ref[n][:3, :3] for n in names}
    # its hips go where ours are, so the moves fit; the whole figure is set down by as much, so its feet are on the ground
    low = np.array([0, at['Hips'][1] - to['Hips'][1], 0]); nodes, place = [], {n: i for i, n in enumerate(names)}
    for n in names:
        q = tree.get(n); inside = q in place; turn = rest[q].T if inside else np.eye(3)
        nodes.append({'name': f'mixamorig:{n}', 'translation': (turn @ (at[n] - (at[q] if inside else low))).tolist(), 'rotation': quat(turn @ rest[n]).tolist(), 'children': [place[c] for c in names if tree.get(c) == n]})
        if not nodes[-1]['children']: del nodes[-1]['children']
    nodes += [{'name': 'geometry_0', 'mesh': 0, 'skin': 0}, {'name': 'Armature', 'translation': low.tolist(), 'children': [len(names), place['Hips']]}]
    inv = np.stack([np.linalg.inv(np.vstack([np.c_[rest[n], at[n]], [0, 0, 0, 1]])).T for n in names])
    def owner(n):
        while n not in place: n = up[n]
        return place[n]
    old = g.j['skins'][0]['joints']; new = np.array([owner(short(g.j['nodes'][i]['name'])) for i in old]); J, W = new[g.get(p['attributes']['JOINTS_0'])], g.get(p['attributes']['WEIGHTS_0']).copy()
    for a in range(4): # fingers that are now one hand count once
        for b in range(a): same = (J[:, a] == J[:, b]) & (W[:, a] > 0); W[same, b] += W[same, a]; W[same, a] = 0
    J[W == 0] = 0; W /= W.sum(1, keepdims=True)
    p['attributes'] |= {'POSITION': g.put(P, 'VEC3'), 'JOINTS_0': g.put(J, 'VEC4', 5121), 'WEIGHTS_0': g.put(W, 'VEC4')}; p['attributes'].pop('TANGENT', None)
    g.j.pop('animations', None); g.j['materials'][0].pop('doubleSided', None) # the others are drawn from outside only; it is half the work
    g.j['nodes'] = nodes; g.j['scenes'] = [{'nodes': [len(nodes) - 1]}]; g.j['scene'] = 0; g.j['skins'] = [{'joints': list(range(len(names))), 'inverseBindMatrices': g.put(inv, 'MAT4')}]
    print(f'{len(names)} bones, {np.ptp(P[:, 1]):.3f} high, set down by {low[1]:.3f}'); g.save(out)

def tidied(g):
    """The hips' place and how each bone turns; how long the bones are is each body's own business."""
    for a in g.j['animations']:
        a['channels'] = [c for c in a['channels'] for n in [short(g.j['nodes'][c['target']['node']]['name'])] if (c['target']['path'] == 'rotation' and n not in ('headfront', 'HeadTop_End', 'LeftToe_End', 'RightToe_End', 'LeftHandMiddle4', 'RightHandMiddle4')) or (c['target']['path'] == 'translation' and n == 'Hips')]
        used = sorted({c['sampler'] for c in a['channels']}); a['samplers'] = [a['samplers'][i] for i in used]
        for c in a['channels']: c['sampler'] = used.index(c['sampler'])

def move(source, clip, name, ours, moves, out, start=0, stop=0, rate=15):
    s, g = Glb(source), Glb(moves); have, up = bones(s); ref, tree = bones(Glb(ours)); at, to = spots(have), spots(ref); k = leg(to) / leg(at); N = s.j['nodes']
    a = next(a for a in s.j['animations'] if a['name'] == clip); tracks = {(short(N[c['target']['node']]['name']), c['target']['path']): [s.get(a['samplers'][c['sampler']][x]) for x in ('input', 'output')] for c in a['channels']}
    loop = float(stop) > 0; start = float(start); end = (float(stop) or max(t[0][-1, 0] for t in tracks.values())) - start; times = np.linspace(0, end, round(end * rate) + 1); rows = {short(n['name']): n for n in N}
    def value(n, what, t):
        if (n, what) not in tracks: return np.array(rows[n].get(what, [0, 0, 0, 1] if what == 'rotation' else [0, 0, 0]), float)
        T, V = tracks[n, what]; i = min(max(np.searchsorted(T[:, 0], t, 'right') - 1, 0), len(T) - 2); f = min(1, max(0, (t - T[i, 0]) / (T[i + 1, 0] - T[i, 0]))); u, v = V[i].astype(float), V[i + 1].astype(float)
        if what == 'rotation' and u @ v < 0: v = -v
        return u * (1 - f) + v * f
    names = [n for n in ref if n in have]; turns = {n: [] for n in names}; hips, feet = [], []
    for t in times + start:
        done = {}
        def world(n): # how the source's bone is turned now
            if n not in done: m = mat(value(n, 'rotation', t)); done[n] = world(up[n]) @ m if up.get(n) in have else m
            return done[n]
        now = {n: world(n) @ have[n][:3, :3].T @ between(to, at, n) @ ref[n][:3, :3] for n in names}
        for n in names:
            q = quat((now[tree[n]].T if tree.get(n) in now else np.eye(3)) @ now[n]); turns[n].append(-q if turns[n] and q @ turns[n][-1] < 0 else q)
        hips.append(to['Hips'] + (value('Hips', 'translation', t) - at['Hips']) * k)
        spot = lambda n: spot(up[n]) + world(up[n]) @ value(n, 'translation', t) if up.get(n) in have else value(n, 'translation', t)
        feet.append(sum((spot(f'{x}Foot') - at[f'{x}Foot']) * k / 2 for x in ('Left', 'Right')))
    if loop:
        hips = np.array(hips) - np.mean(feet, 0) * [1, 0, 1] # it may have walked there: back to where it stands
        share = np.linspace(0.5, -0.5, len(times)) # what is left between the last picture and the first is spread over all of it
        gap = hips[-1] - hips[0]; hips += share[:, None] * gap
        for n, v in turns.items(): v = np.array(v); v += share[:, None] * (v[-1] - v[0]); turns[n] = v / np.linalg.norm(v, axis=1, keepdims=True)
    print(f'{end:.2f} s, first and last apart by {max(np.degrees(2 * np.arccos(min(1, abs(v[0] @ v[-1])))) for v in turns.values()):.1f} degrees, hips from {min(h[1] for h in hips):.3f} to {max(h[1] for h in hips):.3f} (standing {to["Hips"][1]:.3f})')
    g.j['animations'] = [a for a in g.j['animations'] if a['name'] != name]; time = g.put(times, 'SCALAR'); node = {short(n['name']): i for i, n in enumerate(g.j['nodes'])}; made = {'name': name, 'samplers': [], 'channels': []}
    for n, what, v in [(n, 'rotation', v) for n, v in turns.items()] + [('Hips', 'translation', hips)]:
        made['channels'].append({'sampler': len(made['samplers']), 'target': {'node': node[n], 'path': what}}); made['samplers'].append({'input': time, 'output': g.put(v, 'VEC4' if what == 'rotation' else 'VEC3'), 'interpolation': 'LINEAR'})
    g.j['animations'].append(made); tidied(g); g.save(out)

what, *files = sys.argv[1:]
if what == 'picture': picture(*files)
elif what == 'bones': refit(*files[:3])
elif what == 'move': move(*files)
elif what == 'tidy': g = Glb(files[0]); tidied(g); g.save(files[1])
