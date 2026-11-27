"""Party walls: a wall that touches a neighbouring building is blank (no windows, rooms, glow) up to the neighbour's roof
(partywall.js). Runs after interiors, before fixshader.

usage: add_partywall.py page.html   (edits in place)
"""
import os, sys

path = sys.argv[1]
h = open(path, encoding='utf-8').read()
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'partywall.js'), encoding='utf-8').read()

a = '  const mm={buildings:[],roads:[],water:[],waterLines:[],green:[]};\n\n  for(const w of ways){'
assert h.count(a) == 1, h.count(a)
h = h.replace(a, a.replace('\n\n', '\n  pwPre(ways,P,inBox);\n\n'))

a = '// ---------- boot ----------'
assert h.count(a) == 1, h.count(a)
h = h.replace(a, src.rstrip('\n') + '\n' + a)
open(path, 'w', encoding='utf-8').write(h)
