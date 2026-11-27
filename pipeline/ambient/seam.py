"""One-off for crickets.ogg and stream.ogg, whose raw sources are gone: the linear crossfade in make.py dips the level by up to 3 dB over its length
(uncorrelated signals), a pulse at every loop. Divides the crossfaded head by sqrt(a^2+(1-a)^2). usage: seam.py crickets 0.8 | seam.py stream 1.5"""
import array, math, subprocess, sys

name, xf = sys.argv[1], float(sys.argv[2])
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', name + '.ogg', '-f', 'f32le', '-ac', '1', '-ar', '24000', '-'], capture_output=True, check=True).stdout
x = array.array('f')
x.frombytes(raw)
n = int(xf * 24000)
for i in range(n):
    a = i / n
    x[i] /= math.sqrt(a * a + (1 - a) ** 2)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', '24000', '-ac', '1', '-i', '-', '-c:a', 'libopus', '-b:a', '24k', '-application', 'audio', '-ar', '24000', name + '.ogg'],
               input=x.tobytes(), check=True)
