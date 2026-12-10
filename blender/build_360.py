"""
Assets for the 360 explorer: a hub platform, four enterable exterior objects and four matching interiors.

    python blender/build_360.py        (needs the `bpy` module)

Conventions
- Blender Z-up, front = -Y (exporter -> three.js Y-up, front = +Z).
- Exteriors carry an empty `Entry` at the doorway; its front (-Y) is the outward normal.
- Interiors carry an empty `Start` (camera spawn, facing +Y = three -Z).
- Materials are named so the web app can recolour them per object:
    Hull (textured panels) · Hull2 · Accent · Accent2 · Crystal · Rock (vertex colours) · Membrane/Door (animated in JS)
- Animated nodes: `Spin` (about the view axis) and `Orbit` (about the vertical axis), origins already at their pivots.
- Meshes named `Exhibit_N` inside interiors are hoverable fictional "exhibits".
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
import bpy  # noqa: E402
import bmesh  # noqa: E402
from mathutils import Vector, noise  # noqa: E402

from build_assets import OUT, activate, bake_transform, box, colour_attr, cyl, ctx, export, make_mat, reset, smooth, torus  # noqa: E402
from build_worlds import cut, hull_material, hull_texture, join, link, sphere  # noqa: E402

PI = math.pi
TAU = math.tau


# ------------------------------------------------------------------ shared
def mset():
    return dict(
        hull=hull_material(hull_texture()),
        hull2=make_mat('Hull2', (0.30, 0.34, 0.50), metallic=0.5, rough=0.45),
        acc=make_mat('Accent', (0.02, 0.02, 0.03), emit=(0.13, 0.83, 0.93), strength=4.0),
        acc2=make_mat('Accent2', (0.02, 0.02, 0.03), emit=(1.0, 0.55, 0.2), strength=4.0),
        crystal=make_mat('Crystal', (0.05, 0.05, 0.08), metallic=0.2, rough=0.15, emit=(0.7, 0.8, 1.0), strength=2.5),
    )


def vc_material(name, rough=0.9):
    m = make_mat(name, (1, 1, 1), rough=rough)
    n = m.node_tree.nodes.new('ShaderNodeVertexColor')
    n.layer_name = 'Col'
    m.node_tree.links.new(n.outputs['Color'], m.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    return m


def crystal(loc, r, h, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1, location=loc, rotation=rot)
    o = ctx.object
    o.scale = (r, r, h)
    bake_transform(o)
    return o


def disc(radius, loc, verts=64, depth=0.06, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot, end_fill_type='TRIFAN')
    o = ctx.object
    bake_transform(o)
    return o


def bm_object(name, bm, material):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    ctx.collection.objects.link(o)
    me.materials.append(material)
    return o


def flip(o):
    activate(o)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.flip_normals()
    bpy.ops.object.mode_set(mode='OBJECT')


def exhibit(o, name, material):
    o.name = o.data.name = name
    o.data.materials.clear()
    o.data.materials.append(material)
    activate(o)
    bpy.ops.object.origin_set(type='ORIGIN_GEOMETRY', center='BOUNDS')
    smooth(o)
    return o


def squash(o, scale):
    """Scale an already-baked object about its own centre (sphere() bakes its location, so o.scale alone would scale about the world origin)."""
    activate(o)
    bpy.ops.object.origin_set(type='ORIGIN_GEOMETRY', center='BOUNDS')
    o.scale = scale
    bake_transform(o)
    return o


def empty(name, loc, rot=(0, 0, 0)):
    bpy.ops.object.empty_add(type='PLAIN_AXES', location=loc, rotation=rot)
    ctx.object.name = name
    return ctx.object


def emit(fname, groups, extras=(), empties=()):
    objs = []
    for name, (lst, mat, uv) in groups.items():
        if lst:
            objs.append(join(lst, name, mat, uv=uv))
    objs += list(extras)
    objs += [empty(n, loc, rot) for n, loc, rot in empties]
    export(objs, f'{fname}.glb')


# ------------------------------------------------------------------ hub
def hub():
    reset(); M = mset(); H, H2, A = [], [], []
    H += [cyl(9.5, 0.8, (0, 0, -0.4), verts=64), cyl(7.0, 1.2, (0, 0, -1.4), verts=64), cyl(3.0, 7.0, (0, 0, -5.5), verts=48, r2=6.5, b=0)]
    A += [torus(9.2, 0.1, (0, 0, 0.03), maj_seg=96), torus(6.0, 0.07, (0, 0, 0.03), maj_seg=96), torus(2.6, 0.06, (0, 0, 0.03), maj_seg=64)]
    for k in range(12):
        a = k * TAU / 12
        H2.append(box((0.5, 0.5, 1.2), (9.3 * math.cos(a), 9.3 * math.sin(a), 0.6), rot=(0, 0, a)))
        A.append(box((0.3, 0.3, 0.12), (9.3 * math.cos(a), 9.3 * math.sin(a), 1.25), b=0))
        A.append(box((0.08, 2.8, 0.03), (4.6 * math.cos(a), 4.6 * math.sin(a), 0.03), rot=(0, 0, a + PI / 2), b=0))
    emit('hub', {'Hull': (H, M['hull'], True), 'Hull2': (H2, M['hull2'], False), 'Accent': (A, M['acc'], False)})


# ------------------------------------------------------------------ 1. Aether Gate (portal)
def portal():
    reset(); M = mset(); H, H2, A, A2, S = [], [], [], [], []
    CZ = 12.0
    H.append(torus(11, 1.4, (0, 0, CZ), rot=(PI / 2, 0, 0), maj_seg=64, min_seg=12))
    for k in range(16):
        a = k * TAU / 16
        H2.append(box((2.8, 2.4, 2.2), (11 * math.cos(a), 0, CZ + 11 * math.sin(a)), rot=(0, -a, 0)))
    for y in (-0.95, 0.95):
        A.append(torus(9.6, 0.22, (0, y, CZ), rot=(PI / 2, 0, 0), maj_seg=96))
    A.append(torus(12.6, 0.1, (0, -1.5, CZ), rot=(PI / 2, 0, 0), maj_seg=96))
    for k in range(24):  # runes on the front face
        a = k * TAU / 24
        A.append(box((0.45, 0.1, 1.1), (11 * math.cos(a), -1.5, CZ + 11 * math.sin(a)), rot=(0, -a + PI / 2, 0), b=0))
    H += [cyl(6.5, 2.4, (0, 0, -0.4), verts=48), box((3.4, 3.4, 5.5), (-7.2, 0, 1.6), rot=(0, 0.25, 0)), box((3.4, 3.4, 5.5), (7.2, 0, 1.6), rot=(0, -0.25, 0))]
    A += [torus(6.2, 0.1, (0, 0, 0.9), maj_seg=64)]
    membrane = disc(9.5, (0, 0, CZ), 64, 0.05, rot=(PI / 2, 0, 0))
    membrane.name = membrane.data.name = 'Membrane'
    membrane.data.materials.append(M['acc'])
    spin = [crystal((17 * math.cos(k * TAU / 10), 0, CZ + 17 * math.sin(k * TAU / 10)), 0.9, 2.2, rot=(0, -k * TAU / 10, 0.4)) for k in range(10)]
    spin_obj = join(spin, 'Spin', M['crystal'], origin=(0, 0, CZ))
    emit('portal', {'Hull': (H, M['hull'], True), 'Hull2': (H2, M['hull2'], False), 'Accent': (A, M['acc'], False)},
         extras=[membrane, spin_obj], empties=[('Entry', (0, -0.6, CZ), (0, 0, 0))])


# ------------------------------------------------------------------ 2. Skyreach Isle (floating island)
def island():
    reset(); M = mset(); H, H2, A, A2 = [], [], [], []
    rnd = random.Random(21)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=4, radius=14)
    for v in bm.verts:
        n = v.co.normalized()
        d = noise.fractal(n * 2.4, 0.55, 2.0, 4)
        p = n * (14 + d * 2.4)
        if p.z > 0:
            p.z *= 0.17
        else:
            k = max(0.18, 1 + p.z / 24)
            p.x *= k; p.y *= k; p.z *= 1.45
        v.co = p
    rock = bm_object('Rock', bm, vc_material('Rock'))

    def tint(co):
        if co.z > 0.7:
            return Vector((0.07, 0.30, 0.22)).lerp(Vector((0.15, 0.45, 0.3)), 0.5 + 0.5 * noise.noise(co * 0.5))
        t = min(1.0, -co.z / 14)
        return Vector((0.22, 0.2, 0.27)).lerp(Vector((0.08, 0.07, 0.12)), t)

    colour_attr(rock, tint)
    smooth(rock, 50)

    # temple dome with an arched alcove (the entrance)
    dome = sphere(6.5, (0, 6.0, 2.2), 40, 20)
    cut(dome, box((4.6, 4.0, 7.2), (0, -0.4, 2.2 + 3.6), b=0))
    H.append(dome)
    H += [box((1.0, 1.5, 7.6), (-2.9, -0.9, 2.2 + 3.8)), box((1.0, 1.5, 7.6), (2.9, -0.9, 2.2 + 3.8)), box((7.2, 1.5, 1.0), (0, -0.9, 2.2 + 7.7))]
    A2.append(box((4.2, 0.1, 6.4), (0, 1.5, 2.2 + 3.2), b=0))
    A += [box((0.12, 0.1, 7.2), (-2.35, -1.7, 2.2 + 3.7), b=0), box((0.12, 0.1, 7.2), (2.35, -1.7, 2.2 + 3.7), b=0), box((5.0, 0.1, 0.12), (0, -1.7, 2.2 + 7.3), b=0)]
    H2.append(box((3.6, 12.0, 0.3), (0, -7.0, 2.1)))  # approach path
    for k in range(6):
        A.append(box((0.2, 0.2, 0.2), (-2.4 if k % 2 else 2.4, -2.5 - k * 1.8, 2.5), b=0))
    # crystal trees
    for _ in range(18):
        r, t = rnd.uniform(4, 11), rnd.uniform(0, TAU)
        x, y = r * math.cos(t), r * math.sin(t)
        if abs(x) < 4.5 and y < 3:
            continue
        h = rnd.uniform(2.5, 5.5)
        (A if rnd.random() < 0.6 else A2).append(cyl(rnd.uniform(0.5, 0.9), h, (x, y, 2.0 + h / 2), verts=6, r2=0.02, b=0))
    # floating islets (rock + a crystal each)
    islets = []
    for (x, y, z, sz) in ((-17, -8, 5, 2.6), (18, -5, 8, 2.0), (6, 17, 9, 3.0)):
        bm2 = bmesh.new()
        bmesh.ops.create_icosphere(bm2, subdivisions=2, radius=sz)
        for v in bm2.verts:
            v.co += Vector((rnd.uniform(-.3, .3), rnd.uniform(-.3, .3), rnd.uniform(-.3, .3)))
            v.co.z *= 0.7
            v.co += Vector((x, y, z))
        o = bm_object('Islet', bm2, vc_material('Rock'))
        colour_attr(o, lambda co: Vector((0.2, 0.19, 0.25)))
        smooth(o, 50)
        islets.append(o)
        A.append(crystal((x, y, z + sz * 0.9), 0.35, 1.0))
    emit('island', {'Hull': (H, M['hull'], True), 'Hull2': (H2, M['hull2'], False), 'Accent': (A, M['acc'], False), 'Accent2': (A2, M['acc2'], False)},
         extras=[rock, *islets], empties=[('Entry', (0, -2.4, 2.2 + 3.0), (0, 0, 0))])


# ------------------------------------------------------------------ 3. Wayfarer-7 (spaceship)
def ship():
    reset(); M = mset(); H, H2, A, A2 = [], [], [], []
    hull = squash(sphere(1, (0, 0, 7), 48, 24), (7, 26, 5))
    H.append(hull)
    H += [box((22, 10, 0.7), (-10, 6, 6.6), rot=(0, 0.08, 0.35)), box((22, 10, 0.7), (10, 6, 6.6), rot=(0, -0.08, -0.35)),
          box((3.4, 8, 3.2), (0, 2, 11.6)), box((2.4, 5, 1.6), (0, -3, 12.4), rot=(0.2, 0, 0)),
          box((1.4, 11, 2.2), (-10, 14, 8)), box((1.4, 11, 2.2), (10, 14, 8))]
    # docking bay
    bay = box((11, 8, 6.8), (0, -22, 4.2), b=0)
    cut(bay, box((7.8, 9.0, 4.6), (0, -23, 4.2), b=0))
    H.append(bay)
    for x in (-3.4, 0, 3.4):  # engines
        H2.append(cyl(2.0, 7, (x, 26, 7), verts=24, rot=(PI / 2, 0, 0), b=0))
        A2.append(disc(1.7, (x, 29.6, 7), 24, 0.2, rot=(PI / 2, 0, 0)))
    A2 += [torus(2.0, 0.12, (x, 29.4, 7), rot=(PI / 2, 0, 0), maj_seg=32, min_seg=6) for x in (-3.4, 0, 3.4)]
    for s in (-1, 1):
        A2.append(box((0.4, 9, 0.2), (s * 13, 6, 6.95), rot=(0, 0, s * -0.35), b=0))
    for k in range(10):  # hull stripes + nav lights
        A.append(box((0.12, 6, 0.1), (-4.6 if k % 2 else 4.6, -10 + k * 4.4, 10.4 - abs(k - 4.5) * 0.18), b=0))
    for (x, y, z) in ((-20, 9, 6.9), (20, 9, 6.9), (0, 2, 13.5)):
        A2.append(sphere(0.35, (x, y, z), 10, 6))
    # bay trim + inner glow
    A += [box((7.8, 0.12, 0.14), (0, -26.1, 6.6), b=0), box((7.8, 0.12, 0.14), (0, -26.1, 1.9), b=0),
          box((0.14, 0.12, 4.6), (-3.9, -26.1, 4.2), b=0), box((0.14, 0.12, 4.6), (3.9, -26.1, 4.2), b=0),
          box((6.4, 7.5, 0.05), (0, -23, 1.95), b=0)]
    emit('ship', {'Hull': (H, M['hull'], True), 'Hull2': (H2, M['hull2'], False), 'Accent': (A, M['acc'], False), 'Accent2': (A2, M['acc2'], False)},
         empties=[('Entry', (0, -26.8, 4.2), (0, 0, 0))])


# ------------------------------------------------------------------ 4. The Obelisk (mysterious tower)
def obelisk():
    reset(); M = mset(); H, H2, A, A2 = [], [], [], []
    base = cyl(9.0, 10.0, (0, 0, 5.0), verts=6, b=0)
    cut(base, box((4.6, 3.6, 7.6), (0, -7.4, 3.8), b=0))
    H += [base, cyl(6.0, 40.0, (0, 0, 30.0), verts=6, r2=1.8, b=0), cyl(11.0, 1.2, (0, 0, 0.6), verts=6, b=0), cyl(1.8, 12.0, (0, 0, 56.0), verts=6, r2=0.2, b=0)]
    A2.append(box((4.2, 0.1, 7.2), (0, -5.7, 3.8), b=0))
    for k in range(6):  # runes on the base and the shaft
        a = -PI / 2 + k * PI / 3
        ap = 9.0 * 0.866 + 0.05
        A.append(box((0.3, 0.12, 8.0), (ap * math.cos(a), ap * math.sin(a), 5.0), rot=(0, 0, a + PI / 2), b=0))
        for j in range(5):
            z = 14 + j * 8
            r = 6.0 - (z - 10) / 40 * 4.2
            q = r * 0.866 + 0.05
            A.append(box((1.5 + (j % 2) * 0.8, 0.12, 0.28), (q * math.cos(a), q * math.sin(a), z), rot=(0, 0, a + PI / 2), b=0))
    A += [box((4.8, 0.1, 0.14), (0, -9.1, 7.7), b=0), box((0.14, 0.1, 7.6), (-2.4, -9.1, 3.8), b=0), box((0.14, 0.1, 7.6), (2.4, -9.1, 3.8), b=0)]
    rings = [torus(12, 0.35, (0, 0, 24), rot=(0.4, 0, 0)), torus(10, 0.3, (0, 0, 32), rot=(-0.5, 0.3, 0)), torus(8, 0.25, (0, 0, 40), rot=(0.3, -0.4, 0))]
    orbit = join(rings, 'Orbit', M['acc2'], origin=(0, 0, 32))
    A.append(crystal((0, 0, 63), 1.6, 3.4))
    A.append(cyl(0.12, 60.0, (0, 0, 98.0), verts=8, b=0))
    emit('obelisk', {'Hull': (H, M['hull'], True), 'Hull2': (H2, M['hull2'], False), 'Accent': (A, M['acc'], False), 'Accent2': (A2, M['acc2'], False)},
         extras=[orbit], empties=[('Entry', (0, -8.9, 3.8), (0, 0, 0))])


# ------------------------------------------------------------------ interiors
def int_portal():
    reset(); M = mset(); H, H2, A, A2, C = [], [], [], [], []
    rnd = random.Random(4)
    H.append(cyl(46, 1.0, (0, 0, -0.5), verts=96, b=0))
    for r in (6, 12, 19, 27, 36):
        A.append(torus(r, 0.09, (0, 0, 0.03), maj_seg=96, min_seg=6))
    for k in range(16):
        a = k * TAU / 16
        A.append(box((0.12, 18, 0.03), (14 * math.cos(a), 14 * math.sin(a), 0.03), rot=(0, 0, a + PI / 2), b=0))
    for _ in range(40):  # crystal pillars
        r, t = rnd.uniform(16, 42), rnd.uniform(0, TAU)
        x, y = r * math.cos(t), r * math.sin(t)
        if abs(x) < 7 and y < 0:
            continue
        h = rnd.uniform(8, 32)
        C.append(cyl(rnd.uniform(0.9, 2.4), h, (x, y, h / 2), verts=6, r2=0.05, b=0))
    shards = [crystal((rnd.uniform(-34, 34), rnd.uniform(-10, 40), rnd.uniform(5, 28)), rnd.uniform(0.4, 1.1), rnd.uniform(1.0, 2.6), rot=(rnd.random() * 3, rnd.random() * 3, 0)) for _ in range(44)]
    spin = join(shards, 'Spin', M['crystal'], origin=(0, 12, 16))
    H2 += [cyl(3.4, 1.4, (0, 14, 0.7), verts=32), cyl(2.2, 0.6, (0, 14, 1.7), verts=32)]
    A += [torus(3.4, 0.07, (0, 14, 1.42), maj_seg=48), torus(2.2, 0.06, (0, 14, 2.03), maj_seg=48)]
    H += [torus(8, 0.9, (0, -22, 9), rot=(PI / 2, 0, 0), maj_seg=48, min_seg=10)]
    A.append(torus(7.2, 0.15, (0, -21.4, 9), rot=(PI / 2, 0, 0), maj_seg=64))
    ex0 = exhibit(sphere(1.5, (0, 14, 5.0), 24, 12), 'Exhibit_0', M['acc'])
    ex1 = exhibit(crystal((-9, 9, 3.2), 0.9, 2.2), 'Exhibit_1', M['acc2'])
    ex2 = exhibit(crystal((9, 9, 3.2), 0.9, 2.2), 'Exhibit_2', M['acc'])
    emit('int_portal', {'Hull': (H, M['hull'], True), 'Hull2': (H2, M['hull2'], False), 'Accent': (A, M['acc'], False), 'Crystal': (C, M['crystal'], False)},
         extras=[spin, ex0, ex1, ex2], empties=[('Start', (0, -14, 1.7), (0, 0, 0))])


def int_island():
    reset(); M = mset(); H2, A, A2 = [], [], []
    rnd = random.Random(12)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=4, radius=22)
    for v in bm.verts:
        n = v.co.normalized()
        d = noise.fractal(n * 3.1, 0.6, 2.0, 4)
        p = n * (22 + d * 2.6)
        p.z = p.z * 0.8 + 2
        if p.z < 0.2:
            p.z = 0.1 + noise.noise(Vector((p.x * 0.18, p.y * 0.18, 3))) * 0.9  # bumpy flat floor
        v.co = p
    for f in bm.faces:
        f.normal_flip()
    bm.normal_update()
    top = [f for f in bm.faces if f.calc_center_median().z > 15.5 and math.hypot(f.calc_center_median().x, f.calc_center_median().y) < 9]
    bmesh.ops.delete(bm, geom=top, context='FACES')  # oculus: open sky above
    cave = bm_object('Rock', bm, vc_material('Rock'))
    colour_attr(cave, lambda co: Vector((0.17, 0.15, 0.22)).lerp(Vector((0.07, 0.06, 0.11)), min(1, max(0, co.z / 18))) + Vector((1, 1, 1)) * 0.05 * noise.noise(co * 0.4))
    smooth(cave, 45)
    A.append(disc(8.0, (0, 6, 0.25), 48, 0.12))
    A.append(torus(8.1, 0.12, (0, 6, 0.3), maj_seg=64))
    stal = []
    for _ in range(46):
        d = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(0.45, 1)))
        d.normalize()
        p = Vector((0, 0, 2)) + Vector((d.x * 21, d.y * 21, d.z * 17.5))
        if math.hypot(p.x, p.y) < 8.5 and p.z > 14:
            continue
        h = rnd.uniform(2.5, 8)
        stal.append(cyl(rnd.uniform(0.5, 1.6), h, (p.x, p.y, p.z - h / 2 + 0.6), verts=7, r2=0.04, rot=(PI, 0, 0), b=0))
    rocks = bm_object('Stalactites', _join_bm(stal), vc_material('Rock'))
    colour_attr(rocks, lambda co: Vector((0.15, 0.13, 0.2)))
    for _ in range(34):  # glow mushrooms
        t, r = rnd.uniform(0, TAU), rnd.uniform(5, 17)
        x, y = r * math.cos(t), r * math.sin(t) + 4
        if math.hypot(x, y - 6) < 8.6 or y < -8:
            continue
        h = rnd.uniform(0.6, 2.2)
        H2.append(cyl(0.12, h, (x, y, h / 2 + 0.2), verts=6, b=0))
        cap = sphere(rnd.uniform(0.35, 0.8), (x, y, h + 0.2), 14, 8)
        squash(cap, (1, 1, 0.55))
        (A if rnd.random() < 0.6 else A2).append(cap)
    clus = [crystal((-9 + rnd.uniform(-1.6, 1.6), 6 + rnd.uniform(-1.6, 1.6), 1.4), rnd.uniform(0.5, 0.9), rnd.uniform(2.2, 4.6), rot=(rnd.uniform(-.4, .4), rnd.uniform(-.4, .4), 0)) for _ in range(6)]
    ex0 = exhibit(join(clus, 'tmp', M['acc']), 'Exhibit_0', M['acc'])
    H2.append(cyl(1.2, 1.2, (9, 8, 0.6), verts=16))
    ex1 = exhibit(sphere(0.8, (9, 8, 2.1), 20, 10), 'Exhibit_1', M['acc2'])
    ex2 = exhibit(crystal((0, 17, 3.6), 1.1, 3.4), 'Exhibit_2', M['acc'])
    emit('int_island', {'Hull2': (H2, M['hull2'], False), 'Accent': (A, M['acc'], False), 'Accent2': (A2, M['acc2'], False)},
         extras=[cave, rocks, ex0, ex1, ex2], empties=[('Start', (0, -12, 1.7), (0, 0, 0))])


def _join_bm(objs):
    """Merge several mesh objects into one bmesh (used for rock-like parts that carry vertex colours)."""
    bm = bmesh.new()
    for o in objs:
        bm.from_mesh(o.data)
    for o in objs:
        bpy.data.objects.remove(o, do_unlink=True)
    return bm


def int_ship():
    reset(); M = mset(); H, H2, A, A2 = [], [], [], []
    W, Y0, Y1, T = 9.25, -6.25, 20.25, 8.25
    H += [box((18.5, 26.5, 0.5), (0, 7, -0.25), b=0), box((18.5, 26.5, 0.5), (0, 7, T), b=0),
          box((0.5, 26.5, 8.5), (-W, 7, 4), b=0), box((0.5, 26.5, 8.5), (W, 7, 4), b=0), box((18.5, 0.5, 8.5), (0, Y0, 4), b=0),
          box((18.5, 0.5, 2.2), (0, Y1, 1.1), b=0), box((18.5, 0.5, 1.2), (0, Y1, 7.65), b=0),
          box((2.2, 0.5, 5.2), (-8.1, Y1, 4.8), b=0), box((2.2, 0.5, 5.2), (8.1, Y1, 4.8), b=0)]
    for k in range(8):
        y = -3 + k * 3.4
        H2.append(box((18.2, 0.5, 0.6), (0, y, 7.9)))
        H2 += [box((0.5, 0.6, 7.8), (-W + 0.3, y, 4)), box((0.5, 0.6, 7.8), (W - 0.3, y, 4))]
        A.append(box((2.6, 2.2, 0.05), (0, y + 1.7, 7.95), b=0))
    A += [box((0.12, 26, 0.04), (-8, 7, 0.03), b=0), box((0.12, 26, 0.04), (8, 7, 0.03), b=0), box((0.2, 26, 0.04), (0, 7, 0.03), b=0)]
    A += [box((14.2, 0.1, 0.12), (0, Y1 - 0.3, 2.25), b=0), box((14.2, 0.1, 0.12), (0, Y1 - 0.3, 7.15), b=0),
          box((0.12, 0.1, 5.0), (-7.1, Y1 - 0.3, 4.7), b=0), box((0.12, 0.1, 5.0), (7.1, Y1 - 0.3, 4.7), b=0)]
    for s in (-1, 1):  # console banks
        for k in range(4):
            y = 3 + k * 3.6
            H2.append(box((3.0, 2.4, 1.1), (s * 7.0, y, 0.55), rot=(0, 0, s * -0.25)))
            A.append(box((2.4, 0.08, 0.9), (s * 6.15, y - 0.1, 1.45), rot=(0.9, 0, s * -0.25), b=0))
    H2 += [cyl(1.6, 1.2, (-5, 13, 0.6), verts=24), cyl(1.6, 1.2, (5, 13, 0.6), verts=24), cyl(1.2, 1.0, (0, 9, 0.5), verts=24)]
    A += [torus(1.6, 0.06, (-5, 13, 1.22), maj_seg=40), torus(1.6, 0.06, (5, 13, 1.22), maj_seg=40), torus(1.2, 0.05, (0, 9, 1.02), maj_seg=32)]
    ex0 = exhibit(sphere(1.1, (-5, 13, 2.8), 20, 10), 'Exhibit_0', M['acc'])
    ex1 = exhibit(crystal((5, 13, 2.8), 0.6, 1.3), 'Exhibit_1', M['acc2'])
    ex2 = exhibit(box((1.6, 0.4, 0.9), (0, 9, 2.4), rot=(0, 0, 0.4)), 'Exhibit_2', M['acc'])
    emit('int_ship', {'Hull': (H, M['hull'], True), 'Hull2': (H2, M['hull2'], False), 'Accent': (A, M['acc'], False)},
         extras=[ex0, ex1, ex2], empties=[('Start', (0, -3.5, 1.7), (0, 0, 0))])


def int_obelisk():
    reset(); M = mset(); H, H2, A, A2 = [], [], [], []
    rnd = random.Random(30)
    wall = cyl(16, 42, (0, 0, 21), verts=48, b=0)
    H.append(wall)
    activate(wall)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.flip_normals(); bpy.ops.object.mode_set(mode='OBJECT')
    H.append(cyl(16, 0.6, (0, 0, -0.3), verts=48, b=0))
    for r in (3.5, 7.5, 11.5):
        A.append(torus(r, 0.07, (0, 0, 0.03), maj_seg=64, min_seg=6))
    for k in range(8):
        a = k * PI / 4
        A.append(box((0.1, 12, 0.03), (6 * math.cos(a), 6 * math.sin(a), 0.03), rot=(0, 0, a + PI / 2), b=0))
    for z in (9, 17, 25, 33):
        ring = cyl(15.9, 0.5, (0, 0, z), verts=48, b=0)
        cut(ring, cyl(12.6, 2.0, (0, 0, z), verts=48, b=0))
        H2.append(ring)
        A.append(torus(12.6, 0.06, (0, 0, z + 1.0), maj_seg=64, min_seg=6))
    for _ in range(80):  # lit wall panels
        a, z = rnd.uniform(0, TAU), rnd.uniform(2, 39)
        A.append(box((1.1, 0.1, rnd.uniform(1.0, 2.6)), (15.85 * math.cos(a), 15.85 * math.sin(a), z), rot=(0, 0, a + PI / 2), b=0))
    for k in range(44):  # spiral stair
        a = 0.2 * k + 0.3
        H2.append(box((3.2, 1.7, 0.4), (10.6 * math.cos(a), 10.6 * math.sin(a), 0.3 + k * 0.8), rot=(0, 0, a)))
    A.append(torus(15.6, 0.15, (0, 0, 41.5), maj_seg=64))
    H2 += [cyl(1.4, 4.0, (0, 6, 2.0), verts=24), cyl(1.0, 2.6, (6, 0, 1.3), verts=24), cyl(1.0, 2.4, (-6, 4, 1.2), verts=24)]
    ring = torus(3.0, 0.08, (0, 6, 8), rot=(0.5, 0, 0.2), maj_seg=48)
    ring2 = torus(3.6, 0.06, (0, 6, 8), rot=(-0.4, 0.5, 0), maj_seg=48)
    orbit = join([ring, ring2], 'Orbit', M['acc'], origin=(0, 6, 8))
    ex0 = exhibit(sphere(2.0, (0, 6, 8), 28, 14), 'Exhibit_0', M['acc'])
    ex1 = exhibit(crystal((6, 0, 4.2), 0.7, 1.6), 'Exhibit_1', M['acc2'])
    ex2 = exhibit(box((1.6, 0.25, 1.2), (-6, 4, 3.4), rot=(0.3, 0, 0.6)), 'Exhibit_2', M['acc'])
    emit('int_obelisk', {'Hull': (H, M['hull'], True), 'Hull2': (H2, M['hull2'], False), 'Accent': (A, M['acc'], False)},
         extras=[orbit, ex0, ex1, ex2], empties=[('Start', (0, -9, 1.7), (0, 0, 0))])


if __name__ == '__main__':
    for fn in (hub, portal, island, ship, obelisk, int_portal, int_island, int_ship, int_obelisk):
        try:
            fn()
        except Exception as e:  # keep going so one failure doesn't hide the others
            import traceback
            print('FAILED', fn.__name__, e)
            traceback.print_exc()
    print('360 assets done ->', OUT)
