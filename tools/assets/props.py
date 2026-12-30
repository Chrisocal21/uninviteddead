"""The small and middling things in rooms and streets: one file of shapes, and pictures that go into the same stack as the building photos.
Every thing is thinned out, stands on 0 (or hangs from 0, or has its back at 0) with its front to +z, and its pictures become a tile on a sheet.

1. blender -b --factory-startup -P props.py -- shapes <Poly Haven models> <game/public/assets/props> <work folder> [only these, with commas]
2. python made.py <Poly Haven models> <sign fonts> <work folder> [only these, with commas]      (what no scan is good enough for: tires)
3. blender -b --factory-startup -P props.py -- shade <work folder> [only these, with commas]      (how much of the sky each corner sees)
4. python props.py pack <Poly Haven models> <game/public/assets/props> <work folder> <game/public/assets/buildings/photos> <game/src/world/props.json>

The models are CC0 from Poly Haven, and a few that the game already had (see game/public/assets/CREDITS.md)."""
import json, os, struct, sys

# name: (model, triangles, tile (share of a sheet's side), how it is put, parts (None: all, 'a,b': only these, '-a': all but these), turned (quarter turns))
STAND, HANG, FLAT = 'stand', 'hang', 'flat'
THINGS = {
    'barber_chair': ('BarberShopChair_01', 2600, 1, STAND, None, 0), 'register': ('CashRegister_01', 1900, 1, STAND, None, 0), 'chair_green': ('GreenChair_01', 1500, .5, STAND, None, 0), 'rocker': ('Rockingchair_01', 1700, .5, STAND, None, 0),
    'chair_school': ('SchoolChair_01', 900, .5, STAND, None, 0), 'desk_school': ('SchoolDesk_01', 800, .5, STAND, None, 0), 'table_long': ('WoodenTable_01', 600, .5, STAND, None, 0), 'barrel_stove': ('barrel_stove', 1800, .5, STAND, None, 0),
    'chair_dining': ('dining_chair_02', 1100, .5, STAND, None, 0), 'stool_metal': ('metal_stool_01', 900, .5, STAND, None, 0), 'desk_office': ('metal_office_desk', 1700, 1, STAND, None, 0), 'tool_chest': ('metal_tool_chest', 1500, .5, STAND, None, 0),
    'tool_cart': ('tool_cart', 2200, .5, STAND, None, 0), 'table_round': ('round_wooden_table_01', 900, .5, STAND, None, 0), 'table_small': ('small_wooden_table_01', 700, .5, STAND, None, 0), 'tv_old': ('television_02', 900, .5, STAND, None, 0),
    'cabinet_old': ('vintage_cabinet_01', 3200, 1, STAND, None, 0), 'microwave': ('vintage_microwave', 700, .5, STAND, None, 0), 'wheelchair': ('wheelchair_01', 2600, .5, STAND, None, 0), 'bookshelf': ('wooden_bookshelf_worn', 1500, 1, STAND, None, 0),
    'rack': ('worn_metal_rack', 1200, .5, STAND, None, 0), 'shelves_steel': ('steel_frame_shelves_01', 1000, .5, STAND, None, 0), 'shelves_bins': ('steel_frame_shelves_03', 1800, .5, STAND, None, 0), 'crate_wood': ('wooden_crate_01', 800, .5, STAND, None, 0),
    'crate_fold': ('plastic_crate_02', 800, .25, STAND, None, 0), 'armchair_modern': ('modern_arm_chair_01', 1200, .5, STAND, None, 0), 'chalkboard': ('standing_chalkboard_01', 500, .5, STAND, None, 0),
    'drill_press': ('drill_press_01', 2400, .5, STAND, None, 0), 'fan': ('ceiling_fan', 1200, .5, HANG, None, 0), 'lamp_shop': ('hanging_industrial_lamp', 800, .25, HANG, None, 0), 'lamp_globe': ('modern_ceiling_lamp_01', 800, .25, HANG, None, 0),
    'tubes': ('mounted_fluorescent_lights', 500, .5, HANG, 'mounted_fluorescent_lights_a', 0), 'mirror': ('ornate_mirror_01', 1200, .5, FLAT, None, 0), 'frame': ('fancy_picture_frame_01', 500, .5, FLAT, None, 0), 'mantel_clock': ('mantel_clock_01', 900, .25, STAND, None, 0),
    'oil_lamp': ('vintage_oil_lamp', 700, .25, STAND, '-vintage_oil_lamp_glass,vintage_oil_lamp_flame', 0), 'medical_box': ('medical_box', 600, .25, STAND, None, 2),
    'tin_milk': ('long_life_food', 160, .5, STAND, 'long_life_food_milk', 0), 'tin_tomatoes': ('long_life_food', 180, .5, STAND, 'long_life_food_tomatoes', 0), 'tin_beans': ('long_life_food', 180, .5, STAND, 'long_life_food_beans', 0), 'tin_sardines': ('long_life_food', 120, .5, STAND, 'long_life_food_sardines', 0),
    'bleach': ('bleach_bottle', 260, .25, STAND, None, 0), 'can_rusty': ('can_rusted', 170, .25, STAND, None, 0), 'spray_can': ('spray_paint_bottles', 200, .25, STAND, 'spray_paint_bottles_dirty', 0),
    'pot': ('pot_enamel_01', 500, .25, STAND, None, 0), 'broom': ('plastic_broom', 420, .25, STAND, None, 0), 'basket': ('wicker_basket_01', 800, .25, STAND, None, 0), 'books_row': ('book_encyclopedia_set_01', 1100, .5, STAND, None, 0),
    'wine_a': ('wine_bottles_01', 240, .5, STAND, 'wine_bottles_01_bordeaux', 0), 'wine_b': ('wine_bottles_01', 240, .5, STAND, 'wine_bottles_01_alsace', 0), 'wine_c': ('wine_bottles_01', 240, .5, STAND, 'wine_bottles_01_burgundy', 0), 'wine_d': ('wine_bottles_01', 240, .5, STAND, 'wine_bottles_01_champagne', 0),
    # out in the street
    'lamp_post': ('street_lamp_01', 1700, .5, STAND, None, 0), 'hydrant': ('fire_hydrant', 1300, .5, STAND, 'aged', 0), 'utility_box': ('utility_box_01', 500, .5, STAND, None, 0), 'trash_can': ('metal_trash_can', 900, .5, STAND, 'metal_trash_can_rust', 0),
    'trash_bag': ('trashbag', 600, .25, STAND, None, 0), 'bench_painted': ('painted_wooden_bench', 630, .5, STAND, None, 0), 'planter_low': ('planter_box_01', 800, .5, STAND, None, 0), 'planter_tall': ('planter_box_03', 1000, .5, STAND, None, 0),
    'aircon': ('exterior_aircon_unit', 2200, .5, STAND, 'exterior_aircon_unit_rusted', 0), 'hand_truck': ('hand_truck', 1100, .5, STAND, None, 0), 'chair_garden': ('outdoor_table_chair_set_01', 900, .5, STAND, 'outdoor_table_chair_set_01_chair_01', 0), 'table_garden': ('outdoor_table_chair_set_01', 700, .5, STAND, 'outdoor_table_chair_set_01_table', 0),
    'propane': ('propane_tank', 600, .25, STAND, None, 0), 'sacks': ('compost_bags', 1100, .5, STAND, 'compost_bags_floorstacked', 0), 'sack': ('compost_bags', 500, .5, STAND, 'compost_bags_leaning', 0),
    'cabinet_painted': ('painted_wooden_cabinet', 900, 1, STAND, None, 0), 'chair_painted': ('painted_wooden_chair_01', 700, .5, STAND, None, 0),
    # the game's own, from before
    'plant': ('@potted_plant', 1500, .5, STAND, None, 0), 'chair_lounge': ('@chair_lounge', 1300, .5, STAND, None, 0), 'box': ('@cardboard_box', 300, .5, STAND, None, 0), 'drum_blue': ('@drum_blue', 400, .25, STAND, None, 0), 'drum_green': ('@drum_green', 400, .25, STAND, None, 0),
    'desk_lamp': ('@desk_lamp', 700, .25, STAND, None, 0), 'boombox': ('@boombox', 700, .5, STAND, None, 0), 'wall_clock': ('@wall_clock', 400, .25, FLAT, None, 0), 'dartboard': ('@dartboard', 400, .25, FLAT, None, 0),
    'toolbox': ('@toolbox_metal', 600, .25, STAND, None, 0), 'vice': ('@bench_vice', 700, .25, STAND, None, 0),
}


# some come at the wrong size
SIZE = {'microwave': .58}
# labels, foil and stripes are thinned by themselves and lie a little off what they are stuck to, or it comes through them (m)
LABELS = {'vinea': .0022, 'clearwater': .0022, 'intertwine': .0022, 'seal_cork': .0014, 'Stripe': .009, 'FootScuffs': .009}
BLANK = {'bleach_bottle': ((.105, .135, .395, .2), (.115, .3))}
# bottles are glass, and the stack has none: dark glass with the light on it comes close
DARKER = {'wine_bottles_01_glass_orange': (.3, .16, .08), 'wine_bottles_01_glass_yellow': (.3, .27, .1), 'wine_bottles_01_glass_clear': (.6, .66, .6), 'wine_bottles_01_glass_green': (.1, .2, .1)}

BEHIND = {'wine_bottles_01_ftero_vinea_02': (.23, .1, .07), 'wine_bottles_01_clearwater': (.29, .24, .07), 'wine_bottles_01_intertwine': (.55, .62, .56), 'wine_bottles_01_ftero_vinea_01': (.08, .17, .08)}


def source(models, own, src):
    if src[0] == '@': return f'{own}/{src[1:]}.glb'
    return f"{models}/{src}/{next(f for f in os.listdir(f'{models}/{src}') if f.endswith('.gltf'))}"


def shapes(models, own, work, only=None):
    import bpy, numpy as np
    from mathutils import Matrix
    os.makedirs(work, exist_ok=True)
    for name, (src, tris, _, put, parts, turn) in THINGS.items():
        if only and name not in only: continue
        bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=source(models, own, src))
        for o in list(bpy.data.objects):
            if o.type == 'MESH':
                n = o.name; keep = True
                if parts: keep = not any(n.startswith(p) for p in parts[1:].split(',')) if parts[0] == '-' else any((n.startswith(p) or (p == 'aged' and 'aged' in n)) for p in parts.split(','))
                if not keep: bpy.data.objects.remove(o)
        meshes = [o for o in bpy.data.objects if o.type == 'MESH']; bpy.ops.object.select_all(action='DESELECT')
        for o in meshes: o.select_set(True)
        bpy.context.view_layer.objects.active = o = meshes[0]
        bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.make_single_user(object=True, obdata=True); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        if len(meshes) > 1: bpy.ops.object.join()
        # panes of glass are left out: the stack has no see-through pictures
        clear = [i for i, m in enumerate(o.material_slots) if m.material and any(k in m.material.name for k in ('_glass', '_flap', '_flame', '_bulb', '_wine_')) and not m.material.name.startswith('wine_bottles_01_glass') and 'ceiling_lamp' not in m.material.name and 'fluorescent' not in m.material.name and 'industrial' not in m.material.name]
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT'); bpy.ops.object.mode_set(mode='OBJECT')
        for p in o.data.polygons: p.select = p.material_index in clear
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.delete(type='FACE'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
        paper = None
        if any(m.material and any(k in m.material.name for k in LABELS) for m in o.material_slots):
            stuck = [i for i, m in enumerate(o.material_slots) if m.material and any(k in m.material.name for k in LABELS)]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT'); bpy.ops.object.mode_set(mode='OBJECT')
            for p in o.data.polygons: p.select = p.material_index in stuck
            bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='SELECTED'); bpy.ops.object.mode_set(mode='OBJECT'); paper = next(q for q in bpy.context.selected_objects if q is not o); bpy.ops.object.select_all(action='DESELECT'); paper.select_set(True); bpy.context.view_layer.objects.active = paper
            m = paper.modifiers.new('fewer', 'DECIMATE'); m.ratio = min(1, 110 / len(paper.data.polygons)); bpy.ops.object.modifier_apply(modifier='fewer'); off = {}
            for p in paper.data.polygons:
                far = next(v for k, v in LABELS.items() if k in paper.material_slots[p.material_index].material.name)
                for v in p.vertices: off[v] = far
            push = [(v.co + v.normal * off.get(v.index, 0)) for v in paper.data.vertices]
            for v, c in zip(paper.data.vertices, push): v.co = c
            bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; tris -= 110
        have = len(o.data.polygons)
        if have > tris: m = o.modifiers.new('fewer', 'DECIMATE'); m.ratio = tris / have; m.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='fewer')
        if len(o.data.polygons) > tris * 1.5:  # many flat bits side by side: join those first
            m = o.modifiers.new('flat', 'DECIMATE'); m.decimate_type = 'DISSOLVE'; m.angle_limit = 0.2; bpy.ops.object.modifier_apply(modifier='flat'); m = o.modifiers.new('tri', 'TRIANGULATE'); bpy.ops.object.modifier_apply(modifier='tri')
            if len(o.data.polygons) > tris: m = o.modifiers.new('fewer', 'DECIMATE'); m.ratio = tris / len(o.data.polygons); bpy.ops.object.modifier_apply(modifier='fewer')
        if paper: paper.select_set(True); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.join()
        d = o.data
        if not d.uv_layers: d.uv_layers.new(name='none')
        if d.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
        bpy.ops.object.shade_smooth(); d.set_sharp_from_angle(angle=0.75); d.calc_loop_triangles()
        co = np.array([v.co[:] for v in d.vertices]); co = np.stack([co[:, 0], co[:, 2], -co[:, 1]], 1)  # y up again
        uv = np.array([u.uv[:] for u in d.uv_layers[0].data]); no = np.array([n.vector[:] for n in d.corner_normals]); no = np.stack([no[:, 0], no[:, 2], -no[:, 1]], 1)
        for _ in range(turn): co = np.stack([co[:, 2], co[:, 1], -co[:, 0]], 1); no = np.stack([no[:, 2], no[:, 1], -no[:, 0]], 1)
        if (co.max(0) - co.min(0)).max() > 8: co *= 0.1  # one of them comes ten times too big
        co *= SIZE.get(name, 1)
        lo, hi = co.min(0), co.max(0); at = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]
        if put == HANG: at[1] = hi[1]
        if put == FLAT: at[1] = (lo[1] + hi[1]) / 2; at[2] = lo[2]
        co -= np.array(at)
        tri = [(t.loops[:], t.vertices[:], t.material_index) for t in d.loop_triangles]
        L = np.array([a for a, _, _ in tri]).reshape(-1); V = np.array([b for _, b, _ in tri]).reshape(-1); M = np.repeat(np.array([c for _, _, c in tri]), 3)
        np.savez(f'{work}/{name}.npz', pos=co[V], nor=no[L], uv=uv[L], mat=M, names=np.array([s.material.name.split('.')[0] if s.material else '' for s in o.material_slots]))
        print('MADE', name, len(tri), [round(float(v), 2) for v in (hi - lo)], flush=True)


def shade(work, only=None):
    """How much of the sky every corner sees (0 to 1), past the thing itself and the ground or wall it stands at: hollows and undersides are dark, though the game's sky light goes through everything."""
    import numpy as np
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    k = np.arange(72) + .5; up, a = np.sqrt(1 - k / 72), k * 2.39996; fan = np.stack([np.sqrt(1 - up ** 2) * np.cos(a), np.sqrt(1 - up ** 2) * np.sin(a), up], 1); FAR = .7
    for f in sorted(os.listdir(work)):
        name = f[:-4]
        if not f.endswith('.npz') or only and name not in only: continue
        z = dict(np.load(f'{work}/{f}')); pos, nor = z['pos'].astype(float), z['nor'].astype(float); put = THINGS[name][3] if name in THINGS else STAND; tree = BVHTree.FromPolygons([Vector(p) for p in pos], np.arange(len(pos)).reshape(-1, 3).tolist())
        rows, back = np.unique(np.concatenate([pos.round(5), nor.round(2)], 1), axis=0, return_inverse=True); out = np.ones(len(rows))
        for i, (px, py, pz, nx, ny, nz) in enumerate(rows):
            n = np.array([nx, ny, nz]); n /= np.linalg.norm(n) + 1e-9; t = np.cross(n, [0, 1, 0] if abs(n[1]) < .9 else [1, 0, 0]); t /= np.linalg.norm(t); d = fan @ np.stack([t, np.cross(n, t), n]); at = Vector((px, py, pz) + n * .0035); lost = 0
            for v in d:
                far = tree.ray_cast(at, Vector(v), FAR)[3]; m = FAR if far is None else far
                if put == STAND and v[1] < -1e-3: m = min(m, max(py, 0) / -v[1] + .004)
                if put == FLAT and v[2] < -1e-3: m = min(m, max(pz, 0) / -v[2] + .004)
                lost += (1 - m / FAR) ** .7
            out[i] = 1 - lost / len(d)
        z['ao'] = out[back.reshape(-1)]; np.savez(f'{work}/{f}', **z); print('SHADED', name, len(rows), round(float(out.mean()), 2), flush=True)


def pictures(path):
    """The pictures of each material: color, relief (OpenGL), and shade, roughness and metal in one."""
    import io
    from PIL import Image
    if path.endswith('.glb'):
        b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); body = b[20 + n + 8:]
        def image(i): v = j['bufferViews'][j['images'][i]['bufferView']]; o = v.get('byteOffset', 0); return Image.open(io.BytesIO(body[o:o + v['byteLength']]))
    else:
        j = json.load(open(path)); root = os.path.dirname(path)
        def image(i): return Image.open(f"{root}/{j['images'][i]['uri']}")
    out = {}
    for m in j.get('materials', []):
        p = m.get('pbrMetallicRoughness', {}); of = lambda t: t['source'] if 'source' in t else next(iter(t['extensions'].values()))['source']; tex = lambda t: image(of(j['textures'][t['index']])) if t else None
        out[m['name'].split('.')[0]] = dict(color=tex(p.get('baseColorTexture')), factor=p.get('baseColorFactor', [1, 1, 1, 1])[:3], relief=tex(m.get('normalTexture')), arm=tex(p.get('metallicRoughnessTexture')), ao=tex(m.get('occlusionTexture')) is not None, rough=p.get('roughnessFactor', 1), metal=p.get('metallicFactor', 1))
    return out


def pack(models, own, work, photos, listed):
    import numpy as np
    from PIL import Image
    from made import MADE
    PX = 1024; made = {}; tiles = []  # (share, key)
    def key_of(name, label):  # which picture: a thing's own scan, another one ('scan|material'), or one made by script
        return tuple(label.split('|')) if '|' in label else (THINGS[name][0], label) if name in THINGS else ('made', label)
    for name in [*THINGS, *MADE]:
        z = np.load(f'{work}/{name}.npz'); made[name] = z; share = THINGS[name][2] if name in THINGS else .5
        for i in sorted(set(z['mat'].tolist())):
            key = key_of(name, str(z['names'][i])); uv, pos = z['uv'][z['mat'] == i].reshape(-1, 3, 2), z['pos'][z['mat'] == i].reshape(-1, 3, 3); solid = lambda v: v if v.shape[2] == 3 else np.concatenate([v, 0 * v[..., :1]], 2); wide = lambda v: np.linalg.norm(np.cross(solid(v)[:, 1] - solid(v)[:, 0], solid(v)[:, 2] - solid(v)[:, 0]), axis=1).sum() / 2
            if key[0] == 'made': s = Image.open(f'{work}/pictures/{key[1]}_color.png').size[0] / PX
            else:
                size, fine = wide(pos), 512 * (wide(uv) / max(wide(pos), 1e-6)) ** .5; s = 1 if size > .1 and (uv.min() < -.02 or uv.max() > 1.02) else share  # a picture that repeats needs a sheet to itself
                # no bigger than it has to be: this many dots to a metre on the smallest setting are enough
                enough = 330 if name.startswith(('tin_', 'bleach', 'cleaner', 'spray', 'can_')) else 150 if size < 1 else 130 if size < 3 else 100
                while s > .125 and (s < 1 or uv.max() <= 1.02 and uv.min() >= -.02) and fine * s / 2 >= enough: s /= 2
            if key not in [k for _, k in tiles]: tiles.append((s, key))
            else: tiles[:] = [(max(t, s), k) if k == key else (t, k) for t, k in tiles]
    # biggest first, each sheet filled in quarters of quarters
    tiles.sort(key=lambda t: (-t[0], t[1])); where = {}; sheets = []; spots = {1: [], .5: [], .25: [], .125: []}
    def take(s):
        if spots[s]: return spots[s].pop(0)
        if s == 1: sheets.append(0); return (len(sheets) - 1, 0.0, 0.0)
        n, x, y = take(s * 2); spots[s] += [(n, x + s, y), (n, x, y + s), (n, x + s, y + s)]; return (n, x, y)
    for s, key in tiles: where[key] = (*take(s), s)
    color = np.zeros((len(sheets), PX, PX, 3), np.float32) + .3; relief = np.zeros((len(sheets), PX, PX, 3), np.float32) + np.array([.5, .5, .8], np.float32); got = {}
    for key, (n, x, y, s) in where.items():
        if key[0] == 'made':  # drawn for this place, with their own room at the edges
            px, X, Y = int(PX * s), int(x * PX), int(y * PX); color[n, Y:Y + px, X:X + px], relief[n, Y:Y + px, X:X + px] = (np.asarray(Image.open(f'{work}/pictures/{key[1]}_{k}.png').convert('RGB'), np.float32) / 255 for k in ('color', 'relief')); continue
        path = source(models, own, key[0]); got.setdefault(path, None); got[path] = got[path] or pictures(path); m = got[path].get(key[1]) or next(iter(got[path].values())); px = int(PX * s); X, Y = int(x * PX), int(y * PX)
        lin = lambda im: np.asarray(im.convert('RGB').resize((px, px), Image.LANCZOS), np.float32) / 255
        if m['color'] and key[1] in BLANK:  # a name that looks too much like a real one
            im = m['color'] = m['color'].convert('RGB'); (l, t, r, b), (sx, sy) = (tuple(int(v * im.size[0]) for v in BLANK[key[1]][0]), BLANK[key[1]][1]); im.paste(im.getpixel((int(sx * im.size[0]), int(sy * im.size[1]))), (l, t, r, b))
        if m['color'] and key[1] in BEHIND:  # a label is black where it should be see-through: the glass behind it
            from PIL import ImageDraw
            m['color'] = m['color'].convert('RGB'); [ImageDraw.floodfill(m['color'], (x0, y0), tuple(int(v * 255) for v in BEHIND[key[1]]), thresh=70) for x0 in (0, m['color'].size[0] - 1) for y0 in (0, m['color'].size[1] - 1)]
        c = lin(m['color']) if m['color'] else np.zeros((px, px, 3), np.float32) + np.array(m['factor'], np.float32) ** (1 / 2.2)
        a = lin(m['arm']) if m['arm'] else np.stack([np.ones((px, px)), np.full((px, px), m['rough']), np.full((px, px), 0)], 2).astype(np.float32)
        r = lin(m['relief']) if m['relief'] else np.zeros((px, px, 3), np.float32) + np.array([.5, .5, 1], np.float32)
        c = c * np.array(DARKER.get(key[1], (1, 1, 1)), np.float32)
        if m['ao']: c = c * (0.45 + 0.55 * a[..., :1])
        c = c * (1 - 0.18 * a[..., 2:3])  # bare metal is drawn as a dull gray thing: a little darker looks right
        rough = np.clip(a[..., 1] * .86 + .08, .16, 1); color[n, Y:Y + px, X:X + px] = c; relief[n, Y:Y + px, X:X + px] = np.stack([r[..., 0], r[..., 1], rough], 2)
    for old in os.listdir(photos):
        if old.startswith('props'): os.remove(f'{photos}/{old}')
    for n in range(len(sheets)):
        Image.fromarray((np.clip(color[n], 0, 1) * 255 + .5).astype(np.uint8)).save(f'{photos}/props{n + 1}.webp', quality=84, method=6); Image.fromarray((np.clip(relief[n], 0, 1) * 255 + .5).astype(np.uint8)).resize((512, 512), Image.LANCZOS).save(f'{photos}/props{n + 1}.jpg', quality=84, subsampling=0)  # all of its colors: they are slopes
    # the shapes: places in 16 bits over the thing's own box, 16 bits for its place on the sheet, 8 bits each for the way a corner looks, its sheet and its shade
    out = bytearray(); things = {}
    for name, z in made.items():
        pos, nor, uv, mat = z['pos'].astype(np.float64), z['nor'], z['uv'].astype(np.float64), z['mat']; lo, hi = pos.min(0), pos.max(0); u = np.zeros_like(uv); sheet = np.zeros(len(pos), np.int64); ao = np.clip(z['ao'], 0, 1); ao = .22 + .78 * ao if name in MADE else .45 + .55 * ao; dark = np.round(ao * 63) * 4 + 3  # a scan has some of it in its pictures
        for i in set(mat.tolist()):
            key = key_of(name, str(z['names'][i])); n, x, y, s = where[key]; on = mat == i; e = 0 if s == 1 or key[0] == 'made' else 1.5 / PX; w = uv[on] if s == 1 else np.clip(uv[on], 0, 1)  # Blender's v runs up, like ours
            u[on] = np.stack([x + e + w[:, 0] * (s - 2 * e), 1 - (y + s) + e + w[:, 1] * (s - 2 * e)], 1); sheet[on] = n
        q = np.round((pos - lo) / np.maximum(hi - lo, 1e-9) * 65535).astype(np.uint16); nq = np.round(np.clip(nor, -1, 1) * 127).astype(np.int8); uq = np.round((u + 1) / 3 * 65535).astype(np.uint16)  # from -1 to 2
        rows = np.concatenate([q.astype(np.int64), nq.astype(np.int64), uq.astype(np.int64), sheet[:, None], dark.astype(np.int64)[:, None]], 1); one, back = np.unique(rows, axis=0, return_inverse=True); back = back.reshape(-1)
        # in the order the triangles use them
        order = np.full(len(one), -1); new = []
        for b in back:
            if order[b] < 0: order[b] = len(new); new.append(b)
        one = one[new]; idx = order[back].astype(np.uint16); at = len(out)
        out += one[:, :3].astype(np.uint16).tobytes() + one[:, 6:8].astype(np.uint16).tobytes() + idx.tobytes() + one[:, 3:6].astype(np.int8).tobytes() + one[:, 8].astype(np.uint8).tobytes() + one[:, 9].astype(np.uint8).tobytes(); out += b'\0' * (-len(out) % 4)
        things[name] = [at, len(one), len(idx), *[round(float(v), 4) for v in (*lo, *hi)]]
    open(f'{own}/things.bin', 'wb').write(out); json.dump({'sheets': len(sheets), 'things': things}, open(listed, 'w', newline='\n'), separators=(',', ':'))
    print(len(things), 'things on', len(sheets), 'sheets,', len(out) // 1024, 'KB of shapes,', sum(v[2] for v in things.values()) // 3, 'triangles')


a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
if a[0] == 'shapes': shapes(*a[1:4], set(a[4].split(',')) if len(a) > 4 else None)
elif a[0] == 'shade': shade(a[1], set(a[2].split(',')) if len(a) > 2 else None)
else: pack(*a[1:6])
