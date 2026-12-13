"""Program cache keys from the patched shader text (Maxima glow/sign and the other landmark `mk` closures got one shared
program), shader warm-up behind the boot screen, background compiles for late GLBs and quality-level changes.
Splices fixshader.js; the boot screen waits while #boot carries data-hold.

usage: add_fixshader.py page.html   (edits in place)
"""
import os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()

a = "if(sub&&sub.textContent!=='Kraunama…'){"
assert h.count(a) == 1, h.count(a)
h = h.replace(a, "if(sub&&sub.textContent!=='Kraunama…'&&!B.dataset.hold){")

a = '// ---------- boot ----------'
assert h.count(a) == 1, h.count(a)
h = h.replace(a, open(os.path.join(here, 'fixshader.js'), encoding='utf-8').read() + a)
open(path, 'w', encoding='utf-8').write(h)
print('fixshader ok')
