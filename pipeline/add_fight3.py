"""Fight clips, spacing, lock-on and fight camera (fight3.js): embeds research/assets/characters/clips_fight.glb (build_fight.mjs) as a deflated
agz_fight_clips block. Run after fight2, kick, gvidas, fightvox and policehit.

usage: add_fight3.py page.html   (edits in place)
"""
import base64, os, sys, zlib

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()


def rep(a, b):
    global h
    assert h.count(a) == 1, (h.count(a), a[:80])
    h = h.replace(a, b)


assert 'async function agzClips(' in h and 'function fjKO(' in h and 'const PH={' in h, 'run add_kick.py, add_fightvox.py and add_policehit.py first'
raw = open(os.path.join(here, '..', 'research', 'assets', 'characters', 'clips_fight.glb'), 'rb').read()
z = base64.b64encode(zlib.compress(raw, 9)).decode()
rep('</body>', '<script type="application/octet-stream" id="agz_fight_clips">%s</script>\n</body>' % z)
rep('// ---------- boot ----------', open(os.path.join(here, 'fight3.js'), encoding='utf-8').read() + '\n// ---------- boot ----------')
open(path, 'w', encoding='utf-8').write(h)
print('fight3 ok: %d B raw, %d B embedded' % (len(raw), len(z)))
