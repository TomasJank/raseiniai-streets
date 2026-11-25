# list Mapillary images round a point, with bearing from camera to the point and how far off the camera heading it is
import json, math, os, sys, urllib.request, urllib.parse
lat, lon, r = float(sys.argv[1]), float(sys.argv[2]), float(sys.argv[3])
tok = open(os.path.expanduser('~/.mapillary_token')).read().strip()
dl = r / 111320; dn = r / (111320 * math.cos(math.radians(lat)))
q = urllib.parse.urlencode({'access_token': tok, 'fields': 'id,geometry,compass_angle,captured_at,creator,is_pano', 'bbox': '%f,%f,%f,%f' % (lon - dn, lat - dl, lon + dn, lat + dl), 'limit': 2000})
d = json.load(urllib.request.urlopen('https://graph.mapillary.com/images?' + q, timeout=60))['data']
out = []
for im in d:
    lo, la = im['geometry']['coordinates']
    dx = (lon - lo) * 111320 * math.cos(math.radians(lat)); dy = (lat - la) * 111320
    dist = math.hypot(dx, dy); brg = math.degrees(math.atan2(dx, dy)) % 360
    off = (brg - im.get('compass_angle', 0) + 540) % 360 - 180
    out.append((dist, im['id'], round(la, 6), round(lo, 6), round(im.get('compass_angle', 0)), round(brg), round(off), __import__('time').strftime('%Y-%m-%d', __import__('time').gmtime(im['captured_at'] / 1000)), im['creator']['username'], im.get('is_pano')))
out.sort()
json.dump(out, open(sys.argv[4], 'w'))
for o in out:
    if abs(o[6]) < 50 or o[9]: print('%5.0f %s %s %s hd%4d brg%4d off%4d %s %s pano=%s' % o)
