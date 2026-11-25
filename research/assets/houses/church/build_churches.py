# The two churches of the lmchurch step, modelled from photos and the orthophoto (see research/reports/lmchurch.md):
#   church  Švč. Mergelės Marijos Ėmimo į Dangų bažnyčia, game building c92
#   cerkve  Švč. Trejybės cerkvė, game building c219
# usage: blender -b --python build_churches.py -- church|cerkve OUT_DIR   (writes OUT_DIR/<name>_raw.glb; make.sh packs it)
# Frame (metres): X across the building, Y along it, Z up from the footprint's mid-slope ground (spec.y0).
#   church: X = v - 150, Y = u - 145, where u runs north along the nave (footprint edge p0 -> p1) and v east across it.
#   cerkve: X = v - 456, Y = u - 475, where u runs from the apse (south-east) to the bell tower (north-west, edge p7 -> p6).
# Every solid is given an outward winding here (faces are oriented against a point inside), so no normal recalculation is needed.
import bpy, math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from blendkit import *
from mathutils import Vector

WHICH = sys.argv[sys.argv.index("--") + 1]
OUT = os.path.abspath(sys.argv[sys.argv.index("--") + 2]); os.makedirs(OUT, exist_ok=True)
coll = bpy.context.scene.collection

# the game's ground (GY - y0) on a 10 m grid round each building (rows Y = 60 .. -50, columns X = -40 .. 40)
GRID = {
    "church": ["-5 -4.7 -4.4 -4 -3.6 -3.3 -3 -2.6 -2.2", "-4.4 -4 -3.6 -3.3 -3 -2.7 -2.5 -2.2 -1.8", "-3.6 -3.1 -2.8 -2.6 -2.3 -2.1 -1.9 -1.7 -1.4",
               "-2.8 -2.3 -2 -1.8 -1.6 -1.5 -1.3 -1.2 -1", "-1.9 -1.4 -1.2 -1 -0.9 -0.8 -0.7 -0.7 -0.6", "-1.1 -0.6 -0.3 -0.2 -0.2 -0.1 -0.1 -0.1 -0.1",
               "-0.3 0.3 0.6 0.6 0.6 0.6 0.5 0.5 0.4", "0.6 1.1 1.4 1.2 1 0.9 0.8 0.6 0.6", "0.6 1 1.3 1.2 1 0.9 0.9 0.8 0.7",
               "0.4 0.7 1.1 1.1 1 1 0.9 0.9 0.9", "0.1 0.5 0.9 1 1 1 1 1 1.1", "-0.1 0.2 0.6 0.9 0.9 0.9 1 1.1 1.2"],
    "cerkve": ["-1.7 -1.4 -1.2 -1 -0.9 -0.9 -1.2 -1.7 -2.4", "-1.6 -1.3 -1.1 -0.9 -0.8 -0.7 -0.8 -1.3 -2", "-1.4 -1.1 -0.9 -0.7 -0.6 -0.6 -0.8 -1 -1.5",
               "-1.2 -0.9 -0.7 -0.5 -0.5 -0.6 -0.8 -1 -1.3", "-0.9 -0.6 -0.4 -0.3 -0.4 -0.5 -0.7 -0.9 -1.2", "-0.7 -0.3 -0.1 -0.2 -0.2 -0.4 -0.5 -0.8 -1",
               "-0.5 -0.1 0.1 0 0 -0.2 -0.3 -0.6 -0.8", "-0.3 -0.1 0.1 0.3 0.2 0.1 -0.1 -0.3 -0.6", "-0.2 0 0.2 0.4 0.5 0.4 0.2 0 -0.3",
               "-0.1 0.1 0.3 0.5 0.6 0.7 0.5 0.3 0", "0.1 0.3 0.5 0.7 0.8 0.9 0.9 0.7 0.4", "0.3 0.5 0.8 0.9 1 1.1 1.2 1.2 0.9"],
}[WHICH]
GV = [[float(v) for v in r.split()] for r in GRID]


def G(x, y):
    fx = min(max((x + 40) / 10, 0), 7.999); fy = min(max((60 - y) / 10, 0), 10.999); i, j = int(fy), int(fx); a, b = fy - i, fx - j
    return (GV[i][j] * (1 - b) + GV[i][j + 1] * b) * (1 - a) + (GV[i + 1][j] * (1 - b) + GV[i + 1][j + 1] * b) * a


def gmax(x0, x1, y0, y1):
    return max(G(x, y) for x in (x0, (x0 + x1) / 2, x1) for y in (y0, (y0 + y1) / 2, y1))


ZB = -3.0  # walls start below the lowest ground


# ---------------- primitives (outward winding against an inside point) ----------------
def face(pts, m, ref, obj=None):
    pts = [Vector(p) for p in pts]; c = sum(pts, Vector()) / len(pts)
    n = (pts[1] - pts[0]).cross(pts[2] - pts[0])
    if n.length < 1e-12 and len(pts) > 3: n = (pts[2] - pts[0]).cross(pts[3] - pts[0])
    if n.dot(c - Vector(ref)) < 0: pts = pts[::-1]
    acc(m, obj).face(pts)


# Faces nobody sees still take atlas space and pull every texel density down (walls came out at 2 px/m and window AO smeared into
# dark blobs), so hidden ones are left out: bottoms below ground, tops under a roof (caps=False), back caps of things on a wall.
def box(x0, x1, y0, y1, z0, z1, m, obj=None, caps=True):
    c = [(x, y, z) for z in (z0, z1) for y in (y0, y1) for x in (x0, x1)]; ref = ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    for k, q in enumerate(((0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5))):
        if (k == 0 and (z0 <= ZB + 0.01 or not caps)) or (k == 1 and not caps): continue
        face([c[i] for i in q], m, ref, obj)


def area2(poly):
    return sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly))) / 2


def prism(poly, P, w0, w1, m, obj=None, back=True, sides=True):
    """poly in (s, t), P(s, t, w) -> 3D; extruded from w0 to w1. Caps are triangulated by Blender (n-gons, convex or not)"""
    if area2(poly) < 0: poly = poly[::-1]
    n = len(poly); cs = sum(p[0] for p in poly) / n; ct = sum(p[1] for p in poly) / n
    a = [P(s, t, w0) for s, t in poly]; b = [P(s, t, w1) for s, t in poly]
    wm = (w0 + w1) / 2
    acc(m, obj); face(b, m, P(cs, ct, wm), obj)
    if back: face(a, m, P(cs, ct, wm), obj)
    for i in range(n if sides else 0):
        j = (i + 1) % n; (s0, t0), (s1, t1) = poly[i], poly[j]; L = math.hypot(s1 - s0, t1 - t0) or 1
        ns, nt = (t1 - t0) / L, -(s1 - s0) / L  # outward for a counter-clockwise poly
        sm, tm = (s0 + s1) / 2, (t0 + t1) / 2
        face((a[i], a[j], b[j], b[i]), m, P(sm - ns, tm - nt, wm), obj)


def lathe(cx, cy, prof, seg, m, rot=0.0, obj=None):
    """profile [(r, z)] from the bottom up along the outside; seg sides; rot turns the first side (radians)"""
    for k in range(len(prof) - 1):
        (r0, z0), (r1, z1) = prof[k], prof[k + 1]
        for i in range(seg):
            a0 = rot + 2 * math.pi * i / seg; a1 = rot + 2 * math.pi * (i + 1) / seg; am = (a0 + a1) / 2
            P = lambda r, a, z: (cx + r * math.cos(a), cy + r * math.sin(a), z)
            pts = [P(r0, a0, z0), P(r0, a1, z0), P(r1, a1, z1), P(r1, a0, z1)]
            if r0 < 1e-6: pts = [pts[0], pts[2], pts[3]]
            elif r1 < 1e-6: pts = pts[:3]
            nr, nz = (z1 - z0), -(r1 - r0)  # outward in the (r, z) plane
            rm, zm = (r0 + r1) / 2, (z0 + z1) / 2
            face(pts, m, P(rm - nr, am, zm - nz), obj)


def roofrect(x0, x1, y0, y1, z0, inset_x, inset_y, z1, m, obj=None):
    """frustum from a rectangle at z0 to an inset rectangle at z1 (inset to 0 width gives a hip ridge or an apex)"""
    lo = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)]
    hi = [(x0 + inset_x, y0 + inset_y, z1), (x1 - inset_x, y0 + inset_y, z1), (x1 - inset_x, y1 - inset_y, z1), (x0 + inset_x, y1 - inset_y, z1)]
    ref = ((x0 + x1) / 2, (y0 + y1) / 2, z0 + (z1 - z0) * 0.3)
    face(lo, m, ref, obj)
    for i in range(4):
        j = (i + 1) % 4; q = [lo[i], lo[j], hi[j], hi[i]]
        if (Vector(hi[i]) - Vector(hi[j])).length < 1e-6: q = [lo[i], lo[j], hi[i]]
        face(q, m, ref, obj)
    if (Vector(hi[0]) - Vector(hi[2])).length > 1e-6 and abs(inset_x * 2 - (x1 - x0)) > 1e-6 and abs(inset_y * 2 - (y1 - y0)) > 1e-6:
        face(hi, m, ref, obj)


class Wall:
    """a vertical wall plane: axis 'x' (plane X = c, s runs along Y) or 'y' (plane Y = c, s along X); sign = outward side"""
    def __init__(s, axis, c, sign):
        s.axis, s.c, s.sg = axis, c, sign

    def P(s, a, z, d):  # a along the wall, d out from it
        return (s.c + s.sg * d, a, z) if s.axis == "x" else (a, s.c + s.sg * d, z)

    def slab(s, poly, d0, d1, m, obj=None, back=True, sides=True):
        prism(poly, lambda a, z, d: s.P(a, z, d), d0, d1, m, obj, back, sides)

    def rect(s, a0, a1, z0, z1, d0, d1, m, obj=None, back=False, sides=True):
        s.slab([(a0, z0), (a1, z0), (a1, z1), (a0, z1)], d0, d1, m, obj, back, sides)


def arch_poly(a, z0, w, h, n=6, grow=0.0):
    r = w / 2 + grow; zs = z0 + h - w / 2
    pts = [(a - r, z0 - grow), (a + r, z0 - grow)]
    pts += [(a + r * math.cos(math.pi * k / n), zs + r * math.sin(math.pi * k / n)) for k in range(n + 1)]
    return pts


def seg_poly(a, z0, w, h, rise=0.18, n=4, grow=0.0):
    """rectangle with a shallow segmental top"""
    hw = w / 2 + grow; zt = z0 + h - rise
    pts = [(a - hw, z0 - grow), (a + hw, z0 - grow)]
    pts += [(a + hw * math.cos(math.pi * k / n), zt + (rise + grow) * math.sin(math.pi * k / n)) for k in range(n + 1)]
    return pts


def window(W, a, z0, w, h, kind="arch", bars=True, glass="glass", frame="trim"):
    """surround (frame colour), glass in front of it, white glazing bars; kind: arch | seg | rect"""
    shape = {"arch": lambda g: arch_poly(a, z0, w, h, grow=g), "seg": lambda g: seg_poly(a, z0, w, h, grow=g),
             "rect": lambda g: [(a - w / 2 - g, z0 - g), (a + w / 2 + g, z0 - g), (a + w / 2 + g, z0 + h + g), (a - w / 2 - g, z0 + h + g)]}[kind]
    # surround, glass and bars stand only 2-4 cm proud: deeper, they cast arch-shaped shadows that read as holes
    # only the front faces: their 1-3 cm sides cannot be seen and cost most of the model's vertices
    W.slab(shape(0.16), -0.05, 0.02, frame, back=False, sides=False)
    W.slab(shape(0.0), 0.0, 0.03, glass, back=False, sides=False)
    W.rect(a - w / 2 - 0.22, a + w / 2 + 0.22, z0 - 0.26, z0 - 0.12, -0.05, 0.13, frame)  # sill
    if bars:
        top = z0 + h - (w / 2 if kind == "arch" else 0.18)
        W.rect(a - 0.025, a + 0.025, z0, top + (w / 2 * 0.95 if kind == "arch" else 0.1), 0.03, 0.045, "frame", sides=False)
        for zz in [z0 + (top - z0) * f for f in (0.36, 0.72)]:
            W.rect(a - w / 2, a + w / 2, zz - 0.025, zz + 0.025, 0.03, 0.045, "frame", sides=False)


def door(W, a, zs, w, h, kind="arch", col="door"):
    shape = arch_poly if kind == "arch" else (lambda a, z0, w, h, grow=0.0: seg_poly(a, z0, w, h, 0.25, grow=grow))
    W.slab(shape(a, zs, w, h, grow=0.3), -0.05, 0.04, "trim", back=False)
    W.slab(shape(a, zs, w, h), 0.0, 0.05, col, back=False)
    W.rect(a - 0.03, a + 0.03, zs, zs + h - w / 2, 0.05, 0.065, "dark")


def cross(x, y, z, h, w, along="x", m="iron", t=0.07):
    box(x - t, x + t, y - t, y + t, z, z + h, m)
    if along == "x": box(x - w / 2, x + w / 2, y - t, y + t, z + h * 0.62, z + h * 0.62 + 2 * t, m)
    else: box(x - t, x + t, y - w / 2, y + w / 2, z + h * 0.62, z + h * 0.62 + 2 * t, m)


def orth_cross(x, y, z, h, along="x", m="iron"):
    """eight-pointed Orthodox cross: upright, short top bar, main bar, slanted foot bar"""
    t = 0.05; box(x - t, x + t, y - t, y + t, z, z + h, m)
    for zz, w in ((z + h * 0.84, 0.36), (z + h * 0.62, 0.8)):
        if along == "x": box(x - w / 2, x + w / 2, y - t, y + t, zz, zz + 2 * t, m)
        else: box(x - t, x + t, y - w / 2, y + w / 2, zz, zz + 2 * t, m)
    a, b = (Vector((x - 0.25, y, z + h * 0.24)), Vector((x + 0.25, y, z + h * 0.36))) if along == "x" else \
        (Vector((x, y - 0.25, z + h * 0.24)), Vector((x, y + 0.25, z + h * 0.36)))
    obox(a, b, 2 * t, m)


def obox(a, b, t, m):
    """square bar of side t from a to b"""
    d = (b - a).normalized(); u = d.cross(Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))).normalized(); v = d.cross(u)
    c = [a + (u * i + v * j) * t / 2 for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; e = [p + (b - a) for p in c]; ref = (a + b) / 2
    face(c, m, ref); face(e, m, ref)
    for i in range(4):
        face((c[i], c[(i + 1) % 4], e[(i + 1) % 4], e[i]), m, ref)


def ring(x0, x1, y0, y1, z0, z1, out, inn, m):
    """four strips round a rectangle, from out outside its edge to inn inside"""
    box(x0 - out, x1 + out, y0 - out, y0 + inn, z0, z1, m); box(x0 - out, x1 + out, y1 - inn, y1 + out, z0, z1, m)
    box(x0 - out, x0 + inn, y0 + inn, y1 - inn, z0, z1, m); box(x1 - inn, x1 + out, y0 + inn, y1 - inn, z0, z1, m)


def plinth(x0, x1, y0, y1, out=0.08, h=0.5, m="plinth"):
    ring(x0, x1, y0, y1, ZB, gmax(x0, x1, y0, y1) + h, out, 0.3, m)


def cornice(x0, x1, y0, y1, z, t=0.4, out=0.3, m="trim"):
    ring(x0, x1, y0, y1, z - t, z, out, 0.6, m)
    ring(x0, x1, y0, y1, z - t - 0.22, z - t, out * 0.45, 0.3, m)


def pipe(x, y, z1, m="pipe"):
    box(x - 0.06, x + 0.06, y - 0.06, y + 0.06, G(x, y) - 0.2, z1, m)


DENSE = {}
GLOW = {"h_glass": "atlas_glow"}


# =====================================================================================================================
def build_church():
    # colours seen in the photos (sRGB): white lime plaster, cream trim, red painted sheet roofs and red downpipes, dark crosses
    mat("white", (0.97, 0.97, 0.95), "painted_plaster_wall", 2.5, 0.2)
    mat("trim", (0.86, 0.85, 0.81))
    mat("frame", (0.9, 0.9, 0.88))
    mat("plinth", (0.7, 0.7, 0.68), "concrete_wall_006", 2.0, 0.5)
    mat("roof", (0.72, 0.3, 0.2), "box_profile_metal_sheet", 1.2, 0.35)
    mat("cone", (0.72, 0.3, 0.2))
    mat("glass", (0.15, 0.17, 0.2))
    mat("dark", (0.1, 0.1, 0.11))
    mat("door", (0.34, 0.23, 0.15), "brown_planks_05", 1.5, 0.5, rot=math.pi / 2)
    mat("iron", (0.16, 0.16, 0.17))
    mat("gold", (0.75, 0.6, 0.27))
    mat("pipe", (0.58, 0.26, 0.18))
    mat("steps", (0.62, 0.61, 0.59), "concrete_wall_006", 2.0, 0.6)
    WH = "white"
    # ---- plan (footprint c92 in the model frame) ----
    NW0, NW1 = -6.87, 7.1               # nave walls (14 m)
    NS, NN = -23.14, 14.3               # south gable wall face; the towers start at NN
    XC = (NW0 + NW1) / 2
    TWW, TEW = (-12.9, -5.05), (6.13, 14.6)   # towers, Y NN .. 23.0
    TY1 = 23.0
    BC0, BC1, BY1 = -5.05, 6.13, 24.0   # central front bay between the towers, 1 m forward
    XG = (BC0 + BC1) / 2
    EAVE, RIDGE = 11.5, 17.5
    # annexes, west then east: (x outer, y0, y1, wall top)
    AISLE = [(-11.64, 0.5, NN), (13.2, 0.6, 14.7)]
    CHAP = [(-14.54, -10.9, 0.5), (16.75, -9.9, 0.6)]
    SACR = [(-12.98, -20.4, -10.9), (15.6, -20.5, -9.9)]
    ZA, ZAR, ZC, ZCR, ZS, ZSR = 5.6, 7.7, 7.0, 9.3, 5.0, 6.4

    # ---- nave ----
    box(NW0, NW1, NS, NN + 0.4, ZB, EAVE, WH, caps=False)
    plinth(NW0, NW1, NS, NS + 2.6)
    cornice(NW0, NW1, NS + 0.4, NN, EAVE)
    tri = [(NW0 - 0.55, EAVE - 0.3), (NW1 + 0.55, EAVE - 0.3), (XC, RIDGE)]
    prism(tri, lambda s, t, w: (s, w, t), NS - 0.1, BY1 - 0.4, "roof")
    for s in (-1, 1):  # nave walls: pilasters and windows
        xw = NW0 if s < 0 else NW1; Wn = Wall("x", xw, s)
        for y in (-21.9, -16.25, -11.6, 1.2, 5.75, 10.1):
            Wn.rect(y - 0.4, y + 0.4, ZA - 0.5 if y > 0 else ZS - 0.3, EAVE - 0.6, -0.1, 0.12, WH)
        for y in (-18.4, -13.9):
            window(Wn, y, 6.3, 1.2, 1.6)
        for y in (-18.4, -13.9, 3.45, 7.9, 12.3):
            window(Wn, y, 8.7, 1.35, 2.0)
    # south gable: full-width end wall with pilasters, low pediment over its middle, concave volutes to an attic, triangular top
    Ws = Wall("y", NS, -1)
    for a in (NW0 + 0.4, XC - 3.2, XC + 3.2, NW1 - 0.4):
        Ws.rect(a - 0.45, a + 0.45, G(a, NS) - 0.3, EAVE - 0.6, -0.1, 0.14, WH)
    conc = lambda cx, cz, r, a0, a1, n=5: [(cx + r * math.cos(a0 + (a1 - a0) * k / n), cz + r * math.sin(a0 + (a1 - a0) * k / n)) for k in range(n + 1)]
    H = math.pi / 2
    q = 3.3
    # convex shoulders from above the roof's edge up to the attic: concave ones let the nave roof show through above them
    sh = lambda x0, s: [(x0 + s * (3.7 - 3.7 * math.cos(math.pi / 2 * k / 6)), EAVE + 0.8 + 3.7 * math.sin(math.pi / 2 * k / 6)) for k in range(7)]
    gS = [(NW0, EAVE - 0.4)] + sh(NW0, 1) + [(XC - q, 17.2), (XC - q - 0.3, 17.2), (XC - q - 0.3, 17.5), (XC, 19.6),
          (XC + q + 0.3, 17.5), (XC + q + 0.3, 17.2), (XC + q, 17.2)] + sh(NW1, -1)[::-1] + [(NW1, EAVE - 0.4)]
    Ws.slab(gS, -0.9, 0.35, WH)
    Ws.slab([(XC - 3.6, EAVE - 0.3), (XC + 3.6, EAVE - 0.3), (XC, EAVE + 1.3)], 0.3, 0.55, "trim")
    Ws.rect(XC - q - 0.35, XC + q + 0.35, 16.95, 17.25, 0.3, 0.55, "trim")
    Ws.rect(NW0 - 0.3, NW1 + 0.3, EAVE - 0.45, EAVE, -0.1, 0.65, "trim")
    Ws.slab(arch_poly(XC, 14.6, 1.0, 1.9), 0.35, 0.42, "dark")     # bell opening in the attic
    zc = EAVE + 0.8 + math.sqrt(3.7 ** 2 - 3.4 ** 2)
    for a in (NW0 + 0.3, NW1 - 0.3):                                 # cones on the shoulders' feet
        lathe(a, NS - 0.1, [(0.38, zc - 0.3), (0.34, zc + 0.05), (0.0, zc + 1.9)], 8, "cone")
    cross(XC, NS - 0.15, 19.5, 2.0, 0.95, "x")
    pipe(NW0 - 0.2, NS - 0.25, EAVE - 0.4); pipe(NW1 + 0.2, NS - 0.25, EAVE - 0.4)

    # ---- annexes ----
    for k, s in enumerate((-1, 1)):
        xn = NW0 if s < 0 else NW1
        lo = lambda a, b: (min(a, b), max(a, b))
        # aisle: walls to ZA, lean-to up the nave wall
        xo, y0, y1 = AISLE[k]; x0, x1 = lo(xo, xn - s * 0.2)
        box(x0, x1, y0, y1, ZB, ZA, WH, caps=False); plinth(x0, x1, y0, y1)
        cornice(x0 if s < 0 else x0 + 0.2, x1 if s > 0 else x1 - 0.2, y0, y1, ZA, 0.3, 0.2)
        prism([(xo + s * 0.45, ZA - 0.15), (xn, ZAR), (xn, ZAR + 0.25), (xo + s * 0.45, ZA + 0.1)], lambda a, z, w: (a, w, z), y0 - 0.25, y1, "roof")
        Wa = Wall("x", xo, s)
        for y in (3.45, 7.9, 12.3):
            window(Wa, y, 1.5, 1.2, 2.6)
        pipe(xo + s * 0.2, y0 + 0.2, ZA)
        # chapel: walls to ZC, gable roof with its ridge across the nave, pedimented end with cones
        xo, y0, y1 = CHAP[k]; x0, x1 = lo(xo, xn - s * 0.2); ym = (y0 + y1) / 2; hw = (y1 - y0) / 2
        box(x0, x1, y0, y1, ZB, ZC, WH, caps=False); plinth(x0, x1, y0, y1)
        cornice(x0, x1, y0, y1, ZC, 0.35, 0.25)
        prism([(y0 - 0.35, ZC - 0.1), (y1 + 0.35, ZC - 0.1), (ym, ZCR + 0.12)], lambda a, z, w: (w, a, z), xo + s * 0.35, xn, "roof")
        Wc = Wall("x", xo, s)
        Wc.slab([(y0 + 0.05, ZC - 0.05), (y1 - 0.05, ZC - 0.05), (ym, ZCR - 0.05)], -0.6, 0.05, WH)
        Wc.slab([(y0 - 0.2, ZC), (y1 + 0.2, ZC), (ym, ZCR + 0.22), ], 0.0, 0.22, "trim")
        Wc.slab([(y0 + 0.35, ZC + 0.08), (y1 - 0.35, ZC + 0.08), (ym, ZCR - 0.15)], 0.0, 0.3, WH)
        for y in (y0 + 0.5, y1 - 0.5):
            Wc.rect(y - 0.4, y + 0.4, G(xo, y) - 0.3, ZC - 0.6, -0.1, 0.14, WH)
            lathe(xo + s * 0.1, y, [(0.3, ZC), (0.27, ZC + 0.25), (0.0, ZC + 1.6)], 8, "cone")
        Wc.rect(ym - 1.3, ym + 1.3, 1.6, 5.4, -0.05, 0.01, "trim")
        window(Wc, ym, 2.4, 1.2, 2.5)
        # sacristy: low, hip roof
        xo, y0, y1 = SACR[k]; x0, x1 = lo(xo, xn - s * 0.2)
        box(x0, x1, y0, y1, ZB, ZS, WH, caps=False); plinth(x0, x1, y0, y1)
        cornice(x0, x1, y0, y1, ZS, 0.25, 0.18)
        roofrect(min(xo, xn) - 0.4, max(xo, xn) + 0.4, y0 - 0.4, y1 + 0.4, ZS - 0.05, abs(xo - xn) / 2 + 0.4, abs(xo - xn) / 2 + 0.4, ZSR + 0.6, "roof")
        Wsa = Wall("x", xo, s)
        for y in (y0 + 2.6, y0 + 5.4):
            window(Wsa, y, G(xo, y) + 1.25, 0.95, 1.55, "rect")
        door(Wall("x", xo, s), y1 - 1.6, G(xo, y1 - 1.6) + 0.1, 1.1, 2.2, "seg")
        pipe(xo + s * 0.15, y0 + 0.15, ZS); pipe(xo + s * 0.15, y1 - 0.15, ZS)

    # ---- north front: central bay, two-tier baroque gable ----
    box(BC0, BC1, NN, BY1, ZB, EAVE, WH, caps=False); plinth(BC0, BC1, TY1, BY1)
    cornice(BC0, BC1, TY1 + 0.6, BY1, EAVE)
    Wf = Wall("y", BY1, 1)
    gz = G(XG, BY1 + 1.0)
    zs = gz + 0.45
    for a in (BC0 + 0.4, XG - 1.95, XG + 1.95, BC1 - 0.4):
        Wf.rect(a - 0.38, a + 0.38, gz - 0.3, EAVE - 0.6, -0.1, 0.16, WH)
    door(Wf, XG, zs, 2.2, 4.1, "arch")
    window(Wf, XG, 6.0, 1.5, 3.0)
    for a in (XG - 3.5, XG + 3.5):
        window(Wf, a, 3.6, 1.0, 2.4)
        Wf.slab(arch_poly(a, 7.4, 0.8, 1.4), 0.0, 0.08, "trim")
    for i, (h, d) in enumerate(((0.15, 1.6), (0.3, 1.25), (0.45, 0.9))):   # three steps up to the door
        box(XG - 2.2 + i * 0.35, XG + 2.2 - i * 0.35, BY1, BY1 + d, gz - 0.5, zs - 0.45 + h, "steps")
    # gable: volutes from the bay's corners to the first tier (window, cones), second tier (niche), pediment, cross
    g1 = [(XG - 5.55, EAVE - 0.3)] + [(XG - 3.55 - 2.0 * math.cos(math.pi / 2 * k / 5), 13.6 + 2.0 * math.sin(math.pi / 2 * k / 5)) for k in range(6)] + [(XG - 3.55, 16.5)]
    g2 = [(XG - 3.55, 16.9)] + conc(XG - 3.55, 18.3, 1.2, -H, 0)[1:] + [(XG - 2.35, 19.6), (XG - 2.65, 19.6), (XG - 2.65, 19.85), (XG, 21.1)]
    mir = lambda p: [(2 * XG - a, z) for a, z in reversed(p)]
    gN = g1 + g2 + mir(g2)[1:] + mir(g1)
    Wf.slab(gN, -1.0, 0.0, WH)
    for z, h in ((16.5, 0.45), (19.6, 0.3)):
        w = 3.55 if z < 17 else 2.35
        Wf.rect(XG - w - 0.3, XG + w + 0.3, z, z + h, -1.0, 0.25, "trim", back=True)
    Wf.slab([(XG - 2.6, 19.85), (XG + 2.6, 19.85), (XG, 21.05)], 0.0, 0.18, "trim")
    for a in (XG - 3.1, XG + 3.1):
        Wf.rect(a - 0.3, a + 0.3, EAVE, 16.5, -0.1, 0.12, WH)
    for a in (XG - 1.9, XG + 1.9):
        Wf.rect(a - 0.25, a + 0.25, 16.95, 19.6, -0.1, 0.12, WH)
    window(Wf, XG, 12.6, 1.1, 2.9)
    Wf.slab(arch_poly(XG, 17.4, 0.8, 1.6), 0.0, 0.06, "dark")
    for a, z, s_ in ((XG - 5.25, 13.45, 1.0), (XG + 5.25, 13.45, 1.0), (XG - 3.5, 16.95, 0.75), (XG + 3.5, 16.95, 0.75)):
        lathe(a, BY1 - 0.2, [(0.32 * s_, z), (0.29 * s_, z + 0.25), (0.0, z + 1.5 * s_)], 8, "cone")
    box(XG - 0.35, XG + 0.35, BY1 - 0.65, BY1 - 0.05, 21.0, 21.6, "trim")
    cross(XG, BY1 - 0.35, 21.6, 2.4, 1.1, "x")

    # ---- twin towers: walls to the cornice, a short storey with an arched opening on each free face, flared red pyramid ----
    for k, (x0, x1) in enumerate((TWW, TEW)):
        xm = (x0 + x1) / 2; ym = (NN + TY1) / 2; out = -1 if k == 0 else 1; xo = x0 if out < 0 else x1
        box(x0, x1, NN, TY1, ZB, 14.0, WH, caps=False); plinth(x0, x1, NN + 4, TY1)
        cornice(x0, x1, NN, TY1, EAVE)
        cornice(x0, x1, NN, TY1, 14.0, 0.35, 0.3)
        for a in (x0 + 0.4, x1 - 0.4):                         # front pilasters
            Wall("y", TY1, 1).rect(a - 0.4, a + 0.4, G(a, TY1) - 0.3, EAVE - 0.6, -0.1, 0.16, WH)
            Wall("y", TY1, 1).rect(a - 0.35, a + 0.35, EAVE, 13.6, -0.1, 0.1, WH)
        for y in (NN + 0.4, TY1 - 0.4):
            Wall("x", xo, out).rect(y - 0.4, y + 0.4, G(xo, y) - 0.3, EAVE - 0.6, -0.1, 0.16, WH)
        window(Wall("y", TY1, 1), xm, 4.6, 1.5, 3.8)
        window(Wall("x", xo, out), ym, 4.6, 1.5, 3.8)
        for W_, a in ((Wall("y", TY1, 1), xm), (Wall("x", xo, out), ym), (Wall("y", NN, -1), xm)):
            W_.slab(arch_poly(a, 11.95, 1.0, 1.6), -0.05, 0.03, "trim")
            W_.slab(arch_poly(a, 12.05, 0.8, 1.45), 0.0, 0.045, "dark")
        hx, hy = (x1 - x0) / 2, (TY1 - NN) / 2
        roofrect(x0 - 0.5, x1 + 0.5, NN - 0.5, TY1 + 0.5, 13.95, 0.65, 0.65, 14.75, "roof")
        roofrect(x0 + 0.15, x1 - 0.15, NN + 0.15, TY1 - 0.15, 14.75, hx - 0.15, hy - 0.15, 21.4, "roof")
        lathe(xm, ym, [(0.0, 21.25), (0.28, 21.45), (0.3, 21.62), (0.0, 21.85)], 8, "gold")
        cross(xm, ym, 21.8, 1.6, 0.85, "x")
        pipe(xo + out * 0.2, NN + 0.2 if k == 0 else NN + 0.3, EAVE - 0.4)
    # door in the north-east tower's east face (Mapillary 1227518735934009)
    door(Wall("x", TEW[1], 1), (NN + TY1) / 2, G(TEW[1], (NN + TY1) / 2) + 0.1, 1.3, 2.6, "arch")
    print("church parts done")
    return 60


# =====================================================================================================================
def build_cerkve():
    # white plaster, light-grey plinth, grey galvanised sheet roofs, silver domes (Commons 2011 and 2013 photos, Mapillary)
    mat("white", (0.97, 0.97, 0.95), "painted_plaster_wall", 2.5, 0.2)
    mat("trim", (0.87, 0.87, 0.85))
    mat("frame", (0.9, 0.9, 0.88))
    mat("plinth", (0.68, 0.68, 0.67), "concrete_wall_006", 2.0, 0.5)
    mat("roof", (0.58, 0.62, 0.64), "box_profile_metal_sheet", 1.2, 0.35)
    mat("dome", (0.7, 0.72, 0.74))
    mat("glass", (0.15, 0.17, 0.2))
    mat("dark", (0.1, 0.1, 0.11))
    mat("louvre", (0.6, 0.62, 0.63))
    mat("door", (0.8, 0.77, 0.66), "brown_planks_05", 1.2, 0.25, rot=math.pi / 2)
    mat("iron", (0.3, 0.31, 0.33))
    mat("pipe", (0.62, 0.63, 0.64))
    mat("steps", (0.62, 0.61, 0.59), "concrete_wall_006", 2.0, 0.6)
    WH = "white"
    # ---- plan (footprint c219 in the model frame) ----
    M0, M1, MY0, MY1 = -6.35, 6.7, -11.6, 1.4     # main cube (nave), 13 x 13
    MX = (M0 + M1) / 2; MYC = (MY0 + MY1) / 2
    PY0, PY1, PD = -7.3, -2.95, 1.35              # side porches on both long faces
    R0, R1, RY1 = -5.1, 5.43, 9.2                 # refectory between the nave and the tower
    T0, T1, TY1 = -3.06, 2.96, 15.3               # bell tower, front face north-west at TY1
    TX = (T0 + T1) / 2
    EY0 = -13.2                                   # lower altar part, then the small polygonal apse to -15.1
    ZM, ZR, ZE = 11.0, 6.8, 6.3

    # ---- nave cube: walls, cornice, low hip roof, octagonal drum with arched windows, onion dome ----
    box(M0, M1, MY0, MY1, ZB, ZM, WH, caps=False); plinth(M0, M1, MY0, MY1, h=0.55)
    cornice(M0, M1, MY0, MY1, ZM, 0.45, 0.35)
    roofrect(M0 - 0.55, M1 + 0.55, MY0 - 0.55, MY1 + 0.55, ZM - 0.15, 4.6, 4.6, 13.0, "roof")
    lathe(MX, MYC, [(1.95, 12.3), (1.95, 12.75), (1.75, 12.75), (1.75, 14.4), (2.0, 14.4), (2.0, 14.7), (1.7, 14.7)], 8, WH, rot=math.pi / 8)
    for i in range(8):
        a = math.pi / 8 + 2 * math.pi * i / 8 + math.pi / 8; r = 1.75 * math.cos(math.pi / 8)
        c, s = math.cos(a), math.sin(a)
        P = lambda u, z, d, c=c, s=s: (MX + c * (r + d) - s * u, MYC + s * (r + d) + c * u, z)
        prism(arch_poly(0, 13.0, 0.55, 1.05), lambda u, z, d, P=P: P(u, z, d), -0.02, 0.06, "dark")
    lathe(MX, MYC, [(1.7, 14.7), (1.95, 15.0), (2.1, 15.45), (2.0, 15.95), (1.6, 16.5), (0.95, 17.0), (0.35, 17.35), (0.22, 17.55), (0.0, 17.62)], 12, "dome")
    lathe(MX, MYC, [(0.0, 17.5), (0.2, 17.62), (0.0, 17.82)], 8, "dome")
    orth_cross(MX, MYC, 17.75, 1.6, "x")
    for s in (-1, 1):
        xw = M0 if s < 0 else M1; Wm = Wall("x", xw, s)
        for y in (MY0 + 0.35, MY1 - 0.35, PY0 - 0.5, PY1 + 0.5):
            Wm.rect(y - 0.35, y + 0.35, G(xw, y) - 0.3, ZM - 0.65, -0.1, 0.14, WH)
        for y in (MYC - 3.15, MYC, MYC + 3.15):
            window(Wm, y, 6.3, 1.05, 2.0, "seg")
        for y in (MY0 + 1.9, MY1 - 1.9):
            window(Wm, y, G(xw, y) + 1.9, 1.0, 2.1, "seg")
        # side porch: projecting bay with a kokoshnik (round-arched gable) and a door
        xo = xw + s * PD; ym = (PY0 + PY1) / 2; hw = (PY1 - PY0) / 2
        box(min(xw, xo), max(xw, xo), PY0, PY1, ZB, 4.6, WH, caps=False); plinth(min(xw, xo), max(xw, xo), PY0, PY1)
        kok = [(PY0 - 0.1, 4.6), (PY1 + 0.1, 4.6)] + [(ym + (hw + 0.1) * math.cos(math.pi * k / 8), 4.6 + (hw + 0.1) * 0.75 * math.sin(math.pi * k / 8) + 0.5 * math.sin(math.pi * k / 8) ** 6) for k in range(9)][1:-1]
        prism(kok, lambda a, z, d: (d, a, z), xw, xo + s * 0.12, WH)
        prism([(a, z + 0.05) for a, z in kok], lambda a, z, d: (d, a, z), xw, xo + s * 0.18, "roof")
        door(Wall("x", xo, s), ym, G(xo, ym) + 0.2, 1.6, 2.9, "arch", "door")
        Wall("x", xo, s).slab(arch_poly(ym, G(xo, ym) + 0.2, 2.6, 3.6, grow=0.1), -0.05, 0.05, "trim")
        pipe(xw + s * 0.15, MY0 + 0.15, ZM - 0.4); pipe(xw + s * 0.15, MY1 - 0.15, ZM - 0.4)

    # ---- altar part and apse (south-east) ----
    box(M0 + 0.3, M1 - 0.3, EY0, MY0 + 0.3, ZB, ZE, WH, caps=False); plinth(M0 + 0.3, M1 - 0.3, EY0, MY0)
    cornice(M0 + 0.3, M1 - 0.3, EY0, MY0, ZE, 0.3, 0.25)
    roofrect(M0, M1, EY0 - 0.4, MY0 + 0.3, ZE - 0.1, 0.0, 2.0, 7.9, "roof")
    ap = [(-3.0, EY0 + 0.2), (3.4, EY0 + 0.2), (3.4, -13.3), (1.9, -15.1), (-1.5, -15.1), (-3.0, -13.3)]
    prism(ap, lambda a, b, z: (a, b, z), ZB, ZE - 0.4, WH)
    prism([(a * 1.08, (b - EY0) * 1.08 + EY0) for a, b in ap], lambda a, b, z: (a, b, z), ZE - 0.4, ZE - 0.1, "trim")
    roofrect(-3.3, 3.7, -15.4, EY0, ZE - 0.1, 3.5, 1.1, 7.0, "roof")
    window(Wall("y", -15.1, -1), 0.2, G(0.2, -15.1) + 2.0, 0.9, 2.0, "seg")
    for s in (-1, 1):
        window(Wall("x", M0 + 0.3 if s < 0 else M1 - 0.3, s), (EY0 + MY0) / 2, G(0, EY0) + 2.0, 0.9, 2.0, "seg")

    # ---- refectory between the nave and the tower: lower walls, hip roof, three windows each side ----
    box(R0, R1, MY1 - 0.3, RY1 + 0.3, ZB, ZR, WH, caps=False); plinth(R0, R1, MY1, RY1)
    cornice(R0, R1, MY1, RY1, ZR, 0.3, 0.25)
    roofrect(R0 - 0.45, R1 + 0.45, MY1 - 0.3, RY1 + 0.3, ZR - 0.1, (R1 - R0) / 2 + 0.45, 0.0, 8.9, "roof")
    for s in (-1, 1):
        xw = R0 if s < 0 else R1; Wr = Wall("x", xw, s)
        for y in (MY1 + 1.5, (MY1 + RY1) / 2, RY1 - 1.5):
            window(Wr, y, G(xw, y) + 1.8, 0.95, 2.0, "seg")
        Wr.rect(MY1 + 0.3, RY1 - 0.1, G(xw, MY1) - 0.3, G(xw, MY1) + 0.6, -0.05, 0.1, "plinth")

    # ---- bell tower: square lower storey with the portal, narrower second storey, octagonal belfry with kokoshniks, tent spire ----
    box(T0, T1, RY1 - 0.3, TY1, ZB, 7.4, WH, caps=False); plinth(T0, T1, RY1, TY1)
    cornice(T0, T1, RY1, TY1, 7.4, 0.4, 0.3)
    for a in (T0 + 0.35, T1 - 0.35):
        Wall("y", TY1, 1).rect(a - 0.35, a + 0.35, G(a, TY1) - 0.3, 6.8, -0.1, 0.14, WH)
    for s in (-1, 1):
        window(Wall("x", T0 if s < 0 else T1, s), (RY1 + TY1) / 2 + 0.4, 2.6, 0.9, 2.1, "seg")
    # portal: projecting arched surround with a kokoshnik top, light double door, steps
    gp = G(TX, TY1 + 1)
    Wp = Wall("y", TY1, 1)
    Wp.slab(arch_poly(TX, gp - 0.3, 3.4, 5.6), -0.1, 0.7, WH)
    zk = gp + 4.45
    band = [(TX + 1.95 * math.cos(math.pi * k / 8), zk + 1.95 * math.sin(math.pi * k / 8)) for k in range(9)]
    band += [(TX + 1.65 * math.cos(math.pi * k / 8), zk + 1.65 * math.sin(math.pi * k / 8)) for k in range(8, -1, -1)]
    Wp.slab(band, 0.6, 0.8, "trim")
    door(Wall("y", TY1 + 0.7, 1), TX, gp + 0.35, 1.9, 3.6, "arch", "door")
    for i in range(2):
        box(TX - 1.7 + i * 0.25, TX + 1.7 - i * 0.25, TY1 + 0.7, TY1 + 1.5 - i * 0.4, gp - 0.5, gp + 0.2 + i * 0.15 - 0.15, "steps")
    # second storey
    b0, b1, by0, by1 = T0 + 0.4, T1 - 0.4, RY1 + 0.1, TY1 - 0.4
    box(b0, b1, by0, by1, 7.0, 10.0, WH)
    cornice(b0, b1, by0, by1, 10.0, 0.35, 0.3)
    for W_, a in ((Wall("y", by1, 1), TX), (Wall("x", b0, -1), (by0 + by1) / 2), (Wall("x", b1, 1), (by0 + by1) / 2), (Wall("y", by0, -1), TX)):
        window(W_, a, 8.0, 0.55, 1.15, "rect", bars=False)
        W_.rect(a - 1.1, a + 1.1, 7.65, 9.55, -0.05, 0.04, "trim")
    # belfry: octagon, louvred arched openings on four faces, kokoshnik crowns on every face
    cy = (by0 + by1) / 2; R = 2.3
    lathe(TX, cy, [(R, 9.9), (R, 12.8), (R + 0.25, 12.8), (R + 0.25, 13.05), (R - 0.1, 13.05)], 8, WH, rot=math.pi / 8)
    ap_ = R * math.cos(math.pi / 8)
    for i in range(8):
        a = math.pi / 2 + 2 * math.pi * i / 8; c, s = math.cos(a), math.sin(a); fw = 2 * R * math.sin(math.pi / 8)
        P = lambda u, z, d, c=c, s=s: (TX + c * (ap_ + d) - s * u, cy + s * (ap_ + d) + c * u, z)
        kok = [(fw / 2 * math.cos(math.pi * k / 8), 13.0 + 0.55 * math.sin(math.pi * k / 8) + 0.3 * math.sin(math.pi * k / 8) ** 8) for k in range(9)]
        prism(kok, lambda u, z, d, P=P: P(u, z, d), -0.4, 0.12, WH)
        prism(kok, lambda u, z, d, P=P: P(u, z * 1.0 + 0.04, d), -0.4, 0.06, "roof")
        if i % 2 == 0:
            prism(arch_poly(0, 10.5, 1.15, 2.1), lambda u, z, d, P=P: P(u, z, d), -0.04, 0.05, "trim")
            prism(arch_poly(0, 10.6, 0.95, 1.95), lambda u, z, d, P=P: P(u, z, d), 0.0, 0.08, "louvre")
            for k in range(6):
                zz = 10.75 + k * 0.24
                prism([(-0.47, zz), (0.47, zz), (0.47, zz + 0.05), (-0.47, zz + 0.05)], lambda u, z, d, P=P: P(u, z, d), 0.08, 0.12, "dark")
    # tent spire, neck, small onion, cross
    lathe(TX, cy, [(R + 0.05, 13.0), (1.75, 13.6), (0.3, 17.6), (0.25, 17.6)], 8, "roof", rot=math.pi / 8)
    lathe(TX, cy, [(0.25, 17.55), (0.28, 18.0), (0.42, 18.05), (0.42, 18.2), (0.32, 18.25), (0.6, 18.5), (0.72, 18.85), (0.6, 19.25), (0.27, 19.55), (0.0, 19.75)], 10, "dome")
    orth_cross(TX, cy, 19.65, 1.5, "x")
    pipe(T0 - 0.15, TY1 + 0.15, 7.0); pipe(T1 + 0.15, TY1 + 0.15, 7.0)
    print("cerkve parts done")
    return 45


# =====================================================================================================================
S = build_church() if WHICH == "church" else build_cerkve()
objs = [make("h_" + m, A, m, coll, closed=False) for m, A in ACC.items()]
objs += [make(n, A, m, coll, closed=False) for n, (A, m) in OBJ_ACC.items()]
DENSE = {"h_roof": 0.5, "h_white": 0.8, "h_plinth": 0.5, "h_trim": 0.8, "h_frame": 1.5, "h_glass": 1.2, "h_iron": 2, "h_gold": 2, "h_cone": 1,
         "h_pipe": 1.5, "h_door": 1.5, "h_dark": 1, "h_dome": 0.8, "h_louvre": 1.5, "h_steps": 0.8}
# blendkit's bake_export with a smaller atlas and stronger WebP compression (the step has a 400 KB page budget for both models)
import inspect, blendkit
src = inspect.getsource(blendkit.bake_export).replace("o.scale(1024, 1024)", "o.scale(OUTRES, OUTRES)").replace("export_image_quality=88", "export_image_quality=QUAL")
exec(src, blendkit.__dict__)
blendkit.OUTRES, blendkit.QUAL = (1024, 56) if WHICH == "church" else (640, 56)
blendkit.bake_export(objs, OUT, WHICH + "_raw.glb", DENSE, [(x, y, G(x, y) - 0.03) for x, y in ((-S, -S), (S, -S), (S, S), (-S, S))],
            GLOW, ao_dist=3.0, tag=WHICH, margin=0.007)
print(WHICH, "done", OUT)
