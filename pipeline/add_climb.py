"""Climbing (climb.js): Space at a ledge, car roof, wall or low roof climbs onto it, at a fence vaults over; walking about up there,
dropping off with a fall. Embeds research/assets/characters/clips_move.glb (build_move.mjs) as a deflated agz_move_clips block.
usage: add_climb.py page.html   (edits in place; after steps, before perf3 and fixshader)
"""
import base64, os, sys, zlib

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()
for need in ('const JUMP=', 'const STP=', 'function ceCollide(', 'function swGoUnder('):
    assert need in h, 'climb needs ' + need


def rep(a, b):
    global h
    assert h.count(a) == 1, (h.count(a), a[:80])
    h = h.replace(a, b)


raw = open(os.path.join(here, '..', 'research', 'assets', 'characters', 'clips_move.glb'), 'rb').read()
rep('</body>', '<script type="application/octet-stream" id="agz_move_clips">%s</script>\n</body>' % base64.b64encode(zlib.compress(raw, 9)).decode())
rep('<span>On foot: jump, clears low things like benches, bins and bollards</span>',
    '<span>On foot: jump; at a wall, car, fence or low roof: climb up or vault over</span>')
rep('// ---------- boot ----------', open(os.path.join(here, 'climb.js'), encoding='utf-8').read() + '\n// ---------- boot ----------')
open(path, 'w', encoding='utf-8').write(h)
print('climb ok: clips %d B' % len(raw))
