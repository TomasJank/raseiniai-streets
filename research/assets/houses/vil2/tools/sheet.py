# photo | game before | game after, same viewpoint: python3 sheet.py photo.jpg before.jpg after.jpg out.jpg [label]
import sys
from PIL import Image, ImageDraw
ph, bf, af, out = sys.argv[1:5]; lab = sys.argv[5] if len(sys.argv) > 5 else ''
ims = [Image.open(p).convert('RGB').resize((768, 576)) for p in (ph, bf, af)]
s = Image.new('RGB', (768 * 3 + 20, 600), 'white')
for i, (im, t) in enumerate(zip(ims, ('reference photo ' + lab, 'game before', 'game after'))):
    s.paste(im, (i * 778, 24)); ImageDraw.Draw(s).text((i * 778 + 6, 6), t, fill='black')
s.save(out, quality=88)
