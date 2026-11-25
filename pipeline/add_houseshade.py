"""houseshade: contact shadow (wall foot, under the eave), weathering (plinth band, eave streaks, roof tint, moss and rust)
and darker inset glass on the procedural buildings, computed in the shared building shader (houseshade.js). No new data,
textures, meshes or draw calls. Needs the tex step (anchors on its shader code).
usage: add_houseshade.py page.html   (edits in place; run after tex, at the end of the chain)
"""
import os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()
assert 'function texShader(' in h, 'run after add_tex.py'
assert 'function hsShader(' not in h, 'houseshade already added'
a = '// ---------- boot ----------'
assert h.count(a) == 1
h = h.replace(a, open(os.path.join(here, 'houseshade.js'), encoding='utf-8').read() + a)
open(path, 'w', encoding='utf-8').write(h)
print('houseshade ok')
