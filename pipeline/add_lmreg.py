"""Landmark registry (lmreg.js): wraps addBuilding, buildFacadeDetails and buildExtra once for every landmark step after it
(house5a .. lmsport), which push into LMREG instead of wrapping. Runs after facades and before house5a.
usage: add_lmreg.py page.html   (edits in place)
"""
import os, sys

path = sys.argv[1]
h = open(path, encoding='utf-8').read()
d = os.path.dirname(os.path.abspath(__file__))
assert 'function buildFacadeDetails(' in h, 'run after add_facades.py'
assert h.count('// ---------- boot ----------') == 1
h = h.replace('// ---------- boot ----------', open(os.path.join(d, 'lmreg.js'), encoding='utf-8').read() + '\n// ---------- boot ----------')
open(path, 'w', encoding='utf-8').write(h)
print('lmreg ok')
