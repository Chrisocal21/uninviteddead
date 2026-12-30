# the raw head as points with colors, and straight-on pictures of it (1 pixel = 0.001 unit)
import sys, io, struct, json, time, numpy as np
from PIL import Image; Image.MAX_IMAGE_PIXELS=None
out,src=sys.argv[1:3]; t=time.time()
b=open(src,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); d=memoryview(b)[28+n:]
T={5126:'<f4',5125:'<u4',5123:'<u2'}; C={'SCALAR':1,'VEC2':2,'VEC3':3}
def acc(i): a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; c=C[a['type']]; return np.frombuffer(d,T[a['componentType']],a['count']*c,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c)
def img(i): v=j['bufferViews'][j['images'][i]['bufferView']]; return Image.open(io.BytesIO(d[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB')
p=j['meshes'][0]['primitives'][0]; P=acc(p['attributes']['POSITION']); N=acc(p['attributes']['NORMAL']); U=acc(p['attributes']['TEXCOORD_0']); I=acc(p['indices']).reshape(-1,3)
A=np.asarray(img(0)); h,w=A.shape[:2]; c=A[np.clip((U[:,1]*h).astype(int),0,h-1),np.clip((U[:,0]*w).astype(int),0,w-1)]
np.savez(out+'/cloud.npz',P=P,N=N,U=U,I=I,c=c); np.save(out+'/color8k.npy',A); print('read',round(time.time()-t),P.min(0),P.max(0))
def view(ax,s,name,keep):  # ax: which axis runs right; s: its sign
    dep={0:2,2:0}[ax]; far=P[:,dep]*(1 if ax==0 else 1)
    m=keep; x=((P[m,ax]*s+.95)*1000).astype(int); y=((.96-P[m,1])*1000).astype(int); z=far[m] if ax==0 else P[m,0]*(-s)
    o=np.argsort(z); im=np.full((1930,1900,3),110,np.uint8); im[np.clip(y[o],0,1929),np.clip(x[o],0,1899)]=c[m][o]; Image.fromarray(im).save(f'{out}/{name}.png')
view(0,1,'o_front',N[:,2]>0); view(2,1,'o_right',N[:,0]<0); view(2,-1,'o_left',N[:,0]>0)
print('done',round(time.time()-t))
