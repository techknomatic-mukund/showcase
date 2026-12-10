"""
Nested worlds: 8 sub-models (inside the 4 main interiors) + 4 deep models (inside four of the sub-models).
Each has an exterior GLB (<id>.glb, Entry empty on the door, front = -Y) and an interior GLB (int_<id>.glb, Start empty, faces +Y).
    python blender/build_nested.py [name ...]
"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(__file__))
import bpy, bmesh  # noqa
from mathutils import Vector, noise  # noqa
from build_assets import OUT, activate, bake_transform, box, colour_attr, cyl, ctx, reset, smooth, torus  # noqa
from build_worlds import cut, join, sphere  # noqa
from build_360 import mset, vc_material, crystal, disc, bm_object, flip, empty, emit, squash, _join_bm  # noqa

PI, TAU = math.pi, math.tau
G = lambda M: {'Hull': M['hull'], 'Hull2': M['hull2'], 'Accent': M['acc'], 'Accent2': M['acc2'], 'Crystal': M['crystal']}


def finish(fname, M, L, extras=(), empties=()):
    """L: dict of material-key -> list of objects."""
    uv = {'Hull': True}
    groups = {k: (v, G(M)[k], uv.get(k, False)) for k, v in L.items() if v}
    emit(fname, groups, extras=extras, empties=empties)


def door(R, w=2.6, h=3.2, depth=2.6):
    return box((w, depth * 2, h), (0, -R, h / 2), b=0)


def frame(R, w=2.6, h=3.2):
    return [box((0.2, 0.12, h + 0.2), (-w / 2 - 0.1, -R - 0.05, h / 2), b=0), box((0.2, 0.12, h + 0.2), (w / 2 + 0.1, -R - 0.05, h / 2), b=0),
            box((w + 0.4, 0.12, 0.2), (0, -R - 0.05, h + 0.1), b=0)]


def ext(fname, R, H=(), H2=(), A=(), A2=(), C=(), extras=()):
    M = mset()
    finish(fname, M, {'Hull': list(H), 'Hull2': list(H2), 'Accent': list(A) + frame(R), 'Accent2': list(A2), 'Crystal': list(C)}, extras, [('Entry', (0, -R - 0.1, 1.6), (0, 0, 0))])


def ring_of(n, r, z, fn):
    return [fn(k * TAU / n, r * math.cos(k * TAU / n), r * math.sin(k * TAU / n), z) for k in range(n)]


def inward(p, target=(0, 0, 0)):
    d = (Vector(target) - Vector(p)).normalized()
    return d.to_track_quat('Z', 'Y').to_euler()


# ============================================================ EXTERIORS (small, hollow niche at the door)
def x_prism():
    reset(); body = sphere(4.2, (0, 0, 0), 32, 16); cut(body, door(4.2))
    C = [crystal((5.0 * math.cos(a), 5.0 * math.sin(a), 1.6), 0.7, 2.6 + (k % 3), rot=(0.25 * math.cos(a), 0.25 * math.sin(a), 0)) for k, a in enumerate([0.7 + k * 0.75 for k in range(8)])]
    C += [crystal((0, 0, 4.2), 1.0, 2.0)]
    ext('prism', 4.2, H=[body], C=C, A=[torus(4.35, 0.08, (0, 0, 0.1), maj_seg=48, min_seg=6)])


def x_well():
    reset(); drum = cyl(3.4, 5.4, (0, 0, 2.7), verts=32, b=0); cut(drum, door(3.4))
    base = cyl(4.4, 0.6, (0, 0, 0.3), verts=32, b=0)
    rings = [torus(5.2, 0.12, (0, 0, 3.0), rot=(0.5, 0, 0), maj_seg=64, min_seg=6), torus(5.8, 0.1, (0, 0, 3.0), rot=(-0.4, 0.5, 0), maj_seg=64, min_seg=6)]
    orbit = join(rings, 'Orbit', mset()['acc2'], origin=(0, 0, 3.0))
    ext('well', 3.4, H=[drum], H2=[base], A=[torus(3.5, 0.1, (0, 0, 5.4), maj_seg=32, min_seg=6), sphere(0.7, (0, 0, 6.2), 16, 8)], extras=[orbit])


def x_spore():
    reset(); stem = cyl(2.6, 4.8, (0, 0, 2.4), verts=24, r2=2.2, b=0); cut(stem, door(2.6))
    cap = squash(sphere(1, (0, 0, 5.6), 32, 16), (5.4, 5.4, 2.6))
    spots = [squash(sphere(0.5, (3.2 * math.cos(a), 3.2 * math.sin(a), 6.7 - 0.25 * k), 10, 6), (1, 1, 0.5)) for k, a in enumerate([k * 0.9 for k in range(7)])]
    gills = [cyl(0.12, 2.6, (2.6 * math.cos(k * 0.5), 2.6 * math.sin(k * 0.5), 1.9), verts=6, b=0) for k in range(0)]
    ext('spore', 2.6, H=[stem], H2=[cap], A=spots, A2=[cyl(0.5, 1.2, (-3.2, -3.0, 0.6), verts=8, r2=0.1, b=0), cyl(0.4, 1.0, (3.6, -2.4, 0.5), verts=8, r2=0.1, b=0)])


def x_tide():
    reset(); dome = sphere(4.4, (0, 0, 0.8), 32, 16); cut(dome, door(4.4)); ring = cyl(5.2, 0.9, (0, 0, 0.45), verts=40, b=0)
    fins = [box((0.3, 2.4, 3.0), (5.2 * math.cos(a), 5.2 * math.sin(a), 1.8), rot=(0, 0, a + PI / 2)) for a in [k * TAU / 5 + 0.5 for k in range(5)]]
    ext('tide', 4.4, H=[dome], H2=[ring] + fins, A=[torus(5.25, 0.1, (0, 0, 0.95), maj_seg=64, min_seg=6)], A2=[sphere(0.5, (0, 0, 5.4), 12, 8)])


def x_pod():
    reset(); body = squash(sphere(1, (0, 0, 2.7), 32, 16), (3.6, 4.8, 2.7)); cut(body, door(4.6, depth=3.0))
    legs = [box((0.4, 0.4, 2.0), (sx * 2.6, sy * 2.6, 1.0), rot=(0, 0, 0)) for sx in (-1, 1) for sy in (-1, 1)]
    eng = [cyl(0.9, 1.6, (0, 5.4, 2.7), verts=16, rot=(PI / 2, 0, 0), b=0)]
    ext('pod', 4.6, H=[body], H2=legs + eng, A=[box((0.1, 5.0, 0.2), (-3.5, 0, 3.4), b=0), box((0.1, 5.0, 0.2), (3.5, 0, 3.4), b=0)], A2=[disc(0.75, (0, 6.3, 2.7), 16, 0.1, rot=(PI / 2, 0, 0))])


def x_hydro():
    reset(); body = box((7, 7, 3.4), (0, 0, 1.7)); cut(body, door(3.5, depth=3.0))
    roof = box((7.4, 7.6, 0.3), (0, 0, 4.6), rot=(0.0, 0.0, 0)); glass = [box((7.0, 3.8, 0.2), (0, -1.9 + 0.2, 4.0 + 0.9), rot=(0.4, 0, 0)), box((7.0, 3.8, 0.2), (0, 1.9, 4.9), rot=(-0.4, 0, 0))]
    planters = [box((0.9, 0.9, 0.5), (-2.6 + 1.3 * k, 3.9, 0.5)) for k in range(5)]
    ext('hydro', 3.5, H=[body], H2=[roof] + planters, C=glass, A=[sphere(0.42, (-2.6 + 1.3 * k, 3.9, 1.1), 10, 6) for k in range(5)])


def x_clock():
    reset(); drum = cyl(3.6, 4.4, (0, 0, 2.2), verts=32, b=0); cut(drum, door(3.6))
    teeth = [box((0.7, 0.7, 0.4), (4.6 * math.cos(k * TAU / 14), 4.6 * math.sin(k * TAU / 14), 5.2), rot=(0, 0, k * TAU / 14)) for k in range(14)]
    gear = join(teeth + [torus(4.4, 0.35, (0, 0, 5.2), maj_seg=48, min_seg=8), torus(2.0, 0.25, (0, 0, 5.2), maj_seg=32, min_seg=8)] + [box((4.4, 0.3, 0.3), (0, 0, 5.2), rot=(0, 0, k * PI / 3)) for k in range(3)], 'Orbit', mset()['acc2'], origin=(0, 0, 5.2))
    ext('clock', 3.6, H=[drum, cyl(3.9, 0.5, (0, 0, 4.5), verts=32, b=0)], H2=[cyl(4.2, 0.6, (0, 0, 0.3), verts=32, b=0)], A=[torus(3.65, 0.07, (0, 0, 3.6), maj_seg=48, min_seg=6)], extras=[gear])


def x_mirror():
    reset(); body = box((6, 6, 4.4), (0, 0, 2.2)); cut(body, door(3.0, depth=3.2))
    C = [box((0.2, 2.4, 6.4), (4.4 * math.cos(a), 4.4 * math.sin(a) + 0.8, 3.2), rot=(0.12, 0, a + PI / 2)) for a in [k * 0.9 + 0.6 for k in range(7) if (0.6 + k * 0.9) % TAU < 5.4]]
    ext('mirror', 3.0, H=[body], C=C, H2=[box((6.6, 6.6, 0.4), (0, 0, 0.2))], A=[box((6.2, 0.1, 0.14), (0, 0.0, 4.5), b=0)])


def x_shard():
    reset(); oct_ = crystal((0, 0, 4.2), 3.2, 4.4); cut(oct_, door(2.9, w=2.4, h=3.0, depth=2.6))
    orbs = [crystal((5.2 * math.cos(a), 5.2 * math.sin(a), 3.5 + 0.8 * math.sin(a * 2)), 0.5, 1.2) for a in [k * TAU / 7 for k in range(7)]]
    orbit = join(orbs, 'Orbit', mset()['crystal'], origin=(0, 0, 4.0))
    ext('shard', 2.9, H=[cyl(2.2, 0.7, (0, 0, 0.35), verts=6, b=0)], C=[oct_], A=[torus(3.3, 0.07, (0, 0, 0.8), maj_seg=48, min_seg=6)], extras=[orbit])


def x_core():
    reset(); bulb = sphere(3.6, (0, 0, 3.6), 32, 16); cut(bulb, door(3.4, depth=2.6)); base = cyl(2.0, 0.8, (0, 0, 0.4), verts=24, r2=1.4, b=0)
    orbit = join([torus(4.6, 0.1, (0, 0, 3.6), rot=(0.9, 0, 0), maj_seg=64, min_seg=6), torus(5.0, 0.08, (0, 0, 3.6), rot=(-0.7, 0.8, 0), maj_seg=64, min_seg=6)], 'Orbit', mset()['acc'], origin=(0, 0, 3.6))
    ext('core', 3.4, H=[bulb], H2=[base, cyl(0.5, 1.2, (0, 0, 7.5), verts=12, b=0)], A=[torus(3.65, 0.07, (0, 0, 3.6), rot=(PI / 2, 0, 0), maj_seg=48, min_seg=6)], extras=[orbit])


def x_reactor():
    reset(); drum = cyl(3.8, 5.0, (0, 0, 2.5), verts=24, b=0); cut(drum, door(3.8))
    pipes = [cyl(0.35, 4.6, (3.0 * math.cos(a), 3.0 * math.sin(a) + 0.8, 5.0 + 1.5), verts=8, b=0) for a in (0.9, 2.2, 3.6)]
    ext('reactor', 3.8, H=[drum, cyl(4.2, 0.5, (0, 0, 0.25), verts=24, b=0)], H2=pipes, A=[torus(3.85, 0.1, (0, 0, z), maj_seg=48, min_seg=6) for z in (3.7, 4.5)] + [cyl(1.2, 0.3, (0, 0, 5.2), verts=16, b=0)], A2=[sphere(0.5, (0, 0, 6.3), 10, 6)])


def x_time():
    reset(); disc_ = cyl(4.0, 4.0, (0, 0, 2.0), verts=32, b=0); cut(disc_, door(4.0))
    teeth = [box((0.8, 0.8, 4.0), (4.3 * math.cos(k * TAU / 16), 4.3 * math.sin(k * TAU / 16), 2.0), rot=(0, 0, k * TAU / 16)) for k in range(16) if abs(((k * TAU / 16) - 3 * PI / 2 + PI) % TAU - PI) > 0.55]
    ext('time', 4.0, H=[disc_], H2=teeth, A=[torus(3.0, 0.12, (0, 0, 4.05), maj_seg=48, min_seg=6)] + [box((0.1, 2.6, 0.08), (0, 1.0, 4.1), rot=(0, 0, a), b=0) for a in (0.4, 2.2)], A2=[sphere(0.4, (0, 0, 4.4), 10, 6)])


# ============================================================ INTERIORS
def room(R, h, M, verts=48):
    r = cyl(R, h, (0, 0, h / 2), verts=verts, b=0); flip(r); return r


def pad_rings(A, rs, z=0.03):
    A += [torus(r, 0.07, (0, 0, z), maj_seg=64, min_seg=6) for r in rs]


def spokes(A, n, r0, r1, z=0.03):
    for k in range(n):
        a = k * TAU / n; m = (r0 + r1) / 2
        A.append(box((0.1, r1 - r0, 0.03), (m * math.cos(a), m * math.sin(a), z), rot=(0, 0, a + PI / 2), b=0))


def i_prism():
    reset(); M = mset(); rnd = random.Random(2); A, A2, C = [], [], []
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=11)
    for v in bm.verts:
        v.co = v.co * (1 + rnd.uniform(-0.1, 0.1)); v.co.z *= 0.85
        if v.co.z < 0.0: v.co.z = 0.0
    for f in bm.faces: f.normal_flip()
    bm.normal_update()
    shell = bm_object('Rock', bm, vc_material('Rock'))
    colour_attr(shell, lambda co: Vector((0.16, 0.09, 0.3)).lerp(Vector((0.35, 0.15, 0.5)), min(1, abs(noise.noise(co * 0.4)) * 2)))
    for k in range(26):
        t, u = rnd.uniform(0, TAU), rnd.uniform(0.15, 0.95); p = Vector((9.6 * math.cos(t) * (1 - u * 0.2), 9.6 * math.sin(t) * (1 - u * 0.2), u * 8.8))
        c = crystal(p, rnd.uniform(0.5, 1.3), rnd.uniform(2, 4.8), rot=inward(p, (0, 0, 4))); (A if k % 3 else A2 if k % 3 == 1 else C).append(c)
    pad_rings(A, (3, 6)); spokes(A, 12, 1.5, 7)
    H2 = [cyl(1.6, 0.7, (0, 5, 0.35), verts=6, b=0)]
    finish('int_prism', M, {'Hull2': H2, 'Accent': A, 'Accent2': A2, 'Crystal': C}, extras=[shell], empties=[('Start', (0, -7, 1.7), (0, 0, 0))])


def i_well():
    reset(); M = mset(); H, H2, A, A2 = [room(12, 15, M)], [], [], []
    pad_rings(A, (4, 8, 11)); spokes(A, 16, 2, 11.5)
    discs = [cyl(2.4, 0.5, (7 * math.cos(a), 7 * math.sin(a), 2.5 + k * 1.4), verts=24, b=0) for k, a in enumerate([0.5 + k * 1.3 for k in range(5)])]
    for d in discs: H2.append(d)
    A += [torus(2.4, 0.06, (7 * math.cos(a), 7 * math.sin(a), 2.78 + k * 1.4), maj_seg=32, min_seg=6) for k, a in enumerate([0.5 + k * 1.3 for k in range(5)])]
    rings = [torus(5.5, 0.18, (0, 4.5, 7), rot=(0.5, 0, 0.2), maj_seg=64), torus(4.2, 0.14, (0, 4.5, 7), rot=(-0.6, 0.6, 0), maj_seg=64), torus(3.0, 0.1, (0, 4.5, 7), rot=(0.1, -0.7, 0.5), maj_seg=48)]
    orbit = join(rings, 'Orbit', M['acc2'], origin=(0, 4.5, 7)); A.append(sphere(1.1, (0, 4.5, 7), 24, 12))
    finish('int_well', M, {'Hull': H, 'Hull2': H2, 'Accent': A}, extras=[orbit], empties=[('Start', (0, -7, 1.7), (0, 0, 0))])


def i_spore():
    reset(); M = mset(); rnd = random.Random(8); H, H2, A, A2 = [], [], [], []
    dome = room(11, 11, M, 40); H.append(dome); pad_rings(A2, (3, 6.5, 9.5))
    for _ in range(34):
        t, r = rnd.uniform(0, TAU), rnd.uniform(2, 9.5); x, y = r * math.cos(t), r * math.sin(t)
        if abs(x) < 1.8 and y < -3: continue
        h = rnd.uniform(1.4, 5.5); H2.append(cyl(rnd.uniform(0.18, 0.4), h, (x, y, h / 2), verts=6, b=0))
        cap = squash(sphere(1, (x, y, h), 14, 8), (rnd.uniform(0.8, 1.9),) * 2 + (0.6,)); (A if rnd.random() < 0.55 else A2).append(cap)
    H2.append(cyl(2.0, 1.0, (0, 5, 0.5), verts=20, b=0)); A.append(torus(2.0, 0.07, (0, 5, 1.02), maj_seg=40, min_seg=6))
    finish('int_spore', M, {'Hull': H, 'Hull2': H2, 'Accent': A, 'Accent2': A2}, empties=[('Start', (0, -7, 1.7), (0, 0, 0))])


def i_tide():
    reset(); M = mset(); H, H2, A, A2, C = [room(12, 12, M)], [], [], [], []
    pool = cyl(6.5, 0.2, (0, 4, -0.1), verts=48, b=0); A2.append(disc(6.3, (0, 4, 0.03), 48, 0.05)); A.append(torus(6.5, 0.14, (0, 4, 0.1), maj_seg=64))
    for k in range(10):
        a = k * TAU / 10 + 0.3; C.append(cyl(0.45, 8 + (k % 3), (10 * math.cos(a), 10 * math.sin(a), 5), verts=8, r2=0.2, b=0)); A.append(torus(0.55, 0.05, (10 * math.cos(a), 10 * math.sin(a), 1.5 + (k % 4) * 2), maj_seg=16, min_seg=5))
    for k in range(5):
        a = k * TAU / 5; H2.append(cyl(1.0, 1.2, (3.2 * math.cos(a), 4 + 3.2 * math.sin(a), 0.6), verts=12, b=0))
    for k in range(8): A2.append(sphere(0.25, (math.cos(k * 1.1) * 5, 4 + math.sin(k * 1.1) * 4, 2 + (k % 4) * 1.1), 8, 5))
    finish('int_tide', M, {'Hull': H, 'Hull2': H2 + [pool], 'Accent': A, 'Accent2': A2, 'Crystal': C}, empties=[('Start', (0, -8, 1.7), (0, 0, 0))])


def i_pod():
    reset(); M = mset(); H, H2, A, A2 = [], [], [], []
    H += [box((6.0, 12.0, 0.4), (0, 4, -0.2), b=0), box((6.0, 12.0, 0.4), (0, 4, 3.4), b=0), box((0.4, 12, 3.6), (-3.0, 4, 1.7), b=0), box((0.4, 12, 3.6), (3.0, 4, 1.7), b=0), box((6, 0.4, 3.6), (0, -2.2, 1.7), b=0), box((6, 0.4, 3.6), (0, 10.2, 1.7), b=0)]
    for o in H[1:]: pass
    # H are outward-facing; use thin walls with both sides visible via a second inward copy would be heavy, so rebuild as a flipped room box
    reset(); M = mset(); H, H2, A, A2 = [], [], [], []
    shell = box((6, 12, 3.6), (0, 4, 1.8), b=0); flip(shell); H.append(shell)
    for k in range(3):
        for s in (-1, 1):
            H2.append(box((1.3, 1.5, 0.7), (s * 2.0, 0.6 + k * 3.2, 0.5))); H2.append(box((1.3, 0.3, 1.2), (s * 2.0, 1.3 + k * 3.2, 1.2)))
            A2.append(box((0.08, 1.4, 0.08), (s * 2.9, 0.6 + k * 3.2, 1.8), b=0))
    A += [box((0.1, 11, 0.3), (-2.95, 4, 2.4), b=0), box((0.1, 11, 0.3), (2.95, 4, 2.4), b=0), box((0.2, 11, 0.04), (0, 4, 0.03), b=0)]
    A2 += [box((3.0, 0.1, 1.4), (0, 9.95, 1.8), b=0)]
    finish('int_pod', M, {'Hull': H, 'Hull2': H2, 'Accent': A, 'Accent2': A2}, empties=[('Start', (0, -1.0, 1.7), (0, 0, 0))])


def i_hydro():
    reset(); M = mset(); H, H2, A, A2, C = [], [], [], [], []
    shell = box((10, 18, 6), (0, 6, 3), b=0); flip(shell); H.append(shell)
    for s in (-1, 1):
        for k in range(4):
            y = 0.5 + k * 3.6; H2.append(box((2.6, 2.8, 0.7), (s * 3.2, y, 0.35)))
            for j in range(4): A.append(cyl(0.12, 1.0 + 0.3 * (j % 2), (s * 3.2 + (j - 1.5) * 0.55, y, 1.1), verts=6, r2=0.3, b=0)) if False else A2.append(sphere(0.3, (s * 3.2 + (j - 1.5) * 0.6, y + ((j % 2) - 0.5), 0.95), 8, 5))
            A.append(box((2.6, 0.12, 0.1), (s * 3.2, y, 4.8), b=0))
    A += [box((0.3, 18, 0.04), (0, 6, 0.03), b=0)] + [box((9.6, 0.1, 0.1), (0, 1 + k * 4, 5.9), b=0) for k in range(4)]
    C += [cyl(0.5, 5.6, (0, 15, 2.8), verts=10, b=0), sphere(1.4, (0, 15, 6.4), 20, 10)]
    finish('int_hydro', M, {'Hull': H, 'Hull2': H2, 'Accent': A, 'Accent2': A2, 'Crystal': C}, empties=[('Start', (0, -3.5, 1.7), (0, 0, 0))])


def i_clock():
    reset(); M = mset(); H, H2, A, A2 = [room(13, 15, M)], [], [], []
    pad_rings(A, (4, 8, 12)); spokes(A, 12, 1, 12.5)
    def gear(c, R, z, n=14, t=0.6):
        ps = [box((t * 1.3, t * 1.3, 0.5), (c[0] + (R + 0.4) * math.cos(k * TAU / n), c[1] + (R + 0.4) * math.sin(k * TAU / n), z), rot=(0, 0, k * TAU / n)) for k in range(n)]
        ps += [torus(R, 0.3, (c[0], c[1], z), maj_seg=48, min_seg=8)] + [box((2 * R, 0.25, 0.25), (c[0], c[1], z), rot=(0, 0, k * PI / 3)) for k in range(3)]
        return ps
    g1 = join(gear((0, 5), 4.2, 8, 16), 'Orbit', M['acc2'], origin=(0, 5, 8))
    H2 += gear((-8.5, 0), 2.4, 3.0, 10, 0.5) + gear((8.5, 0), 2.0, 5.0, 9, 0.45) + gear((0, 12.4), 2.6, 4.0, 11, 0.5)
    H2 += [cyl(0.3, 6, (0, 5, 8), verts=10, b=0), cyl(1.0, 1.0, (0, 5, 0.5), verts=16, b=0)]
    pend = [cyl(0.05, 6, (-7, 8, 9), verts=6, b=0), sphere(0.7, (-7, 8, 5.8), 14, 8)]; A += pend
    finish('int_clock', M, {'Hull': H, 'Hull2': H2, 'Accent': A, 'Accent2': A2}, extras=[g1], empties=[('Start', (0, -9, 1.7), (0, 0, 0))])


def i_mirror():
    reset(); M = mset(); rnd = random.Random(5); H, H2, A, C = [], [], [], []
    shell = box((18, 18, 12), (0, 0, 6), b=0); flip(shell); H.append(shell); pad_rings(A, (3, 6)); spokes(A, 8, 1, 7)
    for _ in range(26):
        a, r = rnd.uniform(0, TAU), rnd.uniform(4, 8.5); x, y = r * math.cos(a), r * math.sin(a)
        if abs(x) < 2 and y < -2: continue
        C.append(box((rnd.uniform(1.0, 2.2), 0.12, rnd.uniform(2.5, 5.5)), (x, y, rnd.uniform(2.5, 6.5)), rot=(rnd.uniform(-.2, .2), rnd.uniform(-.2, .2), rnd.uniform(0, PI)), b=0))
    H2 += [cyl(1.4, 0.8, (0, 3, 0.4), verts=6, b=0)]; C.append(crystal((0, 3, 4.5), 1.0, 3.6)); A.append(torus(1.5, 0.06, (0, 3, 0.82), maj_seg=40, min_seg=6))
    A += [box((17.6, 0.1, 0.12), (0, 8.9, 11.5), b=0), box((17.6, 0.1, 0.12), (0, -8.9, 11.5), b=0)]
    finish('int_mirror', M, {'Hull': H, 'Hull2': H2, 'Accent': A, 'Crystal': C}, empties=[('Start', (0, -7, 1.7), (0, 0, 0))])


def i_shard():
    reset(); M = mset(); rnd = random.Random(6); A, A2, C = [], [], []
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=9)
    for v in bm.verts:
        v.co.z *= 1.3
        if v.co.z < 0: v.co.z = 0
    for f in bm.faces: f.normal_flip()
    bm.normal_update(); shell = bm_object('Rock', bm, vc_material('Rock')); colour_attr(shell, lambda co: Vector((0.1, 0.08, 0.25)).lerp(Vector((0.3, 0.2, 0.55)), co.z / 11))
    for k in range(22):
        t, u = rnd.uniform(0, TAU), rnd.uniform(0.1, 0.9); p = Vector((7.8 * math.cos(t), 7.8 * math.sin(t), u * 10)); C.append(crystal(p, rnd.uniform(0.4, 1.0), rnd.uniform(2, 4), rot=inward(p, (0, 0, 5))))
    pad_rings(A, (2.5, 5)); spokes(A, 6, 1, 6)
    fl = [crystal((rnd.uniform(-3, 3), rnd.uniform(-1, 6), rnd.uniform(3, 8)), rnd.uniform(0.2, 0.5), rnd.uniform(0.6, 1.4), rot=(rnd.random() * 3, rnd.random() * 3, 0)) for _ in range(14)]
    spin = join(fl, 'Spin', M['acc2'], origin=(0, 2.5, 5.5)); A.append(crystal((0, 2.5, 5.5), 1.0, 2.4))
    finish('int_shard', M, {'Accent': A, 'Crystal': C}, extras=[shell, spin], empties=[('Start', (0, -5.5, 1.7), (0, 0, 0))])


def i_core():
    reset(); M = mset(); H, H2, A, A2 = [], [], [], []
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=20, radius=8)
    for v in bm.verts:
        if v.co.z < -0.0: v.co.z = 0
    for f in bm.faces: f.normal_flip()
    bm.normal_update(); shell = bm_object('Hull', bm, M['hull']); 
    pad_rings(A, (2.5, 4.5, 6.5)); spokes(A, 10, 1, 7)
    rings = [torus(3.2, 0.14, (0, 3.5, 4.2), rot=(0.9, 0, 0), maj_seg=64), torus(3.9, 0.1, (0, 3.5, 4.2), rot=(-0.7, 0.8, 0), maj_seg=64), torus(2.5, 0.1, (0, 3.5, 4.2), rot=(0.2, -0.6, 0.9), maj_seg=48)]
    orbit = join(rings, 'Orbit', M['acc2'], origin=(0, 3.5, 4.2)); A.append(sphere(1.0, (0, 3.5, 4.2), 24, 12)); H2.append(cyl(1.3, 0.8, (0, 3.5, 0.4), verts=20, b=0))
    finish('int_core', M, {'Hull2': H2, 'Accent': A}, extras=[shell, orbit], empties=[('Start', (0, -5.0, 1.7), (0, 0, 0))])


def i_reactor():
    reset(); M = mset(); H, H2, A, A2 = [room(9, 17, M, 32)], [], [], []
    pad_rings(A, (3, 6, 8.2)); H2 += [cyl(2.2, 1.0, (0, 3, 0.5), verts=24, b=0), cyl(1.1, 13, (0, 3, 7.5), verts=16, b=0)]
    A += [torus(1.15, 0.1, (0, 3, 1.5 + k * 2.2), maj_seg=32, min_seg=6) for k in range(6)] + [cyl(0.6, 13, (0, 3, 7.5), verts=12, b=0)]
    cat = torus(7.6, 0.18, (0, 0, 6.5), maj_seg=64); H2.append(cat); A2 += [torus(7.45, 0.05, (0, 0, 6.7), maj_seg=64, min_seg=6)]
    for k in range(8): a = k * TAU / 8; H2.append(box((0.5, 0.5, 6.5), (7.6 * math.cos(a), 7.6 * math.sin(a), 3.25)))
    spin = [torus(3.0, 0.1, (0, 3, 4 + k * 3), rot=(0.4 * k, 0.3, 0), maj_seg=48, min_seg=6) for k in range(3)]
    orbit = join(spin, 'Orbit', M['acc2'], origin=(0, 3, 7.5))
    finish('int_reactor', M, {'Hull': H, 'Hull2': H2, 'Accent': A, 'Accent2': A2}, extras=[orbit], empties=[('Start', (0, -6.5, 1.7), (0, 0, 0))])


def i_time():
    reset(); M = mset(); H, H2, A, A2 = [], [], [], []
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=20, radius=9)
    for v in bm.verts:
        if v.co.z < 0: v.co.z = 0
    for f in bm.faces: f.normal_flip()
    bm.normal_update(); shell = bm_object('Hull', bm, M['hull']); pad_rings(A, (2, 4, 6, 8)); spokes(A, 12, 1, 8.5)
    n = [torus(1.8 + k * 1.1, 0.07 + 0.01 * k, (0, 3.5, 4.5), rot=(0.25 * k, 0.4 * k, 0), maj_seg=64, min_seg=6) for k in range(4)]
    spin = join(n, 'Orbit', M['acc2'], origin=(0, 3.5, 4.5))
    A += [cyl(1.0, 1.5, (0, 3.5, 3.6), verts=16, r2=0.1, rot=(0, 0, 0), b=0), cyl(1.0, 1.5, (0, 3.5, 5.4), verts=16, r2=0.1, rot=(PI, 0, 0), b=0)]
    H2 += [cyl(1.8, 0.6, (0, 3.5, 0.3), verts=24, b=0), cyl(1.8, 0.6, (0, 3.5, 8.6), verts=24, b=0)] + [cyl(0.12, 8, (1.7 * math.cos(a), 3.5 + 1.7 * math.sin(a), 4.3), verts=6, b=0) for a in (0.5, 2.6, 4.7)]
    finish('int_time', M, {'Hull2': H2, 'Accent': A, 'Accent2': A2}, extras=[shell, spin], empties=[('Start', (0, -6.0, 1.7), (0, 0, 0))])


ALL = dict(prism=(x_prism, i_prism), well=(x_well, i_well), spore=(x_spore, i_spore), tide=(x_tide, i_tide), pod=(x_pod, i_pod), hydro=(x_hydro, i_hydro),
           clock=(x_clock, i_clock), mirror=(x_mirror, i_mirror), shard=(x_shard, i_shard), core=(x_core, i_core), reactor=(x_reactor, i_reactor), time=(x_time, i_time))

if __name__ == '__main__':
    want = sys.argv[1:] or list(ALL)
    for n in want:
        for fn in ALL[n]:
            try:
                fn()
            except Exception as e:
                import traceback; print('FAILED', fn.__name__, e); traceback.print_exc()
    print('nested done')
