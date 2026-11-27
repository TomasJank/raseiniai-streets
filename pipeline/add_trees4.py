"""trees4: far crowns and plants as impostors baked from their own leaf cards.
usage: add_trees4.py page.html   (edits in place; after trees3 and bushes)
"""
import os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()
js = open(os.path.join(here, 'trees4.js'), encoding='utf-8').read()
a = '// ---------- boot ----------'
assert h.count(a) == 1 and h.count('function trees3Init(') == 1 and h.count('function bushesInit(') == 1
h = h.replace(a, js + a)
open(path, 'w', encoding='utf-8').write(h)
print('trees4 ok')
