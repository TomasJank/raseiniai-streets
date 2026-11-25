# download Mapillary thumbs: dl.py outdir prefix id [id ...]  -> outdir/prefix_DATE_ID.jpg, prints file, creator, lat, lon, heading
import json, os, sys, time, urllib.request, urllib.parse
tok = open(os.path.expanduser('~/.mapillary_token')).read().strip()
out, pre = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
for i in sys.argv[3:]:
    q = urllib.parse.urlencode({'access_token': tok, 'fields': 'id,geometry,compass_angle,captured_at,creator,thumb_2048_url,camera_parameters,width,height'})
    m = json.load(urllib.request.urlopen('https://graph.mapillary.com/%s?%s' % (i, q), timeout=60))
    d = time.strftime('%Y-%m-%d', time.gmtime(m['captured_at'] / 1000)); f = '%s_%s_%s.jpg' % (pre, d, i)
    if not os.path.exists(os.path.join(out, f)):
        open(os.path.join(out, f), 'wb').write(urllib.request.urlopen(m['thumb_2048_url'], timeout=60).read())
    lo, la = m['geometry']['coordinates']
    print(json.dumps({'file': f, 'id': i, 'creator': m['creator']['username'], 'lat': la, 'lon': lo, 'ang': m.get('compass_angle'), 'cam': m.get('camera_parameters'), 'w': m.get('width'), 'h': m.get('height')}))
