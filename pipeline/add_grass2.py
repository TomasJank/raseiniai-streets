"""grass2: tufts of blades near the camera in place of the single blades, and the clump tint on the ground's grass (grass2.js).
Runtime wraps only (buildGrass, updateGrass, startWorld). Runs after steps, misc3 and edges, before perf3/fixshader.
usage: add_grass2.py page.html   (edits in place)
"""
import os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()
for a in ('function buildGrass(){', 'function updateGrass(dt){', 'function startWorld(ways,meta){', 'function stpHMPatch(', 'const NAT_GLSL=', 'GMAP_TOWN=', 'function mulberry('):
    assert h.count(a) == 1, (h.count(a), a)
assert 'const EDGE_G=' in h, 'grass2 runs after edges'
assert 'const FS={' not in h, 'grass2 must run before fixshader'
a = '// ---------- boot ----------'
assert h.count(a) == 1, h.count(a)
h = h.replace(a, open(os.path.join(here, 'grass2.js'), encoding='utf-8').read() + a)
open(path, 'w', encoding='utf-8').write(h)
print('grass2 ok')
