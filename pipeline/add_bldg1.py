"""Gutters, downpipes and chimney caps near the camera, windows set into the wall (bldg1.js). Runs after steps, before perf3.

usage: add_bldg1.py page.html   (edits in place)
"""
import os, sys

path = sys.argv[1]
h = open(path, encoding='utf-8').read()
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bldg1.js'), encoding='utf-8').read()
for need in ('function hsShader(', 'inRoom(', 'function defRoof('):
    assert need in h, need
a = '// ---------- boot ----------'
assert h.count(a) == 1, h.count(a)
h = h.replace(a, src.rstrip('\n') + '\n' + a)
open(path, 'w', encoding='utf-8').write(h)
print('bldg1 ok')
