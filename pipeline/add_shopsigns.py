"""shopsigns: fascia signs with the names of OSM shops (shopsigns.js, data shopsigns/shops.json). Wraps buildClub.
usage: add_shopsigns.py page.html   (edits in place; needs nothing but the base page)
"""
import os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()
assert 'const SS={mesh' not in h, 'shopsigns already added'
a = '// ---------- boot ----------'
assert h.count(a) == 1
data = open(os.path.join(here, 'shopsigns', 'shops.json'), encoding='utf-8').read().strip()
js = open(os.path.join(here, 'shopsigns.js'), encoding='utf-8').read()
h = h.replace(a, f'const SHOPSIGNS_DATA={data};\n' + js + a)
open(path, 'w', encoding='utf-8').write(h)
print('shopsigns ok')
