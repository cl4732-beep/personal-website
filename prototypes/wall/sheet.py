import sys;from PIL import Image,ImageDraw
o,c,s=sys.argv[1],int(sys.argv[2]),float(sys.argv[3]);I=[Image.open(f).convert('RGB') for f in sys.argv[4:]];w,h=int(I[0].width*s),int(I[0].height*s);S=Image.new('RGB',(c*w,-(-len(I)//c)*h))
for i,m in enumerate(I): m=m.resize((w,h),1);ImageDraw.Draw(m).text((6,4),sys.argv[4+i].split('/')[-1],fill='red');S.paste(m,(i%c*w,i//c*h))
S.save(o,quality=92)
