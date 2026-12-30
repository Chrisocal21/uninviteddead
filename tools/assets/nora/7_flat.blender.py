# Lays the skin of the thin head flat, each piece the way that stretches it least.
import bpy, bmesh, sys, numpy as np
D=sys.argv[sys.argv.index('--')+1]; d=np.load(D+'/low.npz'); s=np.load(D+'/seams.npz'); P,I,part=d['P'],d['I'],s['part']
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; me=bpy.data.meshes.new('m'); me.from_pydata(np.stack([P[:,0],-P[:,2],P[:,1]],1).tolist(),[],I.tolist()); o=bpy.data.objects.new('m',me); sc.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True)
key={tuple(e) for e in s['e'].tolist()}; assert len(me.polygons)==len(I)
for e in me.edges: e.use_seam=tuple(sorted(e.vertices)) in key
me.uv_layers.new(name='uv'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.object.mode_set(mode='OBJECT'); got=[]
def run(how,**k):
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.unwrap(method=how,fill_holes=False,**k); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT'); q=np.empty(len(me.loops)*2,'f4'); me.uv_layers[0].data.foreach_get('uv',q); return q.reshape(-1,3,2)
A=run('MINIMUM_STRETCH',no_flip=True,iterations=400); B=run('ANGLE_BASED'); C=run('CONFORMAL')
X=np.stack([P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]],1).astype(float); ar=np.linalg.norm(np.cross(X[:,0],X[:,1]),axis=1)/2
# islands, and for each the way that stretches it least
import collections
e=collections.defaultdict(list)
for f,t in enumerate(I.tolist()):
    for a_,b_ in ((0,1),(1,2),(2,0)): e[tuple(sorted((t[a_],t[b_])))].append(f)
isl=-np.ones(len(I),int); k=0; adj=collections.defaultdict(list)
for x,f in e.items():
    if len(f)==2 and x not in key: adj[f[0]].append(f[1]); adj[f[1]].append(f[0])
for f in range(len(I)):
    if isl[f]<0:
        st=[f]; isl[f]=k
        while st:
            g_=st.pop()
            for h in adj[g_]:
                if isl[h]<0: isl[h]=k; st.append(h)
        k+=1
def bad(U,m):
    a=U[m,1]-U[m,0]; b=U[m,2]-U[m,0]; s2=(a[:,0]*b[:,1]-a[:,1]*b[:,0])/2; s2=s2*np.sign(np.median(s2)); r=s2/ar[m]; r=r/np.average(r,weights=ar[m]); return float(np.average(np.abs(np.log(np.clip(r,.02,50))),weights=ar[m])),int((s2<=0).sum())
U=A.copy()
for i in range(k):
    m=isl==i; q=[bad(x,m) for x in (A,B,C)]; best=min(range(3),key=lambda j:q[j][0]+q[j][1]/max(1,m.sum())*3); U[m]=(A,B,C)[best][m]; w=U[m]; s2=np.abs((w[:,1,0]-w[:,0,0])*(w[:,2,1]-w[:,0,1])-(w[:,1,1]-w[:,0,1])*(w[:,2,0]-w[:,0,0])).sum()/2; U[m]*=np.sqrt(ar[m].sum()/s2)
    if m.sum()>30: print('T island',i,m.sum(),'part',np.bincount(part[m]).argmax(),[(round(x,2),y) for x,y in q],'took',best)
uv=U
for k_ in range(k):
    m=isl==k_; uv[m]=uv[m]*{0:1.35,1:.92,2:.8}[int(np.bincount(part[m]).argmax())]+[k_*6,0]
me.uv_layers[0].data.foreach_set('uv',uv.ravel()); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True,scale=True,margin=.006,shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT'); me.uv_layers[0].data.foreach_get('uv',uv.ravel()) if False else None
u=np.empty(len(me.loops)*2,'f4'); me.uv_layers[0].data.foreach_get('uv',u); u=u.reshape(-1,3,2); print('T uv',u.min((0,1)),u.max((0,1))); np.savez(D+'/uv.npz',uv=u)
