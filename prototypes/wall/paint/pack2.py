"""Each stroke becomes one bent line (four points), a width and four amounts of pigment: 24 bytes."""
import pickle,json,numpy as np
import sys;S=sys.argv[2:] or ['rio','macaws','ny','paris','palm','lagoon','macaw'];H={};out=[];o=0
def bez(P):
    n=len(P);t=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];L=t[-1];t=t/max(L,1e-9);a,d=P[0],P[-1]
    B1,B2=3*t*(1-t)**2,3*t*t*(1-t);R=P-np.outer((1-t)**3,a)-np.outer(t**3,d);A=np.c_[B1,B2]
    if n<4: b,c=a+(d-a)/3,a+(d-a)*2/3
    else:
        q=np.linalg.lstsq(A.T@A+np.eye(2)*1e-4,A.T@R+1e-4*np.array([a+(d-a)/3,a+(d-a)*2/3]),rcond=None)[0];b,c=q
    e=np.outer((1-t)**3,a)+np.outer(B1,b)+np.outer(B2,c)+np.outer(t**3,d);return np.array([a,b,c,d]),np.abs(e-P).max()
err=[]
for k in S:
    st,(w,h)=pickle.load(open('v2-%s.pkl'%k,'rb'));n=len(st);C=np.zeros((n,8),np.int16);R=np.zeros(n,np.uint16);D=np.zeros((n,4),np.uint8);L=np.zeros(n,np.uint8)
    for i,(l,P,r,d) in enumerate(st):
        b,e=bez(np.asarray(P,np.float64));err.append(e);C[i]=np.clip(np.round(b.ravel()*8000),-32000,32000);R[i]=min(65535,round(r*2e6));D[i]=np.clip(np.round(np.asarray(d)/1.6*255),0,255);L[i]=l
    H[k]=dict(o=o,n=n,w=round(w,3),h=round(h,3));b=C.T.astype('<i2').tobytes()+R.astype('<u2').tobytes()+D.T.tobytes()+L.tobytes();b+=b'\0'*(-len(b)%4);out.append(b);o+=len(b)
b=b''.join(out);open((sys.argv[1] if len(sys.argv)>1 else 'strokes')+'.bin','wb').write(b);json.dump(H,open((sys.argv[1] if len(sys.argv)>1 else 'strokes')+'.json','w'));import zlib
print(H);print(len(b),len(zlib.compress(b,9)),'bend error mm: median %.2f, 99%% %.2f'%(np.median(err)*1e3,np.percentile(err,99)*1e3))
