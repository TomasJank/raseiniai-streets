"""Embeds the MakeHuman townsfolk GLBs (mh_00.glb.. with .json metadata) and mhchars.js into a built page.

usage: add_mhchars.py page.html [glb_dir]   (default research/mh/glb, made by research/mh/scripts/sheet.py)
"""
import base64, glob, json, os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
glbs = sys.argv[2] if len(sys.argv) > 2 else os.path.join(here, '..', 'research', 'mh', 'glb')
h = open(path, encoding='utf-8').read()
js = open(os.path.join(here, 'mhchars.js'), encoding='utf-8').read()


def rep(a, b):
    global h
    assert h.count(a) == 1, (h.count(a), a[:80])
    h = h.replace(a, b)


# the townsfolk, then the player's bodies and the named people (glb_npc, gvidas.js), which no pedestrian wears, then the player's later
# bodies (after the named people, so their asset ids mh_<index> stay as they were). The player's bodies are Quaternius looks
# (research/assets/characters/ubc/SOURCE.md) in the order L cycles them, the first the default; their blocks are asset_ubc_<look>, so
# extract_assets.py can restore them
UBC = os.path.join(here, '..', 'research', 'assets', 'characters', 'ubc')
first, later = ([os.path.join(UBC, n + '.glb') for n in looks] for looks in (('m_track', 'f_crop_pink'), ('m_tank', 'f_gym')))
player = first + later
files = sorted(glob.glob(os.path.join(glbs, '*.glb'))) + first + sorted(glob.glob(os.path.join(glbs + '_npc', '*.glb'))) + later
meta, blocks = [], []
for k, f in enumerate(files):
    aid = 'ubc_' + os.path.basename(f)[:-4] if f in player else 'mh_%02d' % k
    meta.append({**json.load(open(f[:-4] + '.json')), 'player': f in player, **({'id': aid} if f in player else {})})
    blocks.append('<script type="application/octet-stream" id="asset_%s">%s</script>\n' % (aid, base64.b64encode(open(f, 'rb').read()).decode()))
# the fields mhchars.js reads; the appearance ones are optional (it measures the model itself when they are missing)
KEYS = ('sex', 'age', 'desc', 'height', 'player', 'hair', 'pal', 'skirt', 'bare_legs', 'long_hair', 'hat', 'tint', 'who', 'id', 'stripes')
assert js.count('/*MH_META*/[]') == 1
js = js.replace('/*MH_META*/[]', json.dumps([{k: m[k] for k in KEYS if k in m} for m in meta], separators=(',', ':')))
rep('</body>', ''.join(blocks) + '</body>')
rep('\n// ---------- boot ----------', '\n' + js + '\n// ---------- boot ----------')
# authors of the CC BY clothes and hair the crowd wears: from the models' own credits, or the list for the crowd of 2026-11-11
by = sorted({c['author'] for m in meta for c in m.get('credits', []) if 'BY' in c.get('license', '')}, key=str.lower)
a = ' (modified)</div>'  # the end of the cars4 credit
rep(a, a[:-6] + ' · Townsfolk made with MakeHuman (MPFB); clothes and hair CC BY: %s</div>' % (', '.join(by or ['Elvaerwyn', 'Mindfront', 'punkduck', 'culturalibre'])))
open(path, 'w', encoding='utf-8').write(h)
print('mhchars ok: %d people, %d KB' % (len(files), sum(os.path.getsize(f) for f in files) // 1024))
