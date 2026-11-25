# Vyšnių g. 5A (OSM way 173203569, game building c1583) modelled from the owner's two street photos (described in
# research/reports/house5a.md; the photos themselves are Street View and are not used or kept anywhere).
# usage: blender -b --python build_house.py -- OUT_DIR [px=2048]
# Writes OUT_DIR/house5a_raw.glb (one baked 1024 px atlas, Lambert-ready) and OUT_DIR/atlas.png; make.sh packs it with gltfpack.
#
# Frame (metres): X runs right along the street gable as seen from Vyšnių g., from the footprint's front-left corner; Y runs back
# from the street gable; Z is up from the building's mid-slope ground (the game's spec.y0). The game places the scene with that frame.
# Nodes: house (static), drive (flagstones, draped onto the ground by the game), f_post / f_bay / f_gate (fence parts the game repeats
# along the street), g_* (things the game stands on the ground at their origin: hedge, junipers, garage doors).
import bpy, bmesh, math, os, sys
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:]
OUT = os.path.abspath(args[0])
RES = next((int(a[3:]) for a in args if a.startswith("px=")), 2048)
os.makedirs(OUT, exist_ok=True)
HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.normpath(os.path.join(HERE, "..", "..", "textures", "raw"))

# ---------------- dimensions ----------------
FW, FD = 12.24, 12.31            # OSM footprint, along the street gable and back from it
X0, X1 = 2.6, FW                 # main body walls; the lean-to and porch fill X 0..2.6
Y0, Y1 = 0.0, FD
ZF = -0.9                        # walls start below the lowest corner (the ground falls 0.5 m across the gable)
ZP = 0.25                        # floor / plinth top
ZE = 2.95                        # wall plate: eave line of the long sides
PITCH = math.tan(math.radians(49))
XR = (X0 + X1) / 2
ZR = ZE + (XR - X0) * PITCH      # ridge, 8.49 above the mid-slope ground
OH = 0.4                         # right eave overhang
GO = 0.35                        # gable overhang front and back
LEAN = math.tan(math.radians(15))
ZL = lambda x: ZE - (X0 - x) * LEAN   # underside of the lean-to roof at x
YP = 6.2                          # open porch Y 0..YP, store room behind it
# ground in the frame (fitted to the game's GY around the house): +0.10 at the front-left corner, falling to the right
GZ = lambda x, y: 0.10 - 0.0425 * x + 0.025 * y


# ---------------- mesh accumulators ----------------
class Acc:
    def __init__(s):
        s.v, s.f, s.m, s.cur = [], [], [], None

    def face(s, pts):
        i = len(s.v); s.v += [tuple(p) for p in pts]; s.f.append(tuple(range(i, i + len(pts)))); s.m.append(s.cur)


class Frame:
    """P(u, d, z) = o + u*U + d*D + z*Zv: U along the surface, D out of it, Zv up it"""
    def __init__(s, o, U, D, Zv=(0, 0, 1)):
        s.o, s.U, s.D, s.Z = Vector(o), Vector(U).normalized(), Vector(D).normalized(), Vector(Zv).normalized()

    def P(s, u, d, z):
        return s.o + s.U * u + s.D * d + s.Z * z


WORLD = Frame((0, 0, 0), (1, 0, 0), (0, 1, 0))
ACC = {}
OBJ_ACC = {}   # separate objects (booleans, nodes): name -> (Acc, material)


def acc(mat, obj=None):
    if obj:
        if obj not in OBJ_ACC: OBJ_ACC[obj] = (Acc(), mat)
        A = OBJ_ACC[obj][0]
    else:
        if mat not in ACC: ACC[mat] = Acc()
        A = ACC[mat]
    A.cur = mat
    return A


def box(F, u0, u1, d0, d1, z0, z1, mat, obj=None):
    A = acc(mat, obj); c = [F.P(u, d, z) for z in (z0, z1) for d in (d0, d1) for u in (u0, u1)]
    for q in ((0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)):
        A.face([c[i] for i in q])


def prism(F, poly, d0, d1, mat, obj=None):
    """polygon in (u, z) extruded from d0 to d1"""
    A = acc(mat, obj); n = len(poly)
    a = [F.P(u, d0, z) for u, z in poly]; b = [F.P(u, d1, z) for u, z in poly]
    A.face(a[::-1]); A.face(b)
    for i in range(n):
        j = (i + 1) % n; A.face((a[i], a[j], b[j], b[i]))


def ring(F, outer, inner, d0, d1, mat, obj=None):
    """frame: the band between two same-count polygons in (u, z), d0..d1 deep"""
    A = acc(mat, obj); n = len(outer)
    P = lambda q, d: F.P(q[0], d, q[1])
    for i in range(n):
        j = (i + 1) % n
        A.face((P(outer[i], d1), P(outer[j], d1), P(inner[j], d1), P(inner[i], d1)))
        A.face((P(inner[i], d0), P(inner[j], d0), P(outer[j], d0), P(outer[i], d0)))
        A.face((P(outer[j], d0), P(outer[j], d1), P(outer[i], d1), P(outer[i], d0)))
        A.face((P(inner[i], d0), P(inner[i], d1), P(inner[j], d1), P(inner[j], d0)))


def beam(a, b, w, t, mat, up=(0, 0, 1), obj=None):
    """a w x t bar from point a to point b"""
    a, b = Vector(a), Vector(b); L = (b - a).length; U = (b - a) / L
    D = U.cross(Vector(up)).normalized(); Z = D.cross(U).normalized()
    box(Frame(a, U, D, Z), 0, L, -t / 2, t / 2, -w / 2, w / 2, mat, obj)


def rect(u0, z0, u1, z1):
    return [(u0, z0), (u1, z0), (u1, z1), (u0, z1)]


CUT = {}   # target object -> list of cutter boxes (Frame, u0, u1, d0, d1, z0, z1)


def window(F, targets, c, zs, w, h, glass="glass", box_=False, bars="cross", rv=0.13, fw=0.065, sill=True):
    for t in targets: CUT.setdefault(t, []).append((F, c - w / 2, c + w / 2, -rv, 0.3, zs, zs + h))
    o = rect(c - w / 2, zs, c + w / 2, zs + h); i = rect(c - w / 2 + fw, zs + fw, c + w / 2 - fw, zs + h - fw)
    ring(F, o, i, -rv, -rv + 0.07, "frame")
    box(F, c - w / 2 + fw, c + w / 2 - fw, -rv + 0.02, -rv + 0.035, zs + fw, zs + h - fw, glass)
    m = fw * 0.7
    if bars in ("cross", "t", "v"):
        box(F, c - m / 2, c + m / 2, -rv + 0.01, -rv + 0.065, zs + fw, zs + (h - fw if bars != "t" else h * 0.68), "frame")
    if bars in ("cross", "t", "h"):
        zt = zs + h * 0.68
        box(F, c - w / 2 + fw, c + w / 2 - fw, -rv + 0.01, -rv + 0.065, zt - m / 2, zt + m / 2, "frame")
    if sill:
        box(F, c - w / 2 - 0.05, c + w / 2 + 0.05, -rv, 0.06, zs - 0.045, zs, "sill")
    if box_:
        box(F, c - w / 2 + 0.03, c + w / 2 - 0.03, 0.07, 0.25, zs, zs + 0.15, "pot")
        box(F, c - w / 2 + 0.06, c + w / 2 - 0.06, 0.09, 0.23, zs + 0.15, zs + 0.34, "flowers")


# ---------------- the house ----------------
FRONT = Frame((0, Y0, 0), (1, 0, 0), (0, -1, 0))            # street gable, d out to the street
BACK = Frame((FW, Y1, 0), (-1, 0, 0), (0, 1, 0))
RIGHT = Frame((X1, 0, 0), (0, 1, 0), (1, 0, 0))
PORCHW = Frame((X0, YP, 0), (0, -1, 0), (-1, 0, 0))         # body wall inside the porch, u from the store room toward the street
gable = [(X0, ZF), (X1, ZF), (X1, ZE), (XR, ZR), (X0, ZE)]

# body: one solid prism (walls + gable), plaster; windows are cut into it so they sit in real reveals
prism(Frame((0, 0, 0), (1, 0, 0), (0, 1, 0)), gable, Y0, Y1, "plaster", obj="body")
# gable cladding: burgundy horizontal boards from the top of the ground floor to the apex, front and back
tri = [(X0 + 0.02, ZE), (X1 - 0.02, ZE), (XR, ZR - 0.03)]
prism(FRONT, tri, 0, 0.035, "boards", obj="boards_f")
prism(BACK, [(FW - u, z) for u, z in tri][::-1], 0, 0.035, "boards", obj="boards_b")
box(FRONT, X0, X1, 0, 0.05, ZE - 0.06, ZE + 0.02, "boards")      # drip board where cladding meets plaster
box(BACK, 0, FW - X0, 0, 0.05, ZE - 0.06, ZE + 0.02, "boards")

# bay: 3 m wide, 1 m deep, left of centre, its flat top is the balcony floor
BX0, BX1, BD = 4.25, 7.25, 1.0
box(WORLD, BX0, BX1, -BD, 0.02, ZF, ZE, "plaster", obj="bay")
box(WORLD, BX0 - 0.05, BX1 + 0.05, -BD - 0.05, 0.02, ZE - 0.12, ZE, "plaster")   # balcony slab edge
BAYF = Frame((0, -BD, 0), (1, 0, 0), (0, -1, 0))
window(BAYF, ["bay"], (BX0 + BX1) / 2, ZP + 0.85, 1.4, 1.3, glass="glow", box_=True)
# left of the bay: one small window, the number painted top left
window(FRONT, ["body"], 3.42, ZP + 1.05, 0.62, 0.95, glass="glass", box_=True, bars="v")
# right of the bay: blank wall with three small flower shelves
for x in (8.55, 9.85, 11.15):
    box(FRONT, x - 0.22, x + 0.22, 0, 0.2, 1.5, 1.54, "boards")
    box(FRONT, x - 0.02, x + 0.02, 0, 0.17, 1.3, 1.5, "boards")
    box(FRONT, x - 0.12, x + 0.12, 0.04, 0.18, 1.54, 1.68, "pot")
    box(FRONT, x - 0.15, x + 0.15, 0.02, 0.2, 1.68, 1.86, "flowers")
# upper floor: three tall narrow windows with lace curtains over the bay, a triangular window near the apex
XC = (BX0 + BX1) / 2
# tall and narrow, from just above the balcony floor well up the boards; the railing covers their lower part
for k, dx in enumerate((-0.74, 0, 0.74)):
    window(FRONT, ["body", "boards_f"], XC + dx, ZE + 0.08, 0.62, 2.12, glass="lace_glow" if k == 1 else "lace", bars="h", rv=0.16, fw=0.06)
# triangular attic window, one vertical bar
tz0, tz1, th = 6.75, 7.6, 0.55
CUT.setdefault("body", []).append(("tri", XR, tz0, tz1, th))
CUT.setdefault("boards_f", []).append(("tri", XR, tz0, tz1, th))
to = [(XR - th, tz0), (XR + th, tz0), (XR, tz1)]
ti = [(XR - th + 0.15, tz0 + 0.06), (XR + th - 0.15, tz0 + 0.06), (XR, tz1 - 0.1)]
ring(FRONT, to, ti, -0.12, -0.05, "frame")
prism(FRONT, ti, -0.11, -0.1, "lace")
box(FRONT, XR - 0.025, XR + 0.025, -0.12, -0.06, tz0, tz1 - 0.08, "frame")
box(FRONT, XR - th - 0.05, XR + th + 0.05, -0.12, 0.05, tz0 - 0.04, tz0, "sill")
# right side wall: two pairs of windows, grey sills
for yc in (3.0, 8.7):
    for dy in (-0.55, 0.55):
        window(RIGHT, ["body"], yc + dy, ZP + 0.85, 0.85, 1.3, glass="glow" if yc > 5 and dy > 0 else "glass", bars="t")
# back wall and back gable (not in the photos: one ground-floor window and one small gable window, typical)
window(BACK, ["body"], FW - 9.6, ZP + 0.85, 1.2, 1.3, bars="cross")
window(BACK, ["body", "boards_b"], FW - XR, ZE + 0.6, 0.6, 0.9, glass="lace", bars="v")
# number 5A, painted near the top left of the street gable
bpy.ops.object.text_add(location=(2.8, -0.004, 2.43), rotation=(math.pi / 2, 0, 0))
txt = bpy.context.object; txt.data.body = "5A"; txt.data.size = 0.3; txt.data.extrude = 0.002
bpy.ops.object.convert(target="MESH"); txt.name = "num"; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# roof: two asbestos-cement wave sheet slabs, ridge cap; the left slope runs down onto the lean-to
SIDE = Frame((0, 0, 0), (1, 0, 0), (0, 1, 0))
T = 0.12
zr = ZE - OH * PITCH
prism(SIDE, [(XR, ZR), (X1 + OH, zr), (X1 + OH, zr + T), (XR, ZR + T)], -GO, Y1 + GO, "roof")
prism(SIDE, [(X0, ZE), (XR, ZR), (XR, ZR + T), (X0, ZE + T)], -GO, Y1 + GO, "roof")
prism(SIDE, [(XR - 0.28, ZR + T - 0.28 * PITCH + 0.03), (XR + 0.28, ZR + T - 0.28 * PITCH + 0.03), (XR, ZR + T + 0.1)], -GO - 0.02, Y1 + GO + 0.02, "ridge")
# lean-to roof, shallower, same sheet
prism(SIDE, [(-0.32, ZL(-0.32)), (X0, ZE), (X0, ZE + 0.08), (-0.32, ZL(-0.32) + 0.08)], -GO, Y1 + GO, "roof")
# barge boards along the gable edges (red-brown), front and back, main roof and lean-to
for y in (-GO - 0.03, Y1 + GO + 0.03):
    s = -1 if y < 0 else 1
    for a, b in (((XR, ZR + T + 0.02), (X1 + OH, zr + T + 0.02)), ((X0, ZE + T + 0.02), (XR, ZR + T + 0.02)),
                 ((-0.32, ZL(-0.32) + 0.1), (X0, ZE + 0.1))):
        beam((a[0], y, a[1] - 0.08), (b[0], y, b[1] - 0.08), 0.24, 0.035, "barge", up=(0, 0, 1))
# fascia + gutter + downpipe on the right eave, gutter on the lean-to
beam((X1 + OH + 0.02, -GO, zr + 0.02), (X1 + OH + 0.02, Y1 + GO, zr + 0.02), 0.18, 0.03, "barge")
for xg, zg in ((X1 + OH + 0.1, zr - 0.06), (-0.42, ZL(-0.32) - 0.06)):
    box(WORLD, xg - 0.07, xg + 0.07, -GO, Y1 + GO, zg - 0.05, zg + 0.05, "metal")
dp = (X1 + 0.12, 0.14)
box(WORLD, X1 + 0.1, X1 + OH + 0.12, dp[1] - 0.045, dp[1] + 0.045, zr - 0.16, zr - 0.06, "metal")
box(WORLD, dp[0] - 0.045, dp[0] + 0.045, dp[1] - 0.045, dp[1] + 0.045, GZ(dp[0], dp[1]) + 0.12, zr - 0.06, "metal")
box(WORLD, dp[0] - 0.045, dp[0] + 0.1, dp[1] - 0.045, dp[1] + 0.045, GZ(dp[0], dp[1]) + 0.05, GZ(dp[0], dp[1]) + 0.14, "metal")
# chimney: tall, rectangular, dark charcoal vertical profiled metal, a third of the way back, beside the ridge
CX0, CX1, CY0, CY1 = XR + 0.25, XR + 0.82, 3.9, 4.75
ztop = ZR - (CX1 - XR) * PITCH + 2.5
box(WORLD, CX0, CX1, CY0, CY1, ZR - 2.5, ztop, "chimney")
box(WORLD, CX0 - 0.07, CX1 + 0.07, CY0 - 0.07, CY1 + 0.07, ztop, ztop + 0.05, "metal")
box(WORLD, CX0 + 0.05, CX1 - 0.05, CY0 + 0.05, CY1 - 0.05, ztop + 0.05, ztop + 0.08, "soot")
# wooden roof ladder on the right slope, eave to chimney
up = Vector((1, 0, -PITCH)).normalized()           # down the slope
nrm = Vector((PITCH, 0, 1)).normalized()
top = Vector((CX1 + 0.05, (CY0 + CY1) / 2, ZR - (CX1 + 0.05 - XR) * PITCH + T)) + nrm * 0.06
L = (X1 + OH - 0.1 - top.x) / up.x
for dy in (-0.24, 0.24):
    a = top + Vector((0, dy, 0)); beam(a, a + up * L, 0.05, 0.06, "ladder", up=nrm)
for k in range(1, int(L / 0.38)):
    c = top + up * (k * 0.38) + nrm * 0.035
    beam(c + Vector((0, -0.27, 0)), c + Vector((0, 0.27, 0)), 0.035, 0.035, "ladder", up=nrm)
# TV aerial on the ridge, back part
ay = 9.4; az = ZR + T + 0.08
box(WORLD, XR - 0.02, XR + 0.02, ay - 0.02, ay + 0.02, az - 0.2, az + 1.7, "aerial")
for zz, ln in ((az + 1.2, 1.3), (az + 1.6, 0.9)):
    box(WORLD, XR - ln / 2, XR + ln / 2, ay - 0.012, ay + 0.012, zz - 0.012, zz + 0.012, "aerial")
    for k in range(5):
        x = XR - ln / 2 + 0.08 + k * (ln - 0.16) / 4
        box(WORLD, x - 0.008, x + 0.008, ay - 0.28, ay + 0.28, zz - 0.008, zz + 0.008, "aerial")

# lean-to: open porch at the front (burgundy posts, pointed wooden arches), a store room behind
prism(Frame((0, 0, 0), (1, 0, 0), (0, 1, 0)), [(0, ZF), (X0, ZF), (X0, ZE), (0, ZL(0))], YP, Y1, "plaster", obj="leanrear")
LR_S = Frame((0, Y1, 0), (0, -1, 0), (-1, 0, 0))   # store room's outer wall, u from the back toward the street
window(LR_S, ["leanrear"], Y1 - 9.3, ZP + 0.95, 0.6, 0.7, bars="v", rv=0.1)
LR_F = Frame((0, YP, 0), (1, 0, 0), (0, -1, 0))   # store room's face inside the porch
CUT.setdefault("leanrear", []).append((LR_F, 0.55, 1.45, -0.1, 0.3, 0.18, 2.0))
box(LR_F, 0.55, 1.45, -0.1, -0.05, 0.18, 2.0, "door")
box(WORLD, -0.05, X0, -0.25, YP, -0.6, 0.18, "concrete")                  # porch floor
# entrance door from the porch into the house, with a step
CUT.setdefault("body", []).append((PORCHW, 2.6, 3.55, -0.12, 0.3, ZP, ZP + 2.05))
box(PORCHW, 2.6, 3.55, -0.12, -0.07, ZP, ZP + 2.05, "door")
ring(PORCHW, rect(2.53, ZP, 3.62, ZP + 2.12), rect(2.6, ZP, 3.55, ZP + 2.05), -0.12, 0.03, "frame")
box(PORCHW, 2.95, 3.0, -0.07, -0.0, ZP + 1.0, ZP + 1.05, "metal")
# posts along the outer edge and the beam they carry
PX = 0.12
zb = ZL(PX)
for y in (0.06, 2.1, 4.15, YP - 0.06):
    box(WORLD, PX - 0.06, PX + 0.06, y - 0.06, y + 0.06, 0.18, zb, "post")
box(WORLD, PX - 0.07, PX + 0.07, 0.0, YP, zb - 0.2, zb, "post")


def arch(a, b, zs, za, ztop, n=7):
    """infill between two posts at a and b (u), a pointed arch opening springing at zs with its point at za, solid up to ztop"""
    m = (a + b) / 2; h = za - zs; f = lambda t: zs + h * (0.65 * (1 - (1 - t) ** 2) + 0.35 * t)
    left = [(a + (m - a) * t, f(t)) for t in [k / n for k in range(n + 1)]]
    right = [(b - (b - m) * t, f(t)) for t in [k / n for k in range(n)]][::-1]
    return left + right + [(b, ztop[1]), (a, ztop[0])]


SIDEP = Frame((PX, 0, 0), (0, 1, 0), (-1, 0, 0))
for a, b in ((0.12, 2.04), (2.16, 4.09), (4.21, YP - 0.12)):
    prism(SIDEP, arch(a, b, 1.55, 1.98, (zb - 0.2, zb - 0.2)), -0.03, 0.03, "post")
FRONTP = Frame((0, 0.06, 0), (1, 0, 0), (0, -1, 0))
prism(FRONTP, arch(PX + 0.06, X0, 1.5, 2.02, (ZL(PX + 0.06) - 0.02, ZE - 0.05)), -0.03, 0.03, "post")

# balcony on the bay: posts, rails, flat orange-brown balusters
BZ = ZE
rail = [((BX0 + 0.04, -0.02), (BX0 + 0.04, -BD + 0.04)), ((BX0 + 0.04, -BD + 0.04), (BX1 - 0.04, -BD + 0.04)), ((BX1 - 0.04, -BD + 0.04), (BX1 - 0.04, -0.02))]
for (xa, ya), (xb, yb) in rail:
    beam((xa, ya, BZ + 0.95), (xb, yb, BZ + 0.95), 0.06, 0.09, "rail")
    beam((xa, ya, BZ + 0.1), (xb, yb, BZ + 0.1), 0.05, 0.06, "rail")
    L = math.hypot(xb - xa, yb - ya); n = int(L / 0.135)
    for k in range(1, n):
        t = k / n; x = xa + (xb - xa) * t; y = ya + (yb - ya) * t
        U = Vector((xb - xa, yb - ya, 0)).normalized()
        box(Frame((x, y, 0), U, U.cross(Vector((0, 0, 1)))), -0.045, 0.045, -0.011, 0.011, BZ + 0.12, BZ + 0.92, "rail")
for x, y in ((BX0 + 0.04, -BD + 0.04), (BX1 - 0.04, -BD + 0.04), (BX0 + 0.04, -0.02), (BX1 - 0.04, -0.02)):
    box(WORLD, x - 0.045, x + 0.045, y - 0.045, y + 0.045, BZ, BZ + 1.02, "rail")

# ---------------- the yard ----------------
# fence bay (2.2 m between post faces, scaled by the game), post, gate leaf; local X along the fence, -Y to the street
BAYL = 2.2
box(WORLD, 0, BAYL, -0.1, 0.1, -0.35, 0.3, "fconc", obj="f_bay")
box(WORLD, 0, BAYL, -0.11, 0.11, 0.28, 0.32, "fconc", obj="f_bay")
for zr_ in (0.5, 1.0):
    box(WORLD, 0, BAYL, 0.02, 0.07, zr_, zr_ + 0.07, "picket", obj="f_bay")
n = 15
for k in range(n):
    x = (k + 0.5) * BAYL / n
    box(WORLD, x - 0.04, x + 0.04, -0.005, 0.02, 0.32, 1.2, "picket", obj="f_bay")
box(WORLD, -0.15, 0.15, -0.15, 0.15, -0.35, 1.3, "fpost", obj="f_post")
box(WORLD, -0.19, 0.19, -0.19, 0.19, 1.3, 1.37, "fpost", obj="f_post")
GL = 1.42
for zr_ in (0.3, 1.0):
    box(WORLD, 0.03, GL, 0.0, 0.05, zr_, zr_ + 0.07, "picket", obj="f_gate")
box(WORLD, 0.03, 0.1, 0.0, 0.05, 0.15, 1.2, "picket", obj="f_gate")
beam((0.1, 0.025, 0.37), (GL - 0.05, 0.025, 1.0), 0.07, 0.05, "picket", up=(0, -1, 0), obj="f_gate")
for k in range(10):
    x = 0.17 + k * (GL - 0.2) / 9
    box(WORLD, x - 0.04, x + 0.04, -0.025, 0.0, 0.15, 1.2, "picket", obj="f_gate")

# thuja hedge just inside the fence, from the gate to the house's left corner (game places it on the ground)
HX0, HX1, HY0, HY1 = -2.22, 0.05, -2.48, -1.66
GROUND_NODES = {"g_hedge": ((HX0 + HX1) / 2, (HY0 + HY1) / 2), "g_gdoor": (-2.5, 15.78),
                "g_jun1": (9.0, -1.85), "g_jun2": (11.7, -1.9), "g_jun3": (14.6, -1.85)}

# ---------------- build objects ----------------
coll = bpy.context.scene.collection


def make(name, A, mat_name):
    me = bpy.data.meshes.new(name); me.from_pydata(A.v, [], A.f); me.update()
    names = list(dict.fromkeys(m or mat_name for m in A.m))
    for n in names: me.materials.append(MATS[n])
    for p, m in zip(me.polygons, A.m): p.material_index = names.index(m or mat_name)
    ob = bpy.data.objects.new(name, me); coll.objects.link(ob)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    if name != "drive": bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    return ob


# ---------------- materials (procedural, baked to one atlas below) ----------------
MATS = {}
IMGS = {}
# every colour below is what the eye should see (sRGB, the atlas is shown as is by the game); Blender shades in linear
L = lambda c: tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c)


def img(n):
    if n not in IMGS:
        im = bpy.data.images.load(os.path.join(RAW, n, "diff.jpg"))
        px = im.pixels[:]; idx = range(0, len(px), 4 * 97)
        m = sum(L(px[i:i + 3])[0] * 0.3 + L(px[i:i + 3])[1] * 0.59 + L(px[i:i + 3])[2] * 0.11 for i in idx) / len(idx)
        IMGS[n] = (im, m)
    return IMGS[n]


def mat(name, base=None, tex=None, tile=1.0, k=1.0, rot=0.0, extra=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; Lk = nt.links.new
    bs = N["Principled BSDF"]; bs.inputs["Roughness"].default_value = 1.0
    col = None
    if tex:
        im, mean = img(tex)
        uv = N.new("ShaderNodeUVMap"); uv.uv_map = "TileUV"
        mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1 / tile, 1 / tile, 1); mp.inputs["Rotation"].default_value = (0, 0, rot)
        ti = N.new("ShaderNodeTexImage"); ti.image = im; ti.interpolation = "Cubic"
        Lk(uv.outputs[0], mp.inputs[0]); Lk(mp.outputs[0], ti.inputs[0])
        ma = N.new("ShaderNodeVectorMath"); ma.operation = "MULTIPLY_ADD"
        ma.inputs[1].default_value = (k / mean,) * 3; ma.inputs[2].default_value = (1 - k,) * 3
        bw = N.new("ShaderNodeRGBToBW"); Lk(ti.outputs[0], bw.inputs[0]); Lk(bw.outputs[0], ma.inputs[0])
        mu = N.new("ShaderNodeVectorMath"); mu.operation = "MULTIPLY"; mu.inputs[1].default_value = L(base)
        Lk(ma.outputs[0], mu.inputs[0]); col = mu.outputs[0]
    else:
        rgb = N.new("ShaderNodeRGB"); rgb.outputs[0].default_value = (*L(base), 1); col = rgb.outputs[0]
    if extra: col = extra(nt, col)
    Lk(col, bs.inputs["Base Color"])
    MATS[name] = m
    return m


def obj_xyz(nt):
    tc = nt.nodes.new("ShaderNodeTexCoord"); sx = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["Object"], sx.inputs[0]); return tc, sx


def mix(nt, fac, a, b, blend="MIX"):
    m = nt.nodes.new("ShaderNodeMix"); m.data_type = "RGBA"; m.blend_type = blend
    Lk = nt.links.new
    if isinstance(fac, float): m.inputs["Factor"].default_value = fac
    else: Lk(fac, m.inputs["Factor"])
    for s, v in (("A", a), ("B", b)):
        if isinstance(v, tuple): m.inputs[s].default_value = (*L(v), 1)
        else: Lk(v, m.inputs[s])
    return m.outputs["Result"]


def ramp(nt, src, lo, hi):
    """smoothstep-ish 0..1 of src between lo and hi"""
    mr = nt.nodes.new("ShaderNodeMapRange"); mr.interpolation_type = "SMOOTHSTEP"
    mr.inputs["From Min"].default_value = lo; mr.inputs["From Max"].default_value = hi
    nt.links.new(src, mr.inputs["Value"]); return mr.outputs["Result"]


def noise(nt, scale, detail=3.0, rough=0.55, vec=None):
    n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = detail
    n.inputs["Roughness"].default_value = rough
    if vec is not None: nt.links.new(vec, n.inputs["Vector"])
    else:
        tc = nt.nodes.new("ShaderNodeTexCoord"); nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
    return n.outputs["Fac"]


def plaster_extra(nt, col):
    # darker plinth band below the floor line, grime toward the ground, faint streaks
    tc, sx = obj_xyz(nt)
    plinth = ramp(nt, sx.outputs["Z"], ZP + 0.015, ZP - 0.015)
    c = mix(nt, plinth, col, (0.58, 0.58, 0.56), "MULTIPLY")
    grime = ramp(nt, sx.outputs["Z"], 1.6, ZP)
    g = nt.nodes.new("ShaderNodeMath"); g.operation = "MULTIPLY"; g.inputs[1].default_value = 0.18
    nt.links.new(grime, g.inputs[0])
    return mix(nt, g.outputs[0], c, (0.62, 0.62, 0.6), "MULTIPLY")


def roof_extra(nt, col):
    # large rust-red patches where the old red paint is left, darker toward the ridge, some dark lichen
    tc, sx = obj_xyz(nt)
    n = noise(nt, 0.32, 4.0, 0.62)
    patch = ramp(nt, n, 0.5, 0.56)
    c = mix(nt, patch, col, (0.47, 0.23, 0.17), "MIX")
    uv = nt.nodes.new("ShaderNodeUVMap"); uv.uv_map = "TileUV"; su = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(uv.outputs[0], su.inputs[0])
    wv = nt.nodes.new("ShaderNodeMath"); wv.operation = "MULTIPLY"; wv.inputs[1].default_value = 2 * math.pi / 0.14; nt.links.new(su.outputs["X"], wv.inputs[0])
    sn = nt.nodes.new("ShaderNodeMath"); sn.operation = "SINE"; nt.links.new(wv.outputs[0], sn.inputs[0])
    sw = nt.nodes.new("ShaderNodeMath"); sw.operation = "MULTIPLY_ADD"; sw.inputs[1].default_value = 0.5; sw.inputs[2].default_value = 0.5; nt.links.new(sn.outputs[0], sw.inputs[0])
    c = mix(nt, ramp(nt, sw.outputs[0], 0.0, 1.0), mix(nt, 0.0, c, c), mix(nt, 1.0, c, (0.8, 0.8, 0.8), "MULTIPLY"))
    v = noise(nt, 3.0, 2.0, 0.5)
    c = mix(nt, ramp(nt, v, 0.55, 0.7), c, (0.48, 0.47, 0.42), "MULTIPLY")
    dark = ramp(nt, sx.outputs["Z"], ZR - 3.0, ZR + 0.1)
    d = nt.nodes.new("ShaderNodeMath"); d.operation = "MULTIPLY"; d.inputs[1].default_value = 0.45
    nt.links.new(dark, d.inputs[0])
    return mix(nt, d.outputs[0], c, (0.55, 0.55, 0.55), "MULTIPLY")


def foliage(cl, ch, scale=9.0):
    def f(nt, col):
        n = noise(nt, scale, 6.0, 0.7)
        c = mix(nt, ramp(nt, n, 0.35, 0.68), cl, ch)
        tc, sx = obj_xyz(nt)
        return mix(nt, ramp(nt, sx.outputs["Z"], 0.9, -0.2), c, (0.6, 0.65, 0.6), "MULTIPLY")
    return f


def flowers_extra(nt, col):
    vo = nt.nodes.new("ShaderNodeTexVoronoi"); vo.inputs["Scale"].default_value = 26
    tc = nt.nodes.new("ShaderNodeTexCoord"); nt.links.new(tc.outputs["Object"], vo.inputs["Vector"])
    spot = ramp(nt, vo.outputs["Distance"], 0.42, 0.3)
    pink = mix(nt, ramp(nt, vo.outputs["Color"], 0.4, 0.6), (0.78, 0.08, 0.1), (0.9, 0.42, 0.6))
    return mix(nt, spot, col, pink)


def flag_extra(nt, col):
    # irregular flagstones with grass in the joints
    vo = nt.nodes.new("ShaderNodeTexVoronoi"); vo.feature = "DISTANCE_TO_EDGE"; vo.inputs["Scale"].default_value = 2.2
    vc = nt.nodes.new("ShaderNodeTexVoronoi"); vc.inputs["Scale"].default_value = 2.2
    tc = nt.nodes.new("ShaderNodeTexCoord")
    for v in (vo, vc): nt.links.new(tc.outputs["Object"], v.inputs["Vector"])
    stone = mix(nt, vc.outputs["Color"], (0.5, 0.48, 0.44), (0.7, 0.66, 0.6))
    stone = mix(nt, 0.55, stone, col, "MULTIPLY")
    joint = ramp(nt, vo.outputs["Distance"], 0.045, 0.02)
    return mix(nt, joint, stone, (0.2, 0.27, 0.12))


def lace_extra(nt, col):
    w = nt.nodes.new("ShaderNodeTexWave"); w.wave_type = "BANDS"; w.bands_direction = "X"; w.inputs["Scale"].default_value = 30
    w.inputs["Distortion"].default_value = 3
    tc = nt.nodes.new("ShaderNodeTexCoord"); nt.links.new(tc.outputs["Object"], w.inputs["Vector"])
    vo = nt.nodes.new("ShaderNodeTexVoronoi"); vo.inputs["Scale"].default_value = 90; nt.links.new(tc.outputs["Object"], vo.inputs["Vector"])
    c = mix(nt, ramp(nt, w.outputs["Fac"], 0.3, 0.9), (0.62, 0.63, 0.64), col)
    return mix(nt, ramp(nt, vo.outputs["Distance"], 0.15, 0.4), (0.45, 0.47, 0.5), c)


mat("plaster", (0.86, 0.86, 0.84), "painted_plaster_wall", 2.0, 0.8, extra=plaster_extra)
mat("boards", (0.36, 0.075, 0.08), "brown_planks_05", 1.0, 1.0)
mat("roof", (0.6, 0.6, 0.58), "asbestos_sheet_02", 1.8, 1.0, extra=roof_extra)
mat("ridge", (0.42, 0.4, 0.38), "asbestos_sheet_02", 1.8, 0.6)
mat("frame", (0.93, 0.93, 0.91))
mat("sill", (0.52, 0.53, 0.53), "concrete_wall_006", 1.0, 0.5)
mat("glass", (0.13, 0.15, 0.17))
mat("glow", (0.14, 0.16, 0.18))
mat("lace", (0.9, 0.9, 0.88), extra=lace_extra)
mat("lace_glow", (0.9, 0.9, 0.88), extra=lace_extra)
mat("rail", (0.56, 0.27, 0.11), "brown_planks_05", 0.6, 0.6)
mat("barge", (0.4, 0.14, 0.09), "brown_planks_05", 1.0, 0.5)
mat("post", (0.36, 0.08, 0.08), "brown_planks_05", 0.8, 0.6, rot=math.pi / 2)
mat("chimney", (0.16, 0.165, 0.17), "box_profile_metal_sheet", 1.0, 0.7)
mat("soot", (0.06, 0.06, 0.06))
mat("metal", (0.55, 0.56, 0.57))
mat("aerial", (0.3, 0.31, 0.32))
mat("ladder", (0.45, 0.39, 0.31), "brown_planks_05", 0.7, 0.7)
mat("door", (0.33, 0.17, 0.1), "brown_planks_05", 0.8, 0.7, rot=math.pi / 2)
mat("num", (0.13, 0.13, 0.14))
mat("concrete", (0.58, 0.57, 0.55), "concrete_wall_006", 2.0, 0.8)
mat("pot", (0.55, 0.27, 0.17))
mat("flowers", (0.16, 0.3, 0.1), extra=flowers_extra)
mat("fconc", (0.84, 0.84, 0.82), "concrete_wall_006", 1.5, 0.5)
mat("fpost", (0.88, 0.88, 0.86), "concrete_wall_006", 1.5, 0.4)
mat("picket", (0.43, 0.15, 0.09), "brown_planks_05", 0.6, 0.5, rot=math.pi / 2)
mat("hedge", (0.1, 0.2, 0.08), extra=foliage((0.07, 0.17, 0.06), (0.16, 0.3, 0.11), 7))
mat("juniper", (0.15, 0.25, 0.18), extra=foliage((0.2, 0.33, 0.27), (0.34, 0.47, 0.38), 11))
mat("flag", (1.0, 1.0, 1.0), extra=flag_extra)
mat("gdoor", (0.38, 0.15, 0.09), "brown_planks_05", 0.8, 0.8, rot=math.pi / 2)

# grounded nodes: hedge (a lumpy box), junipers (low mounds), garage doors (two board leaves with Z braces)
w2, d2 = (HX1 - HX0) / 2, (HY1 - HY0) / 2
box(WORLD, -w2, w2, -d2, d2, -0.3, 2.5, "hedge", obj="g_hedge")
box(WORLD, -0.5, 0.5, -0.4, 0.4, -0.3, 0.7, "juniper", obj="g_jun1")
for k, x in enumerate((-1.3, 0.0)):
    box(WORLD, x + 0.02, x + 1.28, -0.03, 0.03, 0.0, 2.0, "gdoor", obj="g_gdoor")
    for zb_ in (0.25, 1.65):
        box(WORLD, x + 0.1, x + 1.2, -0.07, -0.03, zb_, zb_ + 0.12, "gdoor", obj="g_gdoor")
    beam((x + 0.15, -0.05, 0.37), (x + 1.15, -0.05, 1.65), 0.1, 0.04, "gdoor", up=(0, -1, 0), obj="g_gdoor")
box(WORLD, -1.36, 1.36, -0.02, 0.04, 1.98, 2.1, "gdoor", obj="g_gdoor")

# flagstone driveway: gate to the garage doors; the game drapes every vertex onto the ground
D = Acc()
FRONT_EDGE, BACK_EDGE = ((-5.3, -2.75), (-2.3, -2.75)), ((-3.95, 15.75), (-1.05, 15.75))
NA, NB = 3, 24
grid = [[None] * (NA + 1) for _ in range(NB + 1)]
for j in range(NB + 1):
    t = j / NB
    a = [FRONT_EDGE[0][i] + (BACK_EDGE[0][i] - FRONT_EDGE[0][i]) * t for i in (0, 1)]
    b = [FRONT_EDGE[1][i] + (BACK_EDGE[1][i] - FRONT_EDGE[1][i]) * t for i in (0, 1)]
    for i in range(NA + 1):
        s = i / NA; x, y = a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s; grid[j][i] = (x, y, GZ(x, y) + 0.02)
for j in range(NB):
    for i in range(NA):
        D.face((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
OBJ_ACC["drive"] = (D, "flag")

objs = []
for m, A in ACC.items():
    objs.append(make("h_" + m, A, m))
for name, (A, m) in OBJ_ACC.items():
    objs.append(make(name, A, m))
num = bpy.data.objects["num"]; num.data.materials.clear(); num.data.materials.append(MATS["num"]); objs.append(num)

# lumpy foliage: subdivide and push vertices out by noise (deterministic: a fixed texture, no random seed)
tex = bpy.data.textures.new("lump", "CLOUDS"); tex.noise_scale = 0.35
for nm, lv, st in (("g_hedge", 3, 0.12), ("g_jun1", 3, 0.2)):
    ob = bpy.data.objects[nm]
    sd = ob.modifiers.new("s", "SUBSURF"); sd.levels = lv; sd.render_levels = lv
    if nm == "g_hedge": sd.subdivision_type = "SIMPLE"
    dm = ob.modifiers.new("d", "DISPLACE"); dm.texture = tex; dm.strength = st; dm.mid_level = 0.5; dm.texture_coords = "GLOBAL"
    bpy.context.view_layer.objects.active = ob
    for md in list(ob.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
    dec = ob.modifiers.new("dec", "DECIMATE"); dec.ratio = 0.35; bpy.ops.object.modifier_apply(modifier="dec")
ob = bpy.data.objects["g_jun1"]
for v in ob.data.vertices: v.co.x *= 1.35; v.co.y *= 1.1

# window and door openings
for tname, cuts in CUT.items():
    target = bpy.data.objects[tname]
    cc = bpy.data.collections.new("cut_" + tname)
    for q in cuts:
        A = Acc()
        if q[0] == "tri":
            _, xc, z0, z1, hw = q
            prism_acc = Acc()
            pts = [(xc - hw, z0), (xc + hw, z0), (xc, z1)]
            a = [FRONT.P(u, -0.12, z) for u, z in pts]; b = [FRONT.P(u, 0.3, z) for u, z in pts]
            A.face(a[::-1]); A.face(b)
            for i in range(3):
                j = (i + 1) % 3; A.face((a[i], a[j], b[j], b[i]))
        else:
            F, u0, u1, d0, d1, z0, z1 = q
            c = [F.P(u, d, z) for z in (z0, z1) for d in (d0, d1) for u in (u0, u1)]
            for f in ((0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)):
                A.face([c[i] for i in f])
        me = bpy.data.meshes.new("c"); me.from_pydata(A.v, [], A.f); me.update()
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
        co = bpy.data.objects.new("c", me); cc.objects.link(co)
    md = target.modifiers.new("cut", "BOOLEAN"); md.operation = "DIFFERENCE"; md.operand_type = "COLLECTION"; md.collection = cc; md.solver = "EXACT"
    n0 = len(target.data.polygons); bpy.context.view_layer.objects.active = target; bpy.ops.object.modifier_apply(modifier="cut")
    print("house5a cut", tname, len(cuts), n0, "->", len(target.data.polygons))
    for co in list(cc.objects): bpy.data.objects.remove(co)
    bpy.data.collections.remove(cc)

# drop faces that are entirely under the ground (they would only take atlas space)
for ob in objs:
    if ob.name.startswith(("f_", "g_", "drive")): continue
    bm = bmesh.new(); bm.from_mesh(ob.data)
    dead = [f for f in bm.faces if max(v.co.z - GZ(v.co.x, v.co.y) for v in f.verts) < -0.03]
    bmesh.ops.delete(bm, geom=dead, context="FACES"); bm.to_mesh(ob.data); bm.free()
for nm in ("f_bay", "f_post", "g_hedge", "g_jun1"):
    ob = bpy.data.objects[nm]; bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if max(v.co.z for v in f.verts) < -0.12], context="FACES"); bm.to_mesh(ob.data); bm.free()


# tile UVs (metres in the face plane) for the procedural materials
def tile_uv(ob):
    me = ob.data; uv = me.uv_layers.get("TileUV") or me.uv_layers.new(name="TileUV")
    for p in me.polygons:
        n = p.normal
        if abs(n.z) > 0.95: f = lambda c: (c.x, c.y)
        elif abs(n.z) < 0.25:
            t = Vector((-n.y, n.x, 0)).normalized(); f = lambda c, t=t: (c.dot(t), c.z)
        else:
            upv = (Vector((0, 0, 1)) - n * n.z).normalized(); t = upv.cross(n).normalized(); f = lambda c, t=t, u=upv: (c.dot(t), c.dot(u))
        for li in p.loop_indices:
            uv.data[li].uv = f(me.vertices[me.loops[li].vertex_index].co)


for ob in objs: tile_uv(ob)

# ---------------- atlas: one UV layout for every object, bake colour and ambient occlusion ----------------
for ob in objs:
    me = ob.data; a = me.uv_layers.new(name="AtlasUV"); me.uv_layers.active = a
    for o in bpy.context.view_layer.objects: o.select_set(False)
for ob in objs: ob.select_set(True)
bpy.context.view_layer.objects.active = objs[0]
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.004, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
bpy.ops.object.mode_set(mode="OBJECT")
# small and repeated parts get more texels than their size gives them, or thin pickets and frames blur into their neighbours
DENSE = {"f_bay": 4, "f_gate": 4, "f_post": 3, "h_rail": 3, "h_frame": 2.5, "h_sill": 2, "h_post": 2, "h_barge": 2, "h_ladder": 2,
         "h_pot": 2.5, "h_flowers": 2.5, "h_metal": 2, "h_aerial": 2, "num": 3, "g_gdoor": 1.5, "drive": 0.7}
for ob in objs:
    k = DENSE.get(ob.name)
    if k:
        for d in ob.data.uv_layers["AtlasUV"].data: d.uv = d.uv * k
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.select_all(action="SELECT")
bpy.ops.uv.pack_islands(rotate=True, margin=0.004)
bpy.ops.object.mode_set(mode="OBJECT")

# nodes where they stand (fence parts away from the house, on their own) for the occlusion bake
for nm, (x, y) in GROUND_NODES.items():
    src = bpy.data.objects["g_jun1"]
    ob = bpy.data.objects.get(nm) or bpy.data.objects.new(nm, src.data)
    if ob.name not in coll.objects: coll.objects.link(ob)
    ob.location = (x, y, GZ(x, y))
bpy.data.objects["g_gdoor"].rotation_euler = (0, 0, math.atan2(0.25, 9.2))
for nm, x in (("f_post", 30), ("f_bay", 31), ("f_gate", 35)):
    bpy.data.objects[nm].location = (x, -10, GZ(x, -10))
# ground plane for the occlusion bake (not exported)
gme = bpy.data.meshes.new("ground"); S = 40
gme.from_pydata([(x, y, GZ(x, y) - 0.02) for x, y in ((-S, -S), (S, -S), (S, S), (-S, S))], [], [(0, 1, 2, 3)])
ground = bpy.data.objects.new("ground", gme); coll.objects.link(ground)

sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.use_denoising = False
sc.render.bake.margin = 24; sc.render.bake.margin_type = "EXTEND"
if not sc.world: sc.world = bpy.data.worlds.new("w")
sc.world.light_settings.distance = 2.0
col_img = bpy.data.images.new("col", RES, RES, alpha=False)
ao_img = bpy.data.images.new("ao", RES, RES, alpha=False); ao_img.colorspace_settings.name = "Non-Color"


def target(im):
    for m in MATS.values():
        N = m.node_tree.nodes; t = N.get("BAKE") or N.new("ShaderNodeTexImage"); t.name = "BAKE"; t.image = im; N.active = t


for o in bpy.context.view_layer.objects: o.select_set(False)
for ob in objs: ob.select_set(True)
bpy.context.view_layer.objects.active = objs[0]
target(col_img); sc.cycles.samples = 4
bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"}, margin=24)
target(ao_img); sc.cycles.samples = 48
bpy.ops.object.bake(type="AO", margin=24)

import numpy as np
c = np.array(col_img.pixels[:], dtype=np.float32).reshape(RES, RES, 4)
a = np.array(ao_img.pixels[:], dtype=np.float32).reshape(RES, RES, 4)[..., :1]
c[..., :3] *= 0.45 + 0.55 * np.clip(a, 0, 1)
out = bpy.data.images.new("atlas", RES, RES, alpha=False); out.pixels[:] = c.ravel()
out.scale(1024, 1024)
out.filepath_raw = os.path.join(OUT, "atlas.png"); out.file_format = "PNG"; out.save()

# ---------------- export: one atlas material (and one for the windows that light up at night) ----------------
bpy.data.objects.remove(ground)
atl = bpy.data.images.load(os.path.join(OUT, "atlas.png"))


def flat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes["Principled BSDF"]
    bs.inputs["Roughness"].default_value = 1.0
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = atl; uv = nt.nodes.new("ShaderNodeUVMap"); uv.uv_map = "AtlasUV"
    nt.links.new(uv.outputs[0], t.inputs[0]); nt.links.new(t.outputs[0], bs.inputs["Base Color"]); return m


ATL, GLOW = flat("atlas"), flat("atlas_glow")
for ob in objs:
    me = ob.data
    glow = ob.name in ("h_glow", "h_lace_glow")
    me.materials.clear(); me.materials.append(GLOW if glow else ATL)
    me.uv_layers.remove(me.uv_layers["TileUV"])

# house = everything static; nodes keep their own objects
for o in bpy.context.view_layer.objects: o.select_set(False)
static = [o for o in objs if not o.name.startswith(("f_", "g_", "drive"))]
for o in static: o.select_set(True)
bpy.context.view_layer.objects.active = static[0]; bpy.ops.object.join(); house = bpy.context.object; house.name = "house"
for nm in ("f_post", "f_bay", "f_gate"): bpy.data.objects[nm].location = (0, 0, 0)
exp = ["house", "drive", "f_post", "f_bay", "f_gate"] + list(GROUND_NODES)
for o in bpy.context.view_layer.objects: o.select_set(o.name in exp)
tris = sum(sum(len(p.vertices) - 2 for p in bpy.data.objects[n].data.polygons) for n in exp)
print("house5a tris", tris, {n: sum(len(p.vertices) - 2 for p in bpy.data.objects[n].data.polygons) for n in exp})
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "house5a_raw.glb"), export_format="GLB", use_selection=True, export_apply=True,
                          export_yup=True, export_image_format="WEBP", export_image_quality=88, export_cameras=False, export_lights=False, export_extras=False)
print("house5a done", OUT)
