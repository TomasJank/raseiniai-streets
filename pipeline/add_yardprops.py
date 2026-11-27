"""Yard things that stand where they belong: firewood piles, framed shed and garage doors, clearances, seating, grass mask
(yardprops.js; runtime wraps of P2_SITES, p2Load, defDoor, defPost, objMeshes, bkInit, buildExtra and grassMap).
usage: add_yardprops.py page.html   (edits in place; after breakables, before roadpaint/perf3/fixshader)
"""
import os, sys

path = sys.argv[1]
h = open(path, encoding='utf-8').read()


def rep(a, b):
    global h
    assert h.count(a) == 1, (h.count(a), a[:80])
    h = h.replace(a, b)


for need in ('function bkInit(', 'function objMeshes(', 'function defDoor(', 'const P2_SITES=', 'function slimBatch('):
    assert need in h, 'yardprops needs ' + need
assert 'const YP=' not in h, 'yardprops already added'
js = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'yardprops.js'), encoding='utf-8').read()
rep('// ---------- boot ----------', js + '// ---------- boot ----------')
open(path, 'w', encoding='utf-8').write(h)
print('yardprops ok: %d B js' % len(js))
