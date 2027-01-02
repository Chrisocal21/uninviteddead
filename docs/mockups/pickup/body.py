"""The small pickup, built for real: every panel is a piece of its own with a gap round it. Metres, x forward, y to its left, z up. Our own shape, no make."""
import bpy, bmesh, math, numpy as np
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont, ImageFilter
pi=math.pi; lerp=lambda a,b,t:a+(b-a)*t
def ss(a,b,v): t=np.clip((np.asarray(v,float)-a)/(b-a),0,1); return t*t*(3-2*t)
LONGER=.305                                   # a foot more bed than the one in the game
XF,XR=2.28,-2.30-LONGER                       # nose and tail
AXF,AXR=1.42,-1.28-LONGER*.55                 # axles
RW,ZW=.335,.335; RA,ZA=.405,.35               # wheel, and the arch round it
SILL,BELT=.40,.985; GAP=.0035
COL=None
def coll(name):
    global COL; COL=bpy.data.collections.new(name); bpy.context.scene.collection.children.link(COL); return COL
def obj(name,V,F,mat,smooth=40,solid=0,bevel=0,segs=2,wear=None,uv=None,sub=0):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(map(float,v)) for v in V],[],[tuple(f) for f in F]); me.validate(); me.update()
    if wear is not None: a=me.attributes.new('wear','FLOAT','POINT'); a.data.foreach_set('value',np.asarray(wear,'f'))
    o=bpy.data.objects.new(name,me); COL.objects.link(o); me.materials.append(mat); me.shade_smooth()
    if smooth and not bevel: me.set_sharp_from_angle(angle=math.radians(smooth))
    if sub: m=o.modifiers.new('sub','SUBSURF'); m.levels=m.render_levels=sub
    if solid: m=o.modifiers.new('solid','SOLIDIFY'); m.thickness=abs(solid); m.offset=-1 if solid>0 else 1; m.use_even_offset=True
    if bevel: m=o.modifiers.new('bevel','BEVEL'); m.width=bevel; m.segments=segs; m.limit_method='ANGLE'; m.angle_limit=math.radians(38); m.use_clamp_overlap=True; w=o.modifiers.new('wn','WEIGHTED_NORMAL'); w.keep_sharp=True
    return o
def gridf(nu,nv,flip=False,close=False):
    F=[]
    for i in range(nu-1+(1 if close else 0)):
        for j in range(nv-1):
            a=i*nv+j; b=((i+1)%nu)*nv+j; q=(a,b,b+1,a+1); F.append(q[::-1] if flip else q)
    return F
def box(name,c,s,mat,bevel=.004,rot=(0,0,0),segs=3):
    x,y,z=[v/2 for v in s]; V=[(i*x,j*y,k*z) for i in(-1,1) for j in(-1,1) for k in(-1,1)]; F=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    o=obj(name,V,F,mat,bevel=min(bevel,min(s)*.45),segs=segs); o.location=c; o.rotation_euler=rot; return o
def tube(name,pts,r,mat,closed=False,res=3,kind='POLY'):
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=res; cu.use_fill_caps=True; sp=cu.splines.new(kind); sp.points.add(len(pts)-1)
    for p,q in zip(sp.points,pts): p.co=(*map(float,q),1)
    sp.use_cyclic_u=closed
    if kind=='NURBS': sp.order_u=3; sp.use_endpoint_u=not closed; sp.resolution_u=6
    o=bpy.data.objects.new(name,cu); COL.objects.link(o); cu.materials.append(mat); cu.splines[0].use_smooth=True; return o
def lathe(name,prof,mat,n=96,axis='y',wob=None,**k):
    """prof: [(r, along)]"""
    V=[]
    for i in range(n):
        a=2*pi*i/n
        for r,w in prof: V.append((r*math.cos(a),w,r*math.sin(a)) if axis=='y' else (w,r*math.cos(a),r*math.sin(a)))
    return obj(name,V,gridf(n,len(prof),close=True),mat,**k)
def sweep(name,path,sec,mat,**k):
    """path: [(x,y,nx,ny)] seen from above, sec: [(out,z)] closed."""
    V=[(x+nx*o,y+ny*o,z) for x,y,nx,ny in path for o,z in sec]; n=len(sec); F=[]
    for i in range(len(path)-1):
        for j in range(n): a=i*n+j; b=i*n+(j+1)%n; F.append((a,b,b+n,a+n))
    F.append(tuple(range(n))[::-1]); F.append(tuple((len(path)-1)*n+j for j in range(n))); o=obj(name,V,F,mat,**k); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
def rr2(x0,y0,x1,y1,r,n=6):
    P=[]
    for cx,cy,a in((x1-r,y1-r,0),(x0+r,y1-r,pi/2),(x0+r,y0+r,pi),(x1-r,y0+r,1.5*pi)):
        for i in range(n+1): t=a+pi/2*i/n; P.append((cx+r*math.cos(t),cy+r*math.sin(t)))
    return P
def rpoly(P,r,n=6):
    """Any polygon with its corners rounded."""
    out=[]
    for i,p in enumerate(P):
        p=np.array(p,float); a=np.array(P[i-1],float)-p; b=np.array(P[(i+1)%len(P)],float)-p; a/=np.linalg.norm(a); b/=np.linalg.norm(b); rr=r[i] if isinstance(r,(list,tuple)) else r
        h=math.acos(np.clip(a@b,-1,1))/2; d=rr/math.tan(h); c=p+(a+b)/np.linalg.norm(a+b)*(rr/math.sin(h)); s=p+a*d-c; e=p+b*d-c; t0=math.atan2(s[1],s[0]); t1=math.atan2(e[1],e[0]); dt=(t1-t0+pi)%(2*pi)-pi
        out+=[tuple(c+rr*np.array([math.cos(t0+dt*k/n),math.sin(t0+dt*k/n)])) for k in range(n+1)]
    return out

# ---------- the side of the body ----------
PZ=[.34,.42,.52,.62,.72,.79,.815,.88,.94,1.0]; PY=[.772,.797,.815,.8245,.829,.829,.8225,.8215,.816,.807]
def yside(x,z):
    y=np.interp(z,PZ,PY); y=(np.interp(z-.012,PZ,PY)+2*y+np.interp(z+.012,PZ,PY))/4
    y=y-.0055*math.exp(-((z-.803)/.0085)**2)                                         # the line pressed in along the flank
    y-=.034*max(0,(x-1.5)/.78)**2.2; y-=.016*max(0,(-1.9-LONGER-x)/.4)**2; return float(y)+.004*(1-((x)/2.3)**2)
def ztop(x): return float(np.interp(x,[-3,.6,1.4,1.95,2.12,2.18,2.215],[.985,.985,.963,.934,.922,.908,.880]))
def zlow(x):
    for a in(AXF,AXR):
        if abs(x-a)<RA: return max(SILL,ZA+math.sqrt(max(0,RA*RA-(x-a)**2)))
    return SILL
RC=.065; RS=.042
def stations(x0,x1,front=False,rear=False,step=.03):
    S=set(np.round(np.linspace(x0,x1,max(2,int((x1-x0)/step)+1)),5))
    for a in(AXF,AXR):
        for i in range(61):
            x=a-math.cos(pi*i/60)*RA*.99999
            if x0<x<x1: S.add(round(x,5))
        S={x for x in S if not(x0<x<x1 and RA<abs(x-a)<RA+.004)}
        for x in(a-RA-.0008,a+RA+.0008):
            if x0<x<x1: S.add(x)
    out=[(x,0) for x in sorted(S)]
    if front: out+=[(x1,t) for t in np.linspace(0,pi/2,10)[1:]]
    if rear: out=[(x0,-t) for t in np.linspace(0,pi/2,10)[1:][::-1]]+out
    return out
def band(st,z,off=0):
    x,t=st; y=yside(x,z); r=RC
    if t==0: return x,y+off,(0,1)
    return x+math.sin(t)*(r+off),y-r+math.cos(t)*(r+off),(math.sin(t),math.cos(t))
def panel(name,st,mat,yin,s,zl=None,drop=None):
    rows=list(np.linspace(0,1,34)); V=[];W=[]
    for q in st:
        zt=ztop(q[0]); lo=(zl or zlow)(q[0]); hi=zt-RS
        line=[]
        for v in rows: z=lerp(lo,hi,v); line.append((*band(q,z)[:2],z))
        x,y,(nx,ny)=band(q,hi)
        for a in np.linspace(0,pi/2,7)[1:]: k=RS*(1-math.cos(a)); line.append((x-nx*k,y-ny*k,hi+RS*math.sin(a)))
        if q[1]==0:
            for k in(.5,1): line.append((x,lerp(y-RS,yin,k),zt+.002*k))
        else:
            for k in(.5,1): line.append((x-nx*(RS+.02*k),y-ny*(RS+.02*k),zt+.001*k))
        if drop: line.append((line[-1][0],line[-1][1]-.004,zt-.012)); line.append((line[-1][0],line[-1][1],drop))
        V+=[(a,b*s,c) for a,b,c in line]; n=len(line); W+=[max(0,1-(p[2]-lo)/.16) for p in line]
    return obj(name,V,gridf(len(st),n,flip=s>0),mat,solid=.010,bevel=.0022,wear=W)
def onside(name,x0,x1,z0,z1,off,th,mat,s,bevel=.003,step=.04,front=False,rear=False,nz=5,t0=0,t1=pi/2,**k):
    """A strip that lies on the flank."""
    st=stations(x0,x1,front,rear,step); st=[q for q in st if t0<=abs(q[1])<=t1 or q[1]==0]; V=[(lambda p:(p[0],p[1]*s,z))(band(q,z,off)) for q in st for z in np.linspace(z0,z1,nz)]
    return obj(name,V,gridf(len(st),nz,flip=s>0),mat,solid=th,bevel=bevel,**k)

# ---------- the cab ----------
ZB,ZR=.975,1.535; RR=.075
def cabline(v,k=1.0,inset=0,n=26):
    """The outline of the cab at a height (0 the belt, 1 where the roof begins), from the middle of its back, round its left side, to the middle of the windshield and on."""
    xf=lerp(.905,.452,v)-inset; xb=lerp(-.505,-.415,v)+inset; w=lerp(.792,.682,v)-.012*math.sin(pi*v)*-1-inset; rf,rb=.085,.075; P=[]
    for y in np.linspace(0,w-rb,n//2): P.append((xb-.012*(1-(y/w)**2),y))
    for a in np.linspace(0,pi/2,9)[1:]: P.append((xb+rb-rb*math.cos(a),w-rb+rb*math.sin(a)))
    for x in np.linspace(xb+rb,xf-rf,n)[1:]: t=(x-xb)/(xf-xb); P.append((x,w+.010*4*t*(1-t)))
    bow=lambda y:.055*(1-(y/w)**2)
    for a in np.linspace(0,pi/2,9)[1:]: P.append((xf-rf+rf*math.sin(a),w-rf+rf*math.cos(a)))
    x_=xf; 
    for y in np.linspace(w-rf,0,n//2)[1:]: P.append((x_+bow(y)-bow(w-rf),y))
    P+=[(x,-y) for x,y in P[1:-1][::-1]]; return P
def wy(x,z):
    v=(z-ZB)/(ZR-ZB); P=[p for p in cabline(v) if p[1]>0]; P=P[6:-6]; i=int(np.argmin([abs(p[0]-x)+(0 if p[1]>.5 else 9) for p in P])); a=[p for p in P if p[1]>.5]; a.sort(); return float(np.interp(x,[p[0] for p in a],[p[1] for p in a]))
def wxf(y,z):
    v=(z-ZB)/(ZR-ZB); P=cabline(v); a=sorted([(p[1],p[0]) for p in P if p[0]>.2 and abs(p[1])<.74]); return float(np.interp(y,[p[0] for p in a],[p[1] for p in a]))
def wxb(y,z):
    v=(z-ZB)/(ZR-ZB); P=cabline(v); a=sorted([(p[1],p[0]) for p in P if p[0]<-.2 and abs(p[1])<.74]); return float(np.interp(y,[p[0] for p in a],[p[1] for p in a]))
SIDEWIN=[(.735,1.025),(.392,1.505),(-.300,1.505),(-.355,1.025)]
FRONTWIN=[(-.675,1.035),(.675,1.035),(.565,1.515),(-.565,1.515)]; BACKWIN=[(-.60,1.075),(.60,1.075),(.53,1.475),(-.53,1.475)]
def prism(name,P,a,b,axis):
    n=len(P); V=[(p[0],d,p[1]) if axis=='y' else (d,p[0],p[1]) for d in(a,b) for p in P]; F=[tuple(range(n)),tuple(range(n,2*n))[::-1]]+[(i,(i+1)%n,(i+1)%n+n,i+n)[::-1] for i in range(n)]
    o=obj(name,V,F,bpy.data.materials.get('cut') or bpy.data.materials.new('cut'),smooth=0); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); o.hide_render=True; o.hide_set(True); return o
def pane(name,P,proj,mat,th=.004,cuts=3):
    bm=bmesh.new(); vs=[bm.verts.new((p[0],p[1],0)) for p in P]; bm.faces.new(vs); bmesh.ops.triangulate(bm,faces=bm.faces); bmesh.ops.subdivide_edges(bm,edges=bm.edges,cuts=cuts,use_grid_fill=True); bm.verts.ensure_lookup_table(); V=[proj(v.co.x,v.co.y) for v in bm.verts]; F=[tuple(v.index for v in f.verts) for f in bm.faces]; bm.free(); return obj(name,V,F,mat,smooth=0)

def stamp(text,w,h,nx,nz,font,spread=.006):
    """How deep the press went, 0 to 1, with the soft slope sheet metal has."""
    k=4; im=Image.new('L',(nx*k,nz*k),0); f=ImageFont.truetype(font,600); b=f.getbbox(text); t=Image.new('L',(b[2]-b[0]+20,b[3]-b[1]+20),0); ImageDraw.Draw(t).text((10-b[0],10-b[1]),text,255,font=f); t=t.crop(t.getbbox())
    W,H=int(w*nx*k),int(h*nz*k); t=t.resize((W,H)); im.paste(t,((nx*k-W)//2,int(nz*k*(1-.40)-H/2))); return im

def truck(M,shell=False,font='/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'):
    c=coll('truck'); paint=M['paint']
    for s in(1,-1):
        L='left' if s>0 else 'right'
        panel(f'fender {L}',stations(.925+GAP,XF-RC,front=True),paint,.705,s)
        panel(f'door {L}',stations(-.415,.925),paint,.765,s,zl=lambda x:SILL+.0)
        panel(f'bedside {L}',stations(XR+RC,-.415-GAP,rear=True),paint,.752,s,drop=.60)
        tube(f'rocker {L}',[(x,s*(yside(x,.385)-.008),.378) for x in np.linspace(AXR+RA+.02,AXF-RA-.02,40)],.020,M['under'])
        for a,nm in((AXF,'front'),(AXR,'rear')): # the lip round the arch, and the liner behind it
            A=[(a-math.cos(t)*(RA+.002),t) for t in np.linspace(.13,pi-.13,64)]; P=[(x,s*(yside(x,ZA+math.sin(t)*RA)+.0015),ZA+math.sin(t)*(RA+.002)) for x,t in A]; tube(f'arch lip {nm} {L}',P,.0065,M['chrome_old'])
            V=[(a-math.cos(t)*(RA-.006),s*y,ZA+math.sin(t)*(RA-.006)) for t in np.linspace(-.1,pi+.1,40) for y in(.80,.60,.42)]; obj(f'liner {nm} {L}',V,gridf(40,3),M['under'])
        for x0,x1 in((AXF+RA+.03,XF-RC-.02),(.94,AXF-RA-.03),(-.40,.91),(AXR+RA+.03,-.435),(XR+RC+.03,AXR-RA-.03)):
            onside('rub strip',x0,x1,.683,.715,.0085,.010,M['rubber'],s,bevel=.004); onside('rub strip edge',x0+.002,x1-.002,.694,.704,.0105,.003,M['chrome_old'],s,bevel=.001,nz=2)
        # handle: a dish pressed into the door, and the chrome flap over it
        hx,hz=-.27,.895; y=yside(hx,hz); D=rr2(-.085,-.026,.085,.026,.022); V=[(hx+p[0]*k,s*(y+.0012-d),hz+p[1]*k) for k,d in((1,0),(.94,.004),(.86,.011),(.5,.014)) for p in D]; n=len(D); F=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(3) for j in range(n)]+[tuple(3*n+j for j in range(n))]; obj('handle dish',V,F,M['black'])
        box('handle',(hx-.012,s*(y+.011),hz+.006),(.120,.016,.027),M['chrome'],.006,segs=4); tube('handle lock',[(hx+.063,s*(y-.004),hz),(hx+.063,s*(y+.006),hz)],.008,M['chrome'])
        # mirror
        mx,mz=.735,1.125; yy=wy(.66,1.03); box('mirror foot',(.675,s*(yy+.012),1.045),(.085,.022,.05),M['black'],.008,rot=(0,0,0)); tube('mirror arm',[(.675,s*(yy+.015),1.05),(.70,s*(yy+.07),1.085),(mx,s*(yy+.125),mz-.02)],.0085,M['black'],kind='NURBS'); box('mirror',(mx,s*(yy+.150),mz),(.055,.185,.120),M['chrome'],.020,rot=(0,0,-s*.10),segs=5); o=box('mirror glass',(mx-.0285,s*(yy+.150),mz),(.004,.165,.100),M['mirror'],.0018,rot=(0,0,-s*.10))
        # lamps at the corners
        onside(f'blinker {L}',XF-RC-.055,XF-RC,.672,.818,.0045,.012,M['amber'],s,bevel=.004,front=True,t1=1.05,step=.02); onside(f'blinker seal {L}',XF-RC-.062,XF-RC,.664,.826,.0015,.010,M['rubber'],s,bevel=.002,front=True,t1=1.12,step=.02)
        for z0,z1,m in((.628,.752,'red'),(.757,.836,'amber'),(.841,.915,'white')): onside(f'tail lamp {m} {L}',XR+RC,XR+RC+.030,z0,z1,.010,.016,M[m],s,bevel=.005,rear=True,step=.02)
        onside(f'tail lamp seal {L}',XR+RC,XR+RC+.038,.618,.925,.0025,.012,M['chrome_old'],s,bevel=.003,rear=True,step=.02)
        onside('side marker',AXF-RA-.17,AXF-RA-.08,.760,.784,.006,.010,M['amber'],s,bevel=.003)
        # seam of the upper door, and the rain gutter
        q=[(.845,1.0),(.452,1.522),(-.345,1.522),(-.402,1.0)]; q=rpoly(q,[.02,.045,.045,.02]); q=[p for p in q if p[1]>1.0]; i0=max(range(len(q)),key=lambda i:math.dist(q[i],q[i-1])); q=q[i0:]+q[:i0]
        tube(f'door seam {L}',[(x,s*(wy(x,z)+.0012),z) for x,z in q],.0034,M['seam'])
        tube(f'gutter {L}',[(x,s*(wy(x,z)+.006),z) for x,z in [(lerp(.86,.47,t),lerp(1.02,1.528,t)) for t in np.linspace(0,1,14)]+[(x,1.538) for x in np.linspace(.44,-.38,30)]+[(lerp(-.40,-.455,t),lerp(1.53,1.02,t)) for t in np.linspace(0.05,1,12)]],.0058,paint)
        # mud flaps
        for a in(AXF,AXR): box('mud flap',(a-RA+.012,s*.70,.285),(.008,.20,.235),M['rubber'],.003)
    y=yside(-.74,.86); D=rr2(-.815,.775,-.665,.915,.018); tube('fuel door',[(x,yside(x,z)+.0008,z) for x,z in D],.0026,M['seam'],closed=True); tube('fuel door pull',[(-.675,yside(-.675,.845)+.002,.835),(-.675,yside(-.675,.845)+.002,.855)],.005,M['chrome'])

    # ---------- hood, cowl and nose ----------
    def hood(x,y):
        a=abs(y)/.7005; z=ztop(x)+.002+.030*(1-a**2.2)*ss(2.26,1.7,x)*.9+.006*(1-a**2); z+=.0075*ss(.47,.43,abs(y))*ss(2.20,2.05,x)*ss(.93,1.0,x); nose=max(0,(x-2.165)/.085); return float(z-.008*nose**2.2)
    xs=np.concatenate([np.linspace(.965,2.1,70),np.linspace(2.105,2.25,20)]); ys=np.concatenate([np.linspace(-.7005,-.36,40),np.linspace(-.35,.35,24),np.linspace(.36,.7005,40)]); obj('hood',[(x+.018*(1-(y/.70)**2)*ss(1.9,2.25,x),y,hood(x,y)) for x in xs for y in ys],gridf(len(xs),len(ys)),paint,solid=.010,bevel=.0025,wear=[float(ss(2.05,2.25,x))*.75 for x in xs for y in ys])
    V=[(wxf(y,.985)+.01+t*(.962-wxf(y,.985)-.01) if False else lerp(wxf(y*.97,.985)-.02,.968,t),y,.983+.016*(1-(y/.7)**2)-.006*math.sin(pi*t)) for t in np.linspace(0,1,8) for y in np.linspace(-.72,.72,50)]; obj('cowl',V,gridf(8,50,flip=True),M['black'],solid=.006)
    for y in np.arange(-.60,.61,.022):
        if abs(y)>.02: box('cowl slot',(.945,y,.999-.016*(y/.7)**2),(.038,.006,.004),M['seam'],.001)
    for y0 in(-.50,.10): # wipers
        a=(.945,y0,1.012); b=(wxf(y0+.13,1.10)+.016,y0+.14,1.095); tube('wiper arm',[a,(lerp(a[0],b[0],.5)+.012,lerp(a[1],b[1],.5),lerp(a[2],b[2],.5)+.014),b],.0045,M['black'],kind='NURBS'); z0=1.052; P=[(wxf(y0-.10+t*.46,lerp(1.046,1.128,t))+.010,y0-.10+t*.46,lerp(1.046,1.128,t)) for t in np.linspace(0,1,14)]; tube('wiper blade',P,.0052,M['rubber']); tube('wiper spine',[(x+.007,y,z) for x,y,z in P],.0026,M['black']); tube('wiper pivot',[(.945,y0,.995),(.945,y0,1.02)],.013,M['black'])
    nx=XF-.012
    def front(name,y0,y1,z0,z1,m,out=0,th=.012,lean=.0,bev=.004): V=[(nx+out-.10*max(0,(z-.86))**1*0+.020*(1-(y/.72)**2)-lean*(z-.6),y,z) for z in np.linspace(z0,z1,6) for y in np.linspace(y0,y1,max(4,int(abs(y1-y0)/.05)))]; n=max(4,int(abs(y1-y0)/.05)); return obj(name,V,gridf(6,n,flip=True),m,solid=th,bevel=bev)
    front('header',-.729,.729,.836,.872,paint); front('valance',-.729,.729,.470,.648,paint); front('behind the grille',-.725,.725,.64,.84,M['seam'],out=-.075)
    fx=lambda y:nx+.020*(1-(y/.72)**2)
    for z in np.linspace(.668,.816,8): # grille bars, each one a blade that leans
        P=[(fx(y)-.006,y) for y in np.linspace(-.424,.424,24)]; V=[(x+dx,y,z+dz) for x,y in P for dx,dz in((.006,-.0042),(.010,.0),(.004,.0042),(-.030,.0062),(-.030,-.0012))]; n=5; F=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(23) for j in range(n)]; obj('grille bar',V,F,M['black_gloss'],smooth=50)
    for y in(-.20,0,.20): box('grille post',(fx(y)-.012,y,.742),(.020,.007,.16),M['black_gloss'],.002)
    def frame(name,y0,y1,z0,z1,r,wd,d,m,out=0):
        A,B=rr2(y0,z0,y1,z1,r),rr2(y0-wd,z0-wd,y1+wd,z1+wd,r+wd); n=len(A); V=[(fx(p[0])+out+o,p[0],p[1]) for P,o in((A,-d),(A,0),(B,0),(B,-d)) for p in P]; F=[(k*n+j,k*n+(j+1)%n,(k+1)*n+(j+1)%n,(k+1)*n+j) for k in range(3) for j in range(n)]; return obj(name,V,F,m,bevel=.0025)
    frame('grille frame',-.426,.426,.660,.824,.008,.008,.03,M['chrome'],out=.006)
    for s in(1,-1):
        y0,y1=sorted((s*.450,s*.718)); frame('lamp frame',y0+.010,y1-.010,.668,.816,.012,.014,.045,M['chrome'],out=.008)
        ym=(y0+y1)/2; Y,Z=np.linspace(y0+.011,y1-.011,36),np.linspace(.669,.815,22); obj('lamp bowl',[(fx(ym)-.052*(1-abs((y-ym)/.12)**2.4*.8)*(1-abs((z-.742)/.073)**2.4*.7)-.006,y,z) for y in Y for z in Z],gridf(36,22),M['mirror']); obj('lamp lens',[(fx(ym)+.0045+.007*(1-((y-ym)/.12)**2)*(1-((z-.742)/.073)**2)+.0009*math.sin((y-ym)*520)*(1 if abs(z-.742)<.05 else .3),y,z) for y in np.linspace(y0+.011,y1-.011,150) for z in Z],gridf(150,22),M['lens'],solid=.004); tube('bulb',[(fx(ym)-.05,ym,.742),(fx(ym)-.02,ym,.742)],.011,M['white'])
    # ---------- bumpers ----------
    def around(x0,sign,r,w,back,n=12):
        P=[(x0-sign*back,w,0,1)]+[(x0-sign*r+sign*r*math.sin(a),w-r+r*math.cos(a),sign*math.sin(a),math.cos(a)) for a in np.linspace(0,pi/2,n)]; Q=P+[(x0+sign*.022*(1-(y/(w-r))**2),y,sign,0) for y in np.linspace(w-r,-(w-r),30)[1:-1]]+[(x,-y,a,-b) for x,y,a,b in P[::-1]]; return Q if sign>0 else Q
    sec=[(0,.445),(.012,.436),(.030,.440),(.040,.458),(.044,.480),(.036,.500),(.044,.520),(.040,.545),(.028,.562),(.010,.566),(0,.558),(.022,.545),(.028,.520),(.022,.500),(.028,.475),(.020,.455)]
    fb=around(XF+.030,1,.075,.835,.36); sweep('front bumper',fb,sec,M['chrome_bumper'],smooth=50); sweep('front bumper rubber',fb[3:-3],[(.034,.489),(.047,.489),(.051,.494),(.051,.507),(.047,.512),(.034,.512)],M['rubber'],bevel=.002)
    for s in(1,-1): box('rear post',(XR+.03,s*.752,.79),(.05,.03,.38),M['paint'],.004)
    for s in(1,-1): box('bumper guard',(XF+.082,s*.40,.503),(.042,.052,.150),M['rubber'],.014,segs=4); box('bumper iron',(XF-.06,s*.40,.49),(.18,.05,.06),M['under'],.005)
    box('front plate',(XF+.104,0,.500),(.004,.305,.152),M['plate'],.0018)
    for s in(1,-1): tube('plate bolt',[(XF+.104,s*.105,.560),(XF+.109,s*.105,.560)],.007,M['chrome_old'])
    rb=around(XR-.045,-1,.060,.820,.22); rb=[(x,y,nx_,ny) for x,y,nx_,ny in rb]; sweep('rear bumper',rb,[(0,.430),(.016,.424),(.038,.432),(.048,.452),(.050,.520),(.044,.540),(.030,.548),(-.050,.548),(-.050,.536),(0,.534)],M['chrome_bumper'],smooth=50)
    V=[(x,y,.5495+(.0022 if (int((y+2)*80)+int((x+9)*80))%2 else 0)) for x in np.linspace(XR-.088,XR-.012,14) for y in np.linspace(-.66,.66,212)]; obj('step pad',V,gridf(14,212,flip=False),M['rubber'],smooth=20)
    box('rear plate',(XR-.1235,0,.487),(.004,.305,.095*1.5),M['plate'],.0018); [box('plate lamp',(XR-.088,s*.19,.515),(.03,.04,.03),M['black'],.006) for s in(1,-1)]

    # ---------- the bed ----------
    fl=lambda y:.600+.008*(0.5+.5*math.copysign(min(1,abs(math.cos(y*pi/.072))*3),math.cos(y*pi/.072)))
    ys=np.linspace(-.742,.742,420); xs=[XR+.040,-.470]; obj('bed floor',[(x,y,fl(y)) for x in np.linspace(xs[0],xs[1],24) for y in ys],gridf(24,420),M['bed'],smooth=60); obj('bed front',[(-.462,y,z) for z in np.linspace(.60,.985,4) for y in np.linspace(-.752,.752,8)],gridf(4,8,flip=False),M['bed'],solid=.02,bevel=.004)
    for s in(1,-1):
        box('wheel well',(AXR,s*.640,.715),(.80,.222,.24),M['bed'],.055,segs=6)
        for x in(XR+.25,-.62): box('stake pocket',(x,s*.778,.9885),(.048,.036,.004),M['seam'],.001)
    # ---------- the tailgate, with its name pressed into it ----------
    nY,nZ=760,250; y0,y1,z0,z1=-.739,.739,.560,.982; T=stamp('PICKUP',.86,.475,nY,nZ,font); px=nY*4/(y1-y0); T=np.asarray(T.filter(ImageFilter.GaussianBlur(.0030*px)).resize((nY,nZ),Image.BOX),float)/255; T=ss(.10,.90,T)
    Y,Z=np.linspace(y0,y1,nY),np.linspace(z0,z1,nZ); R=np.zeros((nY,nZ))
    for i,y in enumerate(Y):
        for j,z in enumerate(Z):
            e=min(y1-abs(y),z-z0,z1-z); d=-.0105*T[nZ-1-j,nY-1-i]; d+=-.0035*float(ss(.030,.036,min(y1-abs(y),z-z0,z1-.050-z)))    # a field pressed in a little, and the letters deeper
            R[i,j]=d
    ob=obj('tailgate',[(XR-.0045*(1-(y/.72)**2)-R[i,j]*1.0,y,z) for i,y in enumerate(Y) for j,z in enumerate(Z)],gridf(nY,nZ,flip=True),paint,smooth=0,wear=[max(0,1-(z-z0)/.09)*.9 for y in Y for z in Z]); m=ob.modifiers.new('rim','SOLIDIFY'); m.thickness=.03; m.offset=-1; m.use_rim_only=False
    me=ob.data; a=me.attributes.new('stamp','FLOAT','POINT'); a.data.foreach_set('value',np.array([T[nZ-1-j,nY-1-i] for i in range(nY) for j in range(nZ)],'f'))
    box('tailgate handle dish',(XR+.0005,0,.9455),(.012,.190,.046),M['black'],.012,segs=4); box('tailgate handle',(XR-.010,0,.950),(.014,.150,.022),M['chrome'],.006,segs=4)
    tube('tailgate top',[(XR+.016,y,.9835) for y in np.linspace(y0+.004,y1-.004,20)],.0165,paint)

    # ---------- the cab ----------
    rows=[cabline(v) for v in np.linspace(0,1,24)]; zs=list(np.linspace(ZB,ZR,24)); cx,N=-.0,len(rows[0]); top=rows[-1]; mxx=(max(p[0] for p in top)+min(p[0] for p in top))/2
    for a in np.linspace(0,pi/2,9)[1:]:
        k=RR*(1-math.cos(a)); rows.append([(x-(x-mxx)/max(.05,math.hypot(x-mxx,0) or 1)*min(k,abs(x-mxx)) if abs(x-mxx)>.3 else x,y-math.copysign(min(k,abs(y)),y)) for x,y in top]); zs.append(ZR+RR*math.sin(a)*.62)
    base=rows[-1]; zb=zs[-1]
    for k in(.93,.8,.62,.42,.22): rows.append([(mxx+(x-mxx)*k,y*k) for x,y in base]); zs.append(zb+.020*(1-k*k))
    V=[]
    for r,z in zip(rows,zs):
        for x,y in r:
            zz=z
            if z>zb: zz+=.0035*max(0,math.cos(y*pi/.17))*float(ss(.52,.44,abs(y)))*float(ss(.98,.80,abs(x-mxx)/.43)) # ribs pressed into the roof
            V.append((x,y,zz))
    nr=len(rows); F=[(i*N+j,i*N+(j+1)%N,(i+1)*N+(j+1)%N,(i+1)*N+j)[::-1] for i in range(nr-1) for j in range(N)]+[tuple((nr-1)*N+j for j in range(N))[::-1]]; cab=obj('cab',V,F,paint,solid=.030,smooth=0,wear=[max(0,1-(v[2]-ZB)/.05)*.7 for v in V])
    cuts=[prism('cut side',rpoly(SIDEWIN,.045),-1,1,'y'),prism('cut front',rpoly(FRONTWIN,.06),.30,1.4,'x'),prism('cut back',rpoly(BACKWIN,.06),-1,-.25,'x')]
    cab.modifiers['solid'].use_even_offset=False
    for q in cuts: m=cab.modifiers.new(q.name,'BOOLEAN'); m.object=q; m.operation='DIFFERENCE'; m.solver='FLOAT'
    m=cab.modifiers.new('bevel','BEVEL'); m.width=.004; m.segments=2; m.limit_method='ANGLE'; m.angle_limit=math.radians(50); w=cab.modifiers.new('wn','WEIGHTED_NORMAL')
    for s in(1,-1):
        P=rpoly(SIDEWIN,.045); tube('side seal',[(x,s*(wy(x,z)-.004),z) for x,z in P],.0085,M['rubber'],closed=True); pane('side glass',P,lambda x,z:(x,s*(wy(x,z)-.014),z),M['glass']); tube('quarter post',[(x,s*(wy(x,z)-.006),z) for x,z in [(lerp(.475,.440,t),lerp(1.025,1.43,t)) for t in np.linspace(0,1,10)]],.0085,M['rubber'])
        for yy in(0,): tube('belt rubber',[(x,s*(wy(x,1.008)+.004),1.004) for x in np.linspace(-.40,.80,30)],.0062,M['rubber'])
    for nm,P,f,sg in(('front',rpoly(FRONTWIN,.06),wxf,1),('back',rpoly(BACKWIN,.06),wxb,-1)):
        tube(f'{nm} seal',[(f(y,z)+sg*.0005,y,z) for y,z in P],.0115,M['rubber'],closed=True); tube(f'{nm} trim',[(f(y*1.006,1.275+(z-1.275)*1.01)+sg*.008,y*1.006,1.275+(z-1.275)*1.01) for y,z in P],.0042,M['chrome'],closed=True); pane(f'{nm} glass',P,lambda y,z,f=f:(f(y,z)-sg*.008,y,z),M['glass'],cuts=6)
    tube('antenna',[(.915,-.735,.985),(.865,-.742,1.75)],.0022,M['chrome']); tube('antenna foot',[(.917,-.735,.975),(.912,-.735,1.005)],.010,M['black'])
    # inside the cab: enough to look real through the glass
    sb=box('seat',(.02,0,.80),(.52,1.28,.17),M['cloth'],.05,segs=6); box('seat back',(-.30,0,1.07),(.15,1.28,.52),M['cloth'],.05,rot=(0,-.20,0),segs=6); [box('headrest',(-.375,s*.36,1.385),(.07,.24,.13),M['cloth'],.03,rot=(0,-.15,0),segs=5) for s in(1,-1)]
    box('dash',(.63,0,.985),(.30,1.34,.12),M['dash'],.035,segs=5); box('dash face',(.50,0,.90),(.10,1.34,.16),M['dash'],.02); box('dials',(.50,.36,1.045),(.14,.34,.07),M['dash'],.02); box('cab floor',(.15,0,.52),(1.45,1.40,.02),M['under'],.002); box('cab back',(-.462,0,.80),(.02,1.45,.42),M['dash'],.004); [box('door card',(.20,s*.745,.75),(1.18,.02,.46),M['dash'],.006) for s in(1,-1)]
    t=[(0,.185*math.cos(a),.185*math.sin(a)) for a in np.linspace(0,2*pi,40)[:-1]]; o=tube('wheel',t,.0125,M['black'],closed=True); o.location=(.395,.36,1.065); o.rotation_euler=(0,-.55,0); o=tube('wheel spokes',[(0,-.18,.02),(0,0,-.01),(0,.18,.02)],.012,M['black']); o.location=(.395,.36,1.065); o.rotation_euler=(0,-.55,0); tube('column',[(.40,.36,1.06),(.60,.36,.94)],.022,M['black']); box('mirror inside',(.44,0,1.475),(.02,.20,.05),M['black'],.01)
    # ---------- under it ----------
    for s in(1,-1): box('frame rail',(-.15,s*.40,.44),(4.5,.06,.11),M['under'],.006); [box('leaf spring',(AXR+dx,s*.52,.34+abs(dx)*.22),(.5,.05,.022),M['under'],.004,rot=(0,math.copysign(.20,dx),0)) for dx in(-.25,.25)]
    tube('rear axle',[(AXR,-.66,ZW),(AXR,.66,ZW)],.036,M['under']); o=box('differential',(AXR,0,ZW),(.24,.22,.22),M['under'],.08,segs=6); tube('front axle',[(AXF,-.66,ZW-.03),(AXF,.66,ZW-.03)],.028,M['under']); box('floor pan',(-.2,0,.545),(4.5,1.42,.02),M['under'],.002); box('engine',(1.35,0,.55),(.7,.5,.34),M['under'],.05); tube('exhaust',[(1.0,-.28,.36),(-.9,-.30,.35),(-1.4,-.30,.46),(XR+.05,-.52,.36),(XR-.05,-.56,.345)],.022,M['steel_rust'],kind='NURBS'); tube('muffler',[(-.35,-.29,.35),(.25,-.285,.355)],.072,M['steel_rust'])

    # ---------- wheels ----------
    n=720; prof=[(.198,-.082),(.206,-.090),(.225,-.098),(.250,-.1035),(.258,-.1045),(.262,-.1032),(.285,-.1030),(.305,-.0985),(.318,-.0915)]; sh=[(.3255,-.084)]; tr=[(.335-.004*(w/.078)**2,w) for w in np.linspace(-.078,.078,41)]; full=prof+sh+tr+[(r,-w) for r,w in (prof+sh)[::-1]]; V=[]
    for i in range(n):
        a=2*pi*i/n
        for k,(r,w) in enumerate(full):
            if len(prof)<=k<len(full)-len(prof): # blocks
                aw=abs(w); g=0
                if abs(aw-.0215)<.0042 or abs(aw-.0505)<.0042: g=1
                ph=(a*38/(2*pi)+(.25 if aw>.05 else .5 if aw>.021 else 0)+w*9)%1
                if ph<.20: g=1
                if aw<.021 and abs(ph-.6)<.05: g=.5
                r-=.0085*g
            elif 3<=k<=5 or len(full)-6<=k<len(full)-3: r=r
            V.append((r*math.cos(a),w,r*math.sin(a)))
    tire=obj('tire',V,gridf(n,len(full),close=True),M['tire'],smooth=35); me=tire.data
    rimp=[(.205,.086),(.2035,.094),(.198,.096),(.193,.090),(.190,.074),(.183,.060),(.176,.046),(.165,.040),(.150,.052),(.135,.064),(.115,.070),(.095,.066),(.080,.058),(.062,.058),(.045,.060),(.030,.060),(.001,.060)]; rim=lathe('rim',rimp[::-1],M['rim'],n=128,solid=.006); rim.modifiers['solid'].offset=0; sl=[]
    bm=bmesh.new()
    for i in range(12):
        a=2*pi*i/12; P=rr2(-.0125,-.021,.0125,.021,.012,5); lo=[];hi=[]
        for px_,py_ in P:
            R_=.146+px_; A=a+py_/.146; lo.append(bm.verts.new((R_*math.cos(A),.0,R_*math.sin(A)))); hi.append(bm.verts.new((R_*math.cos(A),.12,R_*math.sin(A))))
        bm.faces.new(lo); bm.faces.new(hi[::-1]); [bm.faces.new((lo[j],hi[j],hi[(j+1)%len(P)],lo[(j+1)%len(P)])) for j in range(len(P))]
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me2=bpy.data.meshes.new('slots'); bm.to_mesh(me2); bm.free(); so=bpy.data.objects.new('slots',me2); COL.objects.link(so); so.hide_render=True; so.hide_set(True); m=rim.modifiers.new('slots','BOOLEAN'); m.object=so; m.operation='DIFFERENCE'; m.solver='FLOAT'; m=rim.modifiers.new('bevel','BEVEL'); m.width=.0015; m.segments=2; m.limit_method='ANGLE'; m.angle_limit=math.radians(45)
    hub=lathe('hub cap',[(.0005,.104),(.018,.103),(.032,.098),(.041,.088),(.044,.074),(.047,.064),(.052,.060)],M['steel_dull'],n=64); hub2=lathe('brake drum',[(.17,-.02),(.17,.035),(.001,.035)],M['under'],n=48); nuts=[]
    for i in range(6): a=2*pi*i/6+.3; o=lathe('nut',[(.0005,.018),(.007,.017),(.0095,.012),(.0095,0)],M['chrome_old'],n=6,smooth=0); o.location=(.066*math.cos(a),.060,.066*math.sin(a)); nuts.append(o)
    base=[tire,rim,hub,hub2]+nuts; first=True
    for a,nm in((AXF,'front'),(AXR,'rear')):
        for s in(1,-1):
            e=bpy.data.objects.new(f'wheel {nm} {"left" if s>0 else "right"}',None); COL.objects.link(e); e.location=(a,s*.712,ZW-.004); e.rotation_euler=(0,1.1*a+s*.7,0 if s>0 else pi) 
            for o in base:
                q=o.copy(); COL.objects.link(q); q.parent=e
    for o in base: o.hide_render=True; o.hide_set(True)
    return c
