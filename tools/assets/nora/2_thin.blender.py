# Welds the seams of the big head and thins it to a middle copy for measuring and shaping.
import bpy, bmesh, sys, time, numpy as np
out,src=sys.argv[sys.argv.index('--')+1:][:2]; t=time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src); say=lambda *a: print('T',round(time.time()-t),*a,flush=True)
o=[x for x in bpy.context.scene.objects if x.type=='MESH'][0]; bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); me=o.data
me.materials.clear()
while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
for a in list(me.attributes):
    if a.name not in ('position','.edge_verts','.corner_vert','.corner_edge','sharp_face','sharp_edge') and not a.is_internal and not a.is_required:
        try: me.attributes.remove(a)
        except Exception as e: pass
m=o.modifiers.new('w','WELD'); m.merge_threshold=2e-5; bpy.ops.object.modifier_apply(modifier='w'); say('welded',len(me.vertices),len(me.polygons))
for n,want in (('mid',420000),):
    m=o.modifiers.new('d','DECIMATE'); m.ratio=want/len(o.data.polygons); m.use_collapse_triangulate=True; bpy.ops.object.modifier_apply(modifier='d'); say(n,len(o.data.vertices),len(o.data.polygons))
    me=o.data; me.calc_loop_triangles(); P=np.empty(len(me.vertices)*3,'f4'); me.vertices.foreach_get('co',P); I=np.empty(len(me.loop_triangles)*3,'i4'); me.loop_triangles.foreach_get('vertices',I)
    np.savez(f'{out}/{n}.npz',P=P.reshape(-1,3),I=I.reshape(-1,3)); say('saved')
