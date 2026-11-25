# Raseiniai sports centre (Raseinių kūno kultūros ir sporto centras, game building c19), from the orthophoto, LiDAR (top 10.4 m,
# median 8.7 m) and street photos (Mapillary 2015 panoramas 195222292425928 / 1585173365004941 / 884047758810512 / 327617152109139 /
# 497239254929637, 2025-26 dashcam 918149667449649 / 1419419936639599 / 1389665322879814; see research/reports/lmsport.md).
# usage: blender -b --python build_sportas.py -- OUT_DIR   (writes OUT_DIR/sportas_raw.glb; make.sh packs it)
# Frame (metres): u along the north-east face from footprint corner 0 (north corner) to corner 1, v into the building (towards the
# south-west), z up from the game's mid-slope ground (spec.y0). Blender X = u, Y = -v (pipeline/lmsport.js maps it back).
import bpy, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from civickit import *

OUT = os.path.abspath(sys.argv[sys.argv.index("--") + 1]); os.makedirs(OUT, exist_ok=True)
US = list(range(-15, 46, 5)); NS = list(range(-15, 86, 5))
ROWS = [[-1.1,-1.09,-1.07,-1.02,-0.96,-0.88,-0.78,-0.62,-0.45,-0.29,-0.12,0.04,0.2],[-0.95,-0.94,-0.91,-0.86,-0.79,-0.71,-0.61,-0.49,-0.32,-0.16,0.01,0.17,0.3],
        [-0.82,-0.81,-0.77,-0.72,-0.65,-0.56,-0.45,-0.33,-0.19,-0.02,0.14,0.24,0.27],[-0.71,-0.69,-0.65,-0.59,-0.52,-0.43,-0.32,-0.19,-0.05,0.11,0.19,0.21,0.24],
        [-0.62,-0.59,-0.55,-0.49,-0.41,-0.31,-0.2,-0.07,0.08,0.13,0.16,0.19,0.21],[-0.54,-0.51,-0.46,-0.4,-0.32,-0.22,-0.1,0.02,0.07,0.11,0.14,0.16,0.19],
        [-0.48,-0.44,-0.39,-0.33,-0.24,-0.14,-0.04,0.01,0.06,0.09,0.12,0.14,0.17],[-0.44,-0.4,-0.34,-0.27,-0.18,-0.1,-0.04,0.01,0.06,0.09,0.12,0.13,0.15],
        [-0.41,-0.37,-0.31,-0.24,-0.16,-0.09,-0.03,0.02,0.07,0.1,0.12,0.14,0.14],[-0.4,-0.36,-0.29,-0.21,-0.13,-0.06,-0.01,0.04,0.08,0.11,0.14,0.15,0.15],
        [-0.41,-0.35,-0.25,-0.17,-0.1,-0.03,0.03,0.07,0.11,0.14,0.16,0.17,0.17],[-0.4,-0.3,-0.21,-0.12,-0.05,0.01,0.07,0.11,0.15,0.17,0.19,0.2,0.2],
        [-0.33,-0.24,-0.15,-0.07,0,0.06,0.11,0.16,0.19,0.22,0.23,0.24,0.24],[-0.26,-0.17,-0.08,-0.01,0.06,0.12,0.17,0.21,0.25,0.27,0.28,0.29,0.28],
        [-0.2,-0.11,-0.01,0.07,0.13,0.19,0.24,0.28,0.31,0.33,0.34,0.34,0.34],[-0.16,-0.07,0.04,0.15,0.21,0.27,0.32,0.35,0.38,0.4,0.41,0.41,0.4],
        [-0.13,-0.03,0.08,0.2,0.3,0.36,0.4,0.44,0.46,0.48,0.49,0.49,0.48],[-0.11,-0.01,0.1,0.23,0.37,0.45,0.5,0.53,0.55,0.57,0.57,0.57,0.56],
        [-0.11,0,0.11,0.24,0.38,0.54,0.6,0.63,0.65,0.67,0.67,0.66,0.66],[-0.11,-0.01,0.11,0.24,0.39,0.54,0.71,0.74,0.76,0.77,0.77,0.79,0.86],
        [-0.13,-0.03,0.1,0.23,0.38,0.54,0.71,0.86,0.88,0.89,0.92,0.98,1.05]]
GZ = grid_ground(US, NS, ROWS, lambda x: x)
ZB = -1.5                      # walls start below the lowest corner
coll = bpy.context.scene.collection
M = Frame((0, 0, 0), (1, 0, 0), (0, -1, 0))          # P(u, v, z)
G = lambda u, v, z: M.P(u, v, z)
# facade frames: U along the wall, D out of the wall
def fv(v0, out):   # wall plane v = v0, facing -v (out=-1, north-east) or +v (south-west); U = model u
    return Frame(G(0, v0, 0), (1, 0, 0), (0, 1, 0) if out < 0 else (0, -1, 0))
def fu(u0, out):   # wall plane u = u0, facing -u (north-west) or +u (south-east); U = model v
    return Frame(G(u0, 0, 0), (0, -1, 0), (-1, 0, 0) if out < 0 else (1, 0, 0))
FS = Frame((0, 0, 0), (0, -1, 0), (1, 0, 0))          # P(v, u, z): prisms extruded along u with a (v, z) section

# heights (photos' proportions scaled to LiDAR; see the report)
ZW, ZWR = 4.0, 5.2           # low wing eave, its hip ridge
ZR, ZRT = 6.3, 7.1           # two-storey ring eave, where its roof meets the hall wall (Commons 2013 photo proportions)
ZH, ZHR = 9.6, 10.4          # hall wall top, ridge (LiDAR top 10.4)

mat("wall", (0.93, 0.93, 0.91), "plaster_grey_04", 2.0, 0.15)
mat("hall", (0.92, 0.92, 0.91), "plaster_grey_04", 2.0, 0.15)
mat("pil", (0.97, 0.97, 0.96), "plaster_grey_04", 1.5, 0.1)
mat("plinth", (0.45, 0.46, 0.46), "concrete_wall_006", 1.5, 0.5)
mat("fascia", (0.24, 0.25, 0.27))
mat("lowroof", (0.50, 0.52, 0.54), "box_profile_metal_sheet", 1.2, 0.6, rot=math.pi / 2)
mat("hallroof", (0.36, 0.39, 0.42), "bitumen", 2.0, 0.4)
mat("flat", (0.40, 0.41, 0.42), "bitumen", 2.0, 0.5)
mat("coping", (0.74, 0.75, 0.75))
mat("solar", (0.13, 0.17, 0.26))
mat("solarf", (0.62, 0.64, 0.66))
mat("wframe", (0.86, 0.87, 0.87))
mat("bframe", (0.40, 0.29, 0.22))
mat("glass", (0.22, 0.26, 0.30))
mat("glassg", (0.22, 0.26, 0.30))      # the same glass, lit at night
mat("door", (0.30, 0.33, 0.36))
mat("unit", (0.88, 0.88, 0.87))
mat("paving", (0.56, 0.55, 0.53), "rough_concrete", 1.5, 0.5)


def hip(u0, u1, v0, v1, ze, zr, m, obj):
    """hip roof as one closed solid over u0..u1 x v0..v1 (eave rectangle), ridge along the longer side"""
    A = acc(m, obj); cu, cv = (u0 + u1) / 2, (v0 + v1) / 2
    if u1 - u0 >= v1 - v0:
        h = (v1 - v0) / 2; r0, r1 = G(u0 + h, cv, zr), G(u1 - h, cv, zr)
    else:
        h = (u1 - u0) / 2; r0, r1 = G(cu, v0 + h, zr), G(cu, v1 - h, zr)
    a, b, c, d = G(u0, v0, ze), G(u1, v0, ze), G(u1, v1, ze), G(u0, v1, ze)
    A.face([a, b, c, d])
    if u1 - u0 >= v1 - v0:
        A.face([a, b, r1, r0]); A.face([b, c, r1]); A.face([c, d, r0, r1]); A.face([d, a, r0])
    else:
        A.face([a, b, r0]); A.face([b, c, r1, r0]); A.face([c, d, r1]); A.face([d, a, r0, r1])


def fascia_ring(u0, u1, v0, v1, z, h=0.28):
    for a, b in (((u0, v0), (u1, v0)), ((u1, v0), (u1, v1)), ((u1, v1), (u0, v1)), ((u0, v1), (u0, v0))):
        beam(G(a[0], a[1], z - h / 2), G(b[0], b[1], z - h / 2), h, 0.06, "fascia", obj="fasc")


def plinth(F, a, b):
    box(F, a, b, -0.02, 0.04, ZB, 0.45, "plinth", "plin")

# ---------------- hall: tall box, fins on the south-east face, low gable roof with solar panels ----------------
box(M, 8.0, 25.8, 9.5, 45.6, ZB, ZH, "hall")
parapet([G(8.0, 9.5, 0)[:2], G(25.8, 9.5, 0)[:2], G(25.8, 45.6, 0)[:2], G(8.0, 45.6, 0)[:2]], ZH, 0.25, 0.35, "coping")
# two closed wedges, 5 degree slopes, ridge along v at u 16.9 (orthophoto ridge line)
A = acc("hallroof", "hroof")
for u_e in (8.15, 25.65):
    a, b, c, d = G(u_e, 9.65, ZH + 0.02), G(16.9, 9.65, ZHR), G(16.9, 45.45, ZHR), G(u_e, 45.45, ZH + 0.02)
    A.face([a, b, c, d]); A.face([a, d, G(u_e, 45.45, ZH - 0.05), G(u_e, 9.65, ZH - 0.05)])
    A.face([a, G(u_e, 9.65, ZH - 0.05), G(16.9, 9.65, ZH - 0.05), b]); A.face([d, c, G(16.9, 45.45, ZH - 0.05), G(u_e, 45.45, ZH - 0.05)])
    A.face([G(u_e, 9.65, ZH - 0.05), G(u_e, 45.45, ZH - 0.05), G(16.9, 45.45, ZH - 0.05), G(16.9, 9.65, ZH - 0.05)])
    A.face([b, G(16.9, 9.65, ZH - 0.05), G(16.9, 45.45, ZH - 0.05), c])
# solar panels (orthophoto): three rows on the south-east slope, one on the north-west slope, gaps for walkways
sl = math.atan2(ZHR - ZH, 25.65 - 16.9)
for s, rows in ((1, ((0.8, 2.5), (3.1, 4.8), (5.4, 7.1))), (-1, ((0.8, 2.5),))):
    U = (s * math.cos(sl), 0, -math.sin(sl)); Zv = (s * math.sin(sl), 0, math.cos(sl))
    F = Frame(G(16.9, 0, ZHR), U, (0, -1, 0), Zv)
    for a, b in rows:
        for v0, v1 in ((12.5, 19.5), (20.5, 27.5), (28.5, 35.5), (36.5, 42.5)):
            box(F, a, b, v0, v1, 0.04, 0.12, "solarf", "solf")
            q = [F.P(a + 0.04, v0 + 0.04, 0.125), F.P(b - 0.04, v0 + 0.04, 0.125), F.P(b - 0.04, v1 - 0.04, 0.125), F.P(a + 0.04, v1 - 0.04, 0.125)]
            if (q[1] - q[0]).cross(q[2] - q[1]).z < 0: q = q[::-1]
            quad(q, "solar", "q_solar")

# south-east face: white fins 2.0 m apart, a narrow glass strip in each bay (2015 panoramas 327617152109139 / 497239254929637)
SE = fu(25.8, 1)
plinth(SE, 11.4, 45.6)
nb = 17
for k in range(nb + 1):
    v = 11.4 + k * (45.6 - 11.4) / nb
    box(SE, v - 0.18, v + 0.18, 0.0, 0.4, ZB, ZH + 0.1, "pil", "fins")
    if k < nb:
        vm = v + (45.6 - 11.4) / nb / 2
        window(SE, vm - 0.3, vm + 0.3, 0.9, 8.7, glass="glassg" if k in (3, 9, 14) else "glass", mull=False)
# hall walls above the ring roofs: plain (photos: plain grey band under the coping)

# ---------------- two-storey ring round the hall's north-east end and north-west side ----------------
box(M, 8.0, 28.0, 5.9, 9.5, ZB, ZR, "wall")                 # north-east ring
box(M, 25.8, 28.0, 9.5, 11.4, ZB, ZR, "wall", "nub")        # its east corner (footprint step 3-4-5)
box(M, 0.0, 8.0, 5.9, 45.2, ZB, ZR, "wall", "nwring")       # north-west block, the whole width to the footprint edge (Commons 2013)
prism(FS, [(5.4, ZR - 0.15), (9.5, ZR - 0.15), (9.5, ZRT), (5.4, ZR)], 7.5, 28.5, "lowroof", "rroof")
prism(Frame((0, 0, 0), (1, 0, 0), (0, -1, 0)), [(-0.5, ZR), (-0.5, ZR - 0.15), (8.0, ZR - 0.15), (8.0, ZRT)], 5.4, 45.7, "lowroof", "rroof2")
box(M, 25.8, 28.5, 9.5, 11.9, ZR - 0.15, ZR + 0.05, "lowroof", "nubroof")
beam(G(-0.5, 5.4, ZR - 0.14), G(28.5, 5.4, ZR - 0.14), 0.28, 0.06, "fascia", obj="fasc")
beam(G(28.5, 5.4, ZR - 0.14), G(28.5, 11.9, ZR - 0.14), 0.28, 0.06, "fascia", obj="fasc")
beam(G(-0.5, 5.4, ZR - 0.14), G(-0.5, 45.7, ZR - 0.14), 0.28, 0.06, "fascia", obj="fasc")
# north-east ring face: upper windows over the low wing (2026 dashcam), the two-storey window group at its east part (2015)
NER = fv(5.9, -1)
for k in range(3):
    u = 4.6 + k * 2.2
    window(NER, u + 4.0, u + 5.2, 4.55, 5.75, glass="glassg" if k == 2 else "glass", mull=False)
plinth(NER, 15.4, 28.0)
for u in (16.6, 18.2, 19.8):
    window(NER, u, u + 1.3, 0.9, 2.7, glass="glass", mull=False, sill="coping")
    window(NER, u, u + 1.3, 3.6, 5.5, glass="glassg" if u == 18.2 else "glass", mull=False, sill="coping")
box(NER, 16.4, 21.3, 0.0, 0.02, 2.75, 3.55, "fascia", "spand")
# hall wall above the north-west block's roof: a row of clerestory windows in brown frames (Commons 2013)
HNW = fu(8.0, -1)
for k in range(8):
    v = 11.5 + k * 4.3
    window(HNW, v, v + 1.3, 7.35, 8.4, frame="bframe", glass="glass", mull=False)
# nub south-east face: plain (no clear photo)
plinth(fu(28.0, 1), 5.9, 11.4)

# ---------------- low wing: north-east front with the entrance porch at the north corner ----------------
PU, PV = 2.6, 2.8            # porch recess at the north corner, open to the north-west and north-east, one column at the corner
box(M, PU, 15.4, 0.0, PV, ZB, ZW, "wall", "wingA")
box(M, 0.0, 15.4, PV, 5.9, ZB, ZW, "wall", "wingB")
box(M, 0.0, 0.45, 0.0, 0.45, GZ(0, 0) - 0.3, ZW - 0.1, "pil", "col")
box(M, 0.0, PU, 0.0, PV, GZ(1, 1) - 0.4, GZ(1, 1) + 0.12, "paving", "porchfl")
hip(-0.45, 15.85, -0.45, 6.3, ZW, ZWR, "lowroof", "wroof")
fascia_ring(-0.45, 15.85, -0.45, 6.3, ZW)
# entrance: glazed double door in the porch's back wall, facing north-west onto the paved path; glazing on its north-east side
PD = fu(PU, -1)
box(PD, 0.2, 2.6, -0.01, 0.06, 0.0, 2.75, "door", "dframe")
for a, b in ((0.3, 1.37), (1.43, 2.5)):
    face(PD, a, b, 0.08, 2.4, 0.065, "glassg", "q_dglass")
window(fv(PV, -1), 0.6, 2.3, 0.6, 3.2, glass="glassg", mull=True)
box(M, -1.2, PU, -1.2, PV + 0.5, GZ(-1, 1) - 0.4, GZ(-1, 1) + 0.04, "paving", "apron")
# north-east face of the wing (2026 dashcam): two tall glazed bays by the porch, a plain stretch, three narrow windows between
# white pilasters, plain to the east end. The round panel the building carries there is left off (no emblems).
NEF = fv(0.0, -1)
plinth(NEF, PU, 15.4)
for a in (2.9, 3.9):
    window(NEF, a, a + 0.75, 0.35, 3.3, glass="glass", mull=False)
for u in (6.6, 8.2, 9.8, 11.4):
    box(NEF, u - 0.2, u + 0.2, 0.0, 0.14, ZB, ZW - 0.05, "pil", "pils")
for u in (6.8, 8.4, 10.0):
    window(NEF, u + 0.25, u + 1.15, 0.8, 3.3, glass="glassg" if u == 8.4 else "glass", mull=False)
plinth(fu(15.4, 1), 0.0, 5.9)        # east end of the wing: plain
# north-west face (Commons 2013): the wing's end with the porch, then the two-storey block, a big window below and a smaller one
# above in each bay; the 2026 dashcam shows an outdoor unit beside the door. Bays past the photo's reach repeat it (guess).
NWF = fu(0.0, -1)
plinth(NWF, 0.0, 45.2)
for k in range(11):
    v = 6.9 + k * 3.5
    window(NWF, v, v + 1.9, 0.9, 2.6, glass="glassg" if k in (2, 7) else "glass", mull=True, sill="coping")
    window(NWF, v + 0.15, v + 1.75, 3.6, 5.3, glass="glassg" if k == 5 else "glass", mull=True, sill="coping")
box(NWF, 4.3, 5.2, 0.0, 0.35, 0.25, 0.95, "unit", "acunit")

# ---------------- south-west part (no photo: plain, from the orthophoto) ----------------
box(M, 3.85, 29.6, 45.6, 52.0, ZB, 4.5, "wall", "annex")                 # flat link, a roof light on it
quad([G(3.95, 45.7, 4.51), G(29.5, 45.7, 4.51), G(29.5, 51.9, 4.51), G(3.95, 51.9, 4.51)][::-1], "flat", "flatq")
parapet([G(3.85, 45.6, 0)[:2], G(29.6, 45.6, 0)[:2], G(29.6, 52.0, 0)[:2], G(3.85, 52.0, 0)[:2]], 4.5, 0.25, 0.3, "coping")
box(M, 15.0, 24.5, 47.0, 51.4, 4.5, 5.3, "coping", "skylight")
box(M, 3.85, 29.6, 52.0, 70.0, ZB, 6.5, "wall", "swblock")               # hipped block, ridge along u (orthophoto)
hip(3.35, 30.1, 51.5, 70.5, 6.5, 10.0, "lowroof", "swroof")
fascia_ring(3.35, 30.1, 51.5, 70.5, 6.5)
box(M, 0.65, 3.85, 64.6, 70.0, ZB, 4.0, "wall", "swlow")
box(M, 0.65, 3.85, 64.6, 70.0, 4.0, 4.15, "flat", "swlowr")
box(M, 21.0, 29.6, 70.0, 71.9, ZB, 3.5, "wall", "swback")
box(M, 21.0, 29.6, 70.0, 71.9, 3.5, 3.65, "flat", "swbackr")
for F, a, b in ((fu(29.6, 1), 45.6, 71.9), (fv(70.0, 1), 3.85, 21.0)):
    plinth(F, a, b)

# ---------------- objects, atlas, export ----------------
objs = [make("h_" + m, A, m, coll) for m, A in ACC.items()]
QUADS = {"flatq"}
objs += [make(n, A, m, coll, closed=n not in QUADS and not n.startswith("q_")) for n, (A, m) in OBJ_ACC.items()]
DENSE = {"h_hall": 0.35, "h_wall": 0.4, "nwring": 0.4, "swblock": 0.3, "annex": 0.3, "hroof": 0.12, "rroof": 0.2,
         "rroof2": 0.2, "wroof": 0.25, "swroof": 0.15, "flatq": 0.1, "fins": 0.5, "q_solar": 0.15, "solf": 0.15,
         "h_wframe": 0.9, "q_glass": 0.6, "q_glassg": 0.8, "pils": 0.8, "fasc": 0.5, "plin": 0.4, "h_coping": 0.5}
GLOW = {"q_glassg": "atlas_glow", "q_dglass": "atlas_glow"}
S = 110
bake_export(objs, OUT, "sportas_raw.glb", DENSE, [(x, y, GZ(x, -y) - 0.03) for x, y in ((-S, S), (S, S), (S, -S), (-S, -S))],
            GLOW, ao_dist=3.0, tag="sportas", margin=0.007)
print("sportas done", OUT)
