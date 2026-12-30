# raw units, x to her left, y up, z forward. Cuts the eyeballs and the shoulders off the middle copy; says how much detail each place keeps.
import sys; S=sys.argv[1]; import numpy as np, json; from PIL import Image, ImageDraw; from scipy.ndimage import median_filter, gaussian_filter1d; from matplotlib.path import Path
D=S+'/'; d=np.load(D+'mid.npz'); B=d['P'].astype(float); I=d['I'].astype(int); P=np.stack([B[:,0],B[:,2],-B[:,1]],1); eyes={}; pic=[]
for s in (-1,1):
    e=np.load(D+f'eye{s}.npz'); z,col,x0,y0,K=e['z'],e['col'],float(e['x0']),float(e['y0']),float(e['K']); h,w=z.shape; g=np.nan_to_num(np.hypot(*np.gradient(z)))*K*.25
    # the pupil: the darkest round place near the middle
    lum=col.mean(-1); yy,xx=np.mgrid[0:h,0:w]; near=(np.hypot(xx-w/2,yy-h/2)<70)&(lum<38); cx,cy=np.median(xx[near]),np.median(yy[near])
    th=np.linspace(0,2*np.pi,96,endpoint=False); r=[]
    for t in th:
        lim=215 if abs(np.cos(t))>.9 else 130
        rr=np.arange(20,lim); q=g[np.clip((cy-np.sin(t)*rr).astype(int),0,h-1),np.clip((cx+np.cos(t)*rr).astype(int),0,w-1)]; k=np.flatnonzero(q>.42); r.append(rr[k[0]] if len(k) else lim)
    r=median_filter(np.array(r,float),5,mode='wrap'); r=gaussian_filter1d(r,1.0,mode='wrap'); poly=np.stack([cx+np.cos(th)*r,cy-np.sin(th)*r],1); im=Image.fromarray(np.clip(col,0,255).astype(np.uint8)); ImageDraw.Draw(im).line([tuple(p) for p in np.r_[poly,poly[:1]]],fill=(0,255,120),width=2); pic.append(np.asarray(im))
    XY=lambda p: np.stack([p[:,0]/K-.12+x0,y0+.08-p[:,1]/K],1); edge=XY(poly); mid=np.array([cx/K-.12+x0,y0+.08-cy/K])
    # the ball: as the model has it, seen through the opening
    ins=Path(poly*[1,1]).contains_points(np.stack([xx.ravel(),yy.ravel()],1)).reshape(h,w); small=Path((poly-[cx,cy])*.86+[cx,cy]).contains_points(np.stack([xx.ravel(),yy.ravel()],1)).reshape(h,w); q=np.stack([xx[small]/K-.12+x0,y0+.08-yy[small]/K,z[small]],1); A=np.c_[2*q,np.ones(len(q))]; f=np.linalg.lstsq(A,(q**2).sum(1),rcond=None)[0]; c=f[:3]; R=np.sqrt(f[3]+c@c); print('eye',s,'pupil at',np.round(mid,4),'ball',np.round(c,4),'R',round(R,4),'off by',np.round(np.abs(np.linalg.norm(q-c,axis=1)-R).max(),4))
    iris=[]; 
    for t in np.radians([-150,-120,-60,-30,0,180]):   # how wide the iris is: from brown to white
        rr=np.arange(40,110); q2=lum[np.clip((cy-np.sin(t)*rr).astype(int),0,h-1),np.clip((cx+np.cos(t)*rr).astype(int),0,w-1)]; iris.append(rr[np.argmax(np.gradient(gaussian_filter1d(q2,2)))])
    print('  iris',np.median(iris)/K,'opening from',np.round(edge.min(0),3),'to',np.round(edge.max(0),3)); eyes[s]=dict(edge=edge.tolist(),mid=mid.tolist(),c=c.tolist(),R=float(R),iris=float(np.median(iris)/K),px=[float(cx),float(cy)])
Image.fromarray(np.concatenate(pic,1)).save(D+'lidsedge.jpg',quality=88)
c=P[I].mean(1); drop=np.zeros(len(I),bool)
for s,e in eyes.items(): drop|=Path(e['edge']).contains_points(c[:,:2])&(c[:,2]>.30)&(np.linalg.norm(c-np.array([e['mid'][0],e['mid'][1],.40]),axis=1)<.14)
# hair or skin: by the colors of the full model, evened out over neighbors
from scipy.spatial import cKDTree; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
r=np.load(D+'cloud.npz'); tr=cKDTree(r['P']); _,ix=tr.query(P,k=6,workers=-1); C=np.median(r['c'][ix].astype(float),axis=1); lum=C@[.3,.59,.11]; sat=C[:,0]-C[:,2]; skin=((lum>92)&(sat>30)).astype(float)
e=np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]); G=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(P),)*2).tocsr(); G.data[:]=1; deg=np.asarray(G.sum(1)).ravel()
face=(P[:,2]>.15)&(np.abs(P[:,0])<.33)&(P[:,1]>-.25)&(P[:,1]<.52); skin[face]=1    # brows, lashes and nostrils are skin
for _ in range(25): skin=.35*skin+.65*(G@skin)/deg
for _ in range(3): skin=np.where(skin>.5,1.,0.); 
sk=skin[I].mean(1)>.5
f0=I[sk]; n,l=connected_components(coo_matrix((np.ones(len(f0)*2),(np.r_[f0[:,0],f0[:,1]],np.r_[f0[:,1],f0[:,2]])),shape=(len(P),)*2),directed=False); big=np.bincount(l[f0[:,0]]).argmax(); lone=sk.copy(); lone[sk]=l[f0[:,0]]!=big; sk&=~lone; print('skin faces',sk.sum(),'of',len(sk),'spots taken back',lone.sum())
wide=np.interp(c[:,1],[-.88,-.81,-.634,-.50,-.40],[.13,.18,.29,.38,.42])
drop|=sk&(c[:,1]<-.40)&((np.abs(c[:,0])>wide)|(c[:,2]<-.02)|(c[:,1]<-.88)); drop|=(~sk)&(c[:,1]<-.2)&(c[:,2]>-.12); T=I[~drop]; sT=sk[~drop]
# only the big connected piece
e=np.concatenate([T[:,[0,1]],T[:,[1,2]]]); n,l=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(P),)*2),directed=False); cnt=np.bincount(l[T[:,0]]); print('pieces with more than 200 faces',[(int(k),int(cnt[k])) for k in np.argsort(-cnt)[:6] if cnt[k]>200]); ok=l[T[:,0]]==cnt.argmax(); T,sT=T[ok],sT[ok]
v,T=np.unique(T,return_inverse=True); T=T.reshape(-1,3); Q=P[v]
near=np.min([np.linalg.norm((Q-np.array([e['mid'][0],e['mid'][1],.44]))*[.8,1.15,1],axis=1) for e in eyes.values()],0); face=(Q[:,2]>.18)&(Q[:,1]>-.24)&(Q[:,1]<.62)
sm=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
w=np.where(face,.42,1.0); nose=np.linalg.norm((Q-[0,.10,.60])*[1,.8,.7],axis=1); mouth=np.linalg.norm((Q-[0,-.02,.52])*[.7,1.2,.7],axis=1); ear=np.min([np.linalg.norm((Q-[k*.38,.20,.0])*[.7,.7,1],axis=1) for k in (-1,1)],0)
w=np.minimum(w,.10+.5*sm(.075,.17,near)); w=np.minimum(w,.26+.4*sm(.05,.14,nose)); w=np.minimum(w,.26+.4*sm(.06,.14,mouth)); w=np.minimum(w,.45+.5*sm(.06,.16,ear))
np.savez(D+'cut.npz',P=Q,I=T,w=w,skin=sT); json.dump(eyes,open(D+'eyes.json','w')); print('left',len(Q),len(T))
