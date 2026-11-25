"""Side-profile traces for the cars3 fleet -> pipeline/cars3/{key}.js.

Each model's side table is read off its reference photo (refs/cars/{key}/side.jpg, scaled to 1200 px wide) in pixels:
xf/xr are the front and rear wheel centres, yg the ground line; the converter puts the front axle at u=0 (u runs
rearward) and scales by the real wheelbase. Front and rear details (face/tail) are written straight in metres.
usage: python3 -I trace.py [key ...]
"""
import json, os, sys

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../pipeline/cars3')
M = {}
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'models.py')).read())


def r3(v):
    return round(v + 0.0, 3)


def conv(k, m):
    # u is piecewise linear: the axles land on the real wheelbase, the overhangs stretch so the length is the real one
    # (photos taken from a few metres away shorten the ends); y scales so the roof (without rails) is the real height
    xf, xr, yg, wb = m['px']
    d, span = (1 if xr > xf else -1), abs(xr - xf)
    fo_px, ro_px = max((xf - x) * d for x, _ in m['top']), max((x - xr) * d for x, _ in m['top'])
    k = (m.get('lb', m['dims'][0]) - wb) / (fo_px + ro_px)
    # a ground line given as (front, rear) takes out a photo's tilt
    yga = (lambda x: yg[0] + (yg[1] - yg[0]) * (x - xf) / (xr - xf)) if isinstance(yg, tuple) else (lambda x: yg)
    sy = max(yga(x) - y for x, y in m['top']) / m.get('hb', m['dims'][2])

    def U(x):
        t = (x - xf) * d
        return r3(t * k if t < 0 else wb + (t - span) * k if t > span else t / span * wb)
    P = lambda pl: [[U(x), r3((yga(x) - y) / sy)] for x, y in pl]
    if 'rpx' in m:
        # strong perspective: the local scale runs linearly from the front tyre's apparent size to the rear tyre's;
        # only that ratio is used, the absolute scale still comes from the real length and height
        q = m['rpx'][1] / m['rpx'][0]
        sc = lambda x: 1 + (q - 1) * (x - xf) / (xr - xf)
        fx, rx = (min, max) if d > 0 else (max, min)
        x0, x1 = fx(x for x, _ in m['top']), rx(x for x, _ in m['top'])
        k2 = (m.get('lb', m['dims'][0]) - wb) / (fo_px / sc(x0) + ro_px / sc(x1))
        sy2 = max((yga(x) - y) / sc(x) for x, y in m['top']) / m.get('hb', m['dims'][2])

        kf = kr = k2
        if 'fo' in m:  # a known front overhang splits the remaining length
            kf, kr = m['fo'] / (fo_px / sc(x0)), (m.get('lb', m['dims'][0]) - wb - m['fo']) / (ro_px / sc(x1))

        def U(x):
            t = (x - xf) * d
            return r3(t / sc(x) * kf if t < 0 else wb + (t - span) / sc(x) * kr if t > span else t / span * wb)
        P = lambda pl: [[U(x), r3((yga(x) - y) / sc(x) / sy2)] for x, y in pl]
    o = {'name': m['name'], 'dims': m['dims'], 'wb': wb, 'r': m['r'], 'track': m['track'], 'tum': m['tum'], 'plan': m['plan']}
    def mono(pl):
        out = []
        for u, y in pl:
            out.append([max(u, out[-1][0]) if out else u, y])
        return out
    o['top'], o['bot'], o['belt'] = mono(P(m['top'])), mono(P(m['bot'])), mono(P(m['belt']))
    o['fo'] = -min(u for u, _ in o['top'])
    o['ws'] = [U(m['ws'][0]), U(m['ws'][1])]
    o['rw'] = [U(m['rw'][0]), U(m['rw'][1])]
    o['wins'] = [P(w) for w in m['wins']]
    o['bands'] = [{**b, 'p': P(b['p'])} if b.get('px', True) else b for b in m.get('bands', [])]
    for b in o['bands']:
        b.pop('px', None)
    for f in ('face', 'tail', 'rim', 'tw', 'mirror', 'rails', 'spare'):
        if f in m:
            o[f] = m[f]
    if 'mirror' in m:
        o['mirror'] = P([m['mirror'][:2]])[0] + [m['mirror'][2]]
    if 'rails' in m:
        o['rails'] = [U(m['rails'][0]), U(m['rails'][1]), m['rails'][2]]
    # stretch the traced length onto the real one about the front axle; heights keep the photo's scale
    return o, o['top'][-1][0] + o['fo']


for k in sys.argv[1:] or sorted(M):
    o, L = conv(k, M[k])
    js = 'CARS3_MODELS.%s=%s;\n' % (k, json.dumps(o, separators=(',', ':')))
    open(os.path.join(OUT, k + '.js'), 'w').write(js)
    print(k, 'traced length %.3f (real %.3f)' % (L, o['dims'][0]), 'fo', o['fo'])
