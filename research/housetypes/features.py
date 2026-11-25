"""Per-building features for the housetypes classifier -> research/housetypes/features.json.

usage: python3 research/housetypes/features.py [page.html]   (default index.html; the page is only read)
Stdlib only. Keys are rasData way indices (game id 'c'+idx). Metres are the GRPK/bld2 frame: x east, z south of 55.377401, 23.1200247.
"""
import collections, colorsys, glob, json, math, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
LAT0, LON0 = 55.377401, 23.120024700000002
KX, KZ = 111320 * math.cos(LAT0 * math.pi / 180), 110540
CENTRE = ((23.11683 - LON0) * KX, -(55.38143 - LAT0) * KZ)  # Žemaičio aikštė
B2_GAIN = (1.027 * .85, 1.062 * .85, .948 * .85)  # pipeline/geo/bld2_build.py; roofs.json colours have no gain
# buildings replaced or hand-styled by their own steps (add_lm*.py, house5a, maxima, gvhouse, aivhouse, club, landmarks2, v37 LOOK)
LANDMARKS = {'c92': 'church', 'c219': 'orthodox church', 'c171': 'municipality', 'c2159': 'culture centre', 'c3293': 'Maxima X',
             'c2134': 'Maxima XX', 'c2683': 'post office', 'c2940': 'Swedbank', 'c170': 'health centre', 'c2158': 'police',
             'c2181': 'IKI', 'c8100': 'Lidl', 'c19': 'sports centre', 'c5290': 'bus station', 'c7167': 'station canopy',
             'c2910': 'house', 'c2911': 'house', 'c2904': 'block', 'c2909': 'block', 'c1525': 'house', 'c2467': 'house',
             'c1583': 'Vysniu 5A', 'c1826': 'gvhouse', 'c4779': 'aivhouse', 'c708': 'club', 'c2135': 'club', 'c2661': 'club',
             'c2663': 'club', 'c2475': 'monastery', 'c5689': 'fuel canopy', 'c5688': 'fuel canopy', 'c5255': 'v37 look',
             'c251': 'v37 look', 'c250': 'v37 look', 'c7969': 'v37 look', 'c3246': 'v37 look', 'c3235': 'v37 look', 'c2220': 'v37 look'}
ROOF = {0: 'flat', 1: 'gable', 2: 'gable', 3: 'hip', 4: 'mono', 5: 'mono'}


def rasdata(page):
    h = open(page, encoding='utf-8').read()
    i = h.index('id="rasData"'); s = h.index('>', i) + 1
    d = json.loads(h[s:h.index('</script>', s)])
    m = re.search(r'const BLD2D="([^"]*)"', h)
    b2 = {}
    for e in (m.group(1).split(';') if m else []):
        p = e.split(':')
        b2[int(p[0])] = (p[1], p[2] if len(p) > 2 else None)
    return d, b2


def area(p):
    return abs(sum(p[i][0] * p[i - 1][1] - p[i - 1][0] * p[i][1] for i in range(len(p)))) / 2


def bbox(p):
    xs, zs = [q[0] for q in p], [q[1] for q in p]
    return min(xs), max(xs), min(zs), max(zs)


def hull(p):
    pts = sorted(set(p))
    def half(seq):
        out = []
        for q in seq:
            while len(out) > 1 and (out[-1][0] - out[-2][0]) * (q[1] - out[-2][1]) - (out[-1][1] - out[-2][1]) * (q[0] - out[-2][0]) <= 0: out.pop()
            out.append(q)
        return out
    return half(pts)[:-1] + half(pts[::-1])[:-1] if len(pts) > 2 else pts


def obb(p):
    hp, best = hull(p), (0, 0, 0)
    for i in range(len(hp)):
        ex, ez = hp[(i + 1) % len(hp)][0] - hp[i][0], hp[(i + 1) % len(hp)][1] - hp[i][1]; l = math.hypot(ex, ez)
        if l < 1e-6: continue
        ux, uz = ex / l, ez / l
        a = [q[0] * ux + q[1] * uz for q in hp]; b = [q[1] * ux - q[0] * uz for q in hp]
        L, W = max(a) - min(a), max(b) - min(b)
        if not best[2] or L * W < best[2]: best = (max(L, W), min(L, W), L * W)
    return best[0], best[1]


def corners(p, deg=15):
    n = 0
    for i in range(len(p)):
        a = (p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); b = (p[(i + 1) % len(p)][0] - p[i][0], p[(i + 1) % len(p)][1] - p[i][1])
        la, lb = math.hypot(*a), math.hypot(*b)
        if la < .3 or lb < .3: continue
        if math.degrees(math.acos(max(-1, min(1, (a[0] * b[0] + a[1] * b[1]) / (la * lb))))) > deg: n += 1
    return n


def pip(x, z, p):
    c, j = False, len(p) - 1
    for i in range(len(p)):
        xi, zi = p[i]; xj, zj = p[j]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi) + xi: c = not c
        j = i
    return c


def samples(p, n=120):
    a, b, c, d = bbox(p); s = max(.4, math.sqrt((b - a) * (d - c) / n))
    return [(a + s * (i + .5), c + s * (j + .5)) for i in range(int((b - a) / s) + 1) for j in range(int((d - c) / s) + 1)
            if pip(a + s * (i + .5), c + s * (j + .5), p)]


class Grid:
    def __init__(s, cell=32): s.c = cell; s.g = collections.defaultdict(list)

    def add(s, k, p):
        a, b, c, d = bbox(p)
        for i in range(int(a // s.c), int(b // s.c) + 1):
            for j in range(int(c // s.c), int(d // s.c) + 1): s.g[(i, j)].append(k)

    def near(s, x, z, r):
        o = set()
        for i in range(int((x - r) // s.c), int((x + r) // s.c) + 1):
            for j in range(int((z - r) // s.c), int((z + r) // s.c) + 1): o.update(s.g.get((i, j), ()))
        return o


def lidar(i, d):
    k = str(i); R = d['lr'].get(k); P = d['lp'].get(k); S = d['sk'].get(k); L = d['lh'].get(k); G = d['gh'].get(k)
    if R: return dict(src='lr', roof=ROOF[R[0]], wall=R[1], rise=abs(R[2]), top=L[0] if L else R[1] + abs(R[2]), parts=1)
    if P:
        m = max(P, key=lambda q: area(q[0]))
        return dict(src='lp', roof=ROOF[m[1]], wall=max(q[2] for q in P), rise=abs(m[3]),
                    top=L[0] if L else max(q[2] + abs(q[3]) for q in P), parts=len(P))
    if S:
        rise = max(v[2] for v in S[2]) / 10
        return dict(src='sk', roof='hip', wall=S[0] / 10, rise=rise, top=S[0] / 10 + rise, parts=1)
    if L:
        rise = min(9, max(0, 2 * (L[0] - L[1])))
        return dict(src='lh', roof='pitched' if rise >= 1.2 else 'flat', wall=L[0] - rise if rise >= 1.2 else (L[0] + L[1]) / 2,
                    rise=rise, top=L[0], parts=1)
    if G: return dict(src='gba', roof=None, wall=G * 1.39, rise=None, top=None, parts=1)  # GBA_K flat multiplier
    return dict(src=None, roof=None, wall=None, rise=None, top=None, parts=1)


def colour(rgb):
    h, s, v = colorsys.rgb_to_hsv(*[c / 255 for c in rgb])
    return dict(rgb=[round(c) for c in rgb], hue=round(h * 360), sat=round(s, 3), lum=round(.299 * rgb[0] + .587 * rgb[1] + .114 * rgb[2], 1))


def guards():
    look, kit = set(), set()
    for f in glob.glob(os.path.join(ROOT, 'pipeline/streets/*.json')):
        if not os.path.basename(f).startswith('_'): look |= set(json.load(open(f)).get('looks', {}))
    for f in glob.glob(os.path.join(ROOT, 'pipeline/kit/looks/*.json')):
        if not os.path.basename(f).startswith('_'): kit |= set(json.load(open(f)))
    return look, kit


def main(page):
    d, b2 = rasdata(page)
    roofs = json.load(open(os.path.join(ROOT, 'research/geodata/roofs.json')))
    grpk = json.load(open(os.path.join(ROOT, 'pipeline/geo/grpk_buildings.json')))['buildings']
    look, kit = guards()
    n, t = d['n'], d['t']
    P = lambda k: ((d['lon0'] + n[2 * k + 1] / 1e6 - LON0) * KX, -(d['lat0'] + n[2 * k] / 1e6 - LAT0) * KZ)
    B = {}
    for i, w in enumerate(d['w']):
        tg = t[w[0]]
        if not tg.get('building') or tg['building'] == 'no': continue
        refs = w[1:-1] if len(w) > 2 and w[1] == w[-1] else w[1:]
        if len(refs) >= 3: B[i] = (tg, [P(k) for k in refs])
    gp = [[tuple(q) for q in b['rings'][0]] for b in grpk]
    gg = Grid()
    for k, p in enumerate(gp): gg.add(k, p)
    cen = {i: (sum(q[0] for q in p) / len(p), sum(q[1] for q in p) / len(p)) for i, (tg, p) in B.items()}
    ar = {i: area(p) for i, (tg, p) in B.items()}
    cg = Grid(50)
    for i, (x, z) in cen.items(): cg.add(i, [(x, z)])
    out = {}
    for i, (tg, p) in B.items():
        A, (cx, cz) = ar[i], cen[i]
        per = sum(math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]) for k in range(len(p))); L, W = obb(p)
        f = dict(area=round(A, 1), perim=round(per, 1), compact=round(4 * math.pi * A / per ** 2, 3), verts=len(p), corners=corners(p),
                 obb_l=round(L, 1), obb_w=round(W, 1), aspect=round(L / W, 2) if W > 0 else None, rect=round(A / (L * W), 3) if L * W > 0 else None)
        f.update({k: (round(v, 2) if isinstance(v, float) else v) for k, v in lidar(i, d).items()})
        rid = 'c%d' % i
        f['roof_cls'] = f['roof_conf'] = None
        if rid in roofs:
            f.update(colour(roofs[rid]['rgb'])); f['roof_cls'] = roofs[rid]['sty']; f['roof_conf'] = roofs[rid]['conf']
        elif i in b2 and b2[i][1]:
            h = b2[i][1]; f.update(colour([min(255, int(h[k * 2:k * 2 + 2], 16) / B2_GAIN[k]) for k in range(3)]))
        f.update(osm=tg['building'], name=tg.get('name'), shop=tg.get('shop'), amenity=tg.get('amenity'), levels=tg.get('building:levels'),
                 added='bld2' in tg, bld2=b2[i][0] if i in b2 else None)
        sp, hits = samples(p), collections.Counter()
        a0, a1, b0, b1 = bbox(p)
        cand = [k for k in gg.near(cx, cz, max(a1 - a0, b1 - b0)) if not (bbox(gp[k])[1] < a0 or bbox(gp[k])[0] > a1 or bbox(gp[k])[3] < b0 or bbox(gp[k])[2] > b1)]
        for x, z in sp:
            for k in cand:
                if pip(x, z, gp[k]): hits[k] += 1; break
        k, c = hits.most_common(1)[0] if hits else (None, 0)
        cov = c / len(sp) if sp else 0
        f['pask'] = (grpk[k].get('PASK') or grpk[k]['GKODAS']) if cov >= .5 else None
        f['cad_cover'] = round(cov, 2)
        f['x'], f['z'] = round(cx, 1), round(cz, 1)
        f['dist'] = round(math.hypot(cx - CENTRE[0], cz - CENTRE[1]), 1)
        nb = [j for j in cg.near(cx, cz, 50) if math.hypot(cen[j][0] - cx, cen[j][1] - cz) <= 50]
        f['nb50'] = len(nb) - 1; f['built50'] = round(sum(ar[j] for j in nb) / (math.pi * 2500), 3)
        f['nn'] = round(min([math.hypot(cen[j][0] - cx, cen[j][1] - cz) for j in nb if j != i] or [99]), 1)
        f['guard'] = 'landmark' if rid in LANDMARKS else 'kit' if rid in kit else 'look' if rid in look else 'bld2' if f['bld2'] in ('g', 'h', 'f', 'a') else None
        out[i] = f
    dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'features.json')
    json.dump(out, open(dst, 'w'), separators=(',', ':'))
    print(len(out), 'buildings ->', dst)
    return out


if __name__ == '__main__':
    o = main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'index.html'))
    v = list(o.values())
    assert len(o) > 8000 and all(f['area'] > 0 and 0 < f['compact'] <= 1.0001 for f in v)
    assert sum(1 for f in v if f['wall'] is not None) > 6000 and sum(1 for f in v if f['pask']) > 4000
    assert o[19]['name'].startswith('Raseinių kūno') and o[19]['dist'] < 1500 and o[19]['area'] > 1500  # sports centre, ~30 x 72 m
    assert 9 <= o[19]['obb_w'] <= 40 and o[19]['obb_l'] > 60
