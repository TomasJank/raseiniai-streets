"""Clear-coat paint, reflective glass, metal trim, rubber, lamp lenses and road dirt on the cars4 fleet (carpaint.js).
Patches the cars4 materials at runtime (cars4Paint wrapped, the fleet's existing materials patched in place) and the
cars2 lamp quads. Runs after carlook, cars4 and doors, before fixshader.

usage: add_carpaint.py page.html   (edits in place)
"""
import os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()
for a in ('const CARS4=(()=>{', 'function doorsFit(', 'const CARS2_LAMP=', 'clS=.35*clK'):
    assert h.count(a) == 1, (h.count(a), a)
assert 'FS.pending' not in h, 'carpaint goes before fixshader'
a = '// ---------- boot ----------'
assert h.count(a) == 1, h.count(a)
h = h.replace(a, open(os.path.join(here, 'carpaint.js'), encoding='utf-8').read() + a)
open(path, 'w', encoding='utf-8').write(h)
print('carpaint ok')
