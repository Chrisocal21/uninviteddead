"""The pieces of a deer and a rabbit, from Chris's Meshy models: real size, about 1,500 triangles, one 512 picture, lying the way they lie on a grate, with their grip points.
Run: blender -b --factory-startup -P meat_parts.py -- <leg|ribs|rabbit|pelt> <in.glb> <out.glb>
In the game's axes each lies along x (shin, hind legs and neck to the right), its thick edge, if it has one, toward -z, and the side it lies on at y = 0. The table of points is in docs/JAN_1_LATE.md, part 10."""
import math
import sys
import bmesh
import bpy
from mathutils import Matrix, Vector
which, source, to = sys.argv[sys.argv.index('--') + 1:]
TRIS, PX = 1500, 512
LONG = {'leg': 0.75, 'ribs': 0.40, 'rabbit': 0.45, 'pelt': 0.40}[which]
# which way of the model (in Blender: z up) goes to the right, and which one goes down
RIGHT, DOWN = {'leg': ((0, 0, -1), (0, -1, 0)), 'ribs': ((1, 0, 0), (0, 1, 0)), 'rabbit': ((0, 1, 0), (0, 0, 1)), 'pelt': ((0, -1, 0), (0, 0, -1))}[which]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
had = {o.name: o.matrix_world.copy() for o in bpy.data.objects if o.name.startswith('anchor_')}
o = next(o for o in bpy.data.objects if o.type == 'MESH')
o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix()
for q in list(bpy.data.objects):
    if q is not o: bpy.data.objects.remove(q)


def holes():
    """Edges with a face on one side only: a closed skin has none."""
    b = bmesh.new(); b.from_mesh(o.data); n = sum(1 for e in b.edges if len(e.link_faces) == 1); b.free(); return n


def tris():
    o.data.calc_loop_triangles(); return len(o.data.loop_triangles)


b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5 * max(o.dimensions)); b.to_mesh(o.data); b.free()
was, open_was = tris(), holes()
bpy.context.view_layer.objects.active = o
if was > TRIS:
    m = o.modifiers.new('fewer', 'DECIMATE'); m.ratio = TRIS / was; bpy.ops.object.modifier_apply(modifier='fewer')
# turned, and in metres
r, d = Vector(RIGHT), Vector(DOWN); up = -d; turn = Matrix((r, up.cross(r), up)).to_4x4()
size = Matrix.Scale(LONG / max(o.dimensions), 4); first = size @ turn; o.data.transform(first)


def rest():
    """It tips over until it lies still: on the face of its hull that its weight is over, of those near the side it should lie on."""
    b = bmesh.new(); b.from_mesh(o.data); mass, all_ = Vector(), 0
    for f in b.faces: a = f.calc_area(); mass += f.calc_center_median() * a; all_ += a
    mass /= all_; h = bmesh.ops.convex_hull(b, input=b.verts)['geom']; best = None
    for f in h:
        if not isinstance(f, bmesh.types.BMFace): continue
        n = f.normal.copy(); c = f.calc_center_median()
        if n.dot(c - mass) < 0: n.negate()
        if n.z > -0.8: continue
        p = mass + n * n.dot(c - mass); v = [q.co for q in f.verts]; s = [(v[(i + 1) % len(v)] - v[i]).cross(p - v[i]).dot(n) for i in range(len(v))]
        if (all(k >= -1e-9 for k in s) or all(k <= 1e-9 for k in s)) and (best is None or n.z < best.z): best = n
    b.free(); return best.rotation_difference(Vector((0, 0, -1))).to_matrix().to_4x4() if best else Matrix()


tip = Matrix() if which == 'pelt' else rest(); o.data.transform(tip)
co = [v.co for v in o.data.vertices]; lo = [min(c[i] for c in co) for i in range(3)]; hi = [max(c[i] for c in co) for i in range(3)]
move = Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])); o.data.transform(move); co = [v.co for v in o.data.vertices]; end = (hi[0] - lo[0]) / 2
bvh = None


def cut(x, wide=0.02, where=lambda c: True):
    """What there is of it at this place along it."""
    return [c for c in co if abs(c.x - x) < wide and where(c)]


def middle(all_): return Vector([(min(c[i] for c in all_) + max(c[i] for c in all_)) / 2 for i in range(3)])


def edge(x, inside):
    """On its thick edge here (toward +y in Blender), this far in from it."""
    top = max(c.y for c in cut(x)); m = middle([c for c in cut(x) if c.y > top - 2 * inside - 0.01]); return Vector((x, top - inside, m.z))


AHEAD = Matrix.Rotation(math.pi / 2, 4, 'Y')  # its own up points along it
if which == 'leg':
    shin = middle(cut(end - 0.13)); thigh = cut(-end + 0.2); sinew = cut(end - 0.07)
    at = {'grip_main': shin, 'grip_offhand': Vector((-end + 0.2, middle(thigh).y, min(c.z for c in thigh) + 0.01)), 'place': Vector((-end + 0.2, middle(thigh).y, 0)), 'hang': middle(sinew)}
elif which == 'ribs':
    at = {'grip_main': edge(0, 0.025), 'grip_offhand': edge(end - 0.05, 0.025), 'place': Vector((0, 0, 0)), 'hang': edge(0.025, 0.02)}
elif which == 'rabbit':
    at = {'grip_main': middle(cut(end - 0.09)), 'place': Vector((-0.04, 0, 0)), 'hang': middle(cut(end - 0.03))}
else: at = {k[7:]: (move @ tip @ first @ m).translation for k, m in had.items()}
for name, p in at.items():
    e = bpy.data.objects.new('anchor_' + name, None); bpy.context.scene.collection.objects.link(e)
    e.matrix_world = Matrix.Translation(p) @ (Matrix.Rotation(-math.pi / 2, 4, 'X') if name == 'hang' and which == 'ribs' else AHEAD if name == 'hang' else Matrix())
# one picture, 512, and nothing that shines like metal
mat = o.data.materials[0]; sh = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); links = mat.node_tree.links
for slot in ('Metallic', 'Roughness') + (() if which == 'pelt' else ('Normal',)):
    for l in list(sh.inputs[slot].links): links.remove(l)
sh.inputs['Metallic'].default_value = 0; sh.inputs['Roughness'].default_value = 0.95 if which == 'pelt' else 0.55; mat.use_backface_culling = True; mat.name = o.name = o.data.name = which
for im in bpy.data.images:
    if im.size[0] > PX: im.scale(PX, PX)
for p in o.data.polygons: p.use_smooth = True
print('PIECE', which, was, '->', tris(), 'open edges', open_was, '->', holes(), 'size', [round(hi[i] - lo[i], 3) for i in range(3)], {k: [round(v, 3) for v in p] for k, p in at.items()})
bpy.ops.export_scene.gltf(filepath=to, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=86, export_animations=False, export_yup=True)
