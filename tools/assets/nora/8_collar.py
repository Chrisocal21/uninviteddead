# Finds the old face and neck on the body by their color, and shows the collar without them.
import sys; S=sys.argv[1]; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import numpy as np; from PIL import Image; import shapes as H; from shapes import pieces
from collections import defaultdict
j,acc,img=H.load(sys.argv[2]); p=j['meshes'][0]['primitives'][0]; O=acc(p['attributes']['POSITION']).astype(float); T=acc(p['indices']).reshape(-1,3).astype(int); UV=acc(p['attributes']['TEXCOORD_0']).astype(float); A=np.asarray(img(0),float); u,inv,tl,k=pieces(O,T)
m=T[tl==1]; q=O[m].mean(1)
# color of each face: 15 places inside it
g=[(a/5,b/5,1-a/5-b/5) for a in range(6) for b in range(6-a)]; g=(np.array(g)*.82+.06); col=np.stack([H.sample(A,*(UV[m]*w[None,:,None]).sum(1).T) for w in g],1)
r,gg,b=col[...,0],col[...,1],col[...,2]; sk=(r>95)&(r>b*1.22)&(gg>b*.98)&(gg/r>.55)&(gg/r<.9); part=sk.mean(1); top=(q[:,1]>.829)
near=(abs(q[:,0])<.075)&(q[:,1]>.70); skin=near&((part>.5)|top)
# only what hangs together with the face
e=defaultdict(list); w=inv[m]
for f in np.flatnonzero(skin):
    for a,b_ in ((0,1),(1,2),(2,0)): e[tuple(sorted((w[f,a],w[f,b_])))].append(f)
adj=defaultdict(set)
for fs in e.values():
    for f in fs: adj[f]|=set(fs)
st=[int(np.flatnonzero(skin&(abs(q[:,1]-.85)<.01)&(q[:,2]>.02))[0])]; seen=set(st)
while st:
    f=st.pop()
    for h in adj[f]:
        if h not in seen: seen.add(h); st.append(h)
sel=np.zeros(len(m),bool); sel[list(seen)]=True; print('skin faces',skin.sum(),'joined to the face',sel.sum(),'long ones',[(int(f),np.round(O[m[f]],3).tolist()) for f in np.flatnonzero(near) if np.ptp(O[m[f]][:,1])>.035][:5])
rest=np.flatnonzero(~sel); near2=[f for f in rest if q[f,1]>.70 and abs(q[f,0])<.12]
# the edge that is left
cnt=defaultdict(int); dirn={}
for f in rest:
    for a,b_ in ((0,1),(1,2),(2,0)): cnt[tuple(sorted((w[f,a],w[f,b_])))]+=1; dirn[tuple(sorted((w[f,a],w[f,b_])))]=(w[f,a],w[f,b_])
open_=[dirn[x] for x,c in cnt.items() if c==1 and u[list(x)][:,1].min()>.70 and abs(u[list(x)][:,0]).max()<.09]; nxt=defaultdict(list); [nxt[a].append(b_) for a,b_ in open_]
loops=[]; used=set()
for a,b_ in open_:
    if (a,b_) in used: continue
    l=[a]; c=(a,b_)
    while c not in used:
        used.add(c); l.append(c[1]); n=[x for x in nxt[c[1]] if (c[1],x) not in used]
        if not n: break
        c=(c[1],n[0])
    loops.append(l)
for l in sorted(loops,key=len,reverse=True)[:5]: z=u[l]; print('edge of',len(l),'closed' if l[0]==l[-1] else 'open','x',np.round([z[:,0].min(),z[:,0].max()],3),'y',np.round([z[:,1].min(),z[:,1].max()],3),'z',np.round([z[:,2].min(),z[:,2].max()],3))
L=max(loops,key=len); np.savez(S+'/hole.npz',sel=np.flatnonzero(tl==1)[sel],loop=u[L],part=part)
K=7000; x0,x1,y0,y1=-.105,.105,.725,.875; F=m[near2]; out=[]
for ax,sg in ((0,1),(2,-1)):
    X=(O[:,ax]*sg-x0)*K; Y=(y1-O[:,1])*K; dep=O[:,2] if ax==0 else -O[:,0]*sg; h,ww=int((y1-y0)*K),int((x1-x0)*K); tri,bar,z=H.raster(X,Y,dep,F,ww,h); ok=tri>=0; o=np.full((h,ww,3),(200.,0,200)); t=F[tri[ok]]; bb=bar[ok]; uv=(UV[t]*bb[...,None]).sum(1); o[ok]=np.clip(H.sample(A,uv[:,0],uv[:,1])*1.7+12,0,255); ed=(bar.min(-1)<.03)&ok; o[ed]=o[ed]*.6+np.array([0,120,160])*.4; out.append(o)
Image.fromarray(np.concatenate(out,1).astype(np.uint8)).resize((1838,656),Image.LANCZOS).save(S+'/hole.jpg',quality=88)
