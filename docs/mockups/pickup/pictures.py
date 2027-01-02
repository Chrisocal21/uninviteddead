
import sys; sys.path.insert(0,'.'); import scene,body,mats,shell,bpy,math,numpy as np
D='/home/claude/ud/truck/'
def awning(M):
    c=body.coll('awning'); cl=mats.cloth('canvas',mats.lin('#8a8163'),None,60,.5); n,m=60,40; V=[]
    for x in np.linspace(-2.27,-.66,n):
        for t in np.linspace(0,1,m): u=(x+2.27)/1.61; V.append((x,-.862-1.50*t,1.895-.17*t-.045*math.sin(math.pi*t)*(1-.55*abs(2*u-1))-.018*math.sin(math.pi*u)*t+.004*math.sin(u*40)*(1-t)))
    body.obj('awning sheet',V,body.gridf(n,m),cl,smooth=0); body.tube('awning bar',[(-2.29,-2.365,1.722),(-.64,-2.365,1.722)],.013,M['chrome_old'])
    for x in(-2.25,-.68): body.tube('pole',[(x,-2.365,1.725),(x+(.03 if x<-1 else -.03)*-1,-2.43,0)],.012,M['chrome_old']); body.tube('pole low',[(x+(.015 if x<-1 else -.015)*-1,-2.40,.80),(x+(.03 if x<-1 else -.03)*-1,-2.43,0)],.0155,M['chrome_old']); body.tube('arm',[(x,-.85,1.45),(x,-2.34,1.715)],.0085,M['chrome_old']); body.tube('rope',[(x,-2.365,1.722),(x+(-.45 if x<-1 else .45),-3.15,0)],.0028,cl); body.tube('peg',[(x+(-.43 if x<-1 else .43),-3.11,.05),(x+(-.47 if x<-1 else .47),-3.17,-.01)],.006,M['steel_rust'])
from mathutils import Vector
def span(o): b=[o.matrix_world@Vector(c) for c in o.bound_box]; return [min(v[i] for v in b) for i in range(3)],[max(v[i] for v in b) for i in range(3)]
def boards():
    """Takes the traction boards off the wall and lays them in front of the rear wheel."""
    bpy.context.view_layer.update(); n=0
    for o in list(bpy.data.collections['camper'].objects):
        if o.type!='MESH': continue
        lo,hi=span(o)
        if lo[1]>.795 and lo[2]>1.70 and hi[2]<1.99 and lo[0]>-2.25 and hi[0]<-1.0 and max(hi[i]-lo[i] for i in range(3))<1.0 and hi[1]-.8>.03:
            m=o.matrix_world.copy(); from mathutils import Matrix
            c=Vector((-1.61,.82,1.845)); R=Matrix.Translation((-.66,.715,.052))@Matrix.Rotation(.10,4,'Y')@Matrix.Rotation(-math.pi/2,4,'X')@Matrix.Translation(-c); o.parent=None; o.matrix_world=R@m; n+=1
    print('board pieces',n)
def drawer(M):
    """One drawer pulled out, with things in it."""
    bpy.context.view_layer.update(); x0,x1,out=-1.904,-1.493,.27; n=0
    for o in list(bpy.data.collections['camper'].objects):
        if o.type!='MESH': continue
        lo,hi=span(o)
        if lo[0]>x0-.01 and hi[0]<x1+.01 and lo[1]>-.40 and hi[1]<-.33 and lo[2]>1.11 and hi[2]<1.285: o.location=o.location; m=o.matrix_world.copy(); m.translation.y+=out; o.parent=None; o.matrix_world=m; n+=1
    body.COL=bpy.data.collections['camper']; w=mats.wood('drawer',(.34,.21,.11,1),(.24,.135,.062,1),4,(1,7,7),.6); y0,y1=-.66+out,-.372+out; x0+=.02; x1-=.02; body.box('drawer floor',((x0+x1)/2,(y0+y1)/2,1.140),(x1-x0,y1-y0,.010),w,.001)
    for a,b in((((x0+.005),(y0+y1)/2),(.010,y1-y0)),(((x1-.005),(y0+y1)/2),(.010,y1-y0)),(((x0+x1)/2,y0+.005),(x1-x0,.010))): body.box('drawer side',(a[0],a[1],1.198),(b[0],b[1],.115),w,.001)
    tin=mats.plain('tin',(.42,.41,.38,1),.35,.9,.5,rust=.3,mud=False); rag=mats.cloth('rag',(.30,.24,.15,1)); red=mats.plain('box red',(.20,.030,.018,1),.6,0,.5,mud=False)
    for i,(x,y) in enumerate(((-1.83,-.20),(-1.745,-.205),(-1.83,-.285))): q=body.lathe('tin',[(.0005,.0),(.036,.0),(.037,.003),(.0365,.095),(.037,.098),(.034,.098),(.033,.095),(.0005,.095)],tin,n=40); q.rotation_euler=(math.pi/2,0,i); q.location=(x,y,1.146)
    body.box('match box',(-1.665,-.19,1.167),(.085,.055,.040),red,.002,rot=(0,0,.3)); body.box('folded cloth',(-1.60,-.26,1.177),(.13,.15,.060),rag,.024,segs=6); print('drawer pieces',n)
S=dict(
 e_boards=dict(c=0,sun=(20,32),eye=(2.4,7.9,1.75),at=(-.18,.2,.97),lens=46,boards=True),
 p_back=dict(c=None,sun=(222,30),eye=(-6.55,-3.0,1.55),at=(-1.0,.02,.76),lens=52),
 p_front=dict(c=None,sun=(128,27),eye=(6.25,-4.35,1.50),at=(-.05,0,.72),lens=52),
 gate=dict(c=None,sun=(222,30),eye=(-5.1,-.75,1.15),at=(-2.6,0,.72),lens=52),
 e_back=dict(c=1,sun=(222,30),eye=(-7.1,-3.7,1.75),at=(-1.15,.05,1.12),lens=50),
 inside=dict(drawer=True,c=1,sun=(222,30),eye=(-2.95,-.03,1.62),at=(-.5,0,1.34),lens=21,expo=.45),
 e_front=dict(c=0,sun=(128,27),eye=(6.7,-4.7,1.80),at=(-.18,0,1.02),lens=52),
 e_awning=dict(c=0,sun=(160,34),eye=(2.6,-9.4,1.9),at=(-.55,-.9,.98),lens=47,awn=True))
big=len(sys.argv)>2; last='x'
for n in sys.argv[1].split(','):
    q=S[n]
    if q['c']!=last:
        scene.start(); scene.sky(); M=mats.all_(); body.truck(M); scene.studio(); last=q['c']
        if last is not None: shell.camper(M,last)
    if q.get('awn'): awning(M)
    bpy.data.objects['floor'].hide_render=n=='inside'
    if q.get('boards'): boards(); [setattr(o,'hide_render',True) for o in bpy.data.collections['awning'].objects] if 'awning' in bpy.data.collections else None
    if q.get('drawer'): drawer(M)
    scene.sun(*q['sun']); f=D+'n_'+n+('' if big else '_s'); scene.shot(f,q['eye'],q['at'],lens=q['lens'],res=(1600,900) if big else (800,450),spp=int(sys.argv[2]) if big else 14,expo=q.get('expo',-.22)); scene.plain(f)
