"""Water4: Seascape ripples (TDM, CC BY-NC-SA 3.0) on every pond and river, and river flow (water4.js).
usage: add_water4.py page.html   (edits in place; run after add_water3.py)
"""
import os, sys
path = sys.argv[1]
h = open(path, encoding='utf-8').read()
js = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'water4.js'), encoding='utf-8').read()


def rep(a, b):
    global h
    assert h.count(a) == 1, (h.count(a), a[:80])
    h = h.replace(a, b)


rep("worldGroup.add(m);water2Mesh=m;}", "worldGroup.add(m);water2Mesh=m;water4Build(WA,mm,m);}")
rep("// ---------- boot ----------", js + "// ---------- boot ----------")
open(path, 'w', encoding='utf-8').write(h)
print('water4 ok')
