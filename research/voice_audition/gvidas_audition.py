"""One ElevenLabs sample per candidate voice for Gvidas, and a page to compare them by ear.

usage: python3 research/voice_audition/gvidas_audition.py
writes research/voice_audition/gvidas/{voice}.mp3 and gvidas/index.html; a voice already sampled is not requested again,
so a run that stops on the quota can simply be repeated. About 52 characters per voice.
"""
import json, os, sys, urllib.error, urllib.request

LINE = 'Šiandien iš Aivaro viską išlupsiu, kurva, pamatysi.'
# ElevenLabs stock male voices: the first four are the ones the game already uses for townsfolk
VOICES = {'bill': 'pqHfZKP75CvOlQylNhV4', 'callum': 'N2lVS1w4EtoT3dr4eOWO', 'brian': 'nPczCjzI2devNBz1zQrb', 'liam': 'TX3LPaxmHKxFdv7VOQHJ',
          'will': 'bIHbv24MWmeRgasZH58o', 'charlie': 'IKne3meq5aSn9XLyUdCD', 'chris': 'iP95p4xoKVk53GoZ742B', 'eric': 'cjVigY5qzO86Huf0OWal',
          'george': 'JBFqnCBsd6RMkjVDRZzb', 'roger': 'CwhRBWXzGAHq8TQ4Fs17'}
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gvidas')
os.makedirs(OUT, exist_ok=True)
key = open(os.path.expanduser('~/.elevenlabs_key')).read().strip()

for name, vid in VOICES.items():
    f = os.path.join(OUT, name + '.mp3')
    if os.path.exists(f):
        continue
    req = urllib.request.Request('https://api.elevenlabs.io/v1/text-to-speech/%s?output_format=mp3_44100_64' % vid,
                                 data=json.dumps({'text': LINE, 'model_id': 'eleven_v3', 'language_code': 'lt'}).encode(),
                                 headers={'xi-api-key': key, 'content-type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            open(f, 'wb').write(r.read())
        print('ok', name)
    except urllib.error.HTTPError as e:
        body = e.read()[:200].decode('utf-8', 'replace')
        print('stopped at %s: %d %s' % (name, e.code, body))
        if 'quota' in body:
            break

done = [n for n in VOICES if os.path.exists(os.path.join(OUT, n + '.mp3'))]
rows = ''.join('<p><b>%s</b><br><audio controls preload="none" src="%s.mp3"></audio></p>' % (n, n) for n in done)
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(
    '<!doctype html><meta charset="utf-8"><title>Gvidas voices</title><body style="font:16px system-ui;margin:24px">'
    '<h2>Gvidas: "%s"</h2>%s</body>' % (LINE, rows or '<p>No samples yet.</p>'))
print('%d of %d voices sampled; open %s' % (len(done), len(VOICES), os.path.join(OUT, 'index.html')))
