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
# the base blades go (tufts or nothing); the grass map covers the tufts' 95 m from a camera up to 65 m off its centre
for o, n in (('GR_N=PHONE?28000:60000,GR_S=140,GR_PX=448;', 'GR_N=0,GR_S=320,GR_PX=1024;'),
             ('G.mesh.visible=grassOn&&camMode!==1;', 'G.mesh.visible=grassOn&&camMode!==1&&!g2Lo();'),
             ('Math.hypot(player.x-G.cx,player.z-G.cz)>30)', 'Math.hypot(player.x-G.cx,player.z-G.cz)>50)')):
    assert h.count(o) == 1, (h.count(o), o)
    h = h.replace(o, n)
open(path, 'w', encoding='utf-8').write(h)
print('grass2 ok')
