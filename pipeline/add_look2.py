"""look2: sRGB output with ACES tone mapping over a linearised palette, night windows that follow the hour, bloom at night,
fog coloured by the sky with height falloff and sun glow (look2.js). Wraps updateEnv, gfxRender, hsShader and fdMat.
usage: add_look2.py page.html   (edits in place; run after houseshade, at the end of the chain)
"""
import os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()
assert 'function hsShader(' in h, 'run after add_houseshade.py'
assert 'const LK_GLSL=' not in h, 'look2 already added'
a = '// ---------- boot ----------'
assert h.count(a) == 1
h = h.replace(a, open(os.path.join(here, 'look2.js'), encoding='utf-8').read() + a)
open(path, 'w', encoding='utf-8').write(h)
print('look2 ok')
