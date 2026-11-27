"""Gvidas's poker-mission lines in Gemini's Orus voice, one bracketed emotion tag per line (a tag is not read aloud, a
"Say ...:" prefix is), checked by a Gemini transcription and shown on one page next to today's Leonas clips.

usage: python3 research/voice_audition/gvidas_orus.py [--cache]   (key: ~/.gemini_key; --cache only copies the clips into the game's voice cache)
writes research/voice_audition/gvidas/orus/NN.mp3 and orus/index.html; existing clips are kept, delete one to redo it.
"""
import base64, difflib, json, os, re, subprocess, sys, tempfile, time, urllib.error, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(ROOT, 'pipeline'))
OUT = os.path.join(HERE, 'gvidas', 'orus')
FFMPEG = '/opt/homebrew/bin/ffmpeg'
TTS, ASR = 'gemini-3.8-flash-tts', 'gemini-3.8-flash'
TAG = {'beer': 'cheerful', 'text': 'scheming', 'ride': 'cocky', 'lost': 'furious', 'shop': 'panicked', 'free': 'relieved', 'home': 'tired',
       'crash': 'shouting', 'fast': 'excited', 'brake': 'annoyed', 'redlight': 'nervous', 'ped': 'shocked',
       'crash_chase': 'terrified, shouting', 'fast_chase': 'urgent, shouting', 'brake_chase': 'panicked', 'redlight_chase': 'panicked',
       'ped_chase': 'terrified'}
TAG_LINE = {'Nu kurva kurva kaip neina.': 'desperate', 'Vežk į degalinę, kurva, be cigaretės numirsiu.': 'desperate'}
# what the voice is sent instead of the subtitle (add_gvpoker.py's respellings)
SPOKEN = {'Pisiu all in.': 'Pisiu ol in.', 'Gazuok nachui, gazuok!': 'Gazuok nachui! Gazuok!',
          'Uo, ačiū, seneliukai, įkalsiu vieną ir eisim voidveikeriu po Wildą pabarstyt.':
              'Uo, ačiū, seneliukai. Įkalsiu vieną, ir eisim void veikeriu po Vildą pabarstyt.'}

src = open(os.path.join(ROOT, 'pipeline', 'gvpoker.js'), encoding='utf-8').read()
block = src[src.index('const GVP_LINES={'):src.index('};', src.index('const GVP_LINES={'))]
lines = []
for k, body in re.findall(r"\n  (\w+):\[(.*?)\],?(?=\n)", block):
    if k in TAG:
        lines += [(k, m.replace("\\'", "'")) for m in re.findall(r"'((?:[^'\\]|\\.)*)'", body)]
key = open(os.path.expanduser('~/.gemini_key')).read().strip()
H = {'x-goog-api-key': key, 'content-type': 'application/json'}


def gen(model, body):
    req = urllib.request.Request('https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent' % model,
                                 data=json.dumps(body).encode(), headers=H)
    for wait in (0, 20, 40, 60, 90):
        time.sleep(wait)
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                return json.load(r)['candidates'][0]['content']['parts'][0]
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
    raise SystemExit('still rate-limited, run again later')


norm = lambda s: re.sub(r'[^\w ]', '', s.lower()).split()
# the voice sometimes swaps a word ("Blet" came out "Jezus"); a clip whose transcript drifts from the line is made again


if '--cache' not in sys.argv:
    os.makedirs(OUT, exist_ok=True)
    rows = []
    # a clip that is already there (made and accepted earlier, or picked by ear) is kept as it is: transcripts vary from run to run,
    # so checking it again would throw good takes away. Its transcript is remembered (heard.json) so reruns spend no requests on it.
    HEARD_F = os.path.join(OUT, 'heard.json')
    HEARD = json.load(open(HEARD_F)) if os.path.exists(HEARD_F) else {}
    for i, (k, line) in enumerate(lines):
        f = os.path.join(OUT, '%02d.mp3' % i)
        ck = lambda: '%s:%d' % (os.path.basename(f), os.path.getsize(f))
        if os.path.exists(f):
            heard = HEARD.get(ck()) or gen(ASR, {'contents': [{'parts': [{'inlineData': {'mimeType': 'audio/mpeg', 'data': base64.b64encode(open(f, 'rb').read()).decode()}},
                        {'text': 'Transcribe this Lithuanian speech exactly, word for word. Output only the transcript.'}]}]})['text'].strip()
            HEARD[ck()] = heard; json.dump(HEARD, open(HEARD_F, 'w'), ensure_ascii=False)
            print('%02d %-5s %s\n         heard: %s' % (i, k, line, heard))
            rows.append((k, line, heard, '%02d.mp3' % i))
            continue
        for attempt in range(3):
          if not os.path.exists(f):
            say = '[%s] %s' % (TAG_LINE.get(line, TAG[k]), SPOKEN.get(line, line))
            part = gen(TTS, {'contents': [{'parts': [{'text': say}]}], 'generationConfig': {'responseModalities': ['AUDIO'],
                   'speechConfig': {'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': 'Orus'}}}}})
            # the reply is a whole WAV with a signed C2PA provenance chunk after the audio: read as raw PCM it played as noise
            with tempfile.NamedTemporaryFile(suffix='.wav') as t:
                t.write(base64.b64decode(part['inlineData']['data'])); t.flush()
                subprocess.run([FFMPEG, '-v', 'error', '-y', '-i', t.name, '-b:a', '64k', f], check=True)
          heard = gen(ASR, {'contents': [{'parts': [{'inlineData': {'mimeType': 'audio/mpeg', 'data': base64.b64encode(open(f, 'rb').read()).decode()}},
                      {'text': 'Transcribe this Lithuanian speech exactly, word for word. Output only the transcript.'}]}]})['text'].strip()
          want, got = norm(SPOKEN.get(line, line).replace('Vildą', 'Wildą')), norm(heard)
          if difflib.SequenceMatcher(None, ' '.join(want), ' '.join(got)).ratio() >= .85:
              break
          print('   redo %02d (heard: %s)' % (i, heard))
          if attempt < 2: os.remove(f)
        HEARD[ck()] = heard; json.dump(HEARD, open(HEARD_F, 'w'), ensure_ascii=False)
        print('%02d %-5s %s\n         heard: %s' % (i, k, line, heard))
        rows.append((k, line, heard, '%02d.mp3' % i))

    esc = lambda s: s.replace('&', '&amp;').replace('<', '&lt;')
    open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(
        '<!doctype html><meta charset="utf-8"><title>Gvidas in Orus</title><body style="font:15px system-ui;margin:24px;max-width:720px">'
        '<h2>Gvidas: all lines in Orus (Gemini)</h2>' + ''.join(
            '<p><small>%s</small><br><b>%s</b><br><audio controls preload="none" src="%s"></audio><br><small style="color:#777">transcribed: %s</small></p>'
            % (k, esc(l), f, esc(h)) for k, l, h, f in rows) + '</body>')
    print('page:', os.path.join(OUT, 'index.html'))

# the chosen clips into the game's voice cache (work/voice) under the key add_gvpoker.py looks for: mono 24 kHz Opus,
# levelled to the other voices
import voice
for i, (k, line) in enumerate(lines):
    f, out = os.path.join(OUT, '%02d.mp3' % i), voice.clip(voice.GEMINI_ORUS, line)
    lu = voice.loudness(f)
    gain = ',volume=%.1fdB' % max(-12, min(12, voice.LOUDNESS - lu)) if lu is not None and lu > -70 else ''
    subprocess.run([FFMPEG, '-v', 'error', '-y', '-i', f, '-af', 'aresample=24000' + gain, '-ac', '1', '-c:a', 'libopus', '-b:a', '20k',
                    '-application', 'voip', out], check=True)
print('cached %d clips for the game' % len(lines))
