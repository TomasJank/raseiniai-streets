"""Police car hits: a moving cop knocks the player on foot over (3-4 of 5 health); a car wrecked in a police chase is towed
(player on foot, impound fee, health lost, chase over). Splices policehit.js, which wraps updatePolice and hurtCar at runtime.

usage: add_policehit.py page.html   (edits in place)
"""
import os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()
a = '// ---------- boot ----------'
assert h.count(a) == 1, h.count(a)
h = h.replace(a, open(os.path.join(here, 'policehit.js'), encoding='utf-8').read() + a)
open(path, 'w', encoding='utf-8').write(h)
print('policehit ok')
