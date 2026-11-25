# ortho crop with Mapillary camera positions: campos.py lat,lon half_m zoom out.jpg mly.json [id ...]  (dot = camera, label = last 4 of id)
import json, sys
sys.path.insert(0, '/Users/tomasjankauskas/Desktop/Projects/raseiniai-streets/research/assets/houses')
import ortho_crop as oc
from PIL import Image, ImageDraw
c, half, zoom, out, js = sys.argv[1], float(sys.argv[2]), int(sys.argv[3]), sys.argv[4], sys.argv[5]
ids = set(sys.argv[6:])
oc.main(c, half, out, zoom)
la, lo = map(float, c.split(',')); cx, cy = oc.lks(lo, la)
px = lambda x, y: ((x + 5122000) / oc.RES, (10000100 - y) / oc.RES)
x0, y0 = px(cx - half, cy + half)
im = Image.open(out); d = ImageDraw.Draw(im)
for o in json.load(open(js)):
    if ids and o[1] not in ids: continue
    u, v = px(*oc.lks(o[3], o[2])); u = (u - x0) * zoom; v = (v - y0) * zoom
    d.ellipse([u - 4, v - 4, u + 4, v + 4], fill=(255, 0, 255)); d.text((u + 5, v - 5), o[1][-4:], fill=(255, 255, 255))
im.save(out, quality=88)
