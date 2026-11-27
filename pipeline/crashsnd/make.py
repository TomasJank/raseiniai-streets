"""usage: python3 make.py RAW_DIR  (RAW_DIR holds the downloads listed in SOURCE.md); writes mono 24 kHz Opus clips next to this script"""
import array, math, os, subprocess, sys, tempfile

R = sys.argv[1]
D = os.path.dirname(os.path.abspath(__file__))


def ff(*a, out=False):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], check=True, capture_output=out)
    return r.stdout


def cut(name, src, ss, t, filt='highpass=f=50', rms=-15):
    fade = 'afade=t=in:d=0.003,afade=t=out:st=%.3f:d=%.3f' % (t - min(.08, t / 4), min(.08, t / 4))
    pcm = array.array('h')
    pcm.frombytes(ff('-ss', str(ss), '-t', str(t), '-i', os.path.join(R, src), '-ac', '1', '-af', 'aresample=24000,%s,%s' % (filt, fade), '-f', 's16le', '-', out=True))
    r = math.sqrt(sum(v * v for v in pcm) / len(pcm)) / 32768
    g = 10 ** ((rms - 20 * math.log10(r)) / 20)
    p = tempfile.mktemp(suffix='.raw'); open(p, 'wb').write(pcm.tobytes())
    ff('-f', 's16le', '-ar', '24000', '-ac', '1', '-i', p, '-af', 'volume=%.4f,alimiter=limit=0.89:level=0' % g, '-c:a', 'libopus', '-b:a', '32k', '-application', 'audio', '-ar', '24000', os.path.join(D, name + '.ogg'))
    os.remove(p)


CLIPS = [
    ('car0', 'fs332056_71257.ogg', 0, .31),
    ('car1', 'fs332058_71257.ogg', .5, .6),
    ('car2', 'fs807438_3797507.ogg', 0, .6),
    ('wall0', 'fs512246_7704891.ogg', 0, .9),
    ('wall1', 'fs346299_3038712.ogg', 3.55, 1.0),
    ('wall2', 'fs397596_3302499.ogg', .2, .8),
    ('pole0', 'fs531378_11785387.ogg', 0, .7),
    ('pole1', 'fs336000_1772601.ogg', 0, .47),
    ('pole2', 'fs560269_12560866.ogg', .75, .8),
    ('thud0', 'fs879272_19512113.ogg', 0, .5),
    ('thud1', 'fs454221_612689.ogg', .65, .6),
    ('glass0', 'fs221528_1038806.ogg', .25, .9),
    ('glass1', 'fs758207_16236894.ogg', 0, 1.0),
    ('body0', 'fs276600_464940.ogg', .1, .45),
    ('body1', 'fs411693_5218537.ogg', 0, .45),
]
for c in CLIPS:
    cut(*c, filt='highpass=f=35' if c[0].startswith(('thud', 'wall')) else 'highpass=f=80')
