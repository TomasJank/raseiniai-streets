"""GPS route line (A* on the road graph, minimap, full map and a chevron strip on the road), stunt jumps (kickers on eight straight roads, slow-motion
side camera, save, achievements) and photo mode (K). Splices fun.js, which wraps frame, camFeel, press, drawMini, drawBig and spawnCars at runtime.
Runs after the v86 steps and before fixshader.

usage: add_fun.py page.html   (edits in place)
"""
import os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()
a = '// ---------- boot ----------'
assert h.count(a) == 1, h.count(a)
h = h.replace(a, open(os.path.join(here, 'fun.js'), encoding='utf-8').read() + a)
open(path, 'w', encoding='utf-8').write(h)
print('fun ok')
