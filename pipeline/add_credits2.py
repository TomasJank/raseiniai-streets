"""Credits for the 2026-11-26 round (Seascape is CC BY-NC-SA 3.0: attribution is a licence condition).
usage: add_credits2.py page.html   (edits in place)
"""
import sys
path = sys.argv[1]
h = open(path, encoding='utf-8').read()
a = 'Land cover, water, buildings: GRPK © Lietuvos Respublikos aplinkos ministerija (CC BY 4.0)'
assert h.count(a) == 1, h.count(a)
h = h.replace(a, a + ' · Water shader adapted from "Seascape" by Alexander Alekseev (TDM), 2014, shadertoy.com/view/Ms2SD1 (CC BY-NC-SA 3.0)'
              ' via Sketchbook by Jan Bláha (MIT) · Ground textures: Poly Haven (CC0)'
              ' · Ambient sound: isaiah658 (birds), Wolfgang_ (crickets), Thimras (stream) on OpenGameArt (CC0); rooster by alys, Wikimedia Commons (public domain)'
              ' · Crash sounds: qubodup, Logicogonist, NeoSpica, PauliusI, Nightflame, colorsCrimsonTears, Ev-Dawg, RoyalRose, Qvantor, kyles, unfa, LukaCafuka, insanity54, deoking; break sounds: NeoSpica, DeltaCode, Bertsz, anna_bliss, Fission9, all on freesound.org (CC0)'
              ' · Ideas from folio-2025 by Bruno Simon, slop-newyork by Mr.doob, Helsinki-rides by Matti Tynkä (MIT) and interior mapping by Joost van Dongen')
open(path, 'w', encoding='utf-8').write(h)
print('credits2 ok')
