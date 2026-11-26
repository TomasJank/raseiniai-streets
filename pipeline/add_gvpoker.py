"""Gvidas's poker mission (gvpoker.js) and its lines: Gvidas in Gemini's Orus voice where research/voice_audition/gvidas_orus.py
has put a clip in the voice cache (work/voice), everything else (the police loudspeaker) in Edge Leonas, made with edge-tts
when missing, so the first build needs the network; later builds reuse them.

usage: add_gvpoker.py page.html   (edits in place; run after add_gvidas.py)
"""
import base64, json, os, re, subprocess, sys

import voice

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()
js = open(os.path.join(here, 'gvpoker.js'), encoding='utf-8').read()
LEONAS = voice.EDGE[1]
# what the voice is sent instead of the subtitle: slang it would spell out letter by letter
voice.SPOKEN.update({'Eik tu nx, viską prapisau.': 'Eik tu nachui, viską prapisau.', "Pisiu all in'ą.": 'Pisiu, ol iną.', 'Pisiu all in.': 'Pisiu ol in.',
                     'Gazuok, gazuok!': 'Gazuok! Gazuok!',
                     'Uo, ačiū, seneliukai, įkalsiu vieną ir eisim voidveikeriu po Wildą pabarstyt.': 'Uo, ačiū, seneliukai. Įkalsiu vieną, ir eisim void veikeriu po Vildą pabarstyt.'})


def rep(a, b):
    global h
    assert h.count(a) == 1, (h.count(a), a[:80])
    h = h.replace(a, b)


assert 'const GV={' in h, 'run add_gvidas.py first'
block = js[js.index('const GVP_LINES={'):js.index('};', js.index('const GVP_LINES={'))]
lines = [m.group(1).replace("\\'", "'") for m in re.finditer(r"'((?:[^'\\]|\\.)*)'", block) if not re.fullmatch(r'\w+', m.group(1))]
data = {}
orus = 0
for t in lines:
    f = voice.clip(voice.GEMINI_ORUS, t)
    if os.path.exists(f):
        orus += 1
    else:
        f = voice.clip(LEONAS, t)
    if not os.path.exists(f):
        print('gvpoker: making', t)
        voice.make(LEONAS, t)
    secs = float(subprocess.run(['/opt/homebrew/bin/ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f],
                                check=True, capture_output=True, text=True).stdout)
    data[t] = [base64.b64encode(open(f, 'rb').read()).decode(), round(secs, 3)]
rep('</body>', '<script type="application/json" id="gvpVoice">%s</script>\n</body>' % json.dumps(data, ensure_ascii=False, separators=(',', ':')))
rep('// ---------- boot ----------', js + '\n// ---------- boot ----------')
open(path, 'w', encoding='utf-8').write(h)
print('gvpoker ok: %d lines voiced, %d in Orus' % (len(data), orus))
