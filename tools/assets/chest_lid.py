"""Opens the storage chest: its lid becomes a part of its own, hinged at the back, and the box gets an inside.
Run: blender -b --factory-startup -P chest_lid.py -- <in.glb> <out.glb>"""
import sys
import bpy, bmesh
from mathutils import Vector
source, to = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
o = next(m for m in bpy.data.objects if m.type == 'MESH')
bpy.context.view_layer.objects.active = o; o.select_set(True)
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for e in [e for e in bpy.data.objects if e is not o]: bpy.data.objects.remove(e)
bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
uv = bm.loops.layers.uv.active
# every loose piece of the model; the lid's all start above the box, and the hasp hangs from it
left, lid, box = set(bm.faces), set(), set()
while left:
    piece, todo = set(), [left.pop()]
    while todo:
        f = todo.pop(); piece.add(f)
        for e in f.edges:
            for g in e.link_faces:
                if g in left: left.discard(g); todo.append(g)
    zs = [v.co.z for f in piece for v in f.verts]; ys = [v.co.y for f in piece for v in f.verts]
    (lid if min(zs) > 0.327 or (max(zs) > 0.34 and max(ys) < -0.2) else box).add(frozenset(piece))
lid, box = {f for p in lid for f in p}, {f for p in box for f in p}
print('LID', len(lid), 'BOX', len(box))
TOP, WALL, FLOOR = 0.327, 0.022, 0.035
def part(name, faces, inside):
    b = bmesh.new(); u = b.loops.layers.uv.new('UVMap')
    def face(points, uvs):
        f = b.faces.new([b.verts.new(p) for p in points]); f.smooth = False
        for l, w in zip(f.loops, uvs): l[u].uv = w
    for f in faces: # the box loses its top
        if inside and f.normal.z > 0.6 and min(v.co.z for v in f.verts) > 0.3: continue
        face([v.co for v in f.verts], [l[uv].uv for l in f.loops])
    if inside:
        xs = [v.co.x for f in faces for v in f.verts]; ys = [v.co.y for f in faces for v in f.verts]
        x0, x1, y0, y1 = min(xs) + 0.007, max(xs) - 0.007, -0.226, 0.23 # a little in from the planks' outer skin
        # planks for the inside, from the picture of the lid: the largest flat run of it
        top = [f for f in lid if f.normal.z > 0.9 and f.calc_area() > 1e-4]
        def plank(p): # the point on the lid's top nearest to this one, and its place in the picture
            p = Vector((max(x0 + 0.01, min(x1 - 0.01, p.x)), max(-0.2, min(0.1, p.y)), 0)); best = None
            for f in top:
                a, c, d = (Vector((v.co.x, v.co.y, 0)) for v in f.verts[:3]); n = (c - a).cross(d - a).z
                if abs(n) < 1e-9: continue
                k1 = (c - p).cross(d - p).z / n; k2 = (d - p).cross(a - p).z / n; k3 = 1 - k1 - k2; miss = -min(k1, k2, k3)
                if best is None or miss < best[0]:
                    w = [l[uv].uv for l in f.loops][:3]; best = (miss, w[0] * k1 + w[1] * k2 + w[2] * k3)
                    if miss <= 1e-6: break
            return best[1]
        def sheet(at, look, n, m): # a wall in small squares, so its picture lies flat
            for i in range(n):
                for j in range(m):
                    q = [(i / n, j / m), ((i + 1) / n, j / m), ((i + 1) / n, (j + 1) / m), (i / n, (j + 1) / m)]
                    # squares are cut at the picture's own seams: each takes the picture round its middle
                    face([at(*c) for c in q], [plank(look(*c)) for c in q])
        a0, a1, b0, b1, z0, z1 = x0 + WALL, x1 - WALL, y0 + WALL, y1 - WALL, FLOOR, TOP
        mix = lambda s, e, k: s + (e - s) * k
        sheet(lambda s, t: Vector((mix(a0, a1, s), mix(b0, b1, t), z0)), lambda s, t: Vector((mix(a0, a1, s), mix(-0.18, 0.1, t), 0)), 16, 8)
        sheet(lambda s, t: Vector((mix(a0, a1, s), b1, mix(z0, z1, t))), lambda s, t: Vector((mix(a0, a1, s), mix(-0.18, 0.1, t), 0)), 16, 6)
        sheet(lambda s, t: Vector((mix(a1, a0, s), b0, mix(z0, z1, t))), lambda s, t: Vector((mix(a0, a1, s), mix(-0.18, 0.1, t), 0)), 16, 6)
        sheet(lambda s, t: Vector((a1, mix(b1, b0, s), mix(z0, z1, t))), lambda s, t: Vector((mix(-0.2, 0.22, s), mix(-0.18, 0.1, t), 0)), 10, 6)
        sheet(lambda s, t: Vector((a0, mix(b0, b1, s), mix(z0, z1, t))), lambda s, t: Vector((mix(-0.2, 0.22, s), mix(-0.18, 0.1, t), 0)), 10, 6)
        for (p, q, r, s) in [((x0, y0), (x1, y0), (a1, b0), (a0, b0)), ((x1, y0), (x1, y1), (a1, b1), (a1, b0)), ((x1, y1), (x0, y1), (a0, b1), (a1, b1)), ((x0, y1), (x0, y0), (a0, b0), (a0, b1))]:
            face([Vector((*c, z1)) for c in (p, q, r, s)], [plank(Vector((-0.1 + 0.05 * i, -0.1 + 0.01 * j, 0))) for i, j in ((0, 0), (1, 0), (1, 1), (0, 1))])
    me = bpy.data.meshes.new(name); b.to_mesh(me); me.materials.append(o.data.materials[0]); n = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(n); return n
body = part('box', box, True); top = part('lid', lid, False)
hinge = Vector((0, 0.228, 0.33)); top.data.transform(__import__('mathutils').Matrix.Translation(-hinge)); top.location = hinge
bpy.data.objects.remove(o)
for m in (body, top): m.data.calc_loop_triangles(); print('CHEST', m.name, len(m.data.loop_triangles))
bpy.ops.export_scene.gltf(filepath=to, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=80, export_animations=False)
