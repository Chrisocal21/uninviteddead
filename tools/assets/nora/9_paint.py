# color and fine relief of the full head onto the thin one's sheet
import sys, time; S=sys.argv[1]; D=S+'/'; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import numpy as np; from PIL import Image; Image.MAX_IMAGE_PIXELS=None; from scipy.spatial import cKDTree; import shapes as H
t0=time.time(); say=lambda *a: print(round(time.time()-t0,1),*a,flush=True); W,HH,STRIP=2048,2048,.875
d=np.load(D+'low.npz'); P,I=d['P'].astype(float),d['I'].astype(int); part=np.load(D+'seams.npz')['part']; uv=np.load(D+'uv.npz')['uv'].astype(float); uv=np.stack([uv[...,0],(1-uv[...,1])*STRIP],-1)
N=H.normals(P,I); key=np.concatenate([I.reshape(-1,1),np.round(uv.reshape(-1,2)*1e6)],1); k,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); T=inv.reshape(-1,3); vp=I.ravel()[first]; vu=uv.reshape(-1,2)[first]; X,V=P[vp],N[vp]; say('points',len(vp))
tri,bar,_=H.raster(vu[:,0]*W,vu[:,1]*HH,np.zeros(len(vu)),T,W,HH); ok=tri>=0; f=tri[ok]; b=bar[ok][...,None]; q=(X[T[f]]*b).sum(1); n=(V[T[f]]*b).sum(1); n/=np.linalg.norm(n,axis=1,keepdims=True); say('texels',len(q))
r=np.load(D+'cloud.npz'); RP,RN,RU,RI=r['P'],r['N'],r['U'],r['I']; c=RP[RI].mean(1); m=c[:,1]>-.93; RI=RI[m]; tree=cKDTree(c[m],balanced_tree=False,compact_nodes=False); say('tree')
_,ix=tree.query(q,k=6,workers=8); say('nearest'); best=np.full(len(q),1e9); col=np.zeros((len(q),3)); nn=np.zeros((len(q),3))
A=np.asarray(Image.fromarray(np.load(D+'color8k.npy',mmap_mode='r')[:]).reduce(2),np.float32)
for j in range(6):
    t=RI[ix[:,j]]; a,e1,e2=RP[t[:,0]].astype(float),(RP[t[:,1]]-RP[t[:,0]]).astype(float),(RP[t[:,2]]-RP[t[:,0]]).astype(float); w=q-a; d11=(e1*e1).sum(1); d12=(e1*e2).sum(1); d22=(e2*e2).sum(1); g1=(w*e1).sum(1); g2=(w*e2).sum(1); det=d11*d22-d12*d12+1e-20; s_=np.clip((d22*g1-d12*g2)/det,0,1); t_=np.clip((d11*g2-d12*g1)/det,0,1); o=np.maximum(s_+t_,1); s_/=o; t_/=o
    p=a+e1*s_[:,None]+e2*t_[:,None]; bb=np.stack([1-s_-t_,s_,t_],1)[...,None]; no=(RN[t]*bb).sum(1); no/=np.linalg.norm(no,axis=1,keepdims=True)+1e-9; dist=np.linalg.norm(p-q,axis=1)+np.where((no*n).sum(1)<.15,.05,0); m=dist<best; best[m]=dist[m]; u=(RU[t[m]]*bb[m]).sum(1); col[m]=H.sample(A,u[:,0],u[:,1]); nn[m]=no[m]
say('colors, mean distance',best.mean(),'worst',np.percentile(best,[95,99.5]))
# the frame three works out by itself from how the sheet lies on the face
E1,E2=X[T[:,1]]-X[T[:,0]],X[T[:,2]]-X[T[:,0]]; du1,du2=vu[T[:,1]]-vu[T[:,0]],vu[T[:,2]]-vu[T[:,0]]; det=du1[:,0]*du2[:,1]-du1[:,1]*du2[:,0]; det=np.where(np.abs(det)<1e-14,1e-14,det); fn=np.cross(E1,E2); fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12
# gradients of u and v along the surface
G=np.stack([E1,E2],1); M=np.einsum('nij,nkj->nik',G,G); Mi=np.linalg.pinv(M); gu=np.einsum('ni,nij,njk->nk',np.stack([du1[:,0],du2[:,0]],1),Mi,G); gv=np.einsum('ni,nij,njk->nk',np.stack([du1[:,1],du2[:,1]],1),Mi,G)
flat=lambda g: g-n*((g*n).sum(1,keepdims=True)); TT,BB=flat(gu[f]),flat(gv[f]); sc=1/np.sqrt(np.maximum((TT**2).sum(1),(BB**2).sum(1))+1e-20); TT*=sc[:,None]; BB*=sc[:,None]
cn=(nn*n).sum(1); r1,r2=(nn*TT).sum(1),(nn*BB).sum(1); a11,a12,a22=(TT*TT).sum(1),(TT*BB).sum(1),(BB*BB).sum(1); dd=a11*a22-a12*a12; dd=np.where(np.abs(dd)<1e-6,1e-6,dd); x=(a22*r1-a12*r2)/dd; y=(a11*r2-a12*r1)/dd; cn=np.maximum(cn,.12); tn=np.stack([x,-y,cn],1); tn[:,:2]=np.clip(tn[:,:2],-2.2,2.2); tn/=np.linalg.norm(tn,axis=1,keepdims=True)
C=np.zeros((HH,W,3)); C[ok]=col; Nn=np.zeros((HH,W,3)); Nn[ok]=tn; PP=np.full((HH,W),-1,np.int8); PP[ok]=part[f]; C=H.bleed(C,ok); Nn=H.bleed(Nn,ok); PP=H.bleed(PP,ok)
np.savez(D+'baked.npz',C=C.astype(np.float32),N=Nn.astype(np.float32),part=PP,ok=ok,T=T,vp=vp,vu=vu); say('done')
im=np.concatenate([C,Nn*127.5+127.5],1); Image.fromarray(np.clip(im,0,255).astype(np.uint8)).resize((1800,900),Image.LANCZOS).save(D+'baked.jpg',quality=88)
