import sys,glob,os
from PIL import Image
S='/tmp/claude-0/s/415817493586/scratchpad/blend/';O='/home/user/personal-website/directions/4-focus/img/'
for f in glob.glob(S+'out_s/*.png'):
    n=os.path.basename(f)[:-4];g=S+'out/'+n+'.png';u=g if os.path.exists(g) else f
    try:Image.open(u).convert('RGB').save(O+n+'.webp',quality=82,method=5)
    except Exception as e:print(n,e)
