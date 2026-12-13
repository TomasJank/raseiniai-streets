"""Pedestrian conversations as rules, after Valve's dynamic dialog (GDC 2012): a talk is built from a greeting, one or two
topics and a closer, each picked from pipeline/dialog/*.txt by conditions on what is true right now (time, weather, place,
who is talking, what the player did in town lately). The most specific block that fits wins more often; nothing repeats soon.
The old TALKS (base + street flavour) stay in the topic pool, so every earlier line and clip is still used.

usage: add_dialog.py page.html          (edits in place; last step, after voice and react)
       add_dialog.py --check            (validates pipeline/dialog/*.txt, writes nothing)
       add_dialog.py --voice            (Edge clips for every dialog line into work/voice; then rebuild)

File format (one block per '==' header, '#' starts a comment line):
  == topic shop morning !rain       kind, then conditions that must all hold ('!' negates)
  then: bus B                       topic or greet: whose errand it is (A, B or AB, either); the closer prefers c:bus.
                                    After a greeting's then:, a topic with a then: must share its concept
  then: bus A plan                  the errand is only planned (another day, in half an hour): fact plan holds, and
                                    closers saying it is happening now carry !plan
  by: own                           closer with a c: condition: its A has the errand (own), lets the other go (other), any
  tu: B                             who says tu-forms (A, B, AB): never a young speaker to an old one
  about: lunch                      a talk plays at most one block per about-word; picks share weight within one
  set: petras 900                   when the block plays, f:petras holds town-wide for 900 s
  A: Labas, ar dar į Maximą?        A and B alternate, A first, 2..8 lines, at most 64 characters
  B: Jau grįžtu, viską nupirk<au|au>.
Kinds: greet (people who meet), topic, bye (closer for people who met), go (closer for companions and a parent with a kid).
In a line {m|f} agrees with the person spoken to, <m|f> with the speaker (Sveik{as|a}! / Pavarg<ęs|usi> esu.).
Who: A=kid, young (school-leaver to student: no work, spouse, own children), adult (working age, not young), old, m, f.
Time and calendar: h:11.5-14 (hour window, wraps past midnight), date:1201-1224 (inclusive, wraps past New Year), mon..sun,
jan..dec, workday (Mon-Fri, not a public holiday), lunch (workday 11:30-14:00), school (a school day), easter (the week
before Easter Sunday). frost: below -5 C. seen: something happened within sight. Snow falling drops warm and summer.
old_pools.txt has blocks with key: <first line> instead of lines: they set kind, conditions and tags of an older pool entry.
"""
import base64, glob, json, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

KINDS = {'greet', 'topic', 'bye', 'go'}
EVENTS = {'theft', 'busted', 'escaped', 'redlight', 'runover', 'fight', 'clubfight', 'sunk'}
CONCEPTS = {'hurry', 'bus', 'shop', 'work', 'home', 'kids', 'doctor', 'church', 'late', 'club', 'cops', 'weather', 'later',
            'deal'}
DAYS = {'mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'}
MONTHS = {'jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'}
PLAIN = {'morning', 'afternoon', 'evening', 'night', 'day', 'rain', 'snow', 'cold', 'warm', 'clear', 'winter', 'spring',
         'summer', 'autumn', 'shop', 'stop', 'center', 'club', 'meet', 'comp', 'kid', 'wanted', 'weekend', 'workday', 'lunch',
         'school', 'easter', 'frost', 'seen', 'plan'} | DAYS | MONTHS
ROLES = {'A', 'B', 'AB'}
WHO = {'kid', 'young', 'adult', 'old', 'm', 'f'}
MAXLEN = 64


def slugs():
    return {json.load(open(f, encoding='utf-8'))['slug'] for f in glob.glob(os.path.join(HERE, 'streets', '*.json'))}


def cond_ok(c, S, flags):
    c = c[1:] if c.startswith('!') else c
    if c in PLAIN:
        return True
    k, _, v = c.partition(':')
    if k in ('ev', 'saw'):
        return v in EVENTS
    if k == 'c':
        return v in CONCEPTS
    if k == 'f':
        return bool(re.fullmatch(r'[a-z0-9_]+', v)) and (flags.add(v) or True)
    if k == 'street':
        return v in S
    if k == 'h':
        m = re.fullmatch(r'(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)', v)
        return bool(m) and m[1] != m[2] and float(m[1]) < 24 and float(m[2]) <= 24
    if k == 'date':
        m = re.fullmatch(r'(\d\d)(\d\d)-(\d\d)(\d\d)', v)
        return bool(m) and all(1 <= int(m[i]) <= 12 and 1 <= int(m[i + 1]) <= 31 for i in (1, 3))
    k, _, v = c.partition('=')
    return k in ('A', 'B') and v in WHO


def expand(t):
    """plain string, or {speaker sex + addressee sex: text} when the line has <m|f> or {m|f} marks"""
    if not re.search(r'[{<][^|{}<>]*\|', t):
        return t
    return {s + a: re.sub(r'\{([^|{}]*)\|([^|{}]*)\}', lambda m: m.group(1 if a == 'm' else 2),
                          re.sub(r'<([^|<>]*)\|([^|<>]*)>', lambda m: m.group(1 if s == 'm' else 2), t))
            for s in 'mf' for a in 'mf'}


def parse(files):
    S, blocks, errs, used, flags, sets = slugs(), [], [], set(), set(), set()
    for f in files:
        b, name = None, os.path.basename(f)
        for n, raw in enumerate(open(f, encoding='utf-8'), 1):
            line, at = raw.strip(), '%s:%d' % (name, n)
            if not line or line.startswith('#'):
                continue
            if line.startswith('=='):
                w = line[2:].split()
                b = {'k': w[0] if w else '', 'w': w[1:], 'l': [], 'at': at}
                blocks.append(b)
                if b['k'] not in KINDS:
                    errs.append('%s: kind %r not in %s' % (at, b['k'], sorted(KINDS)))
                for c in b['w']:
                    if not cond_ok(c, S, flags):
                        errs.append('%s: unknown condition %r' % (at, c))
            elif b is None:
                errs.append('%s: text before the first == header' % at)
            elif line.startswith('then:'):
                b['then'] = line[5:].split()
                if b['k'] not in ('topic', 'greet') or len(b['then']) not in (2, 3) or b['then'][0] not in CONCEPTS \
                        or b['then'][1] not in ROLES or b['then'][2:] not in ([], ['plan']):
                    errs.append('%s: want "then: concept A|B|AB [plan]" on a topic or greet, concept one of %s' % (at, sorted(CONCEPTS)))
                used.add(b['then'][0])
            elif line.startswith('by:'):
                b['by'] = line[3:].strip()
                if b['by'] not in ('own', 'other', 'any'):
                    errs.append('%s: want "by: own|other|any"' % at)
            elif line.startswith('tu:'):
                b['tu'] = line[3:].strip()
                if b['tu'] not in ROLES:
                    errs.append('%s: want "tu: A|B|AB"' % at)
            elif line.startswith('about:'):
                b['about'] = line[6:].strip()
                if not re.fullmatch(r'[a-z]+', b['about']):
                    errs.append('%s: want "about: word"' % at)
            elif line.startswith('key:'):
                b['key'] = line[4:].strip()
                if name != 'old_pools.txt':
                    errs.append('%s: key: only in old_pools.txt' % at)
            elif line.startswith('set:'):
                p = line[4:].split()
                if len(p) != 2 or not re.fullmatch(r'[a-z0-9_]+', p[0]) or not p[1].isdigit():
                    errs.append('%s: want "set: name seconds"' % at)
                else:
                    b['set'] = [p[0], int(p[1])]
                    sets.add(p[0])
            elif re.match(r'[AB]: ', line):
                t = line[3:].strip()
                if len(t) > MAXLEN:
                    errs.append('%s: %d characters, the bubble takes %d' % (at, len(t), MAXLEN))
                if "'" in t or '"' in t:
                    errs.append('%s: use „…“ or no quotes, not \' or "' % at)
                if len(b['l']) % 2 != 'AB'.index(line[0]):
                    errs.append('%s: speakers alternate A, B, A, ...' % at)
                b['l'].append(expand(t))
            else:
                errs.append('%s: not a header, then:, set: or "A: "/"B: " line' % at)
    for b in blocks:
        if 'key' in b:
            if b['l']:
                errs.append('%s: a key: block has no lines of its own' % b['at'])
        elif not 2 <= len(b['l']) <= 8:
            errs.append('%s: %d lines, want 2..8' % (b['at'], len(b['l'])))
        closer = b['k'] in ('bye', 'go') and any(c.startswith('c:') for c in b['w'])
        if closer != ('by' in b):
            errs.append('%s: by: on every closer with a c: condition and nowhere else' % b['at'])
        if any(c.lstrip('!') == 'plan' for c in b['w']) and not closer:
            errs.append('%s: plan and !plan only on a closer with a c: condition' % b['at'])
    for c in sorted({b['then'][0] for b in blocks if b.get('then', [])[2:] == ['plan']}):
        if not any(b['k'] == 'bye' and 'c:' + c in b['w'] and '!plan' not in b['w'] for b in blocks):
            errs.append('then: %s ... plan is used but every bye block with c:%s has !plan' % (c, c))
    keys = [b['key'] for b in blocks if 'key' in b]
    for k in sorted({k for k in keys if keys.count(k) > 1}):
        errs.append('key: %s named twice' % k)
    for c in sorted(used):
        if sum(1 for b in blocks if b['k'] == 'bye' and 'c:' + c in b['w']) < 2:
            errs.append('then: %s is used but fewer than 2 bye blocks have c:%s' % (c, c))
    for v in sorted(flags - sets):
        errs.append('f:%s is a condition but no block sets it' % v)
    seen = {}
    for b in blocks:
        k = json.dumps(b['l'], ensure_ascii=False)
        if 'key' in b:
            continue
        if k in seen:
            errs.append('%s: same lines as %s' % (b['at'], seen[k]))
        seen[k] = b['at']
    return blocks, errs


def texts(blocks):
    return sorted({t for b in blocks for l in b['l'] for t in ([l] if isinstance(l, str) else l.values())})


def files():
    return sorted(glob.glob(os.path.join(HERE, 'dialog', '*.txt')))


def seconds(f):
    out = subprocess.run(['/opt/homebrew/bin/ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f],
                         check=True, capture_output=True, text=True).stdout
    return round(float(out), 3)


def main():
    blocks, errs = parse(files())
    if errs:
        sys.exit('dialog: %d errors\n  %s' % (len(errs), '\n  '.join(errs)))
    from voice import EDGE, clip, make
    if sys.argv[1] == '--check':
        n = {k: sum(b['k'] == k and 'key' not in b for b in blocks) for k in sorted(KINDS)}
        print('dialog ok: %d blocks %s, %d lines, %d older entries set' % (sum('key' not in b for b in blocks), n, len(texts(blocks)),
                                                                           sum('key' in b for b in blocks)))
        return
    if sys.argv[1] == '--voice':
        from concurrent.futures import ThreadPoolExecutor
        todo = [(v, t) for t in texts(blocks) for v in EDGE if not os.path.exists(clip(v, t))]
        with ThreadPoolExecutor(8) as ex:
            list(ex.map(lambda a: make(*a), todo))
        print('dialog voice ok: %d lines, %d clips made' % (len(texts(blocks)), len(todo)))
        return

    path = sys.argv[1]
    h = open(path, encoding='utf-8').read()

    def rep(a, b):
        nonlocal h
        assert h.count(a) == 1, (h.count(a), a[:80])
        h = h.replace(a, b)

    tag = '<script type="application/json" id="rasVoice">'
    a = h.index(tag) + len(tag)
    z = h.index('</script>', a)
    V = json.loads(h[a:z])
    missing, added, new = [], 0, {}
    for t in texts(blocks):
        if t in V['lines']:
            continue
        if not all(os.path.exists(clip(v, t)) for v in EDGE):
            missing.append(t)
            continue
        ids = [os.path.basename(clip(v, t))[:12] for v in EDGE]
        new.update({i: clip(v, t) for v, i in zip(EDGE, ids) if i not in V['clips']})
        V['lines'][t] = ids + [1]
    # old talk lines voiced by ElevenLabs also get their Edge clips: a talk mixes them with Edge greetings and closers,
    # and dialog.js plays Edge throughout so a person keeps one voice (V.edge: text -> [femaleId, maleId])
    from voice import lines
    V['edge'] = {}
    for t in lines(h):
        ids = [os.path.basename(clip(v, t))[:12] for v in EDGE]
        if t in V['lines'] and V['lines'][t][:2] != ids and all(os.path.exists(clip(v, t)) for v in EDGE):
            new.update({i: clip(v, t) for v, i in zip(EDGE, ids) if i not in V['clips']})
            V['edge'][t] = ids
    # ffprobe once per clip ever: a cached clip never changes (its name is the hash of voice and text)
    dpath = os.path.join(os.path.dirname(clip(EDGE[0], '')), 'durations.json')
    dur = json.load(open(dpath, encoding='utf-8')) if os.path.exists(dpath) else {}
    todo = [f for f in new.values() if os.path.basename(f) not in dur]
    if todo:
        from concurrent.futures import ThreadPoolExecutor
        with ThreadPoolExecutor(8) as ex:
            dur.update(zip(map(os.path.basename, todo), ex.map(seconds, todo)))
        json.dump(dur, open(dpath + '.part', 'w', encoding='utf-8'), sort_keys=True)
        os.replace(dpath + '.part', dpath)
    for i, f in new.items():
        V['clips'][i] = [base64.b64encode(open(f, 'rb').read()).decode(), dur[os.path.basename(f)]]
        added += len(V['clips'][i][0])
    h = h[:a] + json.dumps(V, sort_keys=True, ensure_ascii=False, separators=(',', ':')) + h[z:]

    for b in blocks:
        if 'key' in b:
            assert h.count("['%s'," % b['key']) + h.count('["%s",' % b['key']) == 1, ('old_pools.txt key not found once', b['key'])
    data = [{k: b[k] for k in ('k', 'w', 'l', 'then', 'set', 'by', 'tu', 'about') if k in b} for b in blocks if 'key' not in b]
    old = [{k: b[k] for k in ('key', 'k', 'w', 'then', 'by', 'tu', 'about') if k in b} for b in blocks if 'key' in b]
    js = open(os.path.join(HERE, 'dialog.js'), encoding='utf-8').read()
    j = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
    rep('// ---------- boot ----------', 'const DIALOG=%s,DIALOG_OLD=%s;\n%s\n// ---------- boot ----------' % (j(data), j(old), js))
    # a timeout skips to the closer, not into the middle of it; longer talks get a longer budget
    rep('if(g.end<=0&&g.i<g.script.length-2){g.i=g.script.length-3;g.sw=0;g.end=15;}',
        'if(g.end<=0&&g.i<(g.script.bye??g.script.length-2)-1){g.i=(g.script.bye??g.script.length-2)-1;g.sw=0;g.end=25;}')
    rep('g.end=Math.min(90,20+g.script.reduce(', 'g.end=Math.min(150,20+g.script.reduce(')
    rep('function pickTalk(mem,cx,cz){', 'function pickTalk(mem,cx,cz){return dialogTalk(mem,cx,cz);}\nfunction pickTalk0(mem,cx,cz){')
    open(path, 'w', encoding='utf-8').write(h)
    if missing:
        print('dialog: %d lines without a clip only show a bubble (run add_dialog.py --voice): %s' % (len(missing), ' | '.join(missing[:20])))
    print('dialog ok: %d blocks, %d older entries set, %d lines, %d B of audio added' % (len(data), len(old), len(texts(blocks)), added))


if __name__ == '__main__':
    main()
