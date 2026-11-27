"""Achievements and paint unlocks, race splits, ghost, daily race, toast queue, respawn fade and confetti.
Splices goals.js, which wraps toast, updateMore, startRace, updateRace, endRace, resetToRoad, buildMore, updateEnv and press at runtime.

usage: add_goals.py page.html   (edits in place)
"""
import os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()
a = '// ---------- boot ----------'
assert h.count(a) == 1, h.count(a)
h = h.replace(a, open(os.path.join(here, 'goals.js'), encoding='utf-8').read() + a)
open(path, 'w', encoding='utf-8').write(h)
print('goals ok')
