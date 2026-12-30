# where the skin of the thin head is cut open to lie flat
import sys; D=sys.argv[1]+'/'; import numpy as np; from collections import defaultdict; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import dijkstra, connected_components
d=np.load(D+'low.npz'); P,I,sk=d['P'].astype(float),d['I'].astype(int),d['skin']; c=P[I].mean(1); n=len(P)
# small spots of the other kind join what is round them
def comps(mask):
    f=np.flatnonzero(mask); e=defaultdict(list)
    for q in f:
        for a,b in ((0,1),(1,2),(2,0)): e[tuple(sorted((I[q,a],I[q,b])))].append(q)
    r=[v for v in e.values() if len(v)==2]; r=np.array(r) if r else np.zeros((0,2),int); m=coo_matrix((np.ones(len(r)),(r[:,0],r[:,1])),shape=(len(I),)*2); k,l=connected_components(m,directed=False); return f,l
for kind in (True,False,True,False):
    f,l=comps(sk==kind); b=np.bincount(l[f],minlength=l.max()+1); big=b.argmax(); sk[f[l[f]!=big]]=not kind
p0,nn=np.array([0,0,-.37]),np.array([0,-.85,-.52]); side=(c-p0)@nn; near=np.linalg.norm(c-p0-np.outer(side,nn),axis=1)<.19
part=np.where(sk,0,1); hair=~sk; f,l=comps(hair&~(near&(np.abs(side)<.012))); low=hair&(c[:,1]<-.5); lab=np.bincount(l[np.flatnonzero(low)]).argmax(); tail=hair&(l==lab)&(side>0); tail|=hair&near&(side>0)&(c[:,2]<-.30); f,l=comps(tail); tail&=l==np.bincount(l[f]).argmax(); part[tail]=2
f,l=comps(part==1); b=np.bincount(l[f],minlength=l.max()+1); big=b.argmax(); lone=f[l[f]!=big]; print('cap pieces besides the big one',len(lone),'faces: skin' if len(lone) else ''); part[lone]=np.where(c[lone,1]<-.3,2,0)
edge=defaultdict(list)
for q in range(len(I)):
    for a,b in ((0,1),(1,2),(2,0)): edge[tuple(sorted((I[q,a],I[q,b])))].append(q)
seam=set(e for e,q in edge.items() if len(q)==2 and part[q[0]]!=part[q[1]])
def path(k,a,b,cost):
    e=np.array([x for x,q in edge.items() if any(part[y]==k for y in q)]); m=(P[e[:,0]]+P[e[:,1]])/2; w=np.linalg.norm(P[e[:,0]]-P[e[:,1]],axis=1)*(1+cost(m)); g=coo_matrix((np.r_[w,w],(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr(); ds,pr=dijkstra(g,indices=a,return_predecessors=True); b=b[np.argmin(ds[b])]; out=[]
    while pr[b]>=0: out.append(tuple(sorted((int(b),int(pr[b]))))); b=pr[b]
    return out
V=lambda k: np.unique(I[part==k]); hl=np.intersect1d(V(0),V(1)); ring=np.intersect1d(V(1),V(2)); print('parts',np.bincount(part),'hairline',len(hl),'ring',len(ring))
fore=hl[np.argmax(P[hl,1]-6*np.abs(P[hl,0])+P[hl,2])]; seam|=set(path(1,fore,ring[np.argsort(-P[ring,1])[:3]],lambda m:14*np.abs(m[:,0])))                      # over the crown to the tie
tip=V(2)[np.argmin(P[V(2),1])]; seam|=set(path(2,tip,ring[np.argsort(P[ring,1])[:3]],lambda m:10*np.abs(m[:,0])+6*np.clip(m[:,2]+.40,-.3,.0)*-0+4*(m[:,2]<-.45)))                                   # down the front of the tail
bound=np.array([v for e,q in edge.items() if len(q)==1 for v in e]); nape=np.unique(bound[(P[bound,2]<-.05)&(np.abs(P[bound,0])<.2)&(P[bound,1]<-.2)]); nh=hl[(P[hl,2]<-.05)&(np.abs(P[hl,0])<.12)&(P[hl,1]<.1)]
print('nape',len(nape),len(nh)); a=nape[np.argmin(np.abs(P[nape,0]))]; seam|=set(path(0,a,nh if len(nh) else hl[np.argsort(P[hl,2])[:4]],lambda m:14*np.abs(m[:,0])))
np.savez(D+'seams.npz',e=np.array(sorted(seam)),part=part); print('seam edges',len(seam))
