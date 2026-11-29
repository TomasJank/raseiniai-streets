"""misc3: chase camera collision, parked cars off props/walls/buildings, snow on grass blades and model roofs.
Runtime wraps only (desiredCam, startWorld, buildGrass, facadeShader). Runs before perf3/fixshader.
usage: add_misc3.py page.html   (edits in place)
"""
import os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()
for a in ('function desiredCam(out){', 'function hsShader(sh){', 'function buildGrass(){', 'function startWorld(ways,meta){'):
    assert h.count(a) == 1, (h.count(a), a)
assert 'const FS={' not in h, 'misc3 must run before fixshader'
a = '// ---------- boot ----------'
assert h.count(a) == 1, h.count(a)
h = h.replace(a, open(os.path.join(here, 'misc3.js'), encoding='utf-8').read() + a)
open(path, 'w', encoding='utf-8').write(h)
print('misc3 ok')
