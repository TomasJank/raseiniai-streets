"""Gvidas's house, Jurbarko g. 26 (c1853), drawn from a Blender model (gvhouse.js; model pipeline/gvhouse/gvhouse.glb, made by
research/assets/houses/zvyryno2/make.sh). Runs after assets, streets and trees2.
usage: add_gvhouse.py page.html   (edits in place)
"""
import base64, os, sys

path = sys.argv[1]
h = open(path, encoding='utf-8').read()
d = os.path.dirname(os.path.abspath(__file__))


def rep(old, new):
    global h
    assert h.count(old) == 1, (h.count(old), old[:80])
    h = h.replace(old, new)


assert 'const ASSETS=' in h, 'run after add_assets.py'
assert 'const STREETS=' in h, 'run after add_streets.py'
assert 'function trees2Build(' in h, 'run after add_trees2.py'
rep('// ---------- boot ----------', open(os.path.join(d, 'gvhouse.js'), encoding='utf-8').read() + '\n// ---------- boot ----------')
glb = open(os.path.join(d, 'gvhouse', 'gvhouse.glb'), 'rb').read()
rep('</body>', '<script type="application/octet-stream" id="asset_gvhouse">%s</script>\n</body>' % base64.b64encode(glb).decode())
open(path, 'w', encoding='utf-8').write(h)
print('gvhouse ok: %d B model' % len(glb))
