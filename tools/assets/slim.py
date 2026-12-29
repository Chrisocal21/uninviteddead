"""Cuts a very heavy Meshy model down for the game: fewer triangles, smaller pictures.
Run: blender -b --factory-startup -P slim.py -- <in.glb> <out.glb> <triangles> <longest side in metres, 0 to keep> [picture px]"""
import sys
import bpy
source, to, tris, size, *px = sys.argv[sys.argv.index('--') + 1:]
tris, size, px = int(tris), float(size), int(px[0]) if px else 1024
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
for o in list(bpy.data.objects):
    if o.type != 'MESH': bpy.data.objects.remove(o); continue
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
bpy.ops.object.select_all(action='DESELECT')
for o in meshes: o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
if len(meshes) > 1: bpy.ops.object.join()
o = bpy.context.view_layer.objects.active
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.object.mode_set(mode='OBJECT') # one skin, or the seams tear open
o.data.calc_loop_triangles(); have = len(o.data.loop_triangles)
if have > tris:
    m = o.modifiers.new('fewer', 'DECIMATE'); m.ratio = tris / have; bpy.ops.object.modifier_apply(modifier='fewer')
if size: k = size / max(o.dimensions); o.scale = [v * k for v in o.scale]
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.object.shade_smooth()
for im in bpy.data.images:
    if im.size[0] > px: im.scale(px, px)
o.data.calc_loop_triangles(); print('SLIM', to, have, '->', len(o.data.loop_triangles))
bpy.ops.export_scene.gltf(filepath=to, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=85, export_animations=False)
