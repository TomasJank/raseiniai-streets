"""Fake rooms behind building windows and shop fronts (interiors.js). Runs after look2.

usage: add_interiors.py page.html   (edits in place)
"""
import os, sys

path = sys.argv[1]
h = open(path, encoding='utf-8').read()
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'interiors.js'), encoding='utf-8').read()

for need in ('const hs0=hsShader;', 'vec3 lkWin(float h){'):
    assert h.count(need) == 1, ('look2 must run first', need)
a = '// ---------- boot ----------'
assert h.count(a) == 1, h.count(a)
h = h.replace(a, src.rstrip('\n') + '\n' + a)
open(path, 'w', encoding='utf-8').write(h)
