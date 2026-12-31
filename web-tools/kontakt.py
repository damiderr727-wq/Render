import sys,glob,os
from PIL import Image,ImageDraw
fs=[f for f in sorted(glob.glob('/home/user/Render/web/tex/*.*')) if not f.endswith('_n.jpg') or len(sys.argv)>2]
W=7;s=280
im=Image.new('RGB',(W*s,((len(fs)+W-1)//W)*(s+12)),'#222');d=ImageDraw.Draw(im)
for i,f in enumerate(fs):
    x,y=(i%W)*s,(i//W)*(s+12);im.paste(Image.open(f).convert('RGB').resize((s-4,s-4)),(x,y));d.text((x,y+s-3),os.path.basename(f),fill='white')
im.save(sys.argv[1])
