# Copy of ../savivaldybe/civickit.py (lmcivic owns the original; this copy is lmsport's). Helpers on top of blendkit: ground from a sampled grid,
# windows as proud frame + glass boxes on a facade frame, flat-roof parapets.
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from blendkit import *


def grid_ground(us, ns, rows, x2u):
    """rows[i][j] = ground (GY - y0) at n = ns[i], u = us[j]; x2u maps the model X to the sampled u"""
    def g(x, y):
        u, n = x2u(x), y
        fu = min(max((u - us[0]) / (us[1] - us[0]), 0), len(us) - 1.001); fn = min(max((n - ns[0]) / (ns[1] - ns[0]), 0), len(ns) - 1.001)
        i, j = int(fn), int(fu); a, b = fn - i, fu - j
        r0 = rows[i][j] * (1 - b) + rows[i][j + 1] * b; r1 = rows[i + 1][j] * (1 - b) + rows[i + 1][j + 1] * b
        return r0 * (1 - a) + r1 * a
    return g


def face(F, u0, u1, z0, z1, d, m, obj):
    """one quad in facade frame F at depth d, facing out (+D), whichever handedness F has"""
    p = [F.P(u0, d, z0), F.P(u1, d, z0), F.P(u1, d, z1), F.P(u0, d, z1)]
    if F.U.cross(F.Z).dot(F.D) < 0: p = p[::-1]
    quad(p, m, obj)


def window(F, u0, u1, z0, z1, frame="wframe", glass="glass", mull=True, d=0.0, sill=None):
    """a window on facade frame F (u along the wall, d out of the wall, z up): frame box, glass quad on it, mullion quad.
    Glass quads go to objects named 'q_<material>' (single-sided, not normal-recalculated)."""
    box(F, u0 - 0.08, u1 + 0.08, d - 0.02, d + 0.05, z0 - 0.08, z1 + 0.08, frame)
    face(F, u0, u1, z0, z1, d + 0.052, glass, "q_" + glass)
    if mull and u1 - u0 > 0.9:
        um = (u0 + u1) / 2; face(F, um - 0.04, um + 0.04, z0, z1, d + 0.056, frame, "q_" + frame)
    if sill:
        box(F, u0 - 0.12, u1 + 0.12, d - 0.02, d + 0.16, z0 - 0.14, z0 - 0.08, sill)


def parapet(poly, z, h, t, m):
    """coping beams round a closed plan polygon at height z"""
    n = len(poly)
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        beam((a[0], a[1], z + h / 2), (b[0], b[1], z + h / 2), h, t, m)
