"""Pain cries on hits: embeds research/assets/sounds/hurt/hurt_*.ogg (see SOURCE.md there) as rasHurt and splices fightvox.js,
which wraps dmgPed and hurtPlayer0 at runtime. Run after fight2 and react.

usage: add_fightvox.py page.html   (edits in place)
"""
import base64, glob, json, os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()


def rep(a, b):
    global h
    assert h.count(a) == 1, (h.count(a), a[:80])
    h = h.replace(a, b)


clips = [base64.b64encode(open(f, 'rb').read()).decode()
         for f in sorted(glob.glob(os.path.join(here, '..', 'research', 'assets', 'sounds', 'hurt', 'hurt_*.ogg')))]
assert len(clips) == 6, len(clips)
block = json.dumps(clips, separators=(',', ':'))
rep('// ---------- boot ----------', open(os.path.join(here, 'fightvox.js'), encoding='utf-8').read() + '// ---------- boot ----------')
rep('</body>', '<script type="application/json" id="rasHurt">%s</script>\n</body>' % block)
open(path, 'w', encoding='utf-8').write(h)
print('fightvox ok: %d clips, %.0f KB embedded' % (len(clips), len(block) / 1024))
