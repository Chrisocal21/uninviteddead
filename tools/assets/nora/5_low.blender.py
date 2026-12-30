# Thins the cut head, with the most detail where the weights say. Arguments: work folder, how many triangles.
import bpy, sys, math, time, numpy as np
from mathutils import Vector
D,want=sys.argv[sys.argv.index('--')+1:][:2]; want=int(want); t=time.time(); d=np.load(D+'/cut.npz'); P,I,w,sk=d['P'],d['I'],d['w'],d['skin']
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
me=bpy.data.meshes.new('m'); me.vertices.add(len(P)); me.vertices.foreach_set('co',np.stack([P[:,0],-P[:,2],P[:,1]],1).astype('f4').ravel()); me.loops.add(len(I)*3); me.loops.foreach_set('vertex_index',I.ravel().astype('i4')); me.polygons.add(len(I)); me.polygons.foreach_set('loop_start',np.arange(0,len(I)*3,3,dtype='i4')); me.polygons.foreach_set('material_index',(~sk).astype('i4')); me.update(calc_edges=True); me.validate(); me.materials.append(bpy.data.materials.new('skin')); me.materials.append(bpy.data.materials.new('hair')); me.materials[0].diffuse_color=(.85,.6,.48,1); me.materials[1].diffuse_color=(.25,.17,.13,1)
o=bpy.data.objects.new('m',me); sc.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True)
g=o.vertex_groups.new(name='w')
for v in np.unique(np.round(w,2)): g.add(np.flatnonzero(np.round(w,2)==v).tolist(),float(v),'REPLACE')
for n in (60000,want):
    m=o.modifiers.new('d','DECIMATE'); m.ratio=n/len(o.data.polygons); m.use_collapse_triangulate=True; m.vertex_group='w'; m.vertex_group_factor=2.0; bpy.ops.object.modifier_apply(modifier='d'); print('T',round(time.time()-t),len(o.data.vertices),len(o.data.polygons))
me=o.data; me.shade_smooth(); me.calc_loop_triangles(); Q=np.empty(len(me.vertices)*3,'f4'); me.vertices.foreach_get('co',Q); Q=Q.reshape(-1,3); T=np.empty(len(me.loop_triangles)*3,'i4'); me.loop_triangles.foreach_get('vertices',T); T=T.reshape(-1,3); mi=np.empty(len(me.polygons),'i4'); me.polygons.foreach_get('material_index',mi); tp=np.empty(len(me.loop_triangles),'i4'); me.loop_triangles.foreach_get('polygon_index',tp); np.savez(D+'/low.npz',P=np.stack([Q[:,0],Q[:,2],-Q[:,1]],1),I=T,skin=mi[tp]==0)
