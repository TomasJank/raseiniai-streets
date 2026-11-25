"""People go round bushes, hedges and thujas: a people-only footprint grid for pedPush and pedTarget (pedbush.js).
usage: add_pedbush.py page.html   (edits in place; run after props2, fixpeds and the buildExtra steps)
"""
import os, sys

path = sys.argv[1]
h = open(path, encoding='utf-8').read()
assert 'function p2Build(' in h and 'R=.25;' in h, 'run after add_props2.py and add_fixpeds.py'
a = '// ---------- boot ----------'
assert h.count(a) == 1
h = h.replace(a, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pedbush.js'), encoding='utf-8').read() + a)
open(path, 'w', encoding='utf-8').write(h)
print('pedbush ok')
