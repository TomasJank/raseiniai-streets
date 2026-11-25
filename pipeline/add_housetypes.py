"""Local building types: splices housetypes.js and the HTD blob built from research/housetypes/types.json + features.json
(the classifier there: features.py then classify.py). Guarded buildings (landmarks, kit, photo-matched looks, bld2 g/h/f/a) are left
out of the blob; housetypes.js checks the same guards again at spec time. Run after bld2 and kit.

usage: add_housetypes.py page.html   (edits in place)
"""
import json, os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
src = os.path.join(here, '..', 'research', 'housetypes')
h = open(path, encoding='utf-8').read()
types = json.load(open(os.path.join(src, 'types.json')))
feats = json.load(open(os.path.join(src, 'features.json')))
CODE = {'block': 'b', 'midrise': 'm', 'retail': 'r', 'public': 'p', 'industrial': 'i', 'outbuilding': 'o',
        'house_soviet': 's', 'house_wood': 'w', 'house_new': 'n'}


def panel(f):
    return f['corners'] <= 4 and f['roof'] == 'flat' and f['obb_w'] <= 13.5 and f['obb_l'] >= 40


out = []
for i, ty in sorted(types.items(), key=lambda kv: int(kv[0])):
    f = feats[i]
    # 1853 = Gvidas's house, drawn by gvhouse's model; its footprint reads as a hall
    if f['guard'] or i == '1853':
        continue
    c = CODE[ty]
    out.append('%s:%s' % (i, 'B' if c == 'b' and panel(f) else c))
blob = ';'.join(out)
assert 5000 < len(out) < 7000, len(out)
a = '// ---------- boot ----------'
assert h.count(a) == 1, h.count(a)
h = h.replace(a, 'const HTD=%s;\n' % json.dumps(blob) + open(os.path.join(here, 'housetypes.js'), encoding='utf-8').read() + a)
open(path, 'w', encoding='utf-8').write(h)
print('housetypes ok: %d buildings, %.0f KB' % (len(out), len(blob) / 1024))
