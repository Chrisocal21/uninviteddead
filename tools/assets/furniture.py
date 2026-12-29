"""Makes the furniture in game/public/assets/furniture: one .glb for each thing, at its real size, its back to -z, standing on 0 (sizes are in game/src/world/furniture.ts).
The first set comes from Poly Haven (CC0, 1k glTF). Any other model goes through the same way.
Run: blender -b --factory-startup -P furniture.py -- all <folder of Poly Haven models> <out folder>
     blender -b --factory-startup -P furniture.py -- one <in.glb> <out.glb> <wide> <high> <deep> [triangles]"""
import math, random, sys
import bpy
from mathutils import Vector
how, source, to, *more = sys.argv[sys.argv.index('--') + 1:]

def fresh(): bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(4)
def bring(path, wide, high, deep, tris=2600, at=(0, 0, 0)):
    """One model as one mesh, exactly this big. Blender: x across, -y out of the front, z up."""
    was = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path); new = [o for o in bpy.data.objects if o not in was]
    bpy.ops.object.select_all(action='DESELECT'); meshes = [o for o in new if o.type == 'MESH']
    for o in meshes: o.select_set(True)
    bpy.context.view_layer.objects.active = o = meshes[0]
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.make_single_user(object=True, obdata=True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(meshes) > 1: bpy.ops.object.join()
    for x in new:
        try:
            if x.type != 'MESH': bpy.data.objects.remove(x)
        except ReferenceError: pass
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.object.mode_set(mode='OBJECT')
    o.data.calc_loop_triangles(); have = len(o.data.loop_triangles)
    if have > tris: m = o.modifiers.new('fewer', 'DECIMATE'); m.ratio = tris / have; bpy.ops.object.modifier_apply(modifier='fewer')
    v = [p.co for p in o.data.vertices]; lo = Vector(min(p[i] for p in v) for i in range(3)); hi = Vector(max(p[i] for p in v) for i in range(3)); k = (wide / (hi.x - lo.x), deep / (hi.y - lo.y), high / (hi.z - lo.z))
    for p in o.data.vertices: p.co = Vector(((p.co.x - (lo.x + hi.x) / 2) * k[0] + at[0], (p.co.y - (lo.y + hi.y) / 2) * k[1] + at[1], (p.co.z - lo.z) * k[2] + at[2]))
    return o
paints = {}
def paint(name, c, rough=0.9):
    if name not in paints or paints[name].name not in bpy.data.materials:
        m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = rough; paints[name] = m
    return paints[name]
def block(x, y, z, w, d, h, m, soft=0.0, turn=0.0):
    """A box standing on z, its edges rounded by `soft`."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + h / 2)); o = bpy.context.object; o.scale = (w, d, h); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.rotation_euler = (0, turn, 0)
    if soft: b = o.modifiers.new('soft', 'BEVEL'); b.width = soft; b.segments = 3; bpy.ops.object.modifier_apply(modifier='soft'); bpy.ops.object.shade_smooth()
    o.data.materials.append(m); return o
def tube(a, b, r, m):
    a, b = Vector(a), Vector(b); bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=r, depth=(b - a).length + r, location=(a + b) / 2); o = bpy.context.object; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (b - a).to_track_quat('Z', 'Y'); bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o
def ripple(o, by):
    bpy.context.view_layer.objects.active = o; m = o.modifiers.new('more', 'SUBSURF'); m.subdivision_type = 'SIMPLE'; m.levels = 1; bpy.ops.object.modifier_apply(modifier='more')
    for p in o.data.vertices: p.co.z += by * (math.sin(p.co.x * 9 + p.co.y * 4) + math.sin(p.co.y * 13 - p.co.x * 5)) * 0.5
def save(path, px=512):
    bpy.ops.object.select_all(action='SELECT'); all_ = [o for o in bpy.data.objects if o.type == 'MESH']; bpy.context.view_layer.objects.active = all_[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(all_) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.data.calc_loop_triangles()
    for im in bpy.data.images:
        if im.size[0] > px: im.scale(px, px)
    d = o.dimensions; print('MADE', path.split('/')[-1], len(o.data.loop_triangles), [round(d.x, 2), round(d.z, 2), round(d.y, 2)])
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=82, export_animations=False)

if how == 'one':
    fresh(); bring(source, *map(float, more[:3]), int(more[3]) if len(more) > 3 else 3000); save(to, 1024); sys.exit()
ph = lambda n: f'{source}/{n}/m.gltf'
BOOKS = [(0.16, 0.04, 0.03), (0.04, 0.08, 0.12), (0.18, 0.14, 0.07), (0.05, 0.09, 0.05), (0.1, 0.09, 0.08)]
def books(wide, deep, shelves, gap):
    for z in shelves:
        x = -wide / 2 + 0.03
        while x < wide / 2 - 0.07:
            if random.random() < 0.13: x += 0.05 + random.random() * 0.22; continue
            w, h, c = 0.022 + random.random() * 0.03, gap * (0.6 + random.random() * 0.28), random.randrange(5); block(x + w / 2, deep * 0.08, z, w, deep * 0.6, h, paint(f'book{c}', BOOKS[c])); x += w + 0.003
def simple(name, model, *size, tris=2600): fresh(); bring(ph(model), *size, tris); save(f'{to}/{name}.glb')
simple('sofa', 'sofa_03', 2.1, 0.86, 0.8, tris=4200)
simple('armchair', 'modern_arm_chair_01', 0.75, 0.93, 0.85)
simple('nightstand', 'painted_wooden_nightstand', 0.45, 0.56, 0.44)
simple('dresser', 'vintage_wooden_drawer_01', 1.2, 0.85, 0.55)
simple('stove', 'electric_stove', 0.6, 0.92, 0.66, tris=3000)
simple('cabinet', 'painted_wooden_cabinet', 0.75, 0.85, 0.42)
simple('table', 'wooden_table_02', 1.2, 0.76, 0.75)
simple('chair', 'painted_wooden_chair_01', 0.43, 0.92, 0.48)
simple('coffee_table', 'small_wooden_table_01', 1.0, 0.42, 0.5)
simple('desk', 'metal_office_desk', 1.5, 0.76, 0.7)
simple('stool', 'wooden_stool_01', 0.38, 0.45, 0.38, tris=1600)
# a table with an old set on it
fresh(); bring(ph('WoodenTable_01'), 1.1, 0.48, 0.45, 900); bring(ph('Television_01'), 0.62, 0.52, 0.42, 2600, (0, 0, 0.48)); save(f'{to}/tv.glb')
# an iron bed, made up and slept in
fresh(); iron = paint('iron', (0.33, 0.31, 0.27), 0.6)
for y, high in ((1.0, 1.08), (-1.0, 0.72)):
    for x in (-0.68, 0.68): tube((x, y, 0), (x, y, high - 0.08), 0.02, iron); tube((x, y, high - 0.08), (x * 0.9, y, high), 0.02, iron); block(x, y, 0, 0.05, 0.05, 0.04, iron)
    tube((-0.612, y, high), (0.612, y, high), 0.02, iron); tube((-0.68, y, 0.42), (0.68, y, 0.42), 0.014, iron); tube((-0.68, y, high - 0.16), (0.68, y, high - 0.16), 0.012, iron)
    for i in range(1, 8): tube((-0.68 + i * 0.17, y, 0.42), (-0.68 + i * 0.17, y, high - 0.16), 0.008, iron)
for x in (-0.66, 0.66): block(x, 0, 0.29, 0.03, 2.0, 0.06, iron)
m = block(0, 0, 0.36, 1.28, 1.9, 0.2, paint('mattress', (0.42, 0.39, 0.33)), 0.05); ripple(m, 0.006)
q = block(0, -0.3, 0.33, 1.36, 1.32, 0.27, paint('blanket', (0.09, 0.13, 0.15)), 0.06); ripple(q, 0.02)
f = block(0, 0.34, 0.55, 1.34, 0.26, 0.07, paint('sheet', (0.5, 0.47, 0.41)), 0.03); ripple(f, 0.014)
for x in (-0.32, 0.32): p = block(x, 0.74, 0.55, 0.56, 0.36, 0.13, paint('pillow', (0.52, 0.49, 0.43)), 0.055); ripple(p, 0.012)
save(f'{to}/bed.glb')
# shelves: what nobody took
fresh(); bring(ph('wooden_bookshelf_worn'), 1.1, 1.85, 0.36, 2600); books(0.98, 0.36, [0.12 + i * 0.29 for i in range(6)], 0.24); save(f'{to}/bookshelf.glb')
fresh(); bring(ph('steel_frame_shelves_01'), 1.0, 1.95, 0.42, 2600)
for z in (0.12, 0.55, 0.97, 1.4):
    for i in range(3):
        c = random.randrange(5)
        if random.random() < 0.72: w = 0.14 + random.random() * 0.16; block(-0.32 + i * 0.32, 0, z, w, 0.2 + random.random() * 0.1, 0.1 + random.random() * 0.17, paint(f'box{c}', [(0.3, 0.2, 0.11), (0.25, 0.17, 0.1), (0.06, 0.1, 0.13), (0.22, 0.06, 0.04), (0.3, 0.29, 0.26)][c]))
save(f'{to}/rack.glb')
