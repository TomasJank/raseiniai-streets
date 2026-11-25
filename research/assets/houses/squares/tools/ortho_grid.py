"""Orthophoto crop with a game-coordinate grid (x east, z south), so features can be read off in game metres.
usage: python3 ortho_grid.py <cx> <cz> <half m> <step m> out.jpg   (game coordinates; zoom 2, 0.132 m/px)
The lat/lon -> game map is an affine fit on the Žemaičio aikštė outline (OSM way 170673752) and its game corners."""
import sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from PIL import Image, ImageDraw
from ortho_crop import lks, RES
LLP = [(55.3817347, 23.1169857), (55.3816043, 23.1167826), (55.3816583, 23.1166752), (55.3811657, 23.1159078), (55.3807359, 23.1167625), (55.3813589, 23.117733)]
GAME = [(-192.2, -479), (-205.1, -464.6), (-211.9, -470.6), (-260.4, -416.1), (-206.3, -368.6), (-144.9, -437.5)]
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../geodata/')
E = [lks(lo, la) for la, lo in LLP]


def fit(k):
    # least squares e_k = a*x + b*z + c over the corners (3x3 normal equations, Cramer)
    M = [[0.0] * 3 for _ in range(3)]; v = [0.0] * 3
    for (x, z), e in zip(GAME, E):
        r = (x, z, 1.0)
        for i in range(3):
            v[i] += r[i] * e[k]
            for j in range(3): M[i][j] += r[i] * r[j]
    det = lambda m: m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1])-m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0])+m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0])
    D = det(M); return [det([[v[i] if j == c else M[i][j] for j in range(3)] for i in range(3)]) / D for c in range(3)]
FX_, FY_ = fit(0), fit(1)
to_lks = lambda x, z: (FX_[0]*x + FX_[1]*z + FX_[2], FY_[0]*x + FY_[1]*z + FY_[2])
def frange(a, b, s):
    while a < b: yield a; a += s


if __name__ == '__main__':
    cx, cz, m, st = map(float, sys.argv[1:5]); out = sys.argv[5]; Z = 2
    px = lambda x, y: ((x + 5122000) / RES, (10000100 - y) / RES)
    c = to_lks(cx, cz); x0, y0 = px(c[0] - m, c[1] + m); x1, y1 = px(c[0] + m, c[1] - m)
    im = Image.new('RGB', (int(x1 - x0), int(y1 - y0)))
    for r in range(int(y0 // 256), int(y1 // 256) + 1):
        for cc in range(int(x0 // 256), int(x1 // 256) + 1):
            t = G + 'ortho/tiles/%d_%d.jpg' % (r, cc)
            if os.path.exists(t): im.paste(Image.open(t), (int(cc * 256 - x0), int(r * 256 - y0)))
    im = im.resize((im.width * Z, im.height * Z), Image.LANCZOS); d = ImageDraw.Draw(im)
    P = lambda x, z: tuple((q - o) * Z for q, o in zip(px(*to_lks(x, z)), (x0, y0)))
    for k in frange(math.floor((cx - m * 1.5) / st) * st, cx + m * 1.5, st):
        d.line([P(k, cz - m * 1.5), P(k, cz + m * 1.5)], fill=(255, 255, 0) if k % (st * 2) == 0 else (0, 255, 255), width=1)
        d.text(P(k + .3, cz - m + 2), '%d' % k, fill=(255, 255, 0))
    for k in frange(math.floor((cz - m * 1.5) / st) * st, cz + m * 1.5, st):
        d.line([P(cx - m * 1.5, k), P(cx + m * 1.5, k)], fill=(255, 255, 0) if k % (st * 2) == 0 else (0, 255, 255), width=1)
        d.text(P(cx - m + 1, k + .3), '%d' % k, fill=(255, 255, 0))
    im.save(out, quality=90); print(im.size, 'residual check', [tuple(round(a - b, 2) for a, b in zip(to_lks(*g), e)) for g, e in zip(GAME, E)])
