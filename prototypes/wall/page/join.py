import sys
from PIL import Image
H=1100;I=[Image.open(f).convert('RGB') for f in sys.argv[2:]];I=[m.resize((int(m.width*H/m.height),H)) for m in I];S=Image.new('RGB',(sum(m.width for m in I),H));x=0
for m in I:S.paste(m,(x,0));x+=m.width
S.save(sys.argv[1],quality=92)
