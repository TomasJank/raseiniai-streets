# Helpers shared by build_lidl.py and ../iki/build_iki.py on top of ../blendkit.py (read-only): the game's ground on a grid,
# solids over plan polygons, plain capital lettering, and stripe materials (lap siding, ribbed cladding, corrugated sheet)
# drawn procedurally in the face plane (TileUV: u along the face, v up), so no texture's orientation has to be guessed.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from blendkit import *


def ground(grid, x0, y0, step_x, step_y):
    rows, cols = len(grid), len(grid[0])

    def GZ(x, y):
        fx = min(max((x - x0) / step_x, 0), cols - 1.001); fy = min(max((y - y0) / step_y, 0), rows - 1.001)
        i, j = int(fy), int(fx); a, b = fy - i, fx - j
        r = grid[i][j] * (1 - b) + grid[i][j + 1] * b; s = grid[i + 1][j] * (1 - b) + grid[i + 1][j + 1] * b
        return r * (1 - a) + s * a
    return GZ


def ccw(poly):
    s = sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))
    return poly if s > 0 else poly[::-1]


def slab(poly, zt, zb, m, obj=None):
    """a solid over a plan polygon; zt/zb numbers or functions of (x, y)"""
    poly = ccw(poly); A = acc(m, obj); f = lambda z, p: z(*p) if callable(z) else z
    top = [(p[0], p[1], f(zt, p)) for p in poly]; bot = [(p[0], p[1], f(zb, p)) for p in poly]
    A.face(top); A.face(bot[::-1])
    for i in range(len(poly)):
        j = (i + 1) % len(poly); A.face((bot[i], bot[j], top[j], top[i]))


def letter(F, ch, uc, zc, cap, d, m, name, depth=0.06):
    """one glyph of Blender's built-in font, centred at (uc, zc) on the face plane of frame F, standing d in front (-D side)"""
    t = text(ch, (0, 0, 0), 1.0, depth, m, name, align="CENTER", bold=0.02)
    xs = [v.co.x for v in t.data.vertices]; zs = [v.co.z for v in t.data.vertices]; k = cap / max(max(zs) - min(zs), 0.4)
    xm, zm = (max(xs) + min(xs)) / 2, (max(zs) + min(zs)) / 2
    for v in t.data.vertices: v.co = F.P(uc + (v.co.x - xm) * k, d - v.co.y, zc + (v.co.z - zm) * k)
    return t


def word(F, s, u0, zc, cap, d, m, tag, out, gap=0.72):
    """plain capitals left to right from u0 (each glyph cap*gap apart); returns the end u"""
    u = u0
    for i, ch in enumerate(s):
        if ch != " ": out.append(letter(F, ch, u + cap * gap / 2, zc, cap, d, m, "%s%d" % (tag, i)))
        u += cap * gap
    return u


def stripes(col, joint, width, vertical, size=0.012):
    """flat colour with thin joint lines every `width` metres, vertical or horizontal in the face plane"""
    def f(nt, c):
        N, Lk = nt.nodes, nt.links.new
        uv = N.new("ShaderNodeUVMap"); uv.uv_map = "TileUV"
        br = N.new("ShaderNodeTexBrick"); br.offset = 0.0; br.offset_frequency = 1
        br.inputs["Color1"].default_value = (*L(col), 1); br.inputs["Color2"].default_value = (*L(col), 1)
        br.inputs["Mortar"].default_value = (*L(joint), 1); br.inputs["Scale"].default_value = 1.0; br.inputs["Mortar Size"].default_value = size
        br.inputs["Brick Width"].default_value = width if vertical else 400.0
        br.inputs["Row Height"].default_value = 400.0 if vertical else width
        Lk(uv.outputs[0], br.inputs["Vector"]); return br.outputs["Color"]
    return f
