"""Ambient sound and car blob shadows: embeds pipeline/ambient/*.ogg as one rasAmbient JSON block and splices ambient.js,
which wraps updateEnv at run time.

usage: add_ambient.py page.html   (edits in place; runs on v85 alone)
"""
import base64, glob, json, os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()


def rep(a, b):
    global h
    assert h.count(a) == 1, (h.count(a), a[:80])
    h = h.replace(a, b)


clips = {os.path.basename(f)[:-4]: base64.b64encode(open(f, 'rb').read()).decode() for f in sorted(glob.glob(os.path.join(here, 'ambient', '*.ogg')))}
assert len(clips) == 9, sorted(clips)
block = json.dumps(clips, sort_keys=True, separators=(',', ':'))
rep('// ---------- boot ----------', open(os.path.join(here, 'ambient.js'), encoding='utf-8').read() + '// ---------- boot ----------')
rep('</body>', '<script type="application/json" id="rasAmbient">%s</script>\n</body>' % block)
open(path, 'w', encoding='utf-8').write(h)
print('ambient ok: %d clips, %.0f KB embedded' % (len(clips), len(block) / 1024))
