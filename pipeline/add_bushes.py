"""bushes: leaf-card hedges, thujas and shrubs near the camera.
usage: add_bushes.py page.html   (edits in place; after trees3)
"""
import os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()
js = open(os.path.join(here, 'bushes.js'), encoding='utf-8').read()
a = '// ---------- boot ----------'
assert h.count(a) == 1 and h.count('function trees3Init(') == 1
h = h.replace(a, js + a)
open(path, 'w', encoding='utf-8').write(h)
print('bushes ok')
