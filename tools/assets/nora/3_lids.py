# Both eyes seen straight on in the full model: color and depth, to find the edge of the lids.
import sys; S=sys.argv[1]; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import numpy as np, time; from PIL import Image; import shapes as H
t0=time.time(); d=np.load(S+'/cloud.npz'); P=d['P']; I=d['I']; U=d['U']; A=np.load(S+'/color8k.npy',mmap_mode='r')
c=P[I].mean(1); out=[]; K=2600
for s,x0 in ((-1,-.147),(1,.147)):
    m=(abs(c[:,0]-x0)<.125)&(abs(c[:,1]-.335)<.085)&(c[:,2]>.25); T=I[m]; v,T2=np.unique(T,return_inverse=True); T2=T2.reshape(-1,3); q=P[v].astype(float); uv=U[v].astype(float)
    w,h=int(.24*K),int(.16*K); tri,bar,z=H.raster((q[:,0]-x0+.12)*K,(.335+.08-q[:,1])*K,q[:,2],T2,w,h); ok=tri>=0; tt=T2[tri[ok]]; b=bar[ok]; uvp=(uv[tt]*b[...,None]).sum(1); col=np.zeros((h,w,3)); hh,ww=A.shape[:2]; col[ok]=np.asarray(A[np.clip((uvp[:,1]*hh).astype(int),0,hh-1),np.clip((uvp[:,0]*ww).astype(int),0,ww-1)])
    z[~ok]=np.nan; np.savez(f'{S}/eye{s}.npz',z=z,col=col,x0=x0,y0=.335,K=K); g=np.hypot(*np.gradient(z)); print('eye',s,'faces',len(T),'depth',np.nanmin(z),np.nanmax(z))
    dep=(z-.38)/(.47-.38); e=np.clip(g*K*.25,0,1); out.append(np.concatenate([np.clip(col,0,255),np.repeat(np.clip(np.nan_to_num(dep),0,1)[...,None]*255,3,-1),np.repeat(np.nan_to_num(e)[...,None]*255,3,-1)],1))
Image.fromarray(np.concatenate(out,0).astype(np.uint8)).save(S+'/lids.jpg',quality=90); print(round(time.time()-t0,1))
