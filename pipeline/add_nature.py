"""Nature: clumpy grass, wildflowers, fireflies, dawn mist, autumn leaves (nature.js). usage: add_nature.py page.html (edits in place)"""
import os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()
js = open(os.path.join(here, 'nature.js'), encoding='utf-8').read()
a = '// ---------- boot ----------'
assert h.count(a) == 1
h = h.replace(a, js + a)
open(path, 'w', encoding='utf-8').write(h)
print('nature ok')
