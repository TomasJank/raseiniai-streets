"""Lithuanian wall clutter (plates, canopies, lamps, meters, pipes, dishes, flat entrances, balcony contents) and wall weathering (bldg2.js).
Runs after steps, before perf3 and fixshader.

usage: add_bldg2.py page.html   (edits in place)
"""
import os, sys

path = sys.argv[1]
h = open(path, encoding='utf-8').read()
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bldg2.js'), encoding='utf-8').read()
for need in ('function hsShader(', 'const YP=', 'window.GRASS_MASK', 'function fdBox(', 'const SS='):
    assert need in h, need
a = '// ---------- boot ----------'
assert h.count(a) == 1, h.count(a)
h = h.replace(a, src.rstrip('\n') + '\n' + a)
open(path, 'w', encoding='utf-8').write(h)
print('bldg2 ok')
