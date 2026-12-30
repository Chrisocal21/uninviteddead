"""Bakes the shared moves of every person in the game, `game/public/assets/animations/humanoid.glb`, from the clips in `animations/source`. Only the bones that matter, no fingers.
Run: python moves.py [out.glb]      A new move is one line in MOVES, and one in `game/src/body/clips.ts`.
Every bone rests unturned here, with him's joints: what a clip holds is how far each bone turned since the source stood in its T-pose, in its parent's terms.
`game/src/body/mover.ts` puts that on any body of ours. Hips move in hips' heights."""
import json, os, struct, sys
import numpy as np
ASSETS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'game', 'public', 'assets')
SOURCES = {'fisherman': 'humanoid_52/fisherman', 'hero': 'humanoid_52/hero_moves', 'breath': 'humanoid_52/catching_breath', 'ten': 'humanoid_52/ten_moves', 'farmhand': 'humanoid_28/farmhand', 'rise': 'humanoid_28/get_up_from_ground', 'step': 'humanoid_28/step_down',
           'punch': 'humanoid_28/punch_both_fists', 'hit': 'humanoid_28/hit_reaction', 'back': 'humanoid_28/fall_backward', 'front': 'humanoid_28/fall_forward',
           'free1': 'quaternius_65/library_1', 'free2': 'quaternius_65/library_2'}
# name: (source, clip, frames a second kept, from s, to s (0: the end), stays on the spot, seconds of the end laid over the beginning so it goes round)
MOVES = {
    # standing and talking
    'idle': ('fisherman', 'Listening_Gesture', 10, 5.4, 12.2, True, 1), 'listen': ('fisherman', 'Listening_Gesture', 12, 2.4, 6, True, 0), 'talk': ('fisherman', 'Talk_with_Hands_Open', 15, 0, 3.96, True, 0),
    'look': ('farmhand', 'idle', 12, 0, 4, True, 0), 'breath': ('breath', 'Catching_Breath', 12, 4.9, 7, True, 0.3),
    # getting about
    'walk': ('hero', 'Walking', 20, 0, 0, True, 0), 'run': ('hero', 'Running', 24, 0, 0, True, 0), 'crouch': ('hero', 'Crouch_Walk_with_Torch', 20, 0, 0, True, 0), 'crouch_left': ('hero', 'Crouch_Walk_Left_with_Torch_inplace', 20, 0, 0, True, 0), 'crouch_right': ('hero', 'Crouch_Walk_Right_with_Torch_inplace', 20, 0, 0, True, 0),
    'climb_left': ('hero', 'Climb_Left_with_Both_Limbs_inplace', 20, 0, 0, True, 0), 'climb_right': ('hero', 'Climb_Right_with_Both_Limbs_inplace', 20, 0, 0, True, 0), 'vault': ('hero', 'Jump_Over_Obstacle_1_inplace', 30, 0, 1.16, True, 0), 'carry': ('hero', 'Carry_Heavy_Object_Walk_inplace', 12, 0, 6.5, True, 0),
    'step_down': ('step', None, 15, 0.8, 4.2, False, 0),
    # resting. `rise` played backwards is sitting down on the ground
    'sit': ('farmhand', 'sit', 8, 0, 0, True, 0), 'rise': ('rise', None, 15, 1.2, 4.2, False, 0),
    'lie': ('ten', 'Sleep', 8, 0, 0, True, 0), 'get_up': ('ten', 'Get_Up_From_Lying_Down', 15, 0, 0, False, 0), 'warm': ('ten', 'Warm_Hands', 8, 0, 0, True, 0),
    'arms_folded': ('ten', 'Arms_Folded', 8, 0, 0, True, 0), 'lean': ('ten', 'Wall_Lean', 8, 0, 0, True, 0), 'beckon': ('ten', 'Beckon', 12, 0, 0, True, 0), 'point': ('ten', 'Point', 15, 0, 0, True, 0),
    # the dead
    'feed': ('ten', 'Zombie_Eating', 10, 0, 0, True, 0), 'crawl': ('ten', 'Zombie_Crawling', 12, 0, 0, True, 0),
    # work
    'bench': ('ten', 'Bench_Work', 12, 0, 0, True, 0),
    'pick': ('farmhand', 'pick', 15, 0.2, 3.4, True, 0), 'plant': ('farmhand', 'plant', 12, 0, 0, True, 0), 'hoe': ('farmhand', 'hoe', 15, 0, 0, True, 0), 'water': ('farmhand', 'water', 12, 0, 0, True, 0), 'brow': ('farmhand', 'brow', 12, 0, 0, True, 0),
    # fighting and falling
    'stance': ('hero', 'Combat_Stance', 12, 0, 1.66, True, 0), 'hit': ('hit', 'Hit_Reaction', 24, 0, 0.8, False, 0), 'kick': ('hero', 'Simple_Kick', 20, 0, 1.05, False, 0), 'shove': ('punch', None, 20, 0, 0, True, 0),
    # blows. When each lands is in `game/src/player/moves.ts`
    'jab': ('free1', 'Punch_Jab', 30, 0.1, 0.8, True, 0), 'cross': ('free1', 'Punch_Cross', 30, 0.13, 0.9, True, 0), 'chop': ('free1', 'Sword_Attack', 30, 0.1, 1.2, True, 0),
    'cut': ('free2', 'Sword_Regular_A', 30, 0.07, 0.43, True, 0), 'cut_back': ('free2', 'Sword_Regular_B', 30, 0, 0.53, True, 0), 'block': ('free2', 'Sword_Block', 30, 0.1, 0.45, True, 0), 'hack': ('free2', 'TreeChopping_Loop', 30, 0.6, 1.4, True, 0),
    'die': ('hero', 'Dead', 20, 0.8, 0, False, 0), 'die_back': ('back', None, 15, 0, 0, False, 0), 'die_front': ('front', None, 15, 0, 0, False, 0),
}
BONES = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'] + [s + b for s in ('Left', 'Right') for b in ('Shoulder', 'Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot', 'ToeBase')]
UP = {'Spine': 'Hips', 'Spine1': 'Spine', 'Spine2': 'Spine1', 'Neck': 'Spine2', 'Head': 'Neck', **{s + b: (s + p if p not in ('Hips', 'Spine2') else p) for s in ('Left', 'Right') for b, p in (('Shoulder', 'Spine2'), ('Arm', 'Shoulder'), ('ForeArm', 'Arm'), ('Hand', 'ForeArm'), ('UpLeg', 'Hips'), ('Leg', 'UpLeg'), ('Foot', 'Leg'), ('ToeBase', 'Foot'))}}
# the 28 bone bodies rest with their limbs a little otherwise: which joint each bone points at
AT = {s + a: s + b for s in ('Left', 'Right') for a, b in (('Arm', 'ForeArm'), ('ForeArm', 'Hand'), ('UpLeg', 'Leg'), ('Leg', 'Foot'))}
unit = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)
def mul(a, b):
    ax, ay, az, aw = np.moveaxis(a, -1, 0); bx, by, bz, bw = np.moveaxis(b, -1, 0)
    return np.stack([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], -1)
inv = lambda q: q * np.array([-1, -1, -1, 1])
def turn(q, v): return mul(mul(q, np.concatenate([v, np.zeros(v.shape[:-1] + (1,))], -1)), inv(q))[..., :3]
def between(a, b): a, b = unit(a), unit(b); return unit(np.append(np.cross(a, b), 1 + a @ b))
# what Quaternius calls these bones
UNREAL = {'Hips': 'pelvis', 'Spine': 'spine_01', 'Spine1': 'spine_02', 'Spine2': 'spine_03', 'Neck': 'neck_01', 'Head': 'Head', **{s + a: f'{b}_{s[0].lower()}' for s in ('Left', 'Right') for a, b in (('Shoulder', 'clavicle'), ('Arm', 'upperarm'), ('ForeArm', 'lowerarm'), ('Hand', 'hand'), ('UpLeg', 'thigh'), ('Leg', 'calf'), ('Foot', 'foot'), ('ToeBase', 'ball'))}}
TYPE = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}

class Body:
    def __init__(self, path):
        b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; self.j = json.loads(b[20:20 + n]); self.bin = b[28 + n:]
        self.nodes = self.j['nodes']; self.id = {x.get('name', '').split(':')[-1]: i for i, x in enumerate(self.nodes)}; self.up = {c: i for i, x in enumerate(self.nodes) for c in x.get('children', [])}
        stand = None
        if 'pelvis' in self.id: self.id |= {k: self.id[v] for k, v in UNREAL.items()}; stand = self.pose('A_TPose', np.zeros(1)) # it was not made with its arms out, but it has a clip of that
        self.rest = {k: tuple(v.reshape(-1, v.shape[-1])[0] for v in self.world(self.id[k], stand)) for k in BONES}
    def read(self, i):
        a = self.j['accessors'][i]; v = self.j['bufferViews'][a['bufferView']]; w = TYPE[a['type']]; assert a['componentType'] == 5126 and v.get('byteStride', 4 * w) == 4 * w
        return np.frombuffer(self.bin, '<f4', a['count'] * w, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], w).astype(float)
    def world(self, i, pose=None):
        """Place and turn of a node; the armature stands unscaled and unturned in all of these."""
        x = self.nodes[i]; q, t = (pose or {}).get(i, (None, None)); q = np.array(x.get('rotation', [0, 0, 0, 1.])) if q is None else q; t = np.array(x.get('translation', [0, 0, 0.])) if t is None else t
        if i not in self.up: return t, q
        pt, pq = self.world(self.up[i], pose); return pt + turn(np.broadcast_to(pq, np.broadcast_shapes(pq.shape, t.shape[:-1] + (4,))), np.broadcast_to(t, np.broadcast_shapes(pq.shape[:-1] + (3,), t.shape))), mul(pq, q)
    def pose(self, name, times):
        """How every node is turned and placed in its parent at these moments. Past its end a clip begins again."""
        a = next(c for c in self.j['animations'] if name in (None, c['name'])); end = max(self.read(s['input'])[-1, 0] for s in a['samplers']); pose = {}
        for c in a['channels']:
            path, node = c['target']['path'], c['target']['node']; s = a['samplers'][c['sampler']]
            if path == 'scale': continue
            t, v = self.read(s['input'])[:, 0], self.read(s['output'])
            if path == 'rotation':
                v = v.copy()
                for i in range(1, len(v)):
                    if v[i] @ v[i - 1] < 0: v[i] *= -1
            out = np.stack([np.interp(np.where(times > end, times - end, times), t, v[:, k]) for k in range(v.shape[1])], -1); pose.setdefault(node, [None, None])[0 if path == 'rotation' else 1] = unit(out) if path == 'rotation' else out
        return {k: tuple(v) for k, v in pose.items()}
    def clip(self, name, rate, t0, t1, still, over, like):
        a = next(c for c in self.j['animations'] if name in (None, c['name'])); t1 = t1 or max(self.read(s['input'])[-1, 0] for s in a['samplers']); n = max(2, round((t1 - t0) * rate) + 1); times = np.linspace(t0, t1, n); pose = self.pose(name, times); whole = {}
        for k in BONES:
            r = self.rest[k][1]
            if k in AT: r = mul(between(self.rest[AT[k]][0] - self.rest[k][0], like.rest[AT[k]][0] - like.rest[k][0]), r) # as if it had rested like him
            whole[k] = np.broadcast_to(mul(self.world(self.id[k], pose)[1], inv(r)), (n, 4))
        turns = {k: unit(mul(inv(whole[UP[k]]), whole[k]) if k in UP else whole[k]) for k in BONES}
        hips = np.broadcast_to(self.world(self.id['Hips'], pose)[0], (n, 3)) / self.rest['Hips'][0][1]
        if still and abs(hips[-1, 2] - hips[0, 2]) > 0.5: hips = hips - np.linspace(0, 1, n)[:, None] * (hips[-1] - hips[0]) * [1, 0, 1] # it walks along: keep it here
        hips = hips - np.array([hips[:, 0].mean() if still else hips[0, 0], 0, hips[:, 2].mean() if still else hips[0, 2]])
        if over:
            m = round(over * rate); k = np.linspace(0, 1, m + 1)[:, None]; lay = lambda v: np.concatenate([v[-1 - m:] * (1 - k) + v[:m + 1] * k, v[m + 1:-m]]) # the beginning comes in as the end goes
            for b, v in turns.items(): turns[b] = unit(lay(np.concatenate([v[:-m - 1], v[-m - 1:] * np.where((v[-m - 1:] * v[:m + 1]).sum(-1, keepdims=True) < 0, -1, 1)])))
            hips = lay(hips); times = times[:len(hips)]
        return times - t0, turns, hips

def main():
    to = sys.argv[1] if len(sys.argv) > 1 else f'{ASSETS}/animations/humanoid.glb'; like = Body(f'{ASSETS}/players/him.glb'); src = {k: Body(f'{ASSETS}/animations/source/{v}.glb') for k, v in SOURCES.items()}
    out, views, acc = b'', [], []
    def put(a, kind, whole=False):
        nonlocal out
        a = a.astype('<f4') if whole else np.clip(np.round(a * 32767), -32767, 32767).astype('<i2'); d = a.tobytes(); out += b'\0' * (-len(out) % 4)
        views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(d)}); acc.append({'bufferView': len(views) - 1, 'componentType': 5126 if whole else 5122, **({} if whole else {'normalized': True}), 'count': len(a), 'type': kind, **({'min': [float(a.min())], 'max': [float(a.max())]} if kind == 'SCALAR' else {})}); out += d; return len(acc) - 1
    nodes = [{'name': 'mixamorig:' + k, 'translation': [round(float(v), 5) for v in like.rest[k][0] - (like.rest[UP[k]][0] if k in UP else 0)], **({'children': c} if (c := [BONES.index(x) for x in BONES if UP.get(x) == k]) else {})} for k in BONES]; anims = []
    for name, (who, clip, rate, t0, t1, still, over) in MOVES.items():
        times, turns, hips = src[who].clip(clip, rate, t0, t1, still, over, like); inp = put(times[:, None], 'SCALAR', True); s, c = [], []
        for i, k in enumerate(BONES): c.append({'sampler': len(s), 'target': {'node': i, 'path': 'rotation'}}); s.append({'input': inp, 'output': put(turns[k], 'VEC4')})
        c.append({'sampler': len(s), 'target': {'node': 0, 'path': 'translation'}}); s.append({'input': inp, 'output': put(hips, 'VEC3', True)}); anims.append({'name': name, 'samplers': s, 'channels': c})
        print(f'{name:12} {times[-1]:.2f} s, hips {hips[:, 1].min():.2f} to {hips[:, 1].max():.2f}')
    out += b'\0' * (-len(out) % 4); j = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': nodes, 'animations': anims, 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(out)}]}
    t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
    open(to, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(out)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(out), b'BIN\0') + out); print(28 + len(t) + len(out), 'bytes')
if __name__ == '__main__': main()
