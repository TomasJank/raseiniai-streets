"""perf3: perf2's auto quality split into GPU-bound and CPU-bound steps, a resolution scale with a pixel ceiling, 30 fps
presentation on phones, animation cadence for far people and animals, lower start on weak GPUs, and the level ladder
re-ordered by measured cost. Runs after every step but fixshader (which wraps perfLevel again).
usage: add_perf3.py page.html   (edits in place)
"""
import os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()
for a in ('const PERF=', 'const LK=Object.assign(', 'const IN_U=', 'const T3=', 'function mhPose(', 'var AG=',
          'uniform mediump sampler2DArray uGRT;', 'if(k<.01)return vec3(1.);'):
    assert h.count(a) == 1, (h.count(a), a)
assert 'const FS={' not in h, 'perf3 must run before fixshader'
a = '// ---------- boot ----------'
assert h.count(a) == 1, h.count(a)
h = h.replace(a, open(os.path.join(here, 'perf3.js'), encoding='utf-8').read() + a)
open(path, 'w', encoding='utf-8').write(h)
print('perf3 ok')
