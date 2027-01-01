"""Makes the bags, the rain barrel, the water jug and the cooler ready for the game, out of Chris's Meshy models (which stay as they are).
Real size, the middle of the bottom at 0, front to +Z, at most 3,000 triangles, one 1024 texture set, anchors. The cooler gets a lid of its own and an inside, the barrel a deeper one.
Run: blender -b --factory-startup -P bags.py -- <folder with the models> <folder to write to> [name ...]"""
import os, sys
import bmesh, bpy
from mathutils import Matrix, Vector

source, to, *only = sys.argv[sys.argv.index('--') + 1:]
MOST, PX = 2990, 1024
# file, and how big: height of the body (m), how much of the model's height the body is (the strap goes over it), and its length if that is set as well
MAKE = {
    'satchel': ('satchel/ud_satchel', 0.30, 0.51, None), 'daypack': ('small_day_pack/ud_small_day_pack', 0.42, 1, None), 'schoolpack': ('school_backpack/ud_school_backpack', 0.48, 1, None),
    'hikingpack': ('hiking_pack/ud_hiking_pack', 0.85, 1, None), 'militarypack': ('military_pack/ud_military_pack', 0.70, 1, None), 'duffel': ('duffel/ud_duffel', 0.30, 0.545, 0.60),
    'rain_barrel': ('rain_barrel/ud_rain_barrel', 0.90, 1, None), 'water_jug': ('water_jug/ud_water_jug', 0.38, 1, None), 'cooler': ('picnic_cooler/ud_picnic_cooler', 0.38, 1, 0.60),
}
SEAM = 0.842 # of the cooler's height: under the white rim of the lid


def extent(o):
    p = [v.co for v in o.data.vertices]
    return Vector([min(v[i] for v in p) for i in range(3)]), Vector([max(v[i] for v in p) for i in range(3)])


def tris(o):
    o.data.calc_loop_triangles(); return len(o.data.loop_triangles)


def anchor(name, at, parent=None, back=False):
    """Forward is away from the front of the thing, as the rules for anchors have it (-Z in the game)."""
    e = bpy.data.objects.new('anchor_' + name, None); bpy.context.scene.collection.objects.link(e); e.empty_display_size = 0.05
    e.matrix_world = Matrix.Translation(at) @ (Matrix.Rotation(3.141592653589793, 4, 'Z') if back else Matrix())
    if parent: e.parent = parent; e.matrix_parent_inverse = parent.matrix_world.inverted()


def quad(b, uv, pts, at, mat=0):
    """A flat side, all of it in the color of one spot of the picture."""
    f = b.faces.new([b.verts.new(p) for p in pts]); f.material_index = mat; f.smooth = False
    for l in f.loops: l[uv].uv = at
    return f


def brightest(o, over):
    """Where on the picture the cleanest white is that the model has on top, `over` this height."""
    node = next(l.from_node for l in o.data.materials[0].node_tree.links if l.to_socket.name == 'Base Color'); im = node.image if node.type == 'TEX_IMAGE' else next(i for i in bpy.data.images if i.size[0]); (w, h), px = im.size, im.pixels[:]
    uv = o.data.uv_layers.active.data; at = [uv[l.index].uv.copy() for l in o.data.loops if o.data.vertices[l.vertex_index].co.z > over]
    def light(t):
        x, y = int(t.x % 1 * w), int(t.y % 1 * h); return min(min(px[((min(h - 1, max(0, y + dy))) * w + min(w - 1, max(0, x + dx))) * 4 + c] for c in range(3)) for dx in (-6, 0, 6) for dy in (-6, 0, 6))
    return max(at, key=light)


def barrel(o, h):
    """The floor inside goes down from halfway to just over the bottom."""
    lo = h * 0.5; b = bmesh.new(); b.from_mesh(o.data)
    floor = {v for f in b.faces if f.normal.z > 0.5 and lo < f.calc_center_median().z < h * 0.9 and f.calc_center_median().xy.length < 0.27 for v in f.verts}
    assert floor, 'no floor in the barrel'
    for v in floor: v.co.z += h * 0.07 - v.co.z; v.co.x *= 0.9; v.co.y *= 0.9
    b.to_mesh(o.data); b.free()


def cooler(o, h):
    lo, hi = extent(o); seam = h * SEAM; white = brightest(o, seam + 0.01)
    body = [v.co for v in o.data.vertices if abs(v.co.z - seam) < 0.06 and abs(v.co.x) < hi.x - 0.02]; x = max(abs(c.x) for c in body) - 0.05; y = min(hi.y, -lo.y) - 0.04
    parts = []
    for top in (False, True):
        b = bmesh.new(); b.from_mesh(o.data); b.transform(Matrix())
        bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=(0, 0, seam), plane_no=(0, 0, 1), clear_inner=top, clear_outer=not top)
        uv = b.loops.layers.uv.active
        ring = [e for e in b.edges if e.is_boundary and all(abs(v.co.z - seam) < 1e-4 for v in e.verts)]
        if top:
            for f in bmesh.ops.triangle_fill(b, use_beauty=True, edges=ring, normal=(0, 0, -1))['geom']:
                if not isinstance(f, bmesh.types.BMFace): continue
                f.normal_update(); f.smooth = False
                if f.normal.z > 0: f.normal_flip()
                for l in f.loops: l[uv].uv = white
        if top: # a rim that goes down into the box
            z0, z1 = seam - 0.018, seam; r = [(-x + .004, -y + .004), (x - .004, -y + .004), (x - .004, y - .004), (-x + .004, y - .004)]
            for i in range(4): (ax, ay), (bx, by) = r[i], r[(i + 1) % 4]; quad(b, uv, [(ax, ay, z0), (bx, by, z0), (bx, by, z1), (ax, ay, z1)], white)
            quad(b, uv, [(r[3][0], r[3][1], z0), (r[2][0], r[2][1], z0), (r[1][0], r[1][1], z0), (r[0][0], r[0][1], z0)], white)
        else: # the hole, its four sides and its floor
            on = lambda v: (max(-x, min(x, v.co.x)), max(-y, min(y, v.co.y)), seam)
            for e in ring:
                (p, q) = e.verts; flat = [p.co[:], q.co[:], on(q), on(p)]; area = sum(flat[k][0] * flat[(k + 1) % 4][1] - flat[(k + 1) % 4][0] * flat[k][1] for k in range(4))
                if abs(area) > 1e-9: quad(b, uv, flat if area > 0 else flat[::-1], white)
            z0 = 0.035; r = [(-x, -y), (x, -y), (x, y), (-x, y)]
            for i in range(4): (ax, ay), (bx, by) = r[(i + 1) % 4], r[i]; quad(b, uv, [(ax, ay, z0), (bx, by, z0), (bx, by, seam), (ax, ay, seam)], white)
            quad(b, uv, [(-x, -y, z0), (x, -y, z0), (x, y, z0), (-x, y, z0)], white)
        m = bpy.data.meshes.new('lid' if top else 'cooler'); b.to_mesh(m); b.free(); p = bpy.data.objects.new(m.name, m); bpy.context.scene.collection.objects.link(p); parts.append(p)
        for mat in o.data.materials: m.materials.append(mat)
    box, lid = parts; bpy.data.objects.remove(o); hinge = Vector((0, hi.y - 0.006, seam)); lid.data.transform(Matrix.Translation(-hinge)); lid.location = hinge; lid.parent = box
    return box, lid, (x, y, seam)


def make(name):
    file, high, share, long = MAKE[name]
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.join(source, file + '.glb'))
    o = next(o for o in bpy.data.objects if o.type == 'MESH'); o.parent = None
    for e in list(bpy.data.objects):
        if e is not o: bpy.data.objects.remove(e)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.object.mode_set(mode='OBJECT')
    lo, hi = extent(o); k = high / ((hi.z - lo.z) * share); across = long / (hi.x - lo.x) if long else k
    body = [v.co for v in o.data.vertices if v.co.z < lo.z + (hi.z - lo.z) * 0.1] if name == 'rain_barrel' else None # its tap sticks out in front
    my = (min(c.y for c in body) + max(c.y for c in body)) / 2 if body else (lo.y + hi.y) / 2
    o.data.transform(Matrix.Diagonal((across, across if long else k, k, 1)) @ Matrix.Translation((-(lo.x + hi.x) / 2, -my, -lo.z)))
    had = tris(o); room = MOST - (430 if name == 'cooler' else 0)
    if had > room: m = o.modifiers.new('fewer', 'DECIMATE'); m.ratio = room / had; m.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='fewer')
    bpy.ops.object.shade_smooth()
    for i in bpy.data.images:
        if i.size[0] > PX: i.scale(PX, PX)
    o.name = o.data.name = name; lo, hi = extent(o); h = hi.z; parts = [o]
    if name == 'rain_barrel': barrel(o, h)
    if name == 'cooler': o, lid, (x, y, seam) = cooler(o, h); parts = [o, lid]
    F, B = lo.y, hi.y # the front is at -Y here, and +Z in the game
    if name == 'satchel': anchor('grip_main', (0, 0, h), o); anchor('strap', (0, 0, h), o); anchor('back', (0, B, high * 0.5), o)
    elif name == 'duffel': anchor('grip_main', (0, 0, high * 1.44), o); anchor('strap', (0, 0, h), o)
    elif name.endswith('pack'):
        anchor('grip_main', (0, B * 0.3, h), o); wide = (hi.x - lo.x) * 0.25
        for s, side in ((1, 'left'), (-1, 'right')): anchor('strap_' + side, (s * wide, B * 0.6, h * 0.8), o)
        anchor('back', (0, (F + B) / 2 + (B - F) * {'daypack': -0.06, 'schoolpack': -0.08, 'hikingpack': 0.1, 'militarypack': 0.05}[name], h * 0.6), o)
    elif name == 'rain_barrel': anchor('interact', (0, F, h * 0.2), o); anchor('approach', (0, F - 0.55, 0), o, True); anchor('tap', (0, F + 0.01, h * 0.13), o); anchor('water_surface', (0, 0, h * 0.9), o); anchor('water_bottom', (0, 0, h * 0.08), o)
    elif name == 'water_jug': anchor('grip_main', (-0.03, 0, h * 0.95), o); anchor('spout', (0.1, 0, h * 0.97), o)
    elif name == 'cooler':
        anchor('interact', (0, F, h * 0.8), o); anchor('approach', (0, F - 0.5, 0), o, True); anchor('grip_left', (hi.x, 0, h * 0.62), o); anchor('grip_right', (lo.x, 0, h * 0.62), o); anchor('handle', (0, F + 0.01, seam + 0.01), lid)
        for i in range(3): anchor(f'storage_{i + 1}', ((i - 1) * x * 0.62, 0, 0.035), o)
    if name != 'rain_barrel' and name != 'cooler': anchor('place', (0, 0, 0), o)
    for m in bpy.data.materials: m.name = name
    size = [round(v, 3) for v in (hi - lo)]; out = os.path.join(to, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_image_format='WEBP', export_image_quality=82, export_animations=False, export_yup=True)
    print('MADE', name, had, '->', sum(tris(p) for p in parts), 'triangles, wide/deep/high', size, round(os.path.getsize(out) / 1024), 'KB')


os.makedirs(to, exist_ok=True)
for n in only or MAKE: make(n)
