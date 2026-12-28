"""Makes a Meshy .glb smaller for the game.
Run: python shrink.py body <in.glb> <out.glb>    the body alone, its picture at 1024 px JPEG, no moves
     python shrink.py prop <in.glb> <out.glb>    a thing with no bones, its picture at 512 px
     python shrink.py moves <in.glb> <out.glb> [Idle,Attack]   the moves alone (or only these), for any body with the same bones"""
import io, json, struct, sys
from PIL import Image
what, source, to, *some = sys.argv[1:]
b = open(source, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]
j = json.loads(b[20:20 + n]); body = b[28 + n:]
if what in ('body', 'prop'): j.pop('animations', None)
else:
    if some: j['animations'] = [a for a in j['animations'] if a['name'] in some[0].split(',')]
    for k in ('meshes', 'skins', 'materials', 'textures', 'images', 'samplers'): j.pop(k, None)
    for node in j['nodes']: node.pop('mesh', None); node.pop('skin', None)
# keep only what is still used, and number it again
uses = [(p['attributes'], k) for m in j.get('meshes', []) for p in m['primitives'] for k in p['attributes']]
uses += [(p, 'indices') for m in j.get('meshes', []) for p in m['primitives'] if 'indices' in p]
uses += [(s, 'inverseBindMatrices') for s in j.get('skins', []) if 'inverseBindMatrices' in s]
uses += [(s, k) for a in j.get('animations', []) for s in a['samplers'] for k in ('input', 'output')]
keep = sorted({o[k] for o, k in uses}); new = {old: i for i, old in enumerate(keep)}
for o, k in uses: o[k] = new[o[k]]
j['accessors'] = [j['accessors'][i] for i in keep]
views = sorted({a['bufferView'] for a in j['accessors']} | {i['bufferView'] for i in j.get('images', [])}); new = {old: i for i, old in enumerate(views)}
for o in j['accessors'] + j.get('images', []): o['bufferView'] = new[o['bufferView']]
j['bufferViews'] = [j['bufferViews'][i] for i in views]
pictures = {im['bufferView']: im for im in j.get('images', [])}
out = b''
for i, v in enumerate(j['bufferViews']):
    o = v.get('byteOffset', 0); d = body[o:o + v['byteLength']]
    if i in pictures:
        f = io.BytesIO(); Image.open(io.BytesIO(d)).convert('RGB').resize((512, 512) if what == 'prop' else (1024, 1024), Image.LANCZOS).save(f, 'JPEG', quality=88); d = f.getvalue(); pictures[i]['mimeType'] = 'image/jpeg'
    out += b'\0' * (-len(out) % 4); v['byteOffset'] = len(out); v['byteLength'] = len(d); out += d
out += b'\0' * (-len(out) % 4); j['buffers'] = [{'byteLength': len(out)}]
t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
open(to, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(out)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(out), b'BIN\0') + out)
