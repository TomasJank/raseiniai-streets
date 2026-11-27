"""Police that need to see you (sight, delayed witness reports, per-star decay while unseen, search along the last
heading, dispatch out of sight, last-seen circle on the minimap) and IDM traffic following. Splices police2.js, which
wraps addHeat, showWanted, spawnCop0, driveCop, d3Cop, updateSignals, updatePolice, drawMini, d3AI and updateBus at
runtime and replaces blockedAhead and busBlocked.

usage: add_police2.py page.html   (edits in place)
"""
import os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()
a = '// ---------- boot ----------'
assert h.count(a) == 1, h.count(a)
h = h.replace(a, open(os.path.join(here, 'police2.js'), encoding='utf-8').read() + a)
open(path, 'w', encoding='utf-8').write(h)
print('police2 ok')
