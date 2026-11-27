"""Crash sounds by impact speed and surface: embeds pipeline/crashsnd/*.ogg as one rasCrash JSON block and splices crashsnd.js,
which wraps carImpact, crashFX, carHitCar, copRam, runOver, carBumpSound, csShot and updateAudio at run time, and draws crash
debris as lit shards (replaces emitDebris and updateDebris).

usage: add_crashsnd.py page.html   (edits in place; after every step that wraps those functions, before fixshader)
"""
import base64, glob, json, os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()


def rep(a, b):
    global h
    assert h.count(a) == 1, (h.count(a), a[:80])
    h = h.replace(a, b)


clips = {os.path.basename(f)[:-4]: base64.b64encode(open(f, 'rb').read()).decode() for f in sorted(glob.glob(os.path.join(here, 'crashsnd', '*.ogg')))}
assert len(clips) == 15, sorted(clips)
block = json.dumps(clips, sort_keys=True, separators=(',', ':'))
rep('// ---------- boot ----------', open(os.path.join(here, 'crashsnd.js'), encoding='utf-8').read() + '// ---------- boot ----------')
rep('</body>', '<script type="application/json" id="rasCrash">%s</script>\n</body>' % block)
open(path, 'w', encoding='utf-8').write(h)
print('crashsnd ok: %d clips, %.0f KB embedded' % (len(clips), len(block) / 1024))
