"""Makes the pictures in a finished .glb smaller and leaves the rest alone: every part, hinge and anchor stays as it was made. The movements in the file go too, when the game turns the parts itself.
Run: python -I lighter.py <in.glb> <out.glb> [picture px] [--moves to keep the movements]"""
import io, json, struct, sys
from PIL import Image
source, to, *more = sys.argv[1:]
px = next((int(a) for a in more if a.isdigit()), 1024)
raw = open(source, 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]; j = json.loads(raw[20:20 + n]); data = raw[28 + n:]
if '--moves' not in more: j.pop('animations', None)
views = j['bufferViews']; part = lambda i: data[views[i].get('byteOffset', 0):views[i].get('byteOffset', 0) + views[i]['byteLength']]
new = {}
for im in j.get('images', []):
    p = Image.open(io.BytesIO(part(im['bufferView']))).convert('RGB'); p.thumbnail((px, px), Image.LANCZOS); b = io.BytesIO(); p.save(b, 'JPEG', quality=85, optimize=True); new[im['bufferView']] = b.getvalue(); im['mimeType'] = 'image/jpeg'
used = {im['bufferView'] for im in j.get('images', [])} | {a['bufferView'] for i, a in enumerate(j['accessors']) if 'bufferView' in a and (any(i in [*p['attributes'].values(), p.get('indices')] for m in j['meshes'] for p in m['primitives']) or any(i in (s['input'], s['output']) for q in j.get('animations', []) for s in q['samplers']) or any(s.get('inverseBindMatrices') == i for s in j.get('skins', [])))}
out = b''
for i, v in enumerate(views): # what nothing uses any more keeps its number and takes no room
    b = new.get(i, part(i)) if i in used else b'\0' * 4
    if i not in used:
        for a in j['accessors']:
            if a.get('bufferView') == i: a.pop('bufferView'); a.pop('byteOffset', None)
    out += b'\0' * (-len(out) % 4); v['byteOffset'] = len(out); v['byteLength'] = len(b); out += b
out += b'\0' * (-len(out) % 4); j['buffers'] = [{'byteLength': len(out)}]
t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
open(to, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(out)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(out), 0x004E4942) + out)
print('LIGHTER', to, len(raw) // 1024, '->', (28 + len(t) + len(out)) // 1024, 'KB')
