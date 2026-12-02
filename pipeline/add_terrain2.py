"""Dams on tilted ponds and landmark models sat on their ground (research/reports/terrain2.md).
Splices terrain2.js before the boot block and calls t2Dams right after buildWorld's DEM sampler, before anything is draped.
Runs after every landmark step and swim, before fixshader.

usage: add_terrain2.py page.html   (edits in place)
"""
import os, sys

path = sys.argv[1]
h = open(path, encoding='utf-8').read()
assert '// ---------- fixshader' not in h, 'terrain2 must run before fixshader'
js = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'terrain2.js'), encoding='utf-8').read()


def rep(a, b):
    global h
    assert h.count(a) == 1, (h.count(a), a[:80])
    h = h.replace(a, b)


rep('// ---------- boot ----------', js + '// ---------- boot ----------')
rep('const base=raw(0,0);GY=(x,z)=>raw(x,z)-base;\n  }', 'const base=raw(0,0);GY=(x,z)=>raw(x,z)-base;\n  }\n  if(D)t2Dams(ways,P);')
open(path, 'w', encoding='utf-8').write(h)
print('terrain2 ok')
