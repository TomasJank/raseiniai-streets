"""trees5: ez-tree trees near the camera, impostors re-baked from them (trees5.js; models in pipeline/trees5/, made by
pipeline/trees5/build.mjs).
usage: add_trees5.py page.html   (edits in place; after trees4)
"""
import base64, json, os, re, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
d = os.path.join(here, 'trees5')
h = open(path, encoding='utf-8').read()


def rep(a, b):
    global h
    assert h.count(a) == 1, (h.count(a), a[:80])
    h = h.replace(a, b)


assert 'function trees4Init(' in h and 'uniform vec4 uSl[8];' in h, 'run after add_trees4.py'
assert 'const TREES5=' not in h, 'trees5 already added'
meta = json.load(open(os.path.join(d, 'trees5.json')))
b64 = lambda f: base64.b64encode(open(os.path.join(d, f), 'rb').read()).decode()
blocks = ''.join('<script type="application/octet-stream" id="%s">%s</script>\n' % (k, b64(f))
                 for k, f in (('asset_trees5', 'trees5.glb'), ('asset_trees5_leaves', 'leaves.webp'), ('asset_trees5_bark', 'bark.webp')))
js = 'const TREES5=%s;\n' % json.dumps({'models': meta['models'], 'barkMean': meta['barkMean']}, separators=(',', ':'))
js += open(os.path.join(here, 'trees5.js'), encoding='utf-8').read()
rep('// ---------- boot ----------', js + '// ---------- boot ----------')
rep('</body>', blocks + '</body>')
m = re.search(r'<div class="hud" id="credit">.*?</div>', h, re.S)
assert m
credit = ('Trees grown with ez-tree by Daniel Greenheck (MIT); its bark from TextureCan (birch, pine) and Poly Haven (oak), '
          'its leaf textures from the ez-tree package')
h = h[:m.end() - 6] + ' · ' + credit + h[m.end() - 6:]
open(path, 'w', encoding='utf-8').write(h)
print('trees5 ok: %d models, %d B data, %d B js' % (len(meta['models']), len(blocks), len(js)))
