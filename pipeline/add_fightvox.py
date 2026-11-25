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
combat = os.path.join(here, '..', 'research', 'assets', 'combat')
b64 = lambda f: base64.b64encode(open(f, 'rb').read()).decode()
hit = {w: [b64(f) for f in sorted(glob.glob(os.path.join(combat, 'punch_%s_*.ogg' % w)))] for w in ('heavy', 'medium')}
assert len(hit['heavy']) == len(hit['medium']) == 5, {k: len(v) for k, v in hit.items()}
hit['spark'] = b64(os.path.join(combat, 'spark.png'))
hblock = json.dumps(hit, separators=(',', ':'))
rep('// ---------- boot ----------', open(os.path.join(here, 'fightvox.js'), encoding='utf-8').read() + '// ---------- boot ----------')
rep('</body>', '<script type="application/json" id="rasHurt">%s</script>\n<script type="application/json" id="rasHit">%s</script>\n</body>' % (block, hblock))
open(path, 'w', encoding='utf-8').write(h)
print('fightvox ok: %d cries, 10 impacts and a spark, %.0f KB embedded' % (len(clips), (len(block) + len(hblock)) / 1024))
