"""The driven car keeps its body (perf2's matrix cache vs partial world-matrix updates); a car left rolling (bail-out) hits poles
and signs instead of passing through them. Splices fixcar.js before the boot block; runs after perf2 and carentry, before fixshader.

usage: add_fixcar.py page.html   (edits in place)
"""
import os, sys

path = sys.argv[1]
h = open(path, encoding='utf-8').read()
assert 'function ceCoast(' in h, 'fixcar needs carentry'
js = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fixcar.js'), encoding='utf-8').read()
a = '// ---------- boot ----------'
assert h.count(a) == 1
h = h.replace(a, js + a)
open(path, 'w', encoding='utf-8').write(h)
print('fixcar ok')
