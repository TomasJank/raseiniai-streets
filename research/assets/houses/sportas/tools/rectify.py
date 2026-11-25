# orthophoto resampled into the model frame (u along the north-east face from corner 0 to corner 1, v into the building),
# 0.1 m per px, grid every 5 m, footprint in red: rectify.py out.jpg
import json, math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import ortho_crop as oc
from PIL import Image, ImageDraw
fp = next(o for o in json.load(open(oc.G + 'footprints.json')) if o['id'] == 'c19')['pts']
P = [oc.lks(lo, la) for la, lo in fp]
ux, uy = P[1][0] - P[0][0], P[1][1] - P[0][1]; l = math.hypot(ux, uy); ux, uy = ux / l, uy / l
vx, vy = uy, -ux
if (P[16][0] - P[0][0]) * vx + (P[16][1] - P[0][1]) * vy < 0: vx, vy = -vx, -vy
tmp = sys.argv[1].replace('.jpg', '_src.jpg')
oc.main('c19', 70, tmp, 1)
src = Image.open(tmp.replace('.jpg', '_raw.jpg'))
cx = sum(p[0] for p in P) / len(P); cy = sum(p[1] for p in P) / len(P)
X0, Y0 = (cx - 70 + 5122000) / oc.RES, (10000100 - cy - 70) / oc.RES
U0, U1, V0, V1, S = -15, 45, -25, 85, 0.1
W, H = int((U1 - U0) / S), int((V1 - V0) / S)
out = Image.new('RGB', (W, H)); px = out.load(); sp = src.load()
for j in range(H):
    v = V0 + j * S
    for i in range(W):
        u = U0 + i * S; x = P[0][0] + ux * u + vx * v; y = P[0][1] + uy * u + vy * v
        a, b = (x + 5122000) / oc.RES - X0, (10000100 - y) / oc.RES - Y0
        if 0 <= a < src.width - 1 and 0 <= b < src.height - 1: px[i, j] = sp[int(a), int(b)]
d = ImageDraw.Draw(out)
for u in range(U0, U1 + 1, 5): d.line([((u - U0) / S, 0), ((u - U0) / S, H)], fill=(0, 255, 255) if u % 10 == 0 else (0, 120, 120)); d.text(((u - U0) / S + 2, 2), str(u), fill=(255, 255, 0))
for v in range(V0, V1 + 1, 5): d.line([(0, (v - V0) / S), (W, (v - V0) / S)], fill=(0, 255, 255) if v % 10 == 0 else (0, 120, 120)); d.text((2, (v - V0) / S + 2), str(v), fill=(255, 255, 0))
q = []
for x, y in P:
    dx, dy = x - P[0][0], y - P[0][1]; q.append(((dx * ux + dy * uy - U0) / S, (dx * vx + dy * vy - V0) / S))
d.line(q + [q[0]], fill=(255, 0, 0), width=2)
for k, (a, b) in enumerate(q): d.text((a + 3, b + 3), str(k), fill=(255, 80, 80))
out.save(sys.argv[1], quality=90); print(out.size, [(round(a * S + U0, 2), round(b * S + V0, 2)) for a, b in q])
