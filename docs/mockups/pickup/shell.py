import bpy,math,numpy as np
import body,mats
from mathutils import Vector
L=mats.lin
def gel(name,color,rough=.42,age=1.0):
    """Fiberglass that stood outside: chalky, streaked from every edge, hair cracks, green where it stays wet."""
    s=mats.N(name); big,mid,fine=s.noise(1.9,5,.6),s.noise(8,6,.62),s.noise(60,4,.65); up=s.ramp(s.up(),.3,.9); c=s.mix(s.ramp(big,.3,.75,0,.45),color,tuple(x*.80 for x in color[:3])+(1,)); run=s.noise(6,5,.65,stretch=(1.7,1.7,.10)); side=s.ramp(s.up(),.6,.15); c=s.mix(s.math('MULTIPLY',s.ramp(run,.47,.74),s.math('MULTIPLY',side,.55*age)),c,(.19,.155,.105,1)); c=s.mix(s.math('MULTIPLY',s.ramp(s.math('ADD',s.math('MULTIPLY',mid,.6),s.math('MULTIPLY',big,.4)),.46,.66),s.math('MULTIPLY',up,.62*age)),c,(.17,.155,.115,1)); c=s.mix(s.math('MULTIPLY',s.ramp(s.noise(16,6,.7),.58,.70),s.math('MULTIPLY',up,.45*age)),c,(.055,.068,.030,1))
    z=s.z(); c=s.mix(s.math('MULTIPLY',s.ramp(s.math('ADD',z,s.math('MULTIPLY',mid,.22)),1.27,1.05),.50*age),c,(.17,.13,.085,1)); v=s.n('ShaderNodeTexVoronoi',feature='DISTANCE_TO_EDGE'); v.inputs['Scale'].default_value=3.2; d=s.n('ShaderNodeMix',data_type='RGBA'); d.inputs[0].default_value=.10; s.put(d.inputs[6],s.o); q=s.n('ShaderNodeTexNoise'); q.inputs['Scale'].default_value=9; s.put(q.inputs['Vector'],s.o); s.put(d.inputs[7],q.outputs[1]); s.put(v.inputs['Vector'],d.outputs[2]); crack=s.math('MULTIPLY',s.ramp(v.outputs[0],.0045,.0),s.ramp(s.noise(1.3,2,.5),.56,.66,0,.55*age)); c=s.mix(crack,c,(.06,.045,.03,1))
    r=s.math('ADD',rough,s.math('ADD',s.math('MULTIPLY',up,.25),s.math('MULTIPLY',mid,.16)),clamp=True); b=s.bump(s.noise(3.1,3,.5),.22,.010); b=s.bump(fine,.12,.0012,b); return s.bsdf(c,r,0,b,coat=.12,coatr=.25)
def camper(M,k,light=True):
    c=bpy.data.collections.new('camper'); bpy.context.scene.collection.children.link(c); before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'/home/claude/ud/truck/camper{k}.glb'); new=[o for o in bpy.data.objects if o not in before]
    for o in new:
        for cc in list(o.users_collection): cc.objects.unlink(o)
        c.objects.link(o)
    made={}
    def mat(m):
        n=m.name.split('.0')[0]; n=m.name if n in('std','plaid') or '|' not in n and n not in('lining','floor','trim','black','glass','red','amber','glow','map') else n
        if n in made: return made[n]
        q=None; p=n.split('|')
        if p[0]=='aged':
            col=L(p[1]); me=float(p[3]); q=gel('gel '+p[1],col,float(p[2])*.85) if me<.3 else mats.plain('metal '+p[1],col,float(p[2])*.9,me,.7,rust=.5 if p[1]=='#3a3c3e' else .22,mud=False)
        elif p[0]=='fab': q=mats.cloth('fab '+p[1],L(p[1]),None,60,.5)
        elif n=='lining': q=mats.wood('lining',(.40,.245,.125,1),(.30,.165,.075,1),3.2,(1,7,1.1),.55)
        elif n=='floor': q=mats.wood('floor',(.30,.185,.095,1),(.20,.110,.050,1),3,(1,7,7),.6)
        elif n=='trim': q=mats.wood('trim',(.20,.095,.040,1),(.115,.050,.020,1),4,(1,9,9),.42)
        elif n=='black': q=M['rubber']
        elif n=='glass': q=mats.glass('camper glass',(.56,.60,.57,1),.42)
        elif n in('red','amber'): q=M[n]
        elif n=='glow': s=mats.N('glow'); q=s.bsdf((1,.8,.5,1),.4,0,None,em=(1,.62,.28,1),ems=14)
        else:
            q=m; b=next((x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'),None)
            if b:
                b.inputs['Roughness'].default_value=max(.62,b.inputs['Roughness'].default_value if not b.inputs['Roughness'].is_linked else .62); t=m.node_tree; l=next((l for l in t.links if l.to_socket==b.inputs['Base Color']),None)
                if l: h=t.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value=.80; h.inputs['Value'].default_value=.78; f=l.from_socket; t.links.new(f,h.inputs['Color']); t.links.new(h.outputs[0],b.inputs['Base Color'])
                else: v=b.inputs['Base Color'].default_value; g=(v[0]+v[1]+v[2])/3; b.inputs['Base Color'].default_value=tuple(.50*(g*.25+x*.75) for x in v[:3])+(1,)
                if n.split('.0')[0] in('plaid','map'): bm=t.nodes.new('ShaderNodeBump'); bm.inputs['Strength'].default_value=.35; bm.inputs['Distance'].default_value=.002; no=t.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=260; t.links.new(no.outputs[0],bm.inputs['Height']); t.links.new(bm.outputs[0],b.inputs['Normal']); b.inputs['Roughness'].default_value=.95
        made[n]=q; return q
    for me in {o.data for o in new if o.type=='MESH'}:
        for i,m in enumerate(me.materials):
            if m: me.materials[i]=mat(m)
    top=next(o for o in new if o.name.split('.')[0]=='roof'); body.COL=c
    def hang(o,name): p=next(x for x in new if x.name.split('.')[0]==name); o.parent=p; o.matrix_parent_inverse=p.matrix_world.inverted(); return o
    bpy.context.view_layer.update()
    # the small things: screws round the windows and along the foot, a vent in the roof, trim on the lower edge, a lock on the hatch
    for s,nm in((1,'left'),(-1,'right')):
        x0,x1,z0,z1=-2.2,-1.02,1.35,1.70
        for x,z in [(x,z) for z in(z0-.016,z1+.016) for x in np.linspace(x0+.06,x1-.06,8)]+[(x,z) for x in(x0-.016,x1+.016) for z in(z0+.07,(z0+z1)/2,z1-.07)]: hang(body.lathe('screw',[(.0003,.0032),(.0042,.0026),(.0056,0)],M['chrome_old'],n=12),nm).location=(x,s*.8195,z); bpy.data.objects[-1] if False else None
        t=body.box('foot rail',(-1.5375,s*.8065,1.014),(2.02,.006,.030),made.get('aged|#9a9b98|0.42|0.75') or M['chrome_old'],.002); hang(t,nm)
        for x in np.linspace(-2.50,-.58,13): hang(body.lathe('screw',[(.0003,.0032),(.0045,.0026),(.006,0)],M['chrome_old'],n=12),nm).location=(x,s*.811,1.014)
        o=hang(body.box('reflector',(-2.44,s*.803,1.345),(.030,.006,.060),M['red'],.002),nm)
    for o in c.objects:
        if o.name.startswith('screw') and o.location.y<0: o.rotation_euler=(0,0,math.pi)
    v=hang(body.box('vent',(-.34,0,2.035),(.34,.36,.035),next(q for n,q in made.items() if n.startswith('aged|#cfc3a4')),.012,segs=4),'roof') if False else None
    if light:
        for nm,p,e,r in(('lantern',(-1.5,-.02,1.78),24,.035),('fill',(-2.1,0,1.72),9,.14)):
            d=bpy.data.lights.new(nm,'POINT'); d.energy=e; d.color=(1,.66,.36) if nm=='lantern' else (1,.84,.66); d.shadow_soft_size=r; o=bpy.data.objects.new(nm,d); o.location=p; c.objects.link(o)
    return c,{o.name.split('.')[0]:o for o in new}
