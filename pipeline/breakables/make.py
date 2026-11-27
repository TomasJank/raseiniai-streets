"""usage: python3 make.py RAW_DIR  (RAW_DIR holds the downloads listed in SOURCE.md); writes mono 24 kHz Opus clips next to this script.
Same cut, level and codec as crashsnd/make.py, so cxShot's per-type gains set loudness."""
import array, math, os, subprocess, sys, tempfile

R = sys.argv[1]
D = os.path.dirname(os.path.abspath(__file__))


def ff(*a, out=False):
    return subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], check=True, capture_output=out).stdout


def cut(name, src, ss, t, filt='highpass=f=80', rms=-15):
    fade = 'afade=t=in:d=0.003,afade=t=out:st=%.3f:d=%.3f' % (t - min(.08, t / 4), min(.08, t / 4))
    pcm = array.array('h')
    pcm.frombytes(ff('-ss', str(ss), '-t', str(t), '-i', os.path.join(R, src), '-ac', '1', '-af', 'aresample=24000,%s,%s' % (filt, fade), '-f', 's16le', '-', out=True))
    g = 10 ** ((rms - 20 * math.log10(math.sqrt(sum(v * v for v in pcm) / len(pcm)) / 32768)) / 20)
    p = tempfile.mktemp(suffix='.raw'); open(p, 'wb').write(pcm.tobytes())
    ff('-f', 's16le', '-ar', '24000', '-ac', '1', '-i', p, '-af', 'volume=%.4f,alimiter=limit=0.89:level=0' % g, '-c:a', 'libopus', '-b:a', '32k', '-application', 'audio', '-ar', '24000', os.path.join(D, name + '.ogg'))
    os.remove(p)


for c in [('wood0', 'fs434146_7704891.ogg', 0, .6), ('wood1', 'fs667653_3271378.ogg', 0, .66), ('wood2', 'fs500902_6714882.ogg', 0, 1.1),
          ('pot0', 'fs810043_17435303.ogg', .72, .75), ('pot1', 'fs583310_9395330.ogg', 0, .6)]:
    cut(*c)
