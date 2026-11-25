# Mapillary images round a building, heading taken from the neighbouring frame of the same sequence (the stored compass is
# unreliable here). mlyseq.py <building id> <radius m> out.json  -> prints frames whose travel-or-reverse heading points within
# 70 deg of the footprint centre: dist, id, date, creator, travel heading, bearing to centre, offset, pano
import json, math, os, sys, time, urllib.request, urllib.parse
G = '/Users/tomasjankauskas/Desktop/Projects/raseiniai-streets/research/geodata/footprints.json'
bid, r, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
pts = next(o for o in json.load(open(G)) if o['id'] == bid)['pts']
lat = sum(p[0] for p in pts) / len(pts); lon = sum(p[1] for p in pts) / len(pts)
tok = open(os.path.expanduser('~/.mapillary_token')).read().strip()
k = 111320 * math.cos(math.radians(lat))
xy = lambda la, lo: ((lo - lon) * k, (la - lat) * 111320)
R = r + 60; dl = R / 111320; dn = R / k
q = urllib.parse.urlencode({'access_token': tok, 'fields': 'id,geometry,compass_angle,captured_at,creator,is_pano,sequence', 'bbox': '%f,%f,%f,%f' % (lon - dn, lat - dl, lon + dn, lat + dl), 'limit': 2000})
d = json.load(urllib.request.urlopen('https://graph.mapillary.com/images?' + q, timeout=90))['data']
seq = {}
for im in d: seq.setdefault(im.get('sequence'), []).append(im)
res = []
for s, L in seq.items():
    L.sort(key=lambda m: m['captured_at'])
    for i, im in enumerate(L):
        x, y = xy(im['geometry']['coordinates'][1], im['geometry']['coordinates'][0])
        dist = math.hypot(x, y)
        if dist > r: continue
        j = i + 1 if i + 1 < len(L) else i - 1
        hd = None
        if 0 <= j < len(L) and j != i:
            x2, y2 = xy(L[j]['geometry']['coordinates'][1], L[j]['geometry']['coordinates'][0])
            if j < i: x2, y2 = 2 * x - x2, 2 * y - y2
            if math.hypot(x2 - x, y2 - y) > 0.5: hd = math.degrees(math.atan2(x2 - x, y2 - y)) % 360
        brg = math.degrees(math.atan2(-x, -y)) % 360
        off = None if hd is None else (brg - hd + 540) % 360 - 180
        res.append(dict(id=im['id'], d=round(dist), x=round(x, 1), y=round(y, 1), date=time.strftime('%Y-%m-%d', time.gmtime(im['captured_at'] / 1000)),
                        who=im['creator']['username'], hd=None if hd is None else round(hd), comp=round(im.get('compass_angle', 0)), brg=round(brg), off=None if off is None else round(off), pano=im.get('is_pano'), seq=s))
res.sort(key=lambda o: o['d'])
json.dump(res, open(out, 'w'))
for o in res:
    if o['pano'] or (o['off'] is not None and abs(o['off']) < 70):
        print('%4d %s %s %-20s hd%s brg%4d off%s pano=%s xy=%s,%s' % (o['d'], o['id'], o['date'], o['who'], o['hd'], o['brg'], o['off'], o['pano'], o['x'], o['y']))
