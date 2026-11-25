"""Aivaras's house, Gintaro g. 18 (c708), drawn from a Blender model (aivhouse.js; model pipeline/aivhouse/aivhouse.glb, made by
research/assets/houses/gintaro_aivaras/make.sh). Runs after assets, club (in v37), solid, trees2 and gvhouse.
usage: add_aivhouse.py page.html   (edits in place)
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
assert 'function trees2Build(' in h, 'run after add_trees2.py'
# the club step's thuja cones and mesh fence at No. 18 (and their solids, added inside it by add_solid.py) go: the model brings its own
rep('buildAivaras();', '')
a, b = h.index('function buildAivaras(){'), h.index('function buildClub(){')
h = h[:a] + h[b:]
rep('// ---------- boot ----------', open(os.path.join(d, 'aivhouse.js'), encoding='utf-8').read() + '\n// ---------- boot ----------')
glb = open(os.path.join(d, 'aivhouse', 'aivhouse.glb'), 'rb').read()
rep('</body>', '<script type="application/octet-stream" id="asset_aivhouse">%s</script>\n</body>' % base64.b64encode(glb).decode())
open(path, 'w', encoding='utf-8').write(h)
print('aivhouse ok: %d B model' % len(glb))
