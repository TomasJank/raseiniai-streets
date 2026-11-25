"""Front and back print of Gvidas's ŠILALĖS LŪŠYS jersey, #22, as transparent PNGs that sheet.py projects onto the shirt.
usage: python3 gvidas_decals.py   (writes research/mh/gvidas/front.png and back.png)
"""
import os
from PIL import Image, ImageDraw, ImageFont

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "gvidas")
os.makedirs(out, exist_ok=True)
FONTS = "/System/Library/Fonts/Supplemental/"
W, H = 680, 1360  # the decal rectangle is 0.34 x 0.68 m on the chest, see chest_box in sheet.py


def text(d, s, cy, size, font="Arial Black.ttf", stroke=0, cx=W / 2, fill="white"):
    f = ImageFont.truetype(FONTS + font, size)
    d.text((cx, cy), s, font=f, anchor="mm", fill=fill, stroke_width=stroke, stroke_fill=(20, 14, 16))


front = Image.new("RGBA", (W, H))
d = ImageDraw.Draw(front)
# Nostra on the wearer's right chest (the viewer's left), RKL on the other side, both inside the straps and beside the V
text(d, "Nostra", 225, 48, "Arial Bold Italic.ttf", cx=150, fill=(46, 96, 210))
text(d, "RKL", 225, 46, cx=535)
text(d, "ŠILALĖ", 290, 58)
text(d, "22", 500, 300, "Impact.ttf", 16)
text(d, "ŠILALĖS LŪŠYS", 700, 64)
# the hem graphic: a basketball with its seams between two sets of lynx claw marks
d.ellipse((260, 770, 420, 930), outline="white", width=10)
d.arc((180, 770, 340, 930), -60, 60, fill="white", width=8)
d.arc((340, 770, 500, 930), 120, 240, fill="white", width=8)
d.line((260, 850, 420, 850), fill="white", width=8)
for k in range(3):
    d.arc((60 + 40 * k, 760 + 14 * k, 420 + 40 * k, 1120 + 14 * k), 205, 250, fill="white", width=10 - 2 * k)
    d.arc((260 - 40 * k, 760 + 14 * k, 620 - 40 * k, 1120 + 14 * k), 290, 335, fill="white", width=10 - 2 * k)
front.save(os.path.join(out, "front.png"))

back = Image.new("RGBA", (W, H))
d = ImageDraw.Draw(back)
text(d, "GVIDAS", 120, 76)
text(d, "22", 450, 380, "Impact.ttf", 16)
back.save(os.path.join(out, "back.png"))
print("decals ok")
