"""One Gemini TTS sample per male voice for Gvidas, next to today's Edge Leonas, on one page to compare by ear.

usage: python3 research/voice_audition/gvidas_gemini.py      (key: one line in ~/.gemini_key, an AI Studio API key)
writes research/voice_audition/gvidas/gemini_{voice}.mp3, leonas.mp3 and index.html; voices already sampled are skipped.
The newest TTS model the key can see is used (Google renames them: 2.5, 3.1, 3.8 ...).
"""
import base64, json, os, subprocess, sys, tempfile, urllib.error, urllib.request

LINE = 'Šiandien iš Aivaro viską išlupsiu, kurva, pamatysi.'
STYLE = 'Say this in Lithuanian like a cocky, excited young guy from a small town who is sure he will win at poker tonight:'
# Gemini's prebuilt male voices with Google's one-word character for each
VOICES = {'Puck': 'upbeat', 'Fenrir': 'excitable', 'Algenib': 'gravelly', 'Umbriel': 'easy-going', 'Sadachbia': 'lively',
          'Zubenelgenubi': 'casual', 'Orus': 'firm', 'Achird': 'friendly'}
API = 'https://generativelanguage.googleapis.com/v1beta/'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gvidas')
FFMPEG = '/opt/homebrew/bin/ffmpeg'
os.makedirs(OUT, exist_ok=True)
key = open(os.path.expanduser('~/.gemini_key')).read().strip()


def call(path, body=None):
    req = urllib.request.Request(API + path, data=json.dumps(body).encode() if body else None,
                                 headers={'x-goog-api-key': key, 'content-type': 'application/json'})
    with urllib.request.urlopen(req, timeout=180) as r:
        return json.load(r)


names = []
page = ''
while True:
    d = call('models?pageSize=200' + ('&pageToken=' + page if page else ''))
    names += [m['name'].split('/', 1)[1] for m in d.get('models', []) if 'tts' in m['name']]
    page = d.get('nextPageToken')
    if not page:
        break
if not names:
    sys.exit('no TTS model visible to this key')
ver = lambda n: [float(x) for x in n.split('-')[1:2] if x.replace('.', '').isdigit()] or [0]
model = sorted(names, key=lambda n: (ver(n), 'flash' in n and 'lite' not in n, 'preview' not in n))[-1]
print('TTS models:', ', '.join(names), '-> using', model)

for name in VOICES:
    f = os.path.join(OUT, 'gemini_%s.mp3' % name)
    if os.path.exists(f):
        continue
    body = {'contents': [{'parts': [{'text': '%s %s' % (STYLE, LINE)}]}],
            'generationConfig': {'responseModalities': ['AUDIO'],
                                 'speechConfig': {'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': name}}}}}
    try:
        d = call('models/%s:generateContent' % model, body)
        pcm = base64.b64decode(d['candidates'][0]['content']['parts'][0]['inlineData']['data'])
    except urllib.error.HTTPError as e:
        print('stopped at %s: %d %s' % (name, e.code, e.read()[:300].decode('utf-8', 'replace')))
        break
    except (KeyError, IndexError):
        print('no audio for %s: %s' % (name, json.dumps(d)[:300]))
        continue
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:  # a whole WAV, provenance chunk after the audio
        t.write(pcm); t.flush()
        subprocess.run([FFMPEG, '-v', 'error', '-y', '-i', t.name, '-b:a', '64k', f], check=True)
    print('ok', name)

leonas = os.path.join(OUT, 'leonas.mp3')
if not os.path.exists(leonas):
    subprocess.run(['edge-tts', '--voice', 'lt-LT-LeonasNeural', '--text', LINE, '--write-media', leonas], capture_output=True)
rows = [('Leonas (Edge, what Gvidas has now)', 'leonas.mp3')] + \
       [('%s, %s (Gemini)' % (n, c), 'gemini_%s.mp3' % n) for n, c in VOICES.items()] + \
       [('%s (ElevenLabs)' % n[:-4], n) for n in sorted(os.listdir(OUT)) if n.endswith('.mp3') and not n.startswith(('gemini_', 'leonas'))]
rows = [(label, f) for label, f in rows if os.path.exists(os.path.join(OUT, f))]
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(
    '<!doctype html><meta charset="utf-8"><title>Gvidas voices</title><body style="font:16px system-ui;margin:24px;max-width:640px">'
    '<h2>Gvidas</h2><p>"%s"</p>%s</body>' % (LINE, ''.join('<p><b>%s</b><br><audio controls preload="none" src="%s"></audio></p>' % r for r in rows)))
print('%d samples on %s' % (len(rows), os.path.join(OUT, 'index.html')))
