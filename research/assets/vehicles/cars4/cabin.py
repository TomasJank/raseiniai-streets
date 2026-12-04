"""The shared car cabin (doors.js cab1) from Sketchfab "Mercedes 300 CD W123 + Interior - PS1 Low-Poly" by valtiel
(https://sketchfab.com/3d-models/3cb5f0a7780343be950a365108cd4e40, CC BY 4.0), its GLB download.
usage: python3 -I cabin.py model.glb    writes pipeline/cars4/cabin.bin (cars4 body records, see cars4Geos) and cabin.jpg
Records, in the game frame (nose +z, driver +x, metres): seat (hip point at the origin: 14 cm ahead of where the cushion
meets the backrest, on the cushion), bench (origin where its cushion meets the backrest), dash (relative to the steering
wheel's hub; x stretched so the binnacle's centre is at 1 and the outer end at 2, doors.js maps that onto the car), wheel
(in the wheel's frame of cabWheelAt: hub at the origin, rim in xy, top towards +y, radius 1).
"""
import json, math, os, struct, sys, io
from PIL import Image

glb = open(sys.argv[1], 'rb').read()
assert glb[:4] == b'glTF'
jl = struct.unpack('<I', glb[12:16])[0]
J = json.loads(glb[20:20 + jl])
o = 20 + jl
BIN = glb[o + 8:o + 8 + struct.unpack('<I', glb[o:o + 4])[0]]


def acc(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]
    t = {5123: 'H', 5125: 'I', 5126: 'f'}[a['componentType']]; n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
    st = v.get('byteStride') or n * struct.calcsize(t); off = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    return [struct.unpack_from('<' + t * n, BIN, off + k * st) for k in range(a['count'])]


# the parts by their parent node's name, through every node's transform from the scene root
node = {n.get('name'): n for n in J['nodes']}
par = {c: i for i, n in enumerate(J['nodes']) for c in n.get('children', [])}
def mat(n):
    if 'matrix' in n:
        m = n['matrix']; return [[m[c * 4 + r] for c in range(4)] for r in range(4)]
    t = n.get('translation', [0, 0, 0]); x, y, z, w = n.get('rotation', [0, 0, 0, 1]); k = n.get('scale', [1, 1, 1])
    R = [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
         [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]
    return [[R[r][0] * k[0], R[r][1] * k[1], R[r][2] * k[2], t[r]] for r in range(3)] + [[0, 0, 0, 1]]
mul = lambda A, B: [[sum(A[i][j] * B[j][q] for j in range(4)) for q in range(4)] for i in range(4)]
def prim(name):
    ni = node[name]['children'][0]; M = mat(J['nodes'][ni]); k = ni
    while k in par:
        k = par[k]; M = mul(mat(J['nodes'][k]), M)
    pr = J['meshes'][J['nodes'][ni]['mesh']]['primitives'][0]
    A = pr['attributes']
    G = lambda p: (-p[2], p[1], p[0])  # model: nose +x, driver at -z; game: nose +z, driver at +x
    tp = lambda p, w: tuple(M[r][0] * p[0] + M[r][1] * p[1] + M[r][2] * p[2] + w * M[r][3] for r in range(3))
    def un(v):  # ponytail: rotation + uniform scale (checked on this file), so no inverse transpose
        l = math.sqrt(sum(c * c for c in v)) or 1; return tuple(c / l for c in v)
    return [G(tp(p, 1)) for p in acc(A['POSITION'])], [G(un(tp(p, 0))) for p in acc(A['NORMAL'])], acc(A['TEXCOORD_0']), [i[0] for i in acc(pr['indices'])]


def moved(q, f, nf=None):
    P, N, U, I = q
    return [f(*p) for p in P], [(nf or (lambda *n: n))(*n) for n in N], U, I


# anchors read off the mesh (top profiles of the cushions, a plane fit of the wheel), metres in the game frame
SEAT_HIP = (.363, .68, -.24)
BENCH = (0, .68, -1.12)
HUB, TILT, RIM = (.363, .873, .433), .51, .228
XB, XH = .363, .682  # binnacle centre (the wheel's x) and the dash's outer end

seat = moved(prim('W123i_Seat_7'), lambda x, y, z: (x - SEAT_HIP[0], y - SEAT_HIP[1], z - SEAT_HIP[2]))
bench = moved(prim('W123i_Bench_9'), lambda x, y, z: (x - BENCH[0], y - BENCH[1], z - BENCH[2]))
P1, N1, U1, I1 = prim('W123i_Dash_10'); P2, N2, U2, I2 = prim('W123i_DashTop_12')
dash = (P1 + P2, N1 + N2, U1 + U2, I1 + [i + len(P1) for i in I2])
sx = lambda x: math.copysign(abs(x) / XB if abs(x) <= XB else 1 + (abs(x) - XB) / (XH - XB), x)
dash = moved(dash, lambda x, y, z: (sx(x), y - HUB[1], z - HUB[2]))
c, s = math.cos(TILT), math.sin(TILT)
rot = lambda x, y, z: (x, y * c + z * s, z * c - y * s)  # undo cabWheelAt's rotation.x = TILT
wheel = moved(prim('W123i_SteeringWheel_13'), lambda x, y, z: tuple(v / RIM for v in rot(x - HUB[0], y - HUB[1], z - HUB[2])), rot)


def part(q):
    P, N, U, I = q
    b = struct.pack('<II', len(P), len(I))
    b += b''.join(struct.pack('<hhh', *(max(-32768, min(32767, round(v * 1000))) for v in p)) for p in P)
    b += b''.join(struct.pack('<bbb', *(round(v * 127) for v in n)) for n in N)
    b += b''.join(struct.pack('<HH', *(round(min(1, max(0, v)) * 65535) for v in u)) for u in U)
    return b + b''.join(struct.pack('<H', i) for i in I)


out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..', 'pipeline', 'cars4')
open(os.path.join(out, 'cabin.bin'), 'wb').write(b''.join(part(q) for q in (seat, bench, dash, wheel)))
# the interior's own atlas (material W123i_Interior), as it is: 512 px
mat = next(m for m in J['materials'] if m['name'] == 'W123i_Interior')
im = J['images'][J['textures'][mat['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]
v = J['bufferViews'][im['bufferView']]
Image.open(io.BytesIO(BIN[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])).convert('RGB').save(os.path.join(out, 'cabin.jpg'), quality=88)
for k, q in (('seat', seat), ('bench', bench), ('dash', dash), ('wheel', wheel)):
    P = q[0]
    print(k, len(q[3]) // 3, 'tris', [round(min(p[i] for p in P), 3) for i in range(3)], [round(max(p[i] for p in P), 3) for i in range(3)])
print('cabin.bin', os.path.getsize(os.path.join(out, 'cabin.bin')), 'B, cabin.jpg', os.path.getsize(os.path.join(out, 'cabin.jpg')), 'B')
