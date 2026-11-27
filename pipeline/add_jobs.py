"""Hidden spots, local odd jobs (malkos, kaimynas, šuo, močiutė) and crowd hotspots.
Splices jobs.js, which wraps pedPlace, buildMore, updateMore, updateMission, newMission, press, hurtCargo and endRace at runtime.
The NPC lines are voiced with Edge (cached in work/voice) and added to the rasVoice block as V.jobs: text -> clip id.

usage: add_jobs.py page.html   (edits in place; runs after add_voice.py)
       add_jobs.py --voice     (makes the Edge clips; needs network)
"""
import base64, hashlib, json, os, re, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
from voice import CACHE, FFMPEG

ONA, LEONAS = 'lt-LT-OnaNeural', 'lt-LT-LeonasNeural'
# speaker -> (voice, rate, pitch)
CAST = {'antanas': (LEONAS, -4, 0), 'onute': (ONA, -12, -2), 'janina': (ONA, 0, 0), 'vytas': (LEONAS, -12, -20),
        'birute': (ONA, 0, 0), 'senele': (ONA, -15, -3)}
SPEAKERS = [('antanas', 'Alio, čia Antanas'), ('antanas', 'Krauk, krauk'), ('onute', 'Ačiū, sūnau'), ('janina', 'Sveikas, čia Janina'),
            ('vytas', 'Ooo, jaunime'), ('vytas', 'Ačiū, kaimyne'), ('vytas', 'Ei, ei'), ('vytas', 'Ne taip staigiai'), ('vytas', 'Uuf'),
            ('vytas', 'Ką?!'), ('vytas', 'Viskas, aš pėsčias'), ('birute', 'Mūsų Reksas'), ('birute', 'Reksai, tu'),
            ('senele', 'Vaikeli, autobusas'), ('senele', 'Ačiū, kad atvažiavai'), ('senele', 'Ačiū, auksinis'), ('senele', 'Oi, nuvažiavo'),
            ('senele', 'Ar spėsim')]


def lines(js):
    out = {}
    for t in re.findall(r"'— ([^']*)'", js):
        who = [w for w, p in SPEAKERS if t.startswith(p)]
        if who:
            out[t] = CAST[who[0]]
    assert len(out) == len(SPEAKERS), (len(out), len(SPEAKERS))
    return out


def clip(text, c):
    return os.path.join(CACHE, hashlib.sha1(('edge:%s%+d%%%+dHz' % c + text).encode()).hexdigest() + '.webm')


def make(text, c):
    out = clip(text, c)
    with tempfile.TemporaryDirectory() as t:
        raw = os.path.join(t, 'raw.mp3')
        subprocess.run(['edge-tts', '--voice', c[0], '--rate=%+d%%' % c[1], '--pitch=%+dHz' % c[2], '--text', text, '--write-media', raw],
                       check=True, capture_output=True)
        trim = 'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05'
        subprocess.run([FFMPEG, '-v', 'error', '-y', '-i', raw, '-af', '%s,areverse,%s,areverse' % (trim, trim), '-ac', '1', '-ar', '24000',
                        '-c:a', 'libopus', '-b:a', '12k', '-application', 'voip', out + '.part.webm'], check=True)
    os.replace(out + '.part.webm', out)


def seconds(f):
    return round(float(subprocess.run(['/opt/homebrew/bin/ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f],
                                      check=True, capture_output=True, text=True).stdout), 3)


js = open(os.path.join(here, 'jobs.js'), encoding='utf-8').read()
L = lines(js)
if sys.argv[1] == '--voice':
    os.makedirs(CACHE, exist_ok=True)
    todo = [(t, c) for t, c in L.items() if not os.path.exists(clip(t, c))]
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(lambda a: make(*a), todo))
    print('jobs voice ok: %d lines, %d clips made' % (len(L), len(todo)))
    sys.exit()

path = sys.argv[1]
h = open(path, encoding='utf-8').read()
a = '// ---------- boot ----------'
assert h.count(a) == 1, h.count(a)
tag = '<script type="application/json" id="rasVoice">'
i = h.index(tag) + len(tag)
z = h.index('</script>', i)
V = json.loads(h[i:z])
V['jobs'] = {}
for t, c in L.items():
    f = clip(t, c)
    assert os.path.exists(f), 'run add_jobs.py --voice first: ' + t
    k = os.path.basename(f)[:12]
    V['clips'][k] = [base64.b64encode(open(f, 'rb').read()).decode(), seconds(f)]
    V['jobs']['— ' + t] = k
h = h[:i] + json.dumps(V, sort_keys=True, ensure_ascii=False, separators=(',', ':')) + h[z:]
h = h.replace(a, js + a)
open(path, 'w', encoding='utf-8').write(h)
print('jobs ok: %d voiced lines' % len(L))
