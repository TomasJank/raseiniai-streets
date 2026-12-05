"""The glass flag in the paint masks' green channel (carpaint reads it): 255 where a body triangle is glass, else 0.
The shipped masks keep their red, blue and alpha bytes; the bins and atlases are only read. A triangle is glass when the
atlas under it is convert.mjs's GLASS colour (sRGB .12, .15, .18) and it is not paint. A model whose glass-coloured triangles
above the belt cover under 1.5 m2 (a saloon's windows are 3-3.5 m2) keeps its masks as they are: its windows share a swatch
with its black trim, or are painted into its own texture, and only a new conversion could tell them apart. carpaint keeps
the old rule for it (a mask whose green equals its red). Three such models have a glass swatch of their own, used only above
the belt, apart from the black trim's: OWN gives its colour.
The flag covers each glass triangle's texels and the GLASS-coloured texels within 3 px of them.
usage: python3 glassmask.py [out_dir] [key ...]   (default: pipeline/cars4, the 21 enterable cars)
"""
import io, json, math, os, struct, sys, zlib
from PIL import Image, ImageDraw

d = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..', 'pipeline', 'cars4')
out = sys.argv[1] if len(sys.argv) > 1 else d
fleet, mix = json.load(open(os.path.join(d, 'fleet.json'))), json.load(open(os.path.join(d, 'mix.json')))
keys = sys.argv[2:] or list(mix['mix']) + [mix['police']]
GLASS = (31, 38, 46)
OWN = {'sedan79': (23, 23, 23), 'wagon79': (23, 23, 23), 'ibiza2': (85, 85, 85)}
# windows painted into the photo texture under the paint mask: glass is the painted texels under the triangles above the belt
# darker than this luma (0-255); their red is cleared too, so carpaint shades them as glass and a respray leaves them alone
PHOTO = {'audi80': 105}


def body(k):
    hi = os.path.join(d, k + '_hi.bin')
    b = zlib.decompress(open(hi, 'rb').read()) if os.path.exists(hi) else open(os.path.join(d, k + '.bin'), 'rb').read()
    n, m = struct.unpack_from('<II', b, 0); o = 8
    P = struct.unpack_from('<%dh' % (n * 3), b, o); o += n * 6 + n * 3
    U = struct.unpack_from('<%dH' % (n * 2), b, o); o += n * 4
    I = struct.unpack_from('<%dH' % m, b, o)
    return P, [u / 65535 for u in U], I


for k in keys:
    F = fleet[k]; P, U, I = body(k); G = OWN.get(k, GLASS)
    atlas = Image.open(os.path.join(d, k + ('_t.webp' if F.get('hiTex') else '.jpg'))).convert('RGB')
    near = Image.open(os.path.join(d, k + ('_tm.png' if F.get('hiTex') else '_mask.png'))).convert('RGBA')
    W, H = atlas.size; px = atlas.load(); mk = near.load(); mw, mh = near.size
    def tex(u, v):
        return px[min(W - 1, max(0, int(u * W))), min(H - 1, max(0, int(v * H)))]
    def paint(u, v):
        return mk[min(mw - 1, max(0, int(u * mw))), min(mh - 1, max(0, int(v * mh)))][0] > 64
    glass = [];area = 0;yb = .62 * F['dims'][2]
    if k in PHOTO:
        up = [[(U[i * 2], U[i * 2 + 1]) for i in I[t:t + 3]] for t in range(0, len(I), 3)
              if sum(P[i * 3 + 1] for i in I[t:t + 3]) / 3000 > yb]
        for name in ([k + '_tm.png', k + '_mask.png'] if F.get('hiTex') else [k + '_mask.png']):
            m = Image.open(os.path.join(d, name)).convert('RGBA'); w, h = m.size
            cov = Image.new('L', (w, h), 0); dr = ImageDraw.Draw(cov)
            for uv in up: dr.polygon([(u * w, v * h) for u, v in uv], fill=255, outline=255)
            R, Gc, B, A = m.split(); r, g, cv = R.load(), Image.new('L', (w, h), 0), cov.load(); gp = g.load(); n = 0
            for y in range(h):
                for x in range(w):
                    if cv[x, y] and r[x, y] > 64:
                        t = tex((x + .5) / w, (y + .5) / h)
                        if .3 * t[0] + .59 * t[1] + .11 * t[2] < PHOTO[k]: r[x, y] = 0; gp[x, y] = 255; n += 1
            Image.merge('RGBA', (R, g, B, A)).save(os.path.join(out, name))
            print(f'{k:13s} {name}: {n} painted texels above the belt made glass')
        continue
    for t in range(0, len(I), 3):
        a, b, c = I[t], I[t + 1], I[t + 2]
        uv = [(U[i * 2], U[i * 2 + 1]) for i in (a, b, c)]
        cu, cv = sum(q[0] for q in uv) / 3, sum(q[1] for q in uv) / 3
        if paint(cu, cv):
            continue
        r, g, bb = tex(cu, cv)
        if all(abs(x - y) <= 12 for x, y in zip((r, g, bb), G)):
            glass.append(uv);p = [[P[i * 3 + q] / 1000 for q in range(3)] for i in (a, b, c)]
            if sum(q[1] for q in p) / 3 > yb:
                u, v = [p[1][q] - p[0][q] for q in range(3)], [p[2][q] - p[0][q] for q in range(3)]
                area += math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2
    if area < 1.5:
        print(f'{k:13s} glass-coloured above the belt {area:4.2f} m2: masks left as they are'); continue
    for name in ([k + '_tm.png', k + '_mask.png'] if F.get('hiTex') else [k + '_mask.png']):
        m = Image.open(os.path.join(d, name)).convert('RGBA'); w, h = m.size
        g = Image.new('L', (w, h), 0); dr = ImageDraw.Draw(g)
        gp = g.load()
        for uv in glass:
            dr.polygon([(u * w, v * h) for u, v in uv], fill=255, outline=255)
            # and the GLASS-coloured texels round it (many windows map to a small swatch: the polygon is a dot)
            x0, x1 = int(min(u for u, v in uv) * w) - 3, int(max(u for u, v in uv) * w) + 3
            y0, y1 = int(min(v for u, v in uv) * h) - 3, int(max(v for u, v in uv) * h) + 3
            for y in range(max(0, y0), min(h, y1 + 1)):
                for x in range(max(0, x0), min(w, x1 + 1)):
                    if all(abs(p - q) <= 12 for p, q in zip(tex((x + .5) / w, (y + .5) / h), G)):
                        gp[x, y] = 255
        R, _, B, A = m.split(); Image.merge('RGBA', (R, g, B, A)).save(os.path.join(out, name))
    print(f'{k:13s} glass-coloured above the belt {area:4.2f} m2, {len(glass)} triangles: green channel written')
