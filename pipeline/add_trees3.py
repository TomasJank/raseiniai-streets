"""trees3: leaf-card crowns near the camera, dithered into trees2's blobs, light through leaves.
usage: add_trees3.py page.html   (edits in place; after trees2 and perf2)
"""
import os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()
js = open(os.path.join(here, 'trees3.js'), encoding='utf-8').read()


def rep(a, b):
    global h
    assert h.count(a) == 1, (h.count(a), a[:80])
    h = h.replace(a, b)


rep('  trees2Build(trees,W,P,inBox,mm,TR);trees.length=0;\n', '  trees2Build(trees,W,P,inBox,mm,TR);trees.length=0;\n  trees3Init(W);\n')
rep('// ---------- boot ----------', js + '// ---------- boot ----------')
open(path, 'w', encoding='utf-8').write(h)
print('trees3 ok')
