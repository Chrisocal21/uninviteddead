import bpy
def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in(0,2,4)]; return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(1,)
class N:
    """Short hand for shader nodes."""
    def __init__(s,name):
        s.m=bpy.data.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.t.nodes.clear(); s.out=s.t.nodes.new('ShaderNodeOutputMaterial'); s.g=s.n('ShaderNodeNewGeometry'); s.o=s.n('ShaderNodeTexCoord').outputs['Object']
    def n(s,t,**k):
        q=s.t.nodes.new(t)
        for a,b in k.items(): setattr(q,a,b)
        return q
    def put(s,sock,v):
        if hasattr(v,'is_output'): s.t.links.new(v,sock)
        else: sock.default_value=v
    def math(s,op,a,b=0,c=None,clamp=False):
        q=s.n('ShaderNodeMath',operation=op,use_clamp=clamp); s.put(q.inputs[0],a); s.put(q.inputs[1],b)
        if c is not None: s.put(q.inputs[2],c)
        return q.outputs[0]
    def noise(s,scale,detail=4,rough=.55,vec=None,dist=0,stretch=None):
        q=s.n('ShaderNodeTexNoise'); q.inputs['Scale'].default_value=scale; q.inputs['Detail'].default_value=detail; q.inputs['Roughness'].default_value=rough; q.inputs['Distortion'].default_value=dist; v=vec or s.o
        if stretch: m=s.n('ShaderNodeMapping'); m.inputs['Scale'].default_value=stretch; s.put(m.inputs[0],v); v=m.outputs[0]
        s.put(q.inputs['Vector'],v); return q.outputs[0]
    def ramp(s,v,a,b,x=0.,y=1.):
        q=s.n('ShaderNodeMapRange',interpolation_type='SMOOTHSTEP'); s.put(q.inputs['Value'],v); q.inputs['From Min'].default_value=a; q.inputs['From Max'].default_value=b; q.inputs['To Min'].default_value=x; q.inputs['To Max'].default_value=y; return q.outputs[0]
    def mix(s,f,a,b,blend='MIX'):
        q=s.n('ShaderNodeMix',data_type='RGBA',blend_type=blend); s.put(q.inputs[0],f); s.put(q.inputs[6],a); s.put(q.inputs[7],b); return q.outputs[2]
    def attr(s,name): return s.n('ShaderNodeAttribute',attribute_name=name).outputs['Fac']
    def z(s): q=s.n('ShaderNodeSeparateXYZ'); s.put(q.inputs[0],s.g.outputs['Position']); return q.outputs[2]
    def up(s): q=s.n('ShaderNodeSeparateXYZ'); s.put(q.inputs[0],s.g.outputs['Normal']); return q.outputs[2]
    def bump(s,h,strength,dist,prev=None):
        q=s.n('ShaderNodeBump'); q.inputs['Strength'].default_value=strength; q.inputs['Distance'].default_value=dist; s.put(q.inputs['Height'],h)
        if prev is not None: s.put(q.inputs['Normal'],prev)
        return q.outputs[0]
    def bsdf(s,color,rough=.5,metal=0,normal=None,coat=0,coatr=.1,trans=0,spec=.5,sheen=0,em=None,ems=0):
        q=s.n('ShaderNodeBsdfPrincipled'); s.put(q.inputs['Base Color'],color); s.put(q.inputs['Roughness'],rough); s.put(q.inputs['Metallic'],metal); s.put(q.inputs['Coat Weight'],coat); s.put(q.inputs['Coat Roughness'],coatr); s.put(q.inputs['Transmission Weight'],trans); s.put(q.inputs['Specular IOR Level'],spec); s.put(q.inputs['Sheen Weight'],sheen)
        if normal is not None: s.put(q.inputs['Normal'],normal)
        if em: q.inputs['Emission Color'].default_value=em; q.inputs['Emission Strength'].default_value=ems
        s.t.links.new(q.outputs[0],s.out.inputs[0]); return s.m

RUST_D,RUST_L=(.040,.014,.007,1),(.190,.066,.020,1); MUD=(.105,.078,.050,1)
def paint(name,color,chalk,rusty=1.0,dirty=1.0):
    """Old paint: faded where the sun gets it, bubbling along its lower edges, mud thrown up from the road, dust on what faces up."""
    s=N(name); big,mid,fine=s.noise(1.7,5,.6),s.noise(7,6,.62),s.noise(46,5,.65); up=s.ramp(s.up(),.25,.9); z=s.z(); wear=s.attr('wear')
    fade=s.math('MULTIPLY',s.ramp(s.math('ADD',s.math('MULTIPLY',big,.7),s.math('MULTIPLY',up,.42)),.35,.95),.62); c=s.mix(fade,color,chalk); c=s.mix(s.ramp(fine,.35,.75,0,.16),c,(.9,.9,.9,1),'MULTIPLY'); thin=s.math('MULTIPLY',s.ramp(s.math('ADD',s.math('MULTIPLY',mid,.55),s.math('MULTIPLY',up,.30)),.60,.70),.55); c=s.mix(thin,c,(.235,.205,.185,1)) # the primer comes through on top
    run=s.noise(5.5,4,.6,stretch=(1.6,1.6,.13)); c=s.mix(s.math('MULTIPLY',s.ramp(run,.46,.74),s.ramp(s.up(),.5,.1,0,.58)),c,(.33,.25,.18,1),'MULTIPLY')
    eat=s.math('ADD',s.math('ADD',s.math('MULTIPLY',mid,.62),s.math('MULTIPLY',fine,.24)),s.math('ADD',s.math('MULTIPLY',wear,.40*rusty),s.math('MULTIPLY',big,.16))); rust=s.ramp(eat,.690,.722); rim=s.ramp(eat,.640,.690); c=s.mix(s.math('MULTIPLY',rim,.75),c,(.33,.17,.10,1),'MULTIPLY'); rc=s.mix(s.noise(90,4,.7),RUST_D,RUST_L); c=s.mix(rust,c,rc)
    low=s.ramp(s.math('ADD',z,s.math('MULTIPLY',mid,.34)),.90,.48); mud=s.math('MULTIPLY',low,s.ramp(s.noise(13,6,.7),.34,.62,.35,1.0*dirty)); c=s.mix(mud,c,MUD); dust=s.math('MULTIPLY',s.ramp(s.noise(2.6,5,.6),.35,.75),s.math('MULTIPLY',up,.36*dirty)); c=s.mix(dust,c,(.27,.235,.185,1))
    dull=s.math('MAXIMUM',s.math('MAXIMUM',rust,mud),s.math('MAXIMUM',thin,dust)); r=s.math('ADD',s.math('ADD',.34,s.math('MULTIPLY',fade,.30)),s.math('MULTIPLY',dull,.45),clamp=True)
    b=s.bump(s.noise(2.6,2,.4),.30,.012); b=s.bump(s.noise(260,2,.5),.05,.0006,b); b=s.bump(s.math('ADD',s.math('MULTIPLY',s.ramp(eat,.645,.735),1),s.math('MULTIPLY',s.math('MULTIPLY',rust,fine),1.2)),.55,.0016,b); b=s.bump(s.math('MULTIPLY',mud,s.noise(150,3,.7)),.4,.0015,b)
    return s.bsdf(c,r,0,b,coat=s.ramp(dull,0,.35,.30,0),coatr=.16)
def plain(name,color,rough=.6,metal=0,grime=.5,b=0,bs=120,spec=.5,coat=0,rust=0,sheen=0,mud=True):
    s=N(name); mid,fine=s.noise(9,6,.62),s.noise(70,4,.6); c=s.mix(s.math('MULTIPLY',s.ramp(mid,.38,.72),.5*grime),color,(.17,.145,.11,1)); r=s.math('ADD',rough,s.math('MULTIPLY',s.ramp(mid,.3,.8),.22*grime),clamp=True); me=metal; n=None
    if rust: e=s.math('ADD',s.math('MULTIPLY',mid,.7),s.math('MULTIPLY',fine,.3)); k=s.ramp(e,.66-.14*rust,.72-.14*rust); c=s.mix(k,c,s.mix(s.noise(110,4,.7),RUST_D,RUST_L)); r=s.math('MAXIMUM',r,s.math('MULTIPLY',k,.9)); me=s.math('MULTIPLY',metal,s.math('SUBTRACT',1,k)); n=s.bump(k,.4,.001)
    if mud: z=s.z(); low=s.math('MULTIPLY',s.ramp(s.math('ADD',z,s.math('MULTIPLY',mid,.3)),.80,.40),s.ramp(s.noise(15,5,.7),.36,.66,.1,.9*grime)); c=s.mix(low,c,MUD); r=s.math('MAXIMUM',r,s.math('MULTIPLY',low,.92)); me=s.math('MULTIPLY',me,s.math('SUBTRACT',1,low)) if metal else me
    if b: n=s.bump(s.noise(bs,3,.6),b,.0015,n)
    return s.bsdf(c,r,me,n,coat=coat,spec=spec,sheen=sheen)
def glass(name,tint=(.62,.70,.66,1),dirt=.5):
    """A thin pane: see-through, a reflection, and a film of dust that is thicker low down."""
    s=N(name); t=s.n('ShaderNodeBsdfTransparent'); t.inputs[0].default_value=tint; g=s.n('ShaderNodeBsdfAnisotropic') if False else s.n('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value=.015; dt=s.n('ShaderNodeVectorMath',operation='DOT_PRODUCT'); s.put(dt.inputs[0],s.g.outputs['Incoming']); s.put(dt.inputs[1],s.g.outputs['Normal']); fr=s.math('ADD',s.math('MULTIPLY',s.math('POWER',s.math('SUBTRACT',1,s.math('ABSOLUTE',dt.outputs['Value'])),5),.92),.07); m=s.n('ShaderNodeMixShader'); s.put(m.inputs[0],fr); s.put(m.inputs[1],t.outputs[0]); s.put(m.inputs[2],g.outputs[0])
    d=s.n('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value=(.30,.27,.22,1); k=s.math('ADD',s.math('MULTIPLY',s.ramp(s.noise(4.5,6,.65),.35,.8),.30*dirt),s.math('MULTIPLY',s.ramp(s.noise(7,5,.6,stretch=(1.5,1.5,.12)),.5,.8),.28*dirt)); m2=s.n('ShaderNodeMixShader'); s.put(m2.inputs[0],s.math('ADD',k,.02)); s.put(m2.inputs[1],m.outputs[0]); s.put(m2.inputs[2],d.outputs[0]); s.t.links.new(m2.outputs[0],s.out.inputs[0]); return s.m
def lens(name,color,rough=.12,em=0): s=N(name); w=s.n('ShaderNodeTexWave',bands_direction='Z'); w.inputs['Scale'].default_value=48; s.put(w.inputs['Vector'],s.o); b=s.bump(w.outputs[1],.55,.0022); return s.bsdf(s.mix(s.ramp(s.noise(14,5,.6),.4,.75,0,.45),s.mix(w.outputs[1],tuple(x*.55 for x in color[:3])+(1,),color),(.16,.13,.10,1)),rough,0,b,coat=.6,coatr=.05,trans=.25)
def cloth(name,c1,c2=None,scale=60,b=.5):
    s=N(name); w=s.noise(scale*6,2,.5); c=s.mix(s.ramp(s.noise(5,5,.6),.3,.8,0,.5),c1,c2 or tuple(x*.62 for x in c1[:3])+(1,)); n=s.bump(s.noise(7,4,.6),.30,.012); n=s.bump(w,b,.0012,n); return s.bsdf(c,.92,0,n,sheen=.25,spec=.2)
def wood(name,a,b,scale=5,axis=(1,9,9),rough=.6):
    s=N(name); g=s.noise(scale,8,.62,dist=.6,stretch=axis); f=s.noise(scale*9,4,.6,stretch=axis); c=s.mix(s.ramp(g,.32,.72),a,b); c=s.mix(s.ramp(f,.55,.8,0,.35),c,tuple(x*.55 for x in b[:3])+(1,)); return s.bsdf(c,rough,0,s.bump(f,.25,.0008))
def picture(name,img,scale,rough=.9,b=.4,obj=True,mult=(1,1,1,1)):
    s=N(name); q=s.n('ShaderNodeTexImage'); q.image=bpy.data.images.load(img); 
    if obj: m=s.n('ShaderNodeMapping'); m.inputs['Scale'].default_value=(scale,)*3; s.put(m.inputs[0],s.o); q.projection='BOX'; q.projection_blend=.25; s.put(q.inputs[0],m.outputs[0])
    else: m=s.n('ShaderNodeMapping'); m.inputs['Scale'].default_value=(scale,)*3; s.put(m.inputs[0],s.n('ShaderNodeTexCoord').outputs['UV']); s.put(q.inputs[0],m.outputs[0])
    return s.bsdf(s.mix(1,q.outputs[0],mult,'MULTIPLY'),rough,0,s.bump(s.noise(330,2,.5),b,.001),sheen=.2,spec=.2)
def all_(color='#6b3820',chalk='#8f725b'):
    return dict(paint=paint('paint',lin(color),lin(chalk)),under=plain('under',(.022,.020,.018,1),.9,0,.8,b=.3),seam=plain('seam',(.006,.006,.006,1),.9,0,0,mud=False),
      chrome=plain('chrome',(.62,.62,.61,1),.13,1,.30,mud=False),chrome_bumper=plain('chrome_bumper',(.58,.58,.57,1),.17,1,.45,rust=.42),chrome_old=plain('chrome_old',(.45,.44,.42,1),.30,1,.6,rust=.55),rubber=plain('rubber',(.026,.026,.027,1),.74,0,.45,b=.15),black=plain('black',(.018,.018,.019,1),.50,0,.4,b=.1,bs=400),black_gloss=plain('black_gloss',(.016,.016,.017,1),.32,0,.45),mirror=plain('mirror',(.75,.76,.77,1),.05,1,.12,mud=False),
      glass=glass('glass'),lens=glass('lens',(.93,.94,.92,1),.35),amber=lens('amber',(.60,.16,.012,1)),red=lens('red',(.38,.010,.008,1)),white=lens('white',(.60,.60,.56,1)),plate=plain('plate',(.50,.51,.50,1),.45,0,.6),bed=paint('bed paint',lin('#7d4630'),lin('#9a7564'),1.9,1.2),tire=plain('tire',(.020,.020,.020,1),.86,0,.9,b=.25,bs=220),rim=plain('rim',(.115,.112,.105,1),.58,.25,.8,rust=.70),steel_dull=plain('steel_dull',(.17,.165,.155,1),.50,.6,.7,rust=.6),steel_rust=plain('steel_rust',(.20,.19,.18,1),.6,.7,.7,rust=1.6),cloth=cloth('seat cloth',(.115,.080,.052,1)),dash=plain('dash',(.034,.030,.027,1),.7,0,.5,b=.2,mud=False))
