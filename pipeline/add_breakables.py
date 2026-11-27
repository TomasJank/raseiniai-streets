"""Breakable fences and yard/street things: splices breakables.js (wraps buildExtra, collideCar0, landHit, updateFalling and cxInit at
run time) and embeds pipeline/breakables/*.ogg as one rasBreak JSON block.

usage: add_breakables.py page.html   (edits in place; after crashsnd, before fixshader)
"""
import base64, glob, json, os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()


def rep(a, b):
    global h
    assert h.count(a) == 1, (h.count(a), a[:80])
    h = h.replace(a, b)


assert 'function cxInit(' in h, 'breakables needs crashsnd'
clips = {os.path.basename(f)[:-4]: base64.b64encode(open(f, 'rb').read()).decode() for f in sorted(glob.glob(os.path.join(here, 'breakables', '*.ogg')))}
assert len(clips) == 5, sorted(clips)
block = json.dumps(clips, sort_keys=True, separators=(',', ':'))
rep('// ---------- boot ----------', open(os.path.join(here, 'breakables.js'), encoding='utf-8').read() + '// ---------- boot ----------')
rep('</body>', '<script type="application/json" id="rasBreak">%s</script>\n</body>' % block)
open(path, 'w', encoding='utf-8').write(h)
print('breakables ok: %d clips, %.0f KB embedded' % (len(clips), len(block) / 1024))
