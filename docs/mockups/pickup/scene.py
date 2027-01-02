import bpy,math,random,sys,time,os,numpy as np
import body,mats
from mathutils import Vector
A='/home/claude/ud/camper/a/'
def start():
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=7; c.transparent_max_bounces=8; c.diffuse_bounces=3; c.glossy_bounces=4; c.transmission_bounces=6; c.caustics_reflective=c.caustics_refractive=False; c.sample_clamp_indirect=6; s.render.threads_mode='AUTO'; s.render.use_persistent_data=True
    s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'; return s
def sky(elev=27,turn=128,strength=.16):
    w=bpy.data.worlds.new('sky'); bpy.context.scene.world=w; w.use_nodes=True; t=w.node_tree; k=t.nodes.new('ShaderNodeTexSky'); print([e.identifier for e in k.bl_rna.properties['sky_type'].enum_items]); k.sky_type='MULTIPLE_SCATTERING'; k.sun_elevation=math.radians(elev); k.sun_rotation=math.radians(turn); k.sun_size=math.radians(1.6); k.sun_intensity=.55; k.aerosol_density=2.2; b=t.nodes['Background'] if 'Background' in t.nodes else t.nodes.new('ShaderNodeBackground'); b.inputs[1].default_value=strength; t.links.new(k.outputs[0],b.inputs[0]); o=[n for n in t.nodes if n.type=='OUTPUT_WORLD']; o=o[0] if o else t.nodes.new('ShaderNodeOutputWorld'); t.links.new(b.outputs[0],o.inputs[0])
def ground(seed=3,grass=5200):
    c=bpy.data.collections.new('ground'); bpy.context.scene.collection.children.link(c); rng=np.random.default_rng(seed); random.seed(seed)
    def H(x,y):
        t=np.exp(-((np.abs(y)-.74)/.20)**2); return -.030*t+.022*np.sin(x*.9+1)*np.sin(y*.8)*np.clip((np.abs(y)-1.3)/2,0,1)+.010*np.sin(x*3.1+y*2.3)*np.sin(y*3.7-x)*np.clip((np.abs(y)-1)/1,0,1)
    n=260; g=np.sign(np.linspace(-1,1,n))*np.abs(np.linspace(-1,1,n))**2.2*60; X,Y=np.meshgrid(g,g,indexing='ij'); Z=H(X,Y)*(np.hypot(X,Y)<25); V=np.stack([X,Y,Z],-1).reshape(-1,3); me=bpy.data.meshes.new('ground'); me.from_pydata(V.tolist(),[],body.gridf(n,n)); o=bpy.data.objects.new('ground',me); c.objects.link(o); me.shade_smooth()
    s=mats.N('soil'); q=s.n('ShaderNodeSeparateXYZ'); s.put(q.inputs[0],s.g.outputs['Position']); ay=s.math('ABSOLUTE',q.outputs[1]); tr=s.ramp(s.math('ADD',s.math('ABSOLUTE',s.math('SUBTRACT',ay,.74)),s.math('MULTIPLY',s.noise(3,6,.7),.55)),.64,.34); a,b,f=s.noise(.5,6,.6),s.noise(6,8,.7),s.noise(60,6,.75); c1=s.mix(s.ramp(s.math('ADD',s.math('MULTIPLY',a,.5),s.math('MULTIPLY',b,.5)),.36,.64),(.078,.066,.032,1),(.066,.080,.026,1)); c1=s.mix(tr,c1,s.mix(s.ramp(b,.35,.7),(.118,.086,.056,1),(.185,.145,.102,1))); c1=s.mix(s.ramp(f,.45,.75,0,.5),c1,(.5,.45,.4,1),'MULTIPLY'); vo=s.n('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value=34; s.put(vo.inputs['Vector'],s.o); n1=s.bump(s.noise(5,8,.7),.7,.05); n1=s.bump(f,.9,.012,n1); n1=s.bump(s.ramp(vo.outputs[0],.0,.35,1,0),.35,.010,n1); me.materials.append(s.bsdf(c1,.95,0,n1,spec=.25))
    # grass in tufts, dry and green, thin in the tracks
    gm=[]
    for nm,c0,c1 in(('dry',(.26,.215,.085,1),(.15,.125,.055,1)),('green',(.075,.115,.022,1),(.13,.145,.04,1))):
        s=mats.N('grass '+nm); oi=s.n('ShaderNodeObjectInfo').outputs['Random']; gm.append(s.bsdf(s.mix(oi,c0,c1),.65,0,None,spec=.3,trans=0))
    T=[]
    for k in range(10):
        V=[];F=[]; hi=rng.uniform(.07,.17) if k<7 else rng.uniform(.20,.34)
        for _ in range(46 if k<7 else 34):
            a=rng.uniform(0,6.28); r=rng.uniform(0,.075); x,y=r*math.cos(a),r*math.sin(a); h=hi*rng.uniform(.5,1.1); l=h*rng.uniform(.15,.75); b=rng.uniform(0,6.28); wd=rng.uniform(.0012,.0026); px,py=-math.sin(b)*wd,math.cos(b)*wd; i=len(V)
            for t in(0,.4,.75): V+=[(x+math.cos(b)*l*t*t+px*(1-t*.6),y+math.sin(b)*l*t*t+py*(1-t*.6),h*t*(1-.15*t)),(x+math.cos(b)*l*t*t-px*(1-t*.6),y+math.sin(b)*l*t*t-py*(1-t*.6),h*t*(1-.15*t))]
            V.append((x+math.cos(b)*l,y+math.sin(b)*l,h*.86)); F+=[(i,i+1,i+3,i+2),(i+2,i+3,i+5,i+4),(i+4,i+5,i+6)]
        me=bpy.data.meshes.new(f'tuft{k}'); me.from_pydata(V,[],F); me.materials.append(gm[0 if k%5 in(0,2) else 1]); T.append(me)
    k=0
    while k<grass:
        r=15*rng.random()**.66; a=rng.uniform(0,6.28); x,y=r*math.cos(a)*1.2,r*math.sin(a); t=math.exp(-((abs(y)-.74)/.26)**2)
        if rng.random()<t*.985: continue
        under=abs(y)<.8 and -2.7<x<2.3; o=bpy.data.objects.new('t',T[int(rng.integers(0,7 if (abs(y)<1.4 or rng.random()<.8) else 10))]); o.location=(x,y,float(H(x,y))-.004); z=rng.uniform(.7,1.35)*(.6 if abs(y)<.6 else 1); o.scale=(z,z,z); o.rotation_euler=(0,0,rng.uniform(0,6.28)); c.objects.link(o); k+=1
    ms=mats.plain('stone',(.16,.15,.135,1),.9,0,.6,b=.5,bs=40,mud=False); P=[]
    for k in range(4):
        import bmesh; bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1); [setattr(v,'co',v.co*(1+.28*math.sin(v.co.x*3+k)*math.cos(v.co.y*4+k*2))) for v in bm.verts]; me=bpy.data.meshes.new('pebble'); bm.to_mesh(me); bm.free(); me.materials.append(ms); me.shade_smooth(); P.append(me)
    for _ in range(1500): x,y=rng.uniform(-7,7),rng.choice([-.74,.74])+rng.normal(0,.30); o=bpy.data.objects.new('p',P[int(rng.integers(0,4))]); z=rng.gamma(2,.0042); o.scale=(z,z*rng.uniform(.6,1),z*.6); o.location=(x,y,float(H(x,y))+z*.1); o.rotation_euler=(rng.uniform(0,.5),0,rng.uniform(0,6)); c.objects.link(o)
def trees(seed=5):
    c=bpy.data.collections.new('trees'); bpy.context.scene.collection.children.link(c); random.seed(seed)
    def load(f):
        b=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=A+f); new=[o for o in bpy.data.objects if o not in b]; ms=[o for o in new if o.type=='MESH']; r=[(o.data,o.matrix_world.copy()) for o in ms]; [bpy.data.objects.remove(o) for o in new]; return r
    pine,shrub=load('pine.glb'),load('shrub.glb')
    for me in {m for m,_ in pine+shrub}:
        for m in me.materials:
            b=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
            if b: b.inputs['Roughness'].default_value=.85; b.inputs['Specular IOR Level'].default_value=.2
            l=next((l for l in m.node_tree.links if b and l.to_socket==b.inputs['Base Color']),None)
            if l: h=m.node_tree.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value=.72; h.inputs['Value'].default_value=.62; f=l.from_socket; m.node_tree.links.new(f,h.inputs['Color']); m.node_tree.links.new(h.outputs[0],b.inputs['Base Color'])
    from mathutils import Matrix
    def put(src,x,y,k): R=Matrix.Translation((x,y,-.05))@Matrix.Rotation(random.uniform(0,6.28),4,'Z')@Matrix.Scale(k,4); [(lambda o:(c.objects.link(o),setattr(o,'matrix_world',R@m)))(bpy.data.objects.new('tree',d)) for d,m in src]
    n=0
    while n<30:
        a=random.uniform(0,6.28); r=random.uniform(17,48); x,y=r*math.cos(a),r*math.sin(a)
        if abs(y)<8 or (y<-6 and x>-4 and r<30): continue    # the sun comes from there
        put(pine,x,y,random.uniform(1.1,1.8)); n+=1
    n=0
    while n<30:
        a=random.uniform(0,6.28); r=random.uniform(8.5,22); x,y=r*math.cos(a),r*math.sin(a)
        if abs(y)<3.6: continue
        put(shrub,x,y,random.uniform(.5,1.25)); n+=1
def sun(turn,elev=27):
    k=next(n for n in bpy.context.scene.world.node_tree.nodes if n.type=='TEX_SKY'); k.sun_rotation=math.radians(turn); k.sun_elevation=math.radians(elev)
def hills(seed=9,count=2600):
    """The valley side: real slopes with trees standing on them, and two more ridges fading behind."""
    c=bpy.data.collections.new('hills'); bpy.context.scene.collection.children.link(c); rng=np.random.default_rng(seed)
    wave=[(rng.uniform(.3,1)/(j**.7),rng.uniform(0,6.28),j) for j in range(2,11)]; B=lambda a: .5+.5*sum(w*np.sin(a*j+p) for w,p,j in wave)/2.2
    def Z(r,a): return np.clip((r-44)/70,0,1)**1.15*(13+20*np.clip(B(a),0,1))
    nr,na=24,200; R=np.linspace(40,120,nr); Aa=np.linspace(0,2*math.pi,na,endpoint=False); V=[(r*math.cos(a),r*math.sin(a),float(Z(r,a))-.25) for a in Aa for r in R]; me=bpy.data.meshes.new('slope'); me.from_pydata(V,[],body.gridf(na,nr,close=True,flip=True)); s=mats.N('slope'); me.materials.append(s.bsdf(s.mix(s.noise(.4,5,.6),(.035,.040,.018,1),(.075,.070,.035,1)),1,0,None,spec=0)); o=bpy.data.objects.new('slope',me); c.objects.link(o)
    s=mats.N('conifer'); oi=s.n('ShaderNodeObjectInfo').outputs['Random']; d=s.n('ShaderNodeCameraData').outputs['View Distance']; col=s.mix(oi,(.016,.030,.013,1),(.045,.060,.022,1)); mm=s.bsdf(s.mix(s.ramp(d,45,190,0,.55),col,(.27,.33,.35,1)),.95,0,None,spec=.05); T=[]
    for k in range(5):
        V=[];F=[]; n=20
        for l in range(n):
            t=l/(n-1); z=.13+.84*t; r=.17*(1-t)**.85+.006; m=17
            for q in range(m):
                a=6.283*(q+rng.uniform(-.3,.3))/m+l; rr=r*rng.uniform(.55,1.15); w=.17; i=len(V); V+=[(0,0,z+.035),(rr*math.cos(a-w),rr*math.sin(a-w),z-rr*.34),(rr*1.12*math.cos(a),rr*1.12*math.sin(a),z-rr*.50),(rr*math.cos(a+w),rr*math.sin(a+w),z-rr*.34)]; F+=[(i,i+1,i+2),(i,i+2,i+3)]
        i=len(V); V+=[(.012*math.cos(x),.012*math.sin(x),0) for x in(0,2,4)]+[(0,0,.9)]; F+=[(i,i+1,i+3),(i+1,i+2,i+3),(i+2,i,i+3)]; me=bpy.data.meshes.new('conifer'); me.from_pydata(V,[],F); me.materials.append(mm); T.append(me)
    for _ in range(count):
        a=rng.uniform(0,6.283); r=46+72*rng.random()**.8; h=rng.uniform(7,17)*(1+.2*math.sin(a*9)); o=bpy.data.objects.new('c',T[int(rng.integers(0,5))]); o.location=(r*math.cos(a),r*math.sin(a),float(Z(r,a))-.4); w=h*rng.uniform(.85,1.25); o.scale=(w,w,h); o.rotation_euler=(rng.normal(0,.02),rng.normal(0,.02),rng.uniform(0,6)); c.objects.link(o)
    for k,(r,h,colr) in enumerate(((230,62,(.20,.265,.285,1)),(420,150,(.36,.43,.47,1)))):
        n=900; a=np.linspace(0,2*math.pi,n,endpoint=False); base=sum(rng.uniform(.3,1)/(j**.8)*np.sin(a*j+rng.uniform(0,6.28)) for j in range(2,26)); base=(base-base.min())/(base.max()-base.min()); top=h*(.35+.75*base)+rng.random(n)*(2.2 if k==0 else 1.2); V=[(r*math.cos(x),r*math.sin(x),t*z-2) for t in(0,1) for x,z in zip(a,top)]; F=[(i,(i+1)%n,n+(i+1)%n,n+i)[::-1] for i in range(n)]; me=bpy.data.meshes.new('ridge'); me.from_pydata(V,[],F); s=mats.N(f'ridge {k}'); e=s.n('ShaderNodeEmission'); s.put(e.inputs[0],colr); e.inputs[1].default_value=.75; s.t.links.new(e.outputs[0],s.out.inputs[0]); me.materials.append(s.m); o=bpy.data.objects.new('ridge',me); c.objects.link(o)
def studio():
    s=bpy.context.scene; s.render.film_transparent=False
    t=s.world.node_tree; o=next(n for n in t.nodes if n.type=='OUTPUT_WORLD'); b=next(n for n in t.nodes if n.type=='BACKGROUND'); f=t.nodes.new('ShaderNodeBackground'); f.inputs[0].default_value=(.235,.262,.275,1); lp=t.nodes.new('ShaderNodeLightPath'); m=t.nodes.new('ShaderNodeMixShader'); t.links.new(lp.outputs['Is Camera Ray'],m.inputs[0]); t.links.new(b.outputs[0],m.inputs[1]); t.links.new(f.outputs[0],m.inputs[2]); t.links.new(m.outputs[0],o.inputs[0]); c=bpy.data.collections.new('floor'); s.collection.children.link(c); me=bpy.data.meshes.new('floor'); me.from_pydata([(-30,-30,-.004),(30,-30,-.004),(30,30,-.004),(-30,30,-.004)],[],[(0,1,2,3)]); k=mats.N('floor mat'); me.materials.append(k.bsdf((.20,.205,.21,1),.9,0,None,spec=.1)); o=bpy.data.objects.new('floor',me); c.objects.link(o); o.is_shadow_catcher=True
def plain(name,color=(118,126,130)):
    from PIL import Image
    a=Image.open(name+'.png').convert('RGBA'); w,h=a.size; bg=Image.new('RGBA',(w,h),color+(255,)); bg.alpha_composite(a); bg.convert('RGB').save(name+'.jpg',quality=93)
def shot(name,eye,at,lens=50,res=(1600,900),spp=96,f=None,focus=None,expo=0):
    s=bpy.context.scene; c=bpy.data.cameras.get('cam') or bpy.data.cameras.new('cam'); o=bpy.data.objects.get('cam') or bpy.data.objects.new('cam',c)
    if o.name not in s.collection.objects: s.collection.objects.link(o)
    s.camera=o; o.location=eye; c.sensor_width=36; o.rotation_euler=(Vector(at)-Vector(eye)).to_track_quat('-Z','Y').to_euler(); c.lens=lens; c.clip_start=.02; c.dof.use_dof=bool(f)
    if f: c.dof.aperture_fstop=f; c.dof.focus_distance=focus or (Vector(at)-Vector(eye)).length
    s.render.resolution_x,s.render.resolution_y=res; s.cycles.samples=spp; s.view_settings.exposure=expo; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGB'; s.render.filepath=name; t=time.time(); bpy.ops.render.render(write_still=True); print(name,round(time.time()-t),'s',flush=True)
