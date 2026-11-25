# Mapillary images round a point with heading taken from the neighbouring frame of the same sequence:
# seqhead.py lat lon radius_m target_lat target_lon out.json  -> prints frames whose heading points within 40 deg of the target
import json, math, os, sys, urllib.request, urllib.parse
lat, lon, r, tla, tlo = map(float, sys.argv[1:6])
tok = open(os.path.expanduser('~/.mapillary_token')).read().strip()
dl = r / 111320; dn = r / (111320 * math.cos(math.radians(lat)))
q = urllib.parse.urlencode({'access_token': tok, 'fields': 'id,geometry,compass_angle,captured_at,creator,is_pano,sequence', 'bbox': '%f,%f,%f,%f' % (lon - dn, lat - dl, lon + dn, lat + dl), 'limit': 2000})
d = json.load(urllib.request.urlopen('https://graph.mapillary.com/images?' + q, timeout=60))['data']
k = 111320 * math.cos(math.radians(lat))
xy = lambda g: ((g[0] - lon) * k, (g[1] - lat) * 111320)
seqs = {}
for im in d: seqs.setdefault(im.get('sequence'), []).append(im)
T = ((tlo - lon) * k, (tla - lat) * 111320)
out = []
for s in seqs.values():
    s.sort(key=lambda m: m['captured_at'])
    for i, m in enumerate(s):
        a = xy(m['geometry']['coordinates'])
        n = s[i + 1] if i + 1 < len(s) else (s[i - 1] if i else None)
        hd = None
        if n:
            b = xy(n['geometry']['coordinates'])
            if n is not s[i + 1 if i + 1 < len(s) else i]: b, a2 = a, b; hd = math.degrees(math.atan2(b[0] - a2[0], b[1] - a2[1])) % 360
            elif math.dist(a, b) > 0.5: hd = math.degrees(math.atan2(b[0] - a[0], b[1] - a[1])) % 360
        brg = math.degrees(math.atan2(T[0] - a[0], T[1] - a[1])) % 360
        dist = math.dist(a, T)
        off = None if hd is None else (brg - hd + 540) % 360 - 180
        out.append({'id': m['id'], 'x': round(a[0], 1), 'y': round(a[1], 1), 'hd': hd and round(hd), 'brg': round(brg), 'off': off and round(off), 'dist': round(dist), 'date': __import__('time').strftime('%Y-%m-%d', __import__('time').gmtime(m['captured_at'] / 1000)), 'who': m['creator']['username'], 'pano': m.get('is_pano')})
json.dump(out, open(sys.argv[6], 'w'))
for o in sorted(out, key=lambda o: o['dist']):
    if o['off'] is not None and abs(o['off']) < 40 and not o['pano']: print(o)
