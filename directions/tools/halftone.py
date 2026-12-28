import sys,glob,os,numpy as np
from PIL import Image,ImageFilter
S='/tmp/claude-0/s/415817493586/scratchpad/blend/cut/';O='/home/user/personal-website/directions/5-cut-and-paste/cut/'
INK=np.array([23,19,15.]);PAP=np.array([250,247,240.])
def run(f,cell=8.5,ss=2,edge=15):
    n=os.path.basename(f)[:-4];im=Image.open(f).convert('RGBA');p=edge+14;W,H=im.size;c=Image.new('RGBA',(W+2*p,H+2*p));c.paste(im,(p,p));bb=c.getchannel('A').point(lambda v:255*(v>40)).getbbox();c=c.crop((max(0,bb[0]-p),max(0,bb[1]-p),min(c.width,bb[2]+p),min(c.height,bb[3]+p)));w,h=c.size
    A=c.getchannel('A');a=np.asarray(A)/255.;g=np.asarray(c.convert('RGB').convert('L'))/255.
    v=g[a>.9];lo,hi=np.percentile(v,3),np.percentile(v,96);g=np.clip((g-lo)/(hi-lo),0,1)**.95
    bl=np.asarray(Image.fromarray((g*255).astype('uint8')).filter(ImageFilter.UnsharpMask(5,130,0)).resize((w*ss,h*ss),Image.LANCZOS))/255.
    y,x=np.mgrid[0:h*ss,0:w*ss]/ss;t=np.pi/4;u=(x*np.cos(t)+y*np.sin(t))/cell*np.pi;q=(-x*np.sin(t)+y*np.cos(t))/cell*np.pi;scr=(np.cos(u)*np.cos(q)*.5+.5);k=1-bl
    ink=np.clip((k*1.06-.02-(1-scr))*9+.5,0,1);ink=np.asarray(Image.fromarray((ink*255).astype('uint8')).resize((w,h),Image.BOX))/255.*np.clip(a*1.4-.2,0,1)
    m=A.filter(ImageFilter.MaxFilter(edge*2-3)).filter(ImageFilter.GaussianBlur(edge*.42));r=np.random.default_rng(len(n));nz=np.asarray(Image.fromarray((r.random((h//46+2,w//46+2))*255).astype('uint8')).resize((w,h),Image.BICUBIC))/255.
    al=np.clip((np.asarray(m)/255.-(.36+.3*nz))*7+.5,0,1)
    o=PAP*(1-ink[...,None])+INK*ink[...,None];o=Image.fromarray(np.dstack([o,al*255]).astype('uint8'),'RGBA');b=o.getchannel('A').getbbox();o=o.crop(b);o.save(O+n+'.webp',quality=80,method=5);print(n,o.size,os.path.getsize(O+n+'.webp')//1024)
for f in glob.glob(S+'*.png'):
    if len(sys.argv)<2 or os.path.basename(f)[:-4] in sys.argv[1:]:run(f)
