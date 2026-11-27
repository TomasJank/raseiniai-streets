"""Bakes six Poly Haven (CC0) ground maps (research/assets/textures/raw, fetched by fetch.py there) into pipeline/groundtex/atlas.webp + layers.json.

Same recipe as pipeline/tex/make.py: 512 px tile = diffuse x AO x relief light, low frequencies divided out, each channel scaled to mean 128, so the
shader multiplies the ground colour by tile/128 and the colour stays what it was. Cracks and patches are mid frequency and survive the flattening.

usage: python make.py [preview.png]     (needs numpy and pillow; cwebp on PATH)
"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image

here = os.path.dirname(os.path.abspath(__file__))
raw = os.path.join(here, '..', '..', 'research', 'assets', 'textures', 'raw')
N = 512
# name, source, metres across one tile, relief light, AO strength, flatten radius (fraction of tile), contrast, colour kept
LAYERS = [
    ('asphalt', 'asphalt_02',        3.0, .5, .5, .30, 1.2, 0, .8),
    ('patch',   'road_damaged',      3.5, .5, .4, .30, 1.4, 0),
    ('pavers',  'concrete_pavers',   1.9, .8, .8, .20, 1.1, .3),
    ('cobbles', 'square_cobblestone', 2.0, .8, .8, .20, 1.1, .3),
    ('gravel',  'gravel_road',       2.0, .8, .6, .12, 2.2, .4),
    ('grass',   'grass_ground',      2.5, .6, .5, .15, 1.8, .6),
    ('crack',   'asphalt_02',        3.0, .5, .5, .30, 1.5, 0),
]
L = np.array([-.45, .5, .74])


def load(src, f, mode):
    return np.asarray(Image.open(os.path.join(raw, src, f + '.jpg')).convert(mode).resize((N, N), Image.LANCZOS), np.float32) / 255


def blur(a, r):
    f = np.fft.fftfreq(N)
    g = np.exp(-2 * (np.pi * r) ** 2 * (f[:, None] ** 2 + f[None, :] ** 2))
    return np.stack([np.fft.ifft2(np.fft.fft2(a[..., c]) * g).real for c in range(3)], -1)


def bake(name, src, m, kl, ka, flat, gain, sat, lo=0):
    d = load(src, 'diff', 'RGB')
    n = load(src, 'nor', 'RGB') * 2 - 1
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    ao = load(src, 'ao', 'L')
    shade = 1 + kl * ((n @ L) / (L[2] * np.maximum(n[..., 2], .2)) - 1)
    o = d * (np.clip(shade, .25, 1.9) * (1 - ka + ka * ao))[..., None]
    if flat:
        o = o / np.maximum(blur(o, flat * N), 1e-3)
    for _ in range(3):
        o = o / o.mean((0, 1))
        lum = o.mean(-1, keepdims=True)
        o = np.clip(1 + ((lum + (o - lum) * sat) - 1) * gain, 0, 255 / 128)
        sat, gain = 1, 1
    if lo:  # cracks are dark outliers: floor them so the grain tile has none (the crack layer carries them)
        o = np.maximum(o, lo)
    return o / o.mean((0, 1))


tiles = [bake(*l) for l in LAYERS]
strip = np.concatenate([np.clip(t * 128 + .5, 0, 255).astype(np.uint8) for t in tiles])
png = os.path.join(here, '_atlas.png')
Image.fromarray(strip).save(png)
subprocess.run(['cwebp', '-quiet', '-q', '50', '-m', '6', '-sharp_yuv', png, '-o', os.path.join(here, 'atlas.webp')], check=True)
os.remove(png)
json.dump([{'n': l[0], 'src': l[1], 'm': l[2]} for l in LAYERS], open(os.path.join(here, 'layers.json'), 'w'), separators=(',', ':'))
print('atlas.webp %d B, %d layers' % (os.path.getsize(os.path.join(here, 'atlas.webp')), len(LAYERS)))
if len(sys.argv) > 1:
    sheet = np.concatenate([np.concatenate([t, t], 1)[:N] for t in tiles], 1)
    Image.fromarray(np.clip(sheet * 128 * .5, 0, 255).astype(np.uint8)).save(sys.argv[1])
