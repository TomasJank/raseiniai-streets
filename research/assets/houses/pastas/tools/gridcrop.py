# ortho crop with a model-frame grid: gridcrop.py <id> <origin fp idx> <u-toward fp idx> <half m> <zoom> out.jpg
# frame: u along origin->toward, n perpendicular pointing into the footprint; grid lines every 5 m, labelled every 10
import json, math, sys, os
sys.path.insert(0, '/Users/tomasjankauskas/Desktop/Projects/raseiniai-streets/research/assets/houses')
import ortho_crop as oc
from PIL import Image, ImageDraw
bid, io, it, half, zoom, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), float(sys.argv[4]), int(sys.argv[5]), sys.argv[6]
fp = json.load(open(oc.G + 'footprints.json')); pts = next(o for o in fp if o['id'] == bid)['pts']
P = [oc.lks(lo, la) for la, lo in pts]   # metric (x east, y north)
o, t = P[io], P[it]; L = math.hypot(t[0]-o[0], t[1]-o[1]); U = ((t[0]-o[0])/L, (t[1]-o[1])/L); N = (-U[1], U[0])
cx = sum(p[0] for p in P)/len(P); cy = sum(p[1] for p in P)/len(P)
if (cx-o[0])*N[0]+(cy-o[1])*N[1] < 0: N = (-N[0], -N[1])
W = lambda u, n: (o[0]+U[0]*u+N[0]*n, o[1]+U[1]*u+N[1]*n)
px = lambda x, y: ((x+5122000)/oc.RES, (10000100-y)/oc.RES)
x0, y0 = px(cx-half, cy+half); x1, y1 = px(cx+half, cy-half)
im = Image.new('RGB', (int(x1-x0), int(y1-y0)))
for r in range(int(y0//256), int(y1//256)+1):
    for c in range(int(x0//256), int(x1//256)+1):
        f = oc.G + 'ortho/tiles/%d_%d.jpg' % (r, c)
        if os.path.exists(f): im.paste(Image.open(f), (int(c*256-x0), int(r*256-y0)))
im = im.resize((im.width*zoom, im.height*zoom), Image.LANCZOS); d = ImageDraw.Draw(im)
S = lambda u, n: tuple((v-w)*zoom for v, w in zip(px(*W(u, n)), (x0, y0)))
for k in range(-60, 61, 5):
    col = (255, 255, 0) if k % 10 == 0 else (0, 200, 255)
    d.line([S(k, -60), S(k, 60)], fill=col, width=1); d.line([S(-60, k), S(60, k)], fill=col, width=1)
    if k % 10 == 0: d.text(S(k, -2), 'u%d' % k, fill=(255, 255, 0)); d.text(S(-2, k), 'n%d' % k, fill=(255, 255, 0))
q = [S(*((p[0]-o[0])*U[0]+(p[1]-o[1])*U[1], (p[0]-o[0])*N[0]+(p[1]-o[1])*N[1])) for p in P]
d.line(q + [q[0]], fill=(255, 0, 0), width=2)
im.save(out, quality=88); print(im.size)
