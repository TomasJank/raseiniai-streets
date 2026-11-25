"""Clear-coat paint and reflective glass on the cars4 fleet (carlook.js): wraps cars4Paint before the CARS4 fleet is built.
usage: add_carlook.py page.html   (edits in place; after add_cars4.py and add_gfx.py)
"""
import os, sys

path = sys.argv[1]
h = open(path, encoding='utf-8').read()
js = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'carlook.js'), encoding='utf-8').read()


def rep(a, b):
    global h
    assert h.count(a) == 1, (h.count(a), a[:80])
    h = h.replace(a, b)


rep('const CARS4=(()=>{', js + 'const CARS4=(()=>{')
open(path, 'w', encoding='utf-8').write(h)
print('carlook ok')
