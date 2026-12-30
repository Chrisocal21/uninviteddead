# The thin head onto her body: one file the game can load. python build.py <scratch> <her.glb as it was> <out.glb>
import sys, io, json, struct; S,SRC,OUT=sys.argv[1:4]; D=S+'/'; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import numpy as np; from PIL import Image; from scipy.spatial import cKDTree; from scipy.sparse import coo_matrix; from scipy.ndimage import gaussian_filter; import shapes as H
sm=H.smooth; K,TY,TZ=.112,.8415,-.0225; to=lambda p: np.asarray(p,float)*K+[0,TY,TZ]; SIZE=1024
j,acc,img=H.load(SRC); at=j['meshes'][0]['primitives'][0]['attributes']; P,N,UV,JO,WE=(acc(at[k]) for k in ('POSITION','NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0')); P=P.astype(float); UV=UV.astype(float); I=acc(j['meshes'][0]['primitives'][0]['indices']).reshape(-1,3).astype(int); tex=np.asarray(img(0),float)
WE=WE.astype(float)/(255 if WE.dtype==np.uint8 else 65535 if WE.dtype==np.uint16 else 1); joints=j['skins'][0]['joints']; nodes=j['nodes']; names=[nodes[n]['name'].split(':')[1] for n in joints]; HEAD,NECK,SP2=(names.index(n) for n in ('Head','Neck','Spine2')); IBM=acc(j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1).astype(float)
W52=np.zeros((len(P),len(names))); [np.add.at(W52,(np.arange(len(P)),JO[:,q].astype(int)),WE[:,q]) for q in range(4)]
# ---- what goes from the old body: its face and neck (found by color), and every loose piece that hangs on the head
from shapes import pieces
u,inv,tl,k_=pieces(P,I); old=np.zeros(len(I),bool); old[np.load(D+'hole.npz')['sel']]=True
for t in range(k_):
    m=tl==t; v=np.unique(I[m])
    if m.sum()<2000 and W52[v,HEAD].mean()+W52[v,NECK].mean()>.35: old|=m
y=P[I][:,:,1]; old|=(y.max(1)>.83)&(y.min(1)<.76)&(np.abs(P[I][:,:,0]).max(1)<.09)                  # one stray sliver from her chin to the coat
skinold=np.zeros(len(I),bool); skinold[np.load(D+'hole.npz')['sel']]=True
# ---- the new head in the body's measure
b=np.load(D+'baked.npz'); T,vp,vu=b['T'],b['vp'],b['vu']; low=np.load(D+'low.npz'); part=np.load(D+'seams.npz')['part']; raw=low['P'].astype(float); F=low['I'].astype(int); q=to(raw); kind=np.zeros(len(raw),int); np.maximum.at(kind,F.ravel(),np.repeat(part,3)); isskin=np.zeros(len(raw),bool); isskin[np.unique(F[part==0])]=True; onlyskin=isskin&(kind==0)
e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); A=coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(q),)*2).tocsr(); A.data[:]=1; dg=np.asarray(A.sum(1)).ravel()
# the neck and chest take the place of the old ones, a hair's breadth behind the edge of the shirt
O=P[I[skinold]]; g=[(a/14,c/14,1-a/14-c/14) for a in range(15) for c in range(15-a)]; g=np.array(g); dots=np.einsum('gk,tkd->tgd',g,O).reshape(-1,3); fn=np.cross(O[:,1]-O[:,0],O[:,2]-O[:,0]); fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12; dn=np.repeat(fn,len(g),0); dw=np.einsum('gk,tkj->tgj',g,W52[I[skinold]]).reshape(-1,W52.shape[1]); sel=dots[:,1]<.835; tree=cKDTree(dots[sel]); dots,dn,dw=dots[sel],dn[sel],dw[sel]
lowpart=onlyskin&(q[:,1]<.83); ds,ix=tree.query(q); c,n=dots[ix],dn[ix]; dl=q-c; al=(dl*n).sum(1,keepdims=True); tan=dl-al*n; goal=c+tan-n*(.0007+.40*np.linalg.norm(tan,axis=1,keepdims=True)); w=np.where(lowpart,sm(.8185,.8055,q[:,1]-.10*np.clip(q[:,2]-.004,0,.03)),0); mv=(goal-q)*w[:,None]
for _ in range(6): mv=np.where(lowpart[:,None]&(w>0)[:,None],.4*mv+.6*(A@mv)/dg[:,None],mv)
q+=mv; print('neck moved up to',np.abs(mv).max().round(4))
W=np.zeros((len(q),len(names)+4)); W[:,HEAD]=1; nw=dw[ix]; m=onlyskin&(q[:,1]<.842); t=sm(.842,.826,q[:,1])*m; W[:,:len(names)]=W[:,:len(names)]*(1-t[:,None])+nw*t[:,None]
for _ in range(4): W=np.where(m[:,None],.5*W+.5*(A@W)/dg[:,None],W)
# the tail: slimmer, shorter, and over the hood
tail=np.zeros(len(q),bool); tail[np.unique(F[part==2])]=True; y0=q[:,1].copy(); s=np.clip((.8415-y0)/.089,0,1); zc=np.interp(-y0,[-.846,-.84,-.831,-.823,-.8074,-.79,-.776,-.76,-.7525],[-.071,-.071,-.066,-.0645,-.0674,-.0677,-.0685,-.0683,-.0668]); L=.074; yn=.8415-s*L; zn=np.interp(-yn,[-.8415,-.834,-.826,-.816,-.803,-.79,-.778,-.767],[-.071,-.0765,-.0855,-.0935,-.0985,-.0995,-.0985,-.0965]); th=1-.42*sm(.02,.3,s); wd=1-.44*sm(.0,.3,s); below=tail&(y0<.8415)
q[below]=np.stack([q[below,0]*wd[below]+.004*np.sin(s[below]*2.4),yn[below]+(0),zn[below]+(q[below,2]-zc[below])*th[below]],1)
hm=1-.5*sm(.15,1,s); W[tail]=0; W[tail,HEAD]=hm[tail]; W[tail,NECK]=(1-hm[tail])*.45; W[tail,SP2]=(1-hm[tail])*.55
nape=onlyskin&(q[:,1]<.8295)&(q[:,2]<-.0440-.25*np.clip(q[:,1]-.82,0,.02)); gone=nape[F].any(1)&(part==0); E_=[(0,1),(1,2),(2,0)]; was=np.stack([np.linalg.norm(raw[F[:,a]]-raw[F[:,b_]],axis=1)*K for a,b_ in E_],1); now=np.stack([np.linalg.norm(q[F[:,a]]-q[F[:,b_]],axis=1) for a,b_ in E_],1); web=(now/was).max(1)>1.9; web&=(q[F].min(1)[:,1]<.8385)&tail[F].any(1); web|=tail[F].any(1)&(isskin&~tail)[F].any(1); gone|=web; print('nape faces out',gone.sum(),'of them web to the tail',web.sum())
# ---- eyes: a ball behind each opening, and lids that turn about its middle
eyes=json.load(open(D+'eyes.json')); extra={}; ball={}
for s_,side in ((-1,'Right'),(1,'Left')):
    e_=eyes[str(s_)]; c=to([e_['mid'][0]*.6+e_['c'][0]*.4,e_['mid'][1]*.45+e_['c'][1]*.55,e_['c'][2]]); R=.0745*K; ball[s_]=(c,R)
    for what in ('Eye','Lid'):
        M=np.eye(4); M[:3,3]=c; Lm=IBM[HEAD]@M; i=len(nodes); nodes.append({'name':f'mixamorig:{side}{what}','matrix':[float(v) for v in Lm.T.ravel()]}); nodes[joints[HEAD]].setdefault('children',[]).append(i); joints.append(i); extra[s_,what]=len(joints)-1; IBM=np.concatenate([IBM,np.linalg.inv(M)[None]])
bd=[tuple(x) for x in e]; ks=set(bd); rim=[(a,b_) for a,b_ in bd if (b_,a) not in ks]; nxt=dict((a,b_) for a,b_ in rim); addP,addF,addUV,addW=[],[],[],[]
where={int(v):i for i,v in enumerate(vp)}
for s_ in (-1,1):
    c,R=ball[s_]; d=q-c; r=np.linalg.norm(d,axis=1); near=onlyskin&(r<R*1.9)&(d[:,2]>-.2*R); push=near&(r<R*1.022); q[push]=c+d[push]/r[push,None]*R*1.022; print('eye',s_,'pushed off the ball',push.sum())
    d=q-c; r=np.linalg.norm(d,axis=1); el=np.degrees(np.arctan2(d[:,1],d[:,2])); st=[a for a,_ in rim if np.linalg.norm(q[a]-c)<R*1.45 and q[a,2]>c[2]]; loop=[st[0]]
    while nxt[loop[-1]]!=st[0]: loop.append(nxt[loop[-1]])
    loop=np.array(loop); lx=q[loop,0]; mid=(lx.min()+lx.max())/2; hw=(lx.max()-lx.min())/2; up=np.interp(q[:,0],*(lambda o:(lx[o],q[loop,1][o]))(np.argsort(lx))); 
    # how much the upper lid takes along: all of its edge, nothing at the brow or the corners
    top=q[loop][q[loop,1]>np.median(q[loop,1])]; o=np.argsort(top[:,0]); ey=np.interp(q[:,0],top[o,0],top[o,1]); ang=np.degrees(np.arctan2(d[:,1],d[:,2]))-np.degrees(np.arctan2(ey-c[1],np.sqrt(np.maximum(R*R-(q[:,0]-c[0])**2-(ey-c[1])**2,1e-9)))); across=1-sm(.72,1.12,np.abs(q[:,0]-mid)/hw)
    lw=np.where(near&(ang>-2.5)&(d[:,2]>0),sm(26,1.5,ang)*across,0); lo=loop[(q[loop,1]<ey[loop]-.25*(ey[loop]-q[loop,1].min()))]; lw[lo]=0; W[:,HEAD]=np.where(lw>0,1-lw,W[:,HEAD]); W[:,extra[s_,'Lid']]=lw; print('  lid points',(lw>0).sum(),'opening',len(loop),'edge up to deg',np.degrees(np.arctan2(top[:,1].max()-c[1],R)).round(1),'down',np.degrees(np.arctan2(q[loop,1].min()-c[1],R)).round(1))
    # the edge of the lids goes in to the ball
    base=len(q)+sum(len(x) for x in addP); inn=c+(q[loop]-c)/np.linalg.norm(q[loop]-c,axis=1,keepdims=True)*R*.985; addP.append(inn); addW.append(W[loop]); addUV.append(np.array([vu[where[int(v)]] for v in loop])); n_=len(loop); addF+= [(loop[i],loop[(i+1)%n_],base+i) for i in range(n_)]+[(loop[(i+1)%n_],base+(i+1)%n_,base+i) for i in range(n_)]
Q=np.concatenate([q]+addP); WW=np.concatenate([W]+addW); FF=np.concatenate([F,np.array(addF)]); alive=np.r_[~gone,np.ones(len(addF),bool)]; f=np.cross(Q[FF[len(F):]][:,1]-Q[FF[len(F):]][:,0],Q[FF[len(F):]][:,2]-Q[FF[len(F):]][:,0]); NN=H.normals(Q,FF)
if (NN[:len(q)][onlyskin&(q[:,2]>.02)][:,2].mean()<0): FF=FF[:,::-1]; T=T[:,::-1]; NN=-NN
vs=np.r_[vp,np.arange(len(q),len(Q))]; VUV=np.concatenate([vu]+addUV); look={int(v):i for i,v in enumerate(vs)}; TT=np.concatenate([T,np.array([[look[int(v)] for v in t] for t in FF[len(F):]])])
class M2(H.Mesh): pass
TT=TT[alive]; m=H.Mesh(); W4=np.argsort(-WW,axis=1)[:,:4]; wt=np.take_along_axis(WW,W4,1); m.add(Q[vs],TT,VUV,NN[vs],[(W4[vs][:,i],wt[vs][:,i]) for i in range(4)]); print('head',len(TT))
# ---- the strip of the sheet below the head
B=lambda x0,x1: (x0/SIZE,(896+4)/SIZE,x1/SIZE,(1024-4)/SIZE); EYEB,STEEL,SILVER,LOCK=B(4,124),B(132,156),B(164,188),B(200,456); box=lambda bx,u_,v_: np.stack([bx[0]+np.asarray(u_)*(bx[2]-bx[0]),bx[1]+np.asarray(v_)*(bx[3]-bx[1])],-1)
for s_ in (-1,1):
    c,R=ball[s_]; a=np.radians([0,11,20.5,26,36,50,68]); n_=16; t=np.arange(n_)*2*np.pi/n_; r=R*np.sin(a); X=(r[:,None]*np.cos(t)).ravel(); Y=(r[:,None]*np.sin(t)).ravel(); dd=np.repeat(r,n_); ir=.0285*K; Z=np.sqrt(np.maximum(R*R-dd*dd,0))+.00040*np.clip(1-(dd/(ir*1.05))**2,0,1); p=np.stack([X,Y,Z],1); t2=H.grid(n_,len(a),True); no=H.normals(p,t2)
    if no[:,2].mean()<0: t2=t2[:,::-1]; no=-no
    no[:n_]=(0,0,1); half=R*np.sin(a[-1]); m.add(p+c,t2,box(EYEB,.5+X/half*.5,.5-Y/half*.5),no,[(extra[s_,'Eye'],1.)])
# where the side of her head is, for the glasses and the rings
Vq=q[F[part<2]]
def side(y,z,s_):
    a,b_,c=Vq[:,0],Vq[:,1],Vq[:,2]; d=(b_[:,1]-a[:,1])*(c[:,2]-a[:,2])-(c[:,1]-a[:,1])*(b_[:,2]-a[:,2]); d=np.where(np.abs(d)<1e-14,1e-14,d); w1=((y-a[:,1])*(c[:,2]-a[:,2])-(c[:,1]-a[:,1])*(z-a[:,2]))/d; w2=((b_[:,1]-a[:,1])*(z-a[:,2])-(y-a[:,1])*(b_[:,2]-a[:,2]))/d; ok=(w1>=0)&(w2>=0)&(w1+w2<=1); x=a[:,0]+w1*(b_[:,0]-a[:,0])+w2*(c[:,0]-a[:,0]); x=x[ok]*s_; return x.max() if len(x) else .03
Fq=q[F[(part==0)&~gone]]
def front(x,y):
    a,b_,c=Fq[:,0],Fq[:,1],Fq[:,2]; d=(b_[:,1]-a[:,1])*(c[:,0]-a[:,0])-(c[:,1]-a[:,1])*(b_[:,0]-a[:,0]); d=np.where(np.abs(d)<1e-14,1e-14,d); w1=((y-a[:,1])*(c[:,0]-a[:,0])-(c[:,1]-a[:,1])*(x-a[:,0]))/d; w2=((b_[:,1]-a[:,1])*(x-a[:,0])-(y-a[:,1])*(b_[:,0]-a[:,0]))/d; ok=(w1>=0)&(w2>=0)&(w1+w2<=1); z=a[:,2]+w1*(b_[:,2]-a[:,2])+w2*(c[:,2]-a[:,2]); return z[ok].max() if ok.any() else -1
def wire(C,r,sides=5,closed=False,sw=STEEL): p,t,n=H.tube(C,r,sides,closed); m.add(p,t,np.tile(box(sw,.5,.5),(len(p),1)),n,[(HEAD,1.)])
ey=(ball[-1][0][1]+ball[1][0][1])/2-.0012; zf=max(ball[s_][0][2]+ball[s_][1] for s_ in (-1,1))+.0050; t=np.arange(26)*2*np.pi/26; mx=(ball[-1][0][0]+ball[1][0][0])/2
lens=[]; GAP=0.0
for s_ in (-1,1):
    c,k=np.cos(t),np.sin(t); ex=2/2.7; x=.0137*np.sign(c)*np.abs(c)**ex; yy=.0112*np.sign(k)*np.abs(k)**ex; yy=np.where(yy>0,yy*.90,yy)+.0004*c; px=.0172+x; z=zf-1.15*np.maximum(px-.006,0)**2/.05-.0010*np.maximum(-yy,0)/.01; GAP=max(GAP,max(front(mx+s_*a_,ey+b__)+.0013-c_ for a_,b__,c_ in zip(px,yy,z)))
GAP=min(GAP,.006); print('glasses moved forward',round(GAP,4)); zf+=0
for s_ in (-1,1):
    c,k=np.cos(t),np.sin(t); ex=2/2.7; x=.0137*np.sign(c)*np.abs(c)**ex; yy=.0112*np.sign(k)*np.abs(k)**ex; yy=np.where(yy>0,yy*.90,yy)+.0004*c; px=.0172+x; z=zf-1.15*np.maximum(px-.006,0)**2/.05-.0010*np.maximum(-yy,0)/.01; need=max(front(mx+s_*a_,ey+b__)+.0013-c_ for a_,b__,c_ in zip(px,yy,z)); lens.append(need); z=z+GAP; wire(np.stack([mx+s_*px,ey+yy,z],1),.00058,4,True)
    hy=ey+.0052; hz=zf+GAP-1.15*(.0309-.006)**2/.05; pts=[(mx+s_*.0304,hy,hz+.0002)]
    for zz,yy_ in ((hz-.006,hy+.0004),(.016,hy+.0008),(.004,hy+.0013),(-.012,hy+.0020)): pts.append((s_*(max(side(yy_,zz,s_),.0325)+.0010),yy_,zz))
    wire(H.curve(pts,11),.00058,4)
wire(H.curve([(mx-.0040,ey+.0030,zf+GAP-.0002),(mx-.0020,ey+.0044,zf+GAP+.0008),(mx,ey+.0049,zf+GAP+.0011),(mx+.0020,ey+.0044,zf+GAP+.0008),(mx+.0040,ey+.0030,zf+GAP-.0002)],7),.00062,4)
t=np.arange(14)*2*np.pi/14
for s_ in (-1,1):
    ears=raw[(np.abs(raw[:,0])>.33)&(raw[:,0]*s_>0)&(raw[:,1]<.16)&(raw[:,1]>.03)&(raw[:,2]>-.02)&(raw[:,2]<.16)&onlyskin]; lb=to(ears[np.argsort(ears[:,1])[:4]].mean(0)); print('ear lobe',s_,lb.round(4)); wire(np.stack([np.full(14,lb[0]+s_*.0006),lb[1]+.0012-.0040+.0042*np.cos(t),lb[2]+.0040*np.sin(t)],1),.00048,4,True,SILVER)
# loose strands in front of the ears, as in her drawing
def lock(pts,w0,s_,seed,wave):
    n_=15; C=H.curve(pts,n_); k=np.linspace(0,1,n_); side_=np.array([s_*.8,0,.6]); fwd=np.array([-s_*.6,0,.8]); C=C+fwd*(wave*np.sin(k*np.pi*2.3+seed)*sm(0,.4,k))[:,None]+side_*(wave*.5*np.sin(k*np.pi*1.9+seed*2)*sm(0,.4,k))[:,None]
    r=w0*np.interp(k,[0,.12,.55,1],[.55,1,.8,.12]); D_,A_,B_=H.frames(C); out=side_/np.linalg.norm(side_); a=np.cross(D_,out); a/=np.linalg.norm(a,axis=1,keepdims=True); up_=np.cross(a,D_); up_*=np.sign(up_@out)[:,None]; R4=[(-1,0),(0,.6),(1,0),(0,-.6)]
    p=np.concatenate([C+(a*x_+up_*y_)*r[:,None] for x_,y_ in R4]); n=np.concatenate([a*x_+up_*y_ for x_,y_ in R4]); t_=[]
    for q_ in range(4):
        for i in range(n_-1): o_,w_=q_*n_+i,((q_+1)%4)*n_+i; t_+=[(o_,o_+1,w_),(w_,o_+1,w_+1)]
    t_=np.array(t_); f_=np.cross(p[t_[:,1]]-p[t_[:,0]],p[t_[:,2]]-p[t_[:,0]]); t_=t_ if (f_*n[t_[:,0]]).sum()>0 else t_[:,::-1]; m.add(p,t_,box(LOCK,np.repeat([.0,.12,.24,.12],n_)+seed%4*.25,np.tile(k,4)),n,[(HEAD,1.)])
for s_ in (-1,1):
    at_=lambda ry,rz,off: (lambda p:(s_*(side(p[1],p[2],s_)+off),p[1],p[2]))(to([0,ry,rz]))
    lock([at_(.45,.235,-.0014),at_(.38,.268,.0008),at_(.27,.272,.0022),at_(.14,.255,.0028),at_(-.01,.235,.0016)],.00105,s_,1 if s_<0 else 2,.0016); lock([at_(.36,.175,-.0014),at_(.30,.195,.0010),at_(.20,.20,.0024),at_(.08,.19,.0022)],.0008,s_,3 if s_<0 else 4,.0012)
HP,HN,HU,HJ,HW,HT=m.done(); HU=HU.copy(); print('head with eyes, glasses and strands: triangles',len(HT),'points',len(HP))
# ---- the sheet
C,Nm,pt=b['C'].astype(float),b['N'].astype(float),b['part']; hc=np.median(C[(pt>0)&b['ok']],0); lm=C@[.3,.59,.11]; bad=(pt==2)&(lm>70); bad=np.asarray(gaussian_filter(bad.astype(float),6)>.12)&(pt==2); g0=np.random.default_rng(3); st0=gaussian_filter(g0.normal(0,1,C.shape[:2]),(1.2,18)); st0/=st0.std(); C=np.where(bad[...,None],hc*(1+.22*st0[...,None]),C); print('tail texels that were skin',bad.sum()); half2=lambda a: a.reshape(SIZE,2,SIZE,2,-1).mean((1,3)); sheet=half2(C); nr=half2(Nm); nr/=np.linalg.norm(nr,axis=-1,keepdims=True); hair=half2((pt>0).astype(float)[...,None])[...,0]; ys=slice(896,1024); nr[ys]=(0,0,1)
hc=np.median(C[(pt>0)&b['ok']],0); e_=np.load(D+'eye-1.npz'); col=e_['col']; ek=eyes['-1']; cx,cy=ek['px']; n_=240; yy,xx=np.mgrid[0:n_,0:n_]; ha=.0745*np.sin(np.radians(68)); X=(xx+.5-n_/2)/(n_/2)*ha; Y=(yy+.5-n_/2)/(n_/2)*ha; r=np.hypot(X,Y); th=np.arctan2(Y,X); ph=float(e_['K']); ty=np.where(Y<0,-Y,Y); look_=lambda x,y: H.sample(col,(cx+x*ph)/col.shape[1],(cy+y*ph)/col.shape[0]); ir=.0287
px=look_(np.where(r<ir,X,0),np.where(r<ir,np.minimum(ty,.0235),0)); white=np.array([186.,176,170]); wh=white*(1-.10*sm(.03,.065,r))[...,None]*(1-np.array([0,.05,.07])*sm(.032,.062,np.abs(X))[...,None]); edge=sm(ir*.94,ir*1.03,r)[...,None]; ring=1-.35*np.exp(-((r-ir*.97)/.0028)**2); eye=(px*(1-edge)+wh*edge)*ring[...,None]; shade=1-.50*sm(.008,-.026,Y); eye=eye*shade[...,None]; glint=np.exp(-(((X+.0095)**2+(Y+.0105)**2)/.0030**2)**2)[...,None]; eye=eye+(245-eye)*glint*.7
def fill(bx,pic): x0,y0,x1,y1=[int(round(v*SIZE)) for v in bx]; sheet[y0-3:y1+3,x0-3:x1+3]=np.asarray(Image.fromarray(np.clip(pic,0,255).astype(np.uint8)).resize((x1-x0+6,y1-y0+6),Image.LANCZOS),float)
fill(EYEB,eye); fill(STEEL,np.full((8,8,3),(96.,92,88))); fill(SILVER,np.full((8,8,3),(176.,172,166))); rg=np.random.default_rng(5); st_=gaussian_filter(rg.normal(0,1,(128,256)),(26,.8)); st_/=st_.std(); fill(LOCK,hc*(1.15+.28*st_[...,None]))
np.save(D+'haircolor.npy',hc)
lum=sheet@[.3,.59,.11]; rough=np.where(hair>.5,.62,.56); red=np.clip((sheet[...,0]-sheet[...,1])/70-.95,0,1)*(hair<.5); rough-=.10*red; orm=np.zeros((SIZE,SIZE,3)); orm[...,1]=rough*255
def put(bx,ro,me): x0,y0,x1,y1=[int(round(v*SIZE)) for v in bx]; orm[y0-4:y1+4,x0-4:x1+4]=(0,ro*255,me*255)
put(EYEB,.14,0); put(STEEL,.34,.75); put(SILVER,.28,.85); put(LOCK,.62,0); orm=np.asarray(Image.fromarray(np.clip(orm,0,255).astype(np.uint8)).resize((256,256),Image.BOX))
face=(hair<.02)&(np.arange(SIZE)[:,None]<890)&(sheet.sum(-1)>330); new=np.median(sheet[face],0); oc=np.load(D+'hole.npz'); m_=I[skinold]; mc=m_[(P[m_].mean(1)[:,1]>.83)&(P[m_].mean(1)[:,2]>0)]; ov=np.median(H.sample(tex,*UV[mc].mean(1).T),0); hd=(np.abs(P[I].mean(1)[:,0])>.40); hv=np.median(H.sample(tex,*UV[I[hd]].mean(1).T),0); print('skin: new',new.round(),'old face',ov.round(),'hands',hv.round())
TONE=np.array([float(x) for x in sys.argv[4].split(',')]) if len(sys.argv)>4 else np.ones(3); sheet[:892]*=1+(TONE-1)*(1-hair[:892,:,None])
# ---- the body without its old head
F2=I[~old]; used,BT=np.unique(F2,return_inverse=True); BT=BT.reshape(-1,3); hands=np.zeros(1)
nm=np.clip(nr*[1,1,1]*127.5+127.5,0,255).astype(np.uint8); body=dict(P=P[used],N=N[used],UV=UV[used],J=JO[used],W=WE[used],T=BT); head=dict(P=HP,N=HN,UV=HU,J=HJ,W=HW,T=HT); print('body',len(BT))
data,views,accs=b'',[],[]
def view(x,target=None):
    global data
    data+=b'\0'*(-len(data)%4); v={'buffer':0,'byteOffset':len(data),'byteLength':len(x)}; v.update({'target':target} if target else {}); views.append(v); data+=x; return len(views)-1
def ac(a,kd,comp,target=34962,norm=False,bx=False): accs.append({'bufferView':view(a.tobytes(),target),'componentType':comp,'count':len(a) if kd!='SCALAR' else a.size,'type':kd,**({'normalized':True} if norm else {}),**({'min':[float(v) for v in a.min(0)],'max':[float(v) for v in a.max(0)]} if bx else {})}); return len(accs)-1
def prim(x,mat):
    w=np.round(x['W']/x['W'].sum(1,keepdims=True)*255).astype(int); w[np.arange(len(w)),w.argmax(1)]+=255-w.sum(1); n=x['N']/(np.linalg.norm(x['N'],axis=1,keepdims=True)+1e-9); jt=np.where(w>0,x['J'],0)
    return {'attributes':{'POSITION':ac(x['P'].astype('<f4'),'VEC3',5126,bx=True),'NORMAL':ac(n.astype('<f4'),'VEC3',5126),'TEXCOORD_0':ac(x['UV'].astype('<f4'),'VEC2',5126),'JOINTS_0':ac(jt.astype(np.uint8),'VEC4',5121),'WEIGHTS_0':ac(w.astype(np.uint8),'VEC4',5121,norm=True)},'indices':ac(x['T'].astype('<u2').ravel(),'SCALAR',5123,34963),'material':mat}
pr=[prim(body,0),prim(head,1)]; j['skins'][0]['inverseBindMatrices']=ac(IBM.transpose(0,2,1).astype('<f4').reshape(-1,16),'MAT4',5126,None); pics=[]
def pic(im,**how): x=io.BytesIO(); im.save(x,**how); pics.append({'bufferView':view(x.getvalue()),'mimeType':'image/'+how['format'].lower()}); print(how['format'],len(x.getvalue()))
raw0=io.BytesIO(); pic(img(0),format='JPEG',quality=92); sh=Image.fromarray(np.clip(sheet,0,255).astype(np.uint8)); pic(sh,format='WEBP',quality=90,method=6); pic(Image.fromarray(nm),format='WEBP',quality=88,method=6); pic(Image.fromarray(orm),format='PNG',optimize=True); sh.save(D+'sheet.png'); Image.fromarray(nm).save(D+'relief.png')
wb=lambda i:{'sampler':0,'extensions':{'EXT_texture_webp':{'source':i}}}
j.update(meshes=[{'name':'her','primitives':pr}],images=pics,samplers=[{'magFilter':9729,'minFilter':9987}],textures=[{'sampler':0,'source':0},wb(1),wb(2),{'sampler':0,'source':3}],extensionsUsed=['EXT_texture_webp'],extensionsRequired=['EXT_texture_webp'],materials=[{'name':'body','doubleSided':True,'pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0}},{'name':'head','doubleSided':True,'pbrMetallicRoughness':{'baseColorTexture':{'index':1},'metallicRoughnessTexture':{'index':3}},'normalTexture':{'index':2}}],accessors=accs,bufferViews=views); j.pop('animations',None)
data+=b'\0'*(-len(data)%4); j['buffers']=[{'byteLength':len(data)}]; t=json.dumps(j,separators=(',',':')).encode(); t+=b' '*(-len(t)%4); open(OUT,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(t)+len(data))+struct.pack('<I4s',len(t),b'JSON')+t+struct.pack('<I4s',len(data),b'BIN\0')+data); print(OUT.split('/')[-1],28+len(t)+len(data))
