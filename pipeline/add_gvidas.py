"""Gvidas outside his house: #22 jersey, purple party hat, fire cape (gvidas.js).
usage: add_gvidas.py page.html   (edits in place; run after mhchars and story)
"""
import os, sys
path = sys.argv[1]
h = open(path, encoding='utf-8').read()
js = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gvidas.js'), encoding='utf-8').read()


def rep(a, b):
    global h
    assert h.count(a) == 1, (h.count(a), a[:80])
    h = h.replace(a, b)


assert 'const MH={ready' in h, 'run add_mhchars.py first'
rep('FARE_I=PED_N+1,PED_ALL=PED_N+2', 'FARE_I=PED_N+1,GV_I=PED_N+2,PED_ALL=PED_N+3')
rep('// ---------- boot ----------', js + '\n// ---------- boot ----------')
open(path, 'w', encoding='utf-8').write(h)
print('gvidas ok')
