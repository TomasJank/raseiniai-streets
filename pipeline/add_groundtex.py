"""Ground textures: six CC0 Poly Haven tiles (asphalt with cracks, asphalt patches, pavers, cobbles, gravel, grass) baked into one WebP strip
(groundtex/atlas.webp, made by groundtex/make.py), multiplied into grainShader's meshes by world position (groundtex.js).

usage: add_groundtex.py page.html   (edits in place)
"""
import base64, json, os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()
js = open(os.path.join(here, 'groundtex.js'), encoding='utf-8').read()
layers = json.load(open(os.path.join(here, 'groundtex', 'layers.json')))
raw = open(os.path.join(here, 'groundtex', 'atlas.webp'), 'rb').read()


def rep(a, b):
    global h
    assert h.count(a) == 1, (h.count(a), a[:80])
    h = h.replace(a, b)


n0 = len(h)
rep('</body>', '<script type="application/octet-stream" id="groundtex_atlas">%s</script>\n</body>' % base64.b64encode(raw).decode())
rep('// ---------- boot ----------', 'const GRTL=%s;\n' % json.dumps(layers, separators=(',', ':')) + js + '// ---------- boot ----------')
open(path, 'w', encoding='utf-8').write(h)
print('groundtex ok: %d layers, %d KB added' % (len(layers), (len(h) - n0) // 1024))
