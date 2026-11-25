"""slim: building memory without a visible change. The merged building mesh is split into culled, indexed, packed tiles
(pipeline/slim.js). usage: add_slim.py page.html   (edits in place; runs after hud2/objects, before houseshade)
"""
import os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()
js = open(os.path.join(here, 'slim.js'), encoding='utf-8').read()
b = '// ---------- boot ----------'
assert h.count(b) == 1 and 'const SLIM=' not in h
h = h.replace(b, js + b)
open(path, 'w', encoding='utf-8').write(h)
print('slim ok')
