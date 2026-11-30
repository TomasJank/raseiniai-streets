"""edges: soft class edges in the ground map, worn road and pavement edges and shallow shores through a top-down mask (edges.js).
Runtime wraps only (buildGrass, startWorld, the ground, sheet and water materials, gfxRender). Runs before perf3/fixshader.
usage: add_edges.py page.html   (edits in place)
"""
import os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()
for a in ('const GMAP_GLSL=', 'function buildGrass(){', 'function startWorld(ways,meta){', 'function gfxRender('):
    assert h.count(a) == 1, (h.count(a), a)
assert 'const FS={' not in h, 'edges must run before fixshader'
a = '// ---------- boot ----------'
assert h.count(a) == 1, h.count(a)
h = h.replace(a, open(os.path.join(here, 'edges.js'), encoding='utf-8').read() + a)
open(path, 'w', encoding='utf-8').write(h)
print('edges ok')
