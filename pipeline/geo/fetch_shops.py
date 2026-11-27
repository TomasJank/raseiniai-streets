"""Named shops and amenities from OpenStreetMap (Overpass) -> pipeline/shopsigns/shops.json as [name, x, z, kind] in game metres.
usage: python3 pipeline/geo/fetch_shops.py   (stdlib only; keeps the old file if no endpoint returns a complete answer)
"""
import json, math, os, sys, tempfile, time, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lks94 import KX, KZ, LAT0, LON0

X0, X1, Z0, Z1 = -2300, 1800, -1900, 1500
S, N = LAT0 - Z1 / KZ, LAT0 - Z0 / KZ
W, E = LON0 + X0 / KX, LON0 + X1 / KX
BOX = f'{S:.5f},{W:.5f},{N:.5f},{E:.5f}'
QUERY = (f'[out:json][timeout:120];(nw["shop"]["name"]({BOX});'
         f'nw["amenity"~"^(cafe|restaurant|fast_food|bank|pharmacy|bar|pub|post_office)$"]["name"]({BOX}););out center tags;')
ENDPOINTS = ['https://overpass-api.de/api/interpreter', 'https://lz4.overpass-api.de/api/interpreter', 'https://z.overpass-api.de/api/interpreter']
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'shopsigns', 'shops.json')


def fetch(tries=4):
    body = urllib.parse.urlencode({'data': QUERY}).encode()
    for i in range(1, tries + 1):
        for url in ENDPOINTS:
            tmp = tempfile.NamedTemporaryFile(delete=False, suffix='.json')
            try:
                req = urllib.request.Request(url, body, {'User-Agent': 'raseiniai-streets-research/1.0'})
                with urllib.request.urlopen(req, timeout=180) as r:
                    tmp.write(r.read())
                tmp.close()
                data = json.load(open(tmp.name, encoding='utf-8'))
                if isinstance(data.get('elements'), list) and not data.get('remark'):
                    return data
                print('incomplete answer', url, data.get('remark'))
            except Exception as e:
                print('try', i, url, e)
            finally:
                os.unlink(tmp.name)
            time.sleep(i * 4)
    sys.exit('Overpass unavailable, shops.json left as it was')


out = []
for el in fetch()['elements']:
    lon = el.get('lon', el.get('center', {}).get('lon'))
    lat = el.get('lat', el.get('center', {}).get('lat'))
    t = el.get('tags', {})
    name = t.get('name', '').strip()
    if lon is None or not name:
        continue
    x, z = round((lon - LON0) * KX, 1), round(-(lat - LAT0) * KZ, 1)
    if any(o[0] == name and math.hypot(o[1] - x, o[2] - z) < 4 for o in out):
        continue
    out.append([name, x, z, 'shop' if 'shop' in t else t.get('amenity')])
out.sort(key=lambda o: (o[1], o[2]))
with open(OUT, 'w', encoding='utf-8') as f:
    json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
print(len(out), 'shops written to', os.path.normpath(OUT))
