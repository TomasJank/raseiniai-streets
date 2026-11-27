"""Front doors that open when the player gets in or out (carentry's sequences), swing after a bail-out; the cabin behind them
(the download's interior from cars4 where there is one, else a built one) and see-through glass on the player's car near the
camera; an open door pushes the player out of its way. Splices doors.js, which wraps fixCar, updateTraffic, ceGeom, walk0_,
ceBail and driverRunsOff at runtime and patches the car body materials' shader text (after carpaint's) for the glass.
Runs after carentry.

usage: add_doors.py page.html   (edits in place)
"""
import os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()
assert h.count('function ceBail(') == 1, 'carentry first'
a = '// ---------- boot ----------'
assert h.count(a) == 1, h.count(a)
h = h.replace(a, open(os.path.join(here, 'doors.js'), encoding='utf-8').read() + a)
open(path, 'w', encoding='utf-8').write(h)
print('doors ok')
