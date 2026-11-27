"""usage: python3 make.py RAW_DIR  (RAW_DIR holds the downloads listed in SOURCE.md); writes mono 24 kHz Opus clips next to this script"""
import os, subprocess, sys, tempfile, wave, array

R = sys.argv[1]
D = os.path.dirname(os.path.abspath(__file__))
F = 'ffmpeg'


def ff(*a):
    subprocess.run([F, '-v', 'error', '-y', *a], check=True)


def cut(name, src, ss, t, filt='anull', kb=24):
    ff('-ss', str(ss), '-t', str(t), '-i', os.path.join(R, src), '-ac', '1', '-af',
       'aresample=24000,highpass=f=120,%s,afade=t=in:d=0.01,afade=t=out:st=%.3f:d=0.08,loudnorm=I=-24:TP=-3' % (filt, t - 0.08),
       '-c:a', 'libopus', '-b:a', '%dk' % kb, '-application', 'audio', '-ar', '24000', os.path.join(D, name + '.ogg'))


def loop(name, src, ss, t, xf, filt='anull', kb=24):
    # the last xf seconds fade out while the first xf seconds fade in over them, so the clip loops without a seam
    w = tempfile.mktemp(suffix='.wav')
    ff('-ss', str(ss), '-t', str(t), '-i', os.path.join(R, src), '-ac', '1', '-af', 'aresample=24000,' + filt, '-ar', '24000', w)
    x = array.array('h', wave.open(w).readframes(10 ** 9)); n = int(xf * 24000)
    out = x[:len(x) - n]
    for i in range(n):
        a = i / n
        out[i] = int((x[i] * a + x[len(x) - n + i] * (1 - a)) / (a * a + (1 - a) ** 2) ** .5)
    o = tempfile.mktemp(suffix='.wav'); f = wave.open(o, 'wb'); f.setnchannels(1); f.setsampwidth(2); f.setframerate(24000)
    f.writeframes(out.tobytes()); f.close()
    ff('-i', o, '-af', 'loudnorm=I=-26:TP=-3', '-c:a', 'libopus', '-b:a', '%dk' % kb, '-application', 'audio', '-ar', '24000', os.path.join(D, name + '.ogg'))
    os.remove(w); os.remove(o)


for i, s in enumerate([24.8, 2.6, 14.9, 11.4, 8.2, 18.6]):
    cut('bird%d' % i, 'birds-isaiah658_0.ogg', s, 2.0, 'lowpass=f=9000')
cut('rooster', 'medium_rooster.ogg', 2.7, 3.2, 'lowpass=f=7000')
loop('crickets', 'crickets_1.mp3', 0, 11.4, .8, 'highpass=f=1500')
loop('stream', 'park_ambience_river.wav', 300, 10, 1.5, 'lowpass=f=9000')
