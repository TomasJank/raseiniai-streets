"""Getting in and out of cars as a sequence (walk round the car to a front door, open it, sit, swing the legs in, across
from the passenger seat; the same backwards; brake and get out; bail out at speed), walking springs and lean, and a torque cut
during gear changes. Splices carentry.js, which wraps press0, driveCar, driveCar0, walk0_, updateTraffic, charAnim, charTick and
posePlayer at runtime.

usage: add_carentry.py page.html   (edits in place)
"""
import os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()
a = '// ---------- boot ----------'
assert h.count(a) == 1, h.count(a)
h = h.replace(a, open(os.path.join(here, 'carentry.js'), encoding='utf-8').read() + a)
open(path, 'w', encoding='utf-8').write(h)
print('carentry ok')
