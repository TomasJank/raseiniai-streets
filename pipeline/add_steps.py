"""Stoops, porches, steps and platforms people stand on; grass kept out of them and off the walls (steps.js).
usage: add_steps.py page.html   (edits in place; run after kit, pedbush, jump, nature, fun, swim; before perf3 and fixshader)
"""
import os, sys

path = sys.argv[1]
h = open(path, encoding='utf-8').read()
for need in ('function kitHouse(', 'function defDoor(', 'function pbBuild(', 'const JUMP=', 'function natBuildFlowers(', 'function ride(', 'function placeBus('):
    assert need in h, 'steps needs ' + need
a = '// ---------- boot ----------'
assert h.count(a) == 1
h = h.replace(a, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'steps.js'), encoding='utf-8').read() + a)
open(path, 'w', encoding='utf-8').write(h)
print('steps ok')
