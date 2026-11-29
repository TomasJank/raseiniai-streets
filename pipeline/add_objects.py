"""Yard and wall objects (objects.js; models in pipeline/objects/, made by research/assets/sketchfab/objects_convert.mjs):
satellite dishes, AC units, yard basketball hoops, garden tables, rain barrels, gas bottles. Runs at the end of the chain (after props2).
usage: add_objects.py page.html   (edits in place)
"""
import base64, json, os, re, sys

path = sys.argv[1]
h = open(path, encoding='utf-8').read()
d = os.path.dirname(os.path.abspath(__file__))
table = json.load(open(os.path.join(d, 'objects', 'objects.json')))


def rep(old, new):
    global h
    assert h.count(old) == 1, (h.count(old), old[:80])
    h = h.replace(old, new)


assert 'const PROPS2=' in h and 'function p2Solid(' in h and 'function jumpTable(){' in h, 'run after add_props2.py'
assert 'OBJECTS=' not in h, 'objects already added'
blocks = ''.join('<script type="application/octet-stream" id="asset_objects_%s">%s</script>\n'
                 % (k, base64.b64encode(open(os.path.join(d, 'objects', k + '.glb'), 'rb').read()).decode()) for k in table)
game = {k: {a: b for a, b in r.items() if a not in ('src', 'faces', 'bytes')} for k, r in table.items()}
js = 'const OBJECTS=%s;\n' % json.dumps(game, separators=(',', ':')) + open(os.path.join(d, 'objects.js'), encoding='utf-8').read()
rep('// ---------- boot ----------', js + '\n// ---------- boot ----------')
rep('</body>', blocks + '</body>')
# credit: one entry per source model, in table order
seen, by = [], {}
for r in table.values():
    s = r['src']
    if s['i'] not in seen:
        seen.append(s['i'])
        by.setdefault(s['user'], []).append('%s (sketchfab.com/3d-models/%s)' % (s['name'], s['uid']))
credit = 'Objects from Sketchfab, CC BY 4.0 (modified): ' + '; '.join('%s by %s' % (', '.join(n), u) for u, n in by.items())
m = re.search(r'<div class="hud" id="credit">.*?</div>', h, re.S)
assert m and table
h = h[:m.end() - 6] + ' · ' + credit + h[m.end() - 6:]
open(path, 'w', encoding='utf-8').write(h)
print('objects ok: %d models, %d B data, %d B js' % (len(table), len(blocks), len(js)))
