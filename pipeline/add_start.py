"""First minutes on a first visit (onboarding chips in Lithuanian) and a fuller save (position, car, hour, weather,
a plain delivery, settings), restored before the boot screen lifts. Splices start.js, which wraps store, makeCarMesh,
frame, press and startWorld at runtime. Runs after every v86 step and before fixshader (fixshader stays last).

usage: add_start.py page.html   (edits in place)
"""
import os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()
a = '// ---------- boot ----------'
assert h.count(a) == 1, h.count(a)
assert '// ---------- fixshader' not in h, 'start must run before fixshader'
h = h.replace(a, open(os.path.join(here, 'start.js'), encoding='utf-8').read() + a)
open(path, 'w', encoding='utf-8').write(h)
print('start ok')
