# Two apartment blocks on Vilniaus g.: c2909 (cream house, canopy porch, balcony) and c2904 (salmon and grey three-storey L block).
# usage: blender -b --python build_vil2.py -- OUT_DIR c2909|c2904      (writes OUT_DIR/<id>_raw.glb; make.sh packs it)
# Frame (metres): X along the street face from its left corner (seen from Vilniaus g.), Y back into the plot, Z up from spec.y0.
# Footprints are the game's own corners (FX.recs), turned into this frame with the same formula pipeline/lmvil2.js uses.
# No booleans: window frames, glass and sills stand 3 to 10 cm proud of the wall.
import bpy, math, os, sys, inspect
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import blendkit
from blendkit import *

OUT = os.path.abspath(sys.argv[sys.argv.index("--") + 1]); os.makedirs(OUT, exist_ok=True)
WHICH = sys.argv[sys.argv.index("--") + 2]
ATLAS, QUAL = 1024, 80
# the kit's bake writes a 1024 px atlas; this block's budget wants it parametric
exec(inspect.getsource(blendkit.bake_export).replace("o.scale(1024, 1024)", "o.scale(ATLAS, ATLAS)").replace("export_image_quality=88", "export_image_quality=QUAL"), blendkit.__dict__)
blendkit.ATLAS, blendkit.QUAL = ATLAS, QUAL
bake_export = blendkit.bake_export

GAME = {  # game-metre corners (FX.recs), the street-face edge p[a] -> p[b], ground at the corners (GY - y0)
    "c2909": dict(pts=[(-488.405, -359.642), (-494.477, -346.930), (-476.894, -338.639), (-470.822, -351.351)], a=1, b=2,
                  gy=[-3.63, -4.05, -3.83, -3.43], y0=-3.739),
    "c2904": dict(pts=[(-377.847, -349.141), (-360.896, -334.328), (-389.421, -302.272), (-422.247, -320.621), (-413.582, -335.102),
                       (-393.469, -323.606), (-384.108, -334.549), (-388.093, -337.976)], a=3, b=2,
                  gy=[-1.72, -1.65, -2.57, -2.97, -2.57, -2.31, -2.02, -2.04], y0=-2.309),
}[WHICH]
P0 = GAME["pts"][GAME["a"]]; P1 = GAME["pts"][GAME["b"]]
_l = math.hypot(P1[0] - P0[0], P1[1] - P0[1]); R = ((P1[0] - P0[0]) / _l, (P1[1] - P0[1]) / _l); NN = (R[1], -R[0])
loc = lambda p: ((p[0] - P0[0]) * R[0] + (p[1] - P0[1]) * R[1], (p[0] - P0[0]) * NN[0] + (p[1] - P0[1]) * NN[1])
POLY = [loc(p) for p in GAME["pts"]]
GLOC = [(x, y, g - GAME["y0"]) for (x, y), g in zip(POLY, GAME["gy"])]
# counter-clockwise seen from above (Y back = up on the plan): outside is to the right of each edge, which is how wall() faces its quads
area = sum(POLY[i][0] * POLY[(i + 1) % len(POLY)][1] - POLY[(i + 1) % len(POLY)][0] * POLY[i][1] for i in range(len(POLY)))
if area < 0: POLY = POLY[::-1]
n = len(POLY)
coll = bpy.context.scene.collection
ZF = min(g[2] for g in GLOC) - 0.9


def GZ(x, y):  # ground: inverse-distance blend of the corner heights
    w = [(1 / max(math.hypot(x - gx, y - gy) ** 2, 0.5), gz) for gx, gy, gz in GLOC]
    return sum(a * b for a, b in w) / sum(a for a, b in w)


def wall(a, b, z0, z1, m, obj):
    quad([(a[0], a[1], z0), (b[0], b[1], z0), (b[0], b[1], z1), (a[0], a[1], z1)], m, obj)


def eframe(a, b):
    L = math.hypot(b[0] - a[0], b[1] - a[1]); ux, uy = (b[0] - a[0]) / L, (b[1] - a[1]) / L
    return Frame((a[0], a[1], 0), (ux, uy, 0), (uy, -ux, 0)), L


def fq(F, u0, u1, z0, z1, d, m):
    """one flat quad on the wall plane of frame F, d out of it"""
    quad([F.P(u0, d, z0), F.P(u1, d, z0), F.P(u1, d, z1), F.P(u0, d, z1)], m, "flatglow" if m == "glow" else "flat")


def win(F, c, zs, w, h, glass="glass", fw=0.07, bar=True, sill=True):
    """window as flat layers on the wall: white frame, glass inset by fw, one mullion, optional sill box"""
    fq(F, c - w / 2, c + w / 2, zs, zs + h, 0.03, "frame")
    fq(F, c - w / 2 + fw, c + w / 2 - fw, zs + fw, zs + h - fw, 0.045, glass)
    if bar: fq(F, c - fw / 2, c + fw / 2, zs + fw, zs + h - fw, 0.055, "frame")
    if sill: box(F, c - w / 2 - 0.06, c + w / 2 + 0.06, 0, 0.13, zs - 0.05, zs, "sill")


def door(F, c, zs, w, h, mat="door", glass=True):
    fq(F, c - w / 2, c + w / 2, zs, zs + h, 0.03, "frame")
    fq(F, c - w / 2 + 0.07, c + w / 2 - 0.07, zs, zs + h - 0.07, 0.045, "glass" if glass else mat)
    fq(F, c - 0.035, c + 0.035, zs, zs + h - 0.07, 0.055, "frame")


def hip(F, Wd, Dd, ze, rise, oh, mat, ridge_u=None, thick=0.14):
    """closed hip roof over the rectangle u 0..Wd, d 0..Dd of frame F (ridge along u when Wd >= Dd), eaves at ze, overhang oh"""
    s = rise / (min(Wd, Dd) / 2); zb = ze - oh * s
    a = lambda u, d, z: F.P(u, d, z)
    r = min(Wd, Dd) / 2
    if Wd >= Dd:
        rl, rr, rd = r, Wd - r, Dd / 2
        top = [a(rl, rd, ze + rise), a(rr, rd, ze + rise)]
    else:
        rl, rr, rd = Wd / 2, Wd / 2, r
        top = [a(rl, rd, ze + rise), a(rl, Dd - r, ze + rise)]
    c = [a(-oh, -oh, zb), a(Wd + oh, -oh, zb), a(Wd + oh, Dd + oh, zb), a(-oh, Dd + oh, zb)]
    under = [a(-oh, -oh, zb - thick), a(Wd + oh, -oh, zb - thick), a(Wd + oh, Dd + oh, zb - thick), a(-oh, Dd + oh, zb - thick)]
    A = acc(mat)
    A.face(under[::-1])
    for i in range(4): A.face((under[i], under[(i + 1) % 4], c[(i + 1) % 4], c[i]))
    if Wd >= Dd:
        A.face((c[0], c[1], top[1], top[0])); A.face((c[2], c[3], top[0], top[1])); A.face((c[1], c[2], top[1])); A.face((c[3], c[0], top[0]))
    else:
        A.face((c[0], c[1], top[0])); A.face((c[2], c[3], top[1])); A.face((c[1], c[2], top[1], top[0])); A.face((c[3], c[0], top[0], top[1]))


def gable(F, Wd, Dd, ze, rise, oh, mat, thick=0.14):
    """closed gable roof, ridge along u at d = Dd/2, gable ends at u = 0 and Wd, overhang oh at the eaves and 0.3 at the ends"""
    s = rise / (Dd / 2); zb = ze - oh * s; go = 0.3; a = F.P
    A = acc(mat)
    p = lambda u, d, z: a(u, d, z)
    e = [p(-go, -oh, zb), p(Wd + go, -oh, zb), p(Wd + go, Dd + oh, zb), p(-go, Dd + oh, zb)]
    t = [p(-go, Dd / 2, ze + rise), p(Wd + go, Dd / 2, ze + rise)]
    ue = [p(-go, -oh, zb - thick), p(Wd + go, -oh, zb - thick), p(Wd + go, Dd + oh, zb - thick), p(-go, Dd + oh, zb - thick)]
    A.face(ue[::-1])
    for i in range(4): A.face((ue[i], ue[(i + 1) % 4], e[(i + 1) % 4], e[i]))
    A.face((e[0], e[1], t[1], t[0])); A.face((e[2], e[3], t[0], t[1])); A.face((e[1], e[2], t[1])); A.face((e[3], e[0], t[0]))


# ---------------- materials ----------------
mat("salmon", (0.80, 0.50, 0.40), "red_brick_03", 1.2, 0.35)
mat("grey", (0.74, 0.75, 0.73), "plaster_grey_04", 2.0, 0.6)
mat("cream", (0.88, 0.86, 0.76), "plastered_wall", 2.0, 0.5)
mat("base", (0.66, 0.60, 0.54), "plastered_wall", 2.0, 0.5)
mat("brickd", (0.47, 0.22, 0.18), "red_brick", 1.0, 0.5)
mat("frame", (0.92, 0.92, 0.90))
mat("glass", (0.20, 0.26, 0.31))
mat("glow", (0.20, 0.26, 0.31))
mat("sill", (0.74, 0.74, 0.72))
mat("door", (0.32, 0.22, 0.16))
mat("canopy", (0.22, 0.23, 0.25))
mat("metal", (0.40, 0.42, 0.44))
mat("rail", (0.18, 0.19, 0.21))
mat("roofd", (0.27, 0.29, 0.33), "box_profile_metal_sheet", 1.0, 0.5)
mat("roofc", (0.34, 0.30, 0.29), "roof_tiles_14", 2.0, 0.5)
mat("pv", (0.07, 0.09, 0.15))
mat("conc", (0.6, 0.59, 0.57), "concrete_wall_006", 2.0, 0.8)
mat("brownp", (0.50, 0.38, 0.33), "plastered_wall", 2.0, 0.5)
mat("chimd", (0.17, 0.17, 0.19), "box_profile_metal_sheet", 1.0, 0.4)

# ---------------- walls ----------------
if WHICH == "c2904":
    ZE, Z1, Z2, ZP = 8.4, 3.2, 5.9, 0.55
    for i in range(n):
        a, b = POLY[i], POLY[(i + 1) % n]
        F, L = eframe(a, b)
        wall(a, b, ZF, ZP, "brickd", "wallsA"); wall(a, b, ZP, Z1, "cream", "wallsA")
        wall(a, b, Z1, Z2, "salmon", "wallsA"); wall(a, b, Z2, ZE, "grey", "wallsA")
        # cream string course under the grey top storey and over the shops
        box(F, 0, L, 0, 0.06, Z1 - 0.12, Z1 + 0.08, "cream"); box(F, 0, L, 0, 0.06, Z2 - 0.1, Z2 + 0.1, "cream")

edges = [(POLY[i], POLY[(i + 1) % n]) for i in range(n)]
street = next(i for i, (a, b) in enumerate(edges) if abs(a[1]) < 0.3 and abs(b[1]) < 0.3 and b[0] > a[0])
# edge frames in polygon order
EF = [eframe(a, b) for a, b in edges]
SF, SL = EF[street]
print(WHICH, "poly", [(round(x, 1), round(y, 1)) for x, y in POLY], "street edge", street, "len", round(SL, 1))


def rhythm(L, pitch, margin):
    k = max(1, int((L - 2 * margin) // pitch)); step = (L - 2 * margin) / k
    return [margin + step * (j + 0.5) for j in range(k)]


if WHICH == "c2909":
    # Two parts (photo from the south, 38 m, with the kebab kiosk in front): a two-storey block u 0..XM with a dark steel gable roof along the
    # street and a cross-gable bay with a glazed lean-to under it; a one-storey wing u XM..19.5 with its gable to the street.
    XM, D = 11.0, max(p[1] for p in POLY)
    ZE, ZW, ZP = 5.6, 3.4, 0.35
    s30 = math.tan(math.radians(30))
    zr, zrw = ZE + (D / 2) * s30, ZW + ((SL - XM) / 2) * s30
    wall((0, 0), (XM, 0), ZF, ZP, "brickd", "wallsA"); wall((0, 0), (XM, 0), ZP, ZE, "cream", "wallsA")
    wall((XM, 0), (SL, 0), ZF, ZP, "brickd", "wallsA"); wall((XM, 0), (SL, 0), ZP, ZW, "cream", "wallsA")
    wall((SL, 0), (SL, D), ZF, ZP, "brickd", "wallsA"); wall((SL, 0), (SL, D), ZP, ZW, "cream", "wallsA")
    wall((SL, D), (XM, D), ZF, ZP, "brickd", "wallsA"); wall((SL, D), (XM, D), ZP, ZW, "cream", "wallsA")
    wall((XM, D), (0, D), ZF, ZP, "brickd", "wallsA"); wall((XM, D), (0, D), ZP, ZE, "cream", "wallsA")
    wall((0, D), (0, 0), ZF, ZP, "brickd", "wallsA"); wall((0, D), (0, 0), ZP, ZE, "cream", "wallsA")
    wall((XM, 0), (XM, D), ZW, ZE, "cream", "wallsA")      # the block's east wall standing above the wing's roof
    # cream gable triangles in front of the roofs' end faces
    def gtri(F_, w, ze_, apex, oh_=0.3):
        prism(F_, [(-oh_ + 0.2, ze_ + 0.1), (w + oh_ - 0.2, ze_ + 0.1), (w / 2, apex - 0.28)], 0, 0.06, "cream")
    RF = Frame((0, 0, 0), (1, 0, 0), (0, 1, 0))
    gable(RF, XM, D, ZE, (D / 2) * s30, 0.45, "roofd")
    gtri(Frame((-0.3, 0, 0), (0, 1, 0), (-1, 0, 0)), D, ZE - 0.2, zr)
    gtri(Frame((XM + 0.3, 0, 0), (0, 1, 0), (1, 0, 0)), D, ZE - 0.2, zr)
    WF = Frame((XM, 0, 0), (0, 1, 0), (1, 0, 0))
    gable(WF, D, SL - XM, ZW, ((SL - XM) / 2) * s30, 0.4, "roofd")
    gtri(Frame((XM, -0.3, 0), (1, 0, 0), (0, -1, 0)), SL - XM, ZW - 0.2, zrw)
    gtri(Frame((XM, D + 0.3, 0), (1, 0, 0), (0, 1, 0)), SL - XM, ZW - 0.2, zrw)
    # cross-gable over the bay u 4.2 .. 9.8 on the street slope: ridge level, 2.8 m, then it meets the main slope
    BX0, BX1 = 4.2, 9.8; zb_ = ZE + ((BX1 - BX0) / 2) * s30; yb_ = (zb_ - ZE) / s30
    gable(Frame((BX0, 0, 0), (0, 1, 0), (1, 0, 0)), yb_ + 0.2, BX1 - BX0, ZE, ((BX1 - BX0) / 2) * s30, 0.35, "roofd")
    gtri(Frame((BX0, -0.3, 0), (1, 0, 0), (0, -1, 0)), BX1 - BX0, ZE - 0.2, zb_)
    # glazed sunroom under the bay: sloped glass front, dark lean-to roof
    sf_ = Frame((0, 0, 0), (1, 0, 0), (0, -1, 0))
    fq(sf_, BX0 + 0.1, BX1 - 0.1, ZP, 2.95, 1.6, "glow")
    for u in (BX0 + 0.1, 7.0, BX1 - 0.1): fq(sf_, u - 0.04, u + 0.04, ZP, 2.95, 1.62, "frame")
    prism(Frame((BX0 - 0.1, 0, 0), (0, -1, 0), (1, 0, 0)), [(0, 3.35), (1.8, 2.95), (1.8, 3.07), (0, 3.47)], 0, BX1 - BX0 + 0.2, "roofd")
    box(sf_, BX0 - 0.1, BX0 + 0.04, 0, 1.6, ZP, 2.95, "cream"); box(sf_, BX1 - 0.04, BX1 + 0.1, 0, 1.6, ZP, 2.95, "cream")
    # brown plaster panel left of the bay
    box(sf_, 3.0, 4.2, 0, 0.05, ZP, ZE, "brownp")
    F = SF
    win(F, 1.5, ZP + 1.0, 1.0, 1.3); win(F, 1.5, 3.1, 1.0, 1.3, glass="glow")          # left of the brown panel: one window per storey (seen at ground 1.0 x 1.3)
    # wing: two tall windows in the street gable (the arched M-shaped surrounds are not modelled)
    for c in (13.9, 17.2): win(F, c, ZP + 0.9, 1.0, 1.6)
    # guessed faces: east wall of the wing, back, west gable end
    Ee = eframe((SL, 0), (SL, D))[0]
    for c in (3.5, 10.5): win(Ee, c, ZP + 0.9, 1.0, 1.5)
    Bk = eframe((SL, D), (0, D))[0]
    for c in (3.0, 8.5, 14.0, 17.0): win(Bk, c, ZP + 0.9, 1.0, 1.5)
    for c in (SL - 3.0 - 5.5, SL - 3.0 - 10.5): win(Bk, c, 3.1, 1.0, 1.5)
    Ww = eframe((0, D), (0, 0))[0]
    for c in (4.0, 10.0): win(Ww, c, ZP + 0.9, 1.0, 1.5); win(Ww, c, 3.1, 1.0, 1.5)
    # chimney: dark steel clad, on the ridge near the bay's west side
    box(WORLD, 3.2, 4.0, D / 2 - 0.4, D / 2 + 0.4, zr - 1.0, zr + 2.0, "chimd")
    box(WORLD, 3.1, 4.1, D / 2 - 0.5, D / 2 + 0.5, zr + 2.0, zr + 2.08, "metal")
    # downpipes on the street face
    box(F, 2.6, 2.7, 0, 0.1, ZP, ZE, "metal"); box(F, 17.9 + 1.3, 18.0 + 1.3, 0, 0.1, ZP, ZW, "metal")
else:
    # ---- c2904 ----
    # the street face of wing A (polygon edge `street`), then wing B's south-east face and the rest
    F, L = SF, SL
    # cream pilasters: the two ends and one between the shops and the stair
    bay = L / 10.0
    pil = [0.0, 4.5 * bay - 0.2, L - 0.5]
    for u in pil: box(F, u, u + 0.5, 0, 0.1, ZP, ZE, "cream")
    # ground floor: entrance with canopy (bay 0), two shop windows (bays 2, 3), another pair (5, 6), double door (8) with canopy
    door(F, bay * 0.5, ZP, 1.3, 2.3)
    box(F, bay * 0.5 - 1.2, bay * 0.5 + 1.2, 0, 1.4, Z1 - 0.9, Z1 - 0.7, "canopy")
    for k in (2, 3, 5, 6): win(F, bay * (k + 0.5), ZP + 0.8, 2.4, 1.9, bar=False)
    door(F, bay * 8.5, ZP, 1.7, 2.3)
    box(F, bay * 8.5 - 1.3, bay * 8.5 + 1.3, 0, 1.3, Z1 - 0.9, Z1 - 0.7, "canopy")
    win(F, bay * 9.5, ZP + 0.9, 1.2, 1.5)
    win(F, bay * 1.5, ZP + 0.9, 1.2, 1.5)
    win(F, bay * 4.0 + 1.0, ZP + 0.9, 1.0, 1.4)
    win(F, bay * 7.0, ZP + 0.9, 1.0, 1.4)
    # first floor (salmon) and second floor (grey): one window per bay
    for k in range(10):
        c = bay * (k + 0.5)
        if abs(c - (4.5 * bay)) < 0.9: c += 1.2
        win(F, c, Z1 + 0.65, 1.3, 1.6)
        win(F, c, Z2 + 0.45, 1.3, 1.6, glass="glow" if k in (3, 6) else "glass")
    # top-floor glazed bay at the left end: two wide windows with a thin balcony slab under them
    box(F, 0.7, 7.3, 0, 0.9, Z2 - 0.2, Z2 + 0.05, "conc")
    box(F, 0.7, 7.3, 0.85, 0.9, Z2 + 0.05, Z2 + 1.0, "rail")
    # other faces: windows at a steady rhythm, ground floor included, doors on the wing B stair (south-east face)
    for i in range(n):
        if i == street: continue
        Fi, Li = EF[i]
        if Li < 4: continue
        for c in rhythm(Li, 3.7, 1.6):
            win(Fi, c, ZP + 0.9, 1.3, 1.5, sill=False)
            win(Fi, c, Z1 + 0.65, 1.3, 1.6, sill=False)
            win(Fi, c, Z2 + 0.45, 1.3, 1.6, sill=False)
        box(Fi, 0, Li, 0, 0.06, Z1 - 0.12, Z1 + 0.08, "cream")
    # roofs: wing A (hip over x 0..SL, y 0..17) and wing B (hip over the oriented rectangle), flat annex slab, both ridges at 10.2
    RF = Frame((0, 0, 0), (1, 0, 0), (0, 1, 0))
    hip(RF, SL, 16.9, ZE, 1.8, 0.5, "roofd")
    # wing B: from the street-face east corner along the south-east edge (polygon edge street+1) to its end, 17.4 m wide westwards
    Fb, Lb = EF[(street + 1) % n]
    ex, ey = edges[(street + 1) % n][0]
    ux, uy = (edges[(street + 1) % n][1][0] - ex) / Lb, (edges[(street + 1) % n][1][1] - ey) / Lb
    # d direction of this frame is the outward (right) normal, i.e. south-east; the roof lies to the left: use a frame with d to the left
    RB = Frame((ex, ey, 0), (ux, uy, 0), (-uy, ux, 0))
    hip(RB, Lb, 17.4, ZE, 1.8, 0.5, "roofd")
    # annex at the north end (west of wing B): the footprint corners between the 5.3 m jog and the north-west corner
    ix = lambda gi: min(range(n), key=lambda j: math.hypot(POLY[j][0] - loc(GAME["pts"][gi])[0], POLY[j][1] - loc(GAME["pts"][gi])[1]))
    p6, p7, p0 = POLY[ix(6)], POLY[ix(7)], POLY[ix(0)]
    q = (p0[0] + 5.1 * uy, p0[1] - 5.1 * ux)
    ring_ = [p6, p7, p0, q]
    if sum(ring_[k][0] * ring_[(k + 1) % 4][1] - ring_[(k + 1) % 4][0] * ring_[k][1] for k in range(4)) < 0: ring_ = ring_[::-1]
    A = acc("canopy")
    top = [(x, y, ZE + 0.25) for x, y in ring_]; bot = [(x, y, ZE - 0.1) for x, y in ring_]
    A.face(top); A.face(bot[::-1])
    for k in range(4): A.face((bot[k], bot[(k + 1) % 4], top[(k + 1) % 4], top[k]))
    # solar panels on wing A's street slope: 3 rows x 6 columns on the plain slope between the hips
    sA = 1.8 / (16.9 / 2)
    A = acc("pv", "pv")
    for r in range(3):
        for c in range(6):
            u0 = 9.2 + c * 3.35; d0 = 1.0 + r * 1.55
            q4 = [(u0, d0, ZE + d0 * sA + 0.04), (u0 + 3.2, d0, ZE + d0 * sA + 0.04), (u0 + 3.2, d0 + 1.4, ZE + (d0 + 1.4) * sA + 0.04), (u0, d0 + 1.4, ZE + (d0 + 1.4) * sA + 0.04)]
            A.face(q4[::-1])

# ---------------- assemble and bake ----------------
objs = [make("h_" + m, A, m, coll) for m, A in ACC.items()]
objs += [make(nm, A, m, coll, closed=False) for nm, (A, m) in OBJ_ACC.items()]
objs = [o for o in objs if o.data.polygons]
DENSE = {"wallsA": 0.35, "flat": 0.08, "flatglow": 0.08, "pv": 0.2, "h_sill": 0.3}
for o in objs:
    if o.name.startswith("roof_"): DENSE[o.name] = 0.08
glow = {"flatglow": "atlas_glow"}
S = 100
bake_export(objs, OUT, WHICH + "_raw.glb", DENSE, [(x, y, -0.03) for x, y in ((-S, -S), (S, -S), (S, S), (-S, S))], glow, ao_dist=3.0, tag=WHICH,
            margin=0.007)
print(WHICH, "done", OUT)
