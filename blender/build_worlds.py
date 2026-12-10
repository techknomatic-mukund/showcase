"""
Five enterable "worlds" (one per project) built in Blender and exported as GLB.

    python blender/build_worlds.py        (needs the `bpy` module)

Shared conventions (so the web app can fly the camera through any of them with one set of numbers)
- Blender: Z up, front = -Y.  The glTF exporter converts to three.js Y-up (front becomes +Z).
- Floor level is z = 0.  Entrance: a door in the front wall, 5.2 wide x 5.4 tall, on the x = 0 axis.
- Interior is roughly x in [-7.5, 7.5], y in [-7, 7], z in [0, 8].  Eye height of the camera is z = 3.
- Each world carries an empty named `ScreenAnchor`: the project screenshot is hung there at runtime.
- Materials: Hull (textured panels), Hull2 (lighter plain metal), Accent (emissive, recoloured per project in React).
- Optional animated nodes: `Spin` (rotates about the view axis), `Orbit` (rotates about the vertical axis).
"""
import math
import random
import sys
import os

sys.path.insert(0, os.path.dirname(__file__))
import bpy  # noqa: E402  (bpy must be imported before bmesh / mathutils users)
import bmesh  # noqa: E402,F401
from mathutils import Euler, Matrix, Vector  # noqa: E402

from build_assets import (OUT, activate, bake_transform, bevel, box, cyl, ctx, export, make_mat, reset, smooth, torus)  # noqa: E402

PI = math.pi
DOOR_W, DOOR_H = 5.2, 5.4


# ------------------------------------------------------------------ materials / textures
def hull_texture(size=512, cell=64):
    """Procedural panel texture (seams + per-panel tone variation), baked into a packed image."""
    img = bpy.data.images.new('HullPanels', size, size)
    rnd = random.Random(3)
    tones = {(i, j): 0.8 + rnd.random() * 0.4 for i in range(size // cell) for j in range(size // cell)}
    px = [1.0] * (size * size * 4)
    for y in range(size):
        for x in range(size):
            t = tones[(x // cell, y // cell)]
            e = min(x % cell, y % cell, cell - 1 - x % cell, cell - 1 - y % cell)
            v = t * (0.5 if e < 2 else (0.8 if e < 4 else 1.0))
            i = (y * size + x) * 4
            px[i], px[i + 1], px[i + 2] = 0.2 * v, 0.23 * v, 0.38 * v
    img.pixels.foreach_set(px)
    img.pack()
    return img


def hull_material(img):
    m = make_mat('Hull', (1, 1, 1), metallic=0.6, rough=0.5)
    nt = m.node_tree
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = img
    nt.links.new(tex.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
    return m


def mats():
    return (hull_material(hull_texture()),
            make_mat('Hull2', (0.30, 0.34, 0.50), metallic=0.5, rough=0.45),
            make_mat('Accent', (0.02, 0.02, 0.03), emit=(0.13, 0.83, 0.93), strength=4.0))


# ------------------------------------------------------------------ geometry helpers
def sphere(r, loc, seg=24, rings=12):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=r, location=loc)
    o = ctx.object
    bake_transform(o)
    return o


def link(a, b, r=0.12):
    a, b = Vector(a), Vector(b)
    d = b - a
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=r, depth=d.length, location=(a + b) / 2)
    o = ctx.object
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    bake_transform(o)
    return o


def cut(target, *cutters):
    """Boolean-subtract cutters from target (makes the walls actually hollow)."""
    for c in cutters:
        activate(target)
        m = target.modifiers.new('cut', 'BOOLEAN')
        m.operation, m.object, m.solver = 'DIFFERENCE', c, 'EXACT'
        bpy.ops.object.modifier_apply(modifier='cut')
        bpy.data.objects.remove(c, do_unlink=True)
    return target


def door(y=-8.2, depth=3.2):
    return box((DOOR_W, depth, DOOR_H), (0, y, DOOR_H / 2), b=0)


def xform(objs, matrix):
    for o in objs:
        o.data.transform(matrix)
        o.data.update()


def join(objs, name, material, uv=False, origin=None):
    activate(objs[0])
    for o in objs:
        o.select_set(True)
    bpy.ops.object.join()
    o = ctx.object
    o.name = o.data.name = name
    o.data.materials.clear()
    o.data.materials.append(material)
    if uv:
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.cube_project(cube_size=8.0)
        bpy.ops.object.mode_set(mode='OBJECT')
    smooth(o)
    if origin is not None:
        ctx.scene.cursor.location = origin
        bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    return o


def room_basics(hull, h2, acc, sx):
    """Floor guide line + wall-mounted screen bezel (hung to the side so the camera can stay on the door axis)."""
    acc.append(box((0.18, 12.5, 0.05), (0, -1, 0.03), b=0))
    parts_h, parts_a = [], []
    for z in (2.75, -2.75):
        parts_h.append(box((8.9, 0.4, 0.45), (0, 0, z)))
    for x in (-4.225, 4.225):
        parts_h.append(box((0.45, 0.4, 5.95), (x, 0, 0)))
    parts_h.append(box((8.2, 0.2, 5.2), (0, 0.25, 0), b=0))
    for z in (2.5, -2.5):
        parts_a.append(box((8.0, 0.05, 0.07), (0, -0.22, z), b=0))
    for x in (-4.0, 4.0):
        parts_a.append(box((0.07, 0.05, 5.0), (x, -0.22, 0), b=0))
    for x in (-3.2, 3.2):  # support posts: it reads as a floating holo-display
        parts_h.append(box((0.5, 0.5, 1.0), (x, 0.1, -2.85)))
    yaw = math.atan2(-sx, 9.4) * 0.4  # a gentle turn toward the camera (walls are curved, so keep it small)
    m = Matrix.Translation((sx, 6.2, 3.3)) @ Matrix.Rotation(yaw, 4, 'Z')
    xform(parts_h + parts_a, m)
    hull += parts_h
    acc += parts_a
    bpy.ops.object.empty_add(type='PLAIN_AXES', location=(sx, 6.2, 3.3), rotation=(0, 0, yaw))
    ctx.object.name = 'ScreenAnchor'
    return ctx.object


def finish(name, hull, h2, acc, anchor, material_set, extras=()):
    mh, mh2, ma = material_set
    out = [join(hull, 'Hull', mh, uv=True), join(acc, 'Accent', ma), anchor]
    if h2:
        out.append(join(h2, 'Hull2', mh2))
    out += list(extras)
    export(out, f'{name}.glb')


# ------------------------------------------------------------------ 1. Goicar — Command Tower
def command_tower(sx):
    reset(); ms = mats(); hull, h2, acc = [], [], []
    body = cyl(11.6, 10.5, (0, 0, 3.75), verts=64, b=0)
    cut(body, cyl(10.0, 8.0, (0, 0, 4.0), verts=64, b=0), door(-10.6, 3.4))
    hull += [body, cyl(3.4, 6.0, (0, 0, -4.5), verts=48, r2=11.6, b=0),
             cyl(14.0, 1.2, (0, 0, 9.6), verts=64), cyl(5.0, 2.2, (0, 0, 11.3), verts=48),
             cyl(0.6, 4.5, (0, 0, 14.0), verts=16, b=0), cyl(0.18, 8.0, (4.6, 0, 15.0), verts=8, b=0)]
    h2.append(cyl(0.8, 2.6, (0, 0, 16.7), verts=40, r2=4.6, rot=(0.5, 0, 0.4), b=0))
    for a in range(4):  # landing struts
        t = a * PI / 2 + PI / 4
        hull.append(link((8.5 * math.cos(t), 8.5 * math.sin(t), -2.0), (13.0 * math.cos(t), 13.0 * math.sin(t), -6.5), 0.5))
    acc += [torus(11.7, 0.14, (0, 0, 6.6), maj_seg=96), torus(14.1, 0.1, (0, 0, 9.0), maj_seg=96),
            torus(5.1, 0.08, (0, 0, 12.3), maj_seg=64), box((0.25, 0.25, 0.25), (4.6, 0, 19.2), b=0)]
    for k in range(18):  # lit window slits around the tower
        t = k * math.tau / 18
        if abs(((t + PI / 2) % math.tau) - PI) < 0.5:
            continue
        acc.append(box((1.0, 0.12, 1.2), (11.62 * math.cos(t), 11.62 * math.sin(t), 4.6), rot=(0, 0, t + PI / 2), b=0))
    # interior: holo-table, consoles, ceiling ring
    h2 += [cyl(1.9, 0.9, (0, 2.6, 0.45), verts=32), box((3.2, 1.2, 1.0), (-6.4, -3.2, 0.5), rot=(0, 0, 0.45)),
           box((3.2, 1.2, 1.0), (6.4, -3.2, 0.5), rot=(0, 0, -0.45)), box((3.0, 1.1, 1.0), (-7.6, 2.6, 0.5), rot=(0, 0, 1.2)),
           box((3.0, 1.1, 1.0), (7.6, 2.6, 0.5), rot=(0, 0, -1.2))]
    acc += [torus(1.9, 0.05, (0, 2.6, 0.92), maj_seg=48), torus(9.0, 0.1, (0, 0, 7.6), maj_seg=96),
            cyl(0.5, 1.6, (0, 2.6, 1.9), verts=16, r2=0.05, b=0)]
    for sgn in (-1, 1):
        acc.append(box((2.4, 0.06, 0.08), (sgn * 6.4, -3.2, 1.02), rot=(0, 0, -sgn * 0.45), b=0))
    anchor = room_basics(hull, h2, acc, sx)
    finish('world_goicar', hull, h2, acc, anchor, ms)


# ------------------------------------------------------------------ 2. Aries Everywhere — Armillary Observatory
def armillary(sx):
    reset(); ms = mats(); hull, h2, acc = [], [], []
    CZ = 4.5
    hull += [cyl(8.8, 0.6, (0, 0, -0.3), verts=64), cyl(3.5, 6.0, (0, 0, -4.0), verts=48, r2=0.8, b=0),
             torus(9.3, 0.35, (0, 0, 0), maj_seg=80, min_seg=8),            # equator
             torus(10.0, 0.35, (0, 0, CZ), rot=(PI / 2, 0, 0), maj_seg=96, min_seg=8),   # entrance portal ring
             torus(8.6, 0.3, (-8.6, 0, CZ), rot=(0, PI / 2, 0), maj_seg=80, min_seg=8),
             torus(8.6, 0.3, (8.6, 0, CZ), rot=(0, PI / 2, 0), maj_seg=80, min_seg=8),
             torus(5.5, 0.25, (0, 0, 11.5), maj_seg=64, min_seg=8)]
    for a in range(8):  # struts joining equator to the side rings
        t = a * PI / 4
        hull.append(link((8.6 * math.cos(t), 8.6 * math.sin(t), 0.2), (5.5 * math.cos(t), 5.5 * math.sin(t), 11.3), 0.14))
    acc += [torus(8.8, 0.07, (0, 0, 0.12), maj_seg=96), torus(5.6, 0.06, (0, 0, 0.62), maj_seg=64),
            torus(9.92, 0.07, (0, -0.2, CZ), rot=(PI / 2, 0, 0), maj_seg=96),
            torus(8.55, 0.06, (-8.4, 0, CZ), rot=(0, PI / 2, 0), maj_seg=96),
            torus(8.55, 0.06, (8.4, 0, CZ), rot=(0, PI / 2, 0), maj_seg=96), torus(5.5, 0.05, (0, 0, 11.7), maj_seg=64)]
    # spinning stars along the portal ring
    spin = []
    for k in range(10):
        t = k * math.tau / 10
        spin.append(sphere(0.42, (10.0 * math.cos(t), 0.0, CZ + 10.0 * math.sin(t)), 12, 8))
    spin_obj = join(spin, 'Spin', ms[2], origin=(0, 0, CZ))
    # interior: orrery + constellation backdrop
    rnd = random.Random(11)
    h2 += [cyl(0.9, 1.4, (0, 1.5, 0.7), verts=24), box((14.0, 0.3, 9.0), (0, 6.95, 4.4), b=0)]
    acc += [sphere(0.6, (0, 1.5, 2.1), 16, 10), torus(1.3, 0.04, (0, 1.5, 2.1), rot=(0.4, 0, 0)),
            torus(1.9, 0.04, (0, 1.5, 2.1), rot=(-0.3, 0.5, 0)), sphere(0.2, (1.3, 1.5, 2.5), 10, 6), sphere(0.25, (-1.7, 1.2, 1.8), 10, 6)]
    for _ in range(34):
        x, z = rnd.uniform(-6.5, 6.5), rnd.uniform(0.4, 8.2)
        if abs(x - sx) < 4.6 and 0.6 < z < 6.0:
            continue
        acc.append(sphere(rnd.uniform(0.07, 0.16), (x, 6.75, z), 8, 6))
    anchor = room_basics(hull, h2, acc, sx)
    finish('world_aries', hull, h2, acc, anchor, ms, extras=[spin_obj])


# ------------------------------------------------------------------ 3. Optimus — Prime Tower
def prime_tower(sx):
    reset(); ms = mats(); hull, h2, acc = [], [], []
    base = box((17.0, 16.0, 9.5), (0, 0, 3.75), b=0)
    cut(base, box((14.8, 14.0, 8.0), (0, 0, 4.0), b=0), door(-7.8, 2.6))
    hull += [base, box((19.0, 18.0, 1.0), (0, 0, -1.3)), box((11.0, 11.0, 5.0), (0, 0, -4.8), rot=(0, 0, 0.5))]
    z = 8.5
    for k, (w, h, rot) in enumerate(((12.0, 9.0, 0.21), (9.0, 9.0, 0.42), (6.2, 8.0, 0.63))):
        hull.append(box((w, w, h), (0, 0, z + h / 2), rot=(0, 0, rot)))
        acc.append(box((w + 0.35, w + 0.35, 0.22), (0, 0, z + 0.11), rot=(0, 0, rot), b=0))
        for cx in (-1, 1):
            for cy in (-1, 1):
                p = Vector((cx * w / 2, cy * w / 2, 0))
                p.rotate(Euler((0, 0, rot)))
                acc.append(box((0.14, 0.14, h * 0.86), (p.x, p.y, z + h / 2), b=0))
        z += h
    hull.append(cyl(1.4, 10.0, (0, 0, z + 5.0), verts=4, r2=0.12, b=0))
    acc += [box((0.3, 0.3, 0.3), (0, 0, z + 10.4), b=0), box((17.3, 0.2, 0.25), (0, -8.05, 9.6), b=0)]
    # entrance canopy + pylons
    h2 += [box((9.0, 3.2, 0.45), (0, -9.4, 6.3)), box((0.9, 0.9, 6.3), (-4.2, -9.6, 3.1)), box((0.9, 0.9, 6.3), (4.2, -9.6, 3.1))]
    acc += [box((9.0, 0.08, 0.12), (0, -11.0, 6.2), b=0)]
    # lobby interior
    for x in (-6.3, 6.3):
        for y in (-3.0, 3.0):
            h2.append(box((0.9, 0.9, 8.0), (x, y, 4.0)))
    h2.append(box((5.0, 1.3, 1.1), (3.8, 0.8, 0.55)))
    acc += [box((5.0, 1.0, 0.06), (3.8, 0.8, 1.13), b=0)] + [box((0.2, 12.5, 0.08), (x, 0, 7.7), b=0) for x in (-3.4, 0, 3.4)]
    anchor = room_basics(hull, h2, acc, sx)
    finish('world_optimus', hull, h2, acc, anchor, ms)


# ------------------------------------------------------------------ 4. Twiller — Social Orbit
def social_orbit(sx):
    reset(); ms = mats(); hull, h2, acc = [], [], []
    CZ = 5.5
    core = sphere(11.9, (0, 0, CZ), 48, 24)
    cut(core, sphere(10.6, (0, 0, CZ), 48, 24), cyl(3.4, 4.0, (0, -11.4, 3.2), verts=48, rot=(PI / 2, 0, 0), b=0))
    hull += [core, cyl(9.0, 0.6, (0, 0, -0.3), verts=64), cyl(2.4, 4.5, (0, 0, -6.2), verts=32, r2=5.0, b=0)]
    acc += [torus(3.45, 0.14, (0, -11.1, 3.2), rot=(PI / 2, 0, 0), maj_seg=48), torus(8.8, 0.06, (0, 0, 0.05), maj_seg=64),
            torus(18.0, 0.07, (0, 0, CZ), rot=(0.5, 0, 0.3), maj_seg=96), torus(22.0, 0.06, (0, 0, CZ), rot=(-0.4, 0.2, 0), maj_seg=96)]
    rnd = random.Random(5)
    sats = [(21, 0, 12.5, 2.4), (-18, -4, 15.5, 2.8), (17, 10, 2.0, 2.1), (-16, 12, 10.0, 2.3), (4, 20, 15, 2.0), (-5, -20, 14, 2.2), (23, -6, 4, 1.8)]
    for x, y, z, r in sats:
        h2.append(sphere(r, (x, y, z), 24, 12))
        acc.append(torus(r * 1.35, 0.05, (x, y, z), rot=(rnd.random() * 3, rnd.random() * 3, 0), maj_seg=48))
        d = Vector((x, y, z - CZ))
        acc.append(link(Vector((0, 0, CZ)) + d.normalized() * 11.9, Vector((x, y, z)) - d.normalized() * r, 0.11))
    # interior: nodes embedded in the inner wall, seats, a central pedestal
    for _ in range(54):
        v = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 0.55), rnd.uniform(-0.4, 1)))
        if v.length < 0.1:
            continue
        v.normalize()
        if v.y < -0.55 and abs(v.x) < 0.5:
            continue  # keep the doorway clear
        acc.append(sphere(rnd.uniform(0.14, 0.34), Vector((0, 0, CZ)) + v * 10.45, 10, 6))
    for k in range(6):
        t = PI * 0.12 + k * PI * 0.15
        h2.append(box((1.8, 1.3, 0.6), ((7.5 if k % 2 else -7.5) * math.cos(t * 0.8), 6.5 * math.sin(t) - 1.5, 0.3), rot=(0, 0, t)))
    h2.append(cyl(1.4, 0.5, (0, 2.2, 0.25), verts=24))
    acc.append(torus(1.4, 0.05, (0, 2.2, 0.52), maj_seg=40))
    anchor = room_basics(hull, h2, acc, sx)
    finish('world_twiller', hull, h2, acc, anchor, ms)


# ------------------------------------------------------------------ 5. Bitdyad — Binary Vault
def binary_vault(sx):
    reset(); ms = mats(); hull, h2, acc = [], [], []
    O = dict(verts=8, rot=(0, 0, PI / 8), b=0)
    body = cyl(12.5, 10.5, (0, 0, 3.75), **O)
    cut(body, cyl(10.5, 8.0, (0, 0, 4.0), **O), door(-10.6, 3.4))
    hull += [body, cyl(10.8, 0.9, (0, 0, 9.45), **O), cyl(7.4, 0.9, (0, 0, 10.35), **O),
             cyl(3.4, 6.0, (0, 0, -4.5), r2=10.8, **O)]
    rnd = random.Random(8)
    for _ in range(100):  # bit-cube cladding
        t = rnd.uniform(0, math.tau)
        if abs(((t + PI / 2) % math.tau) - PI) < 0.62:
            continue
        s_ = rnd.uniform(0.5, 1.15)
        ap = 11.5 + s_ * 0.25  # outer apothem of the octagon ~11.55
        o = box((s_, s_, s_), (ap * math.cos(t), ap * math.sin(t), rnd.uniform(-0.6, 8.8)),
                rot=(0, 0, round(t / (PI / 4)) * PI / 4), b=0.03)
        (acc if rnd.random() < 0.22 else h2).append(o)
    for k in range(4):  # "1010" sign over the door
        (acc if k % 2 == 0 else h2).append(box((0.9, 0.3, 0.9), (-1.8 + k * 1.2, -12.2, 6.9), b=0.03))
    orb = []  # floating orbiting bits (animated node)
    for _ in range(28):
        t, r = rnd.uniform(0, math.tau), rnd.uniform(18.0, 25.0)
        orb.append(box((0.8, 0.8, 0.8), (r * math.cos(t), r * math.sin(t), rnd.uniform(12.5, 20.0)),
                       rot=(rnd.random() * 3, rnd.random() * 3, rnd.random() * 3), b=0.05))
    orbit_obj = join(orb, 'Orbit', ms[2], origin=(0, 0, 0))
    for i in range(3):  # bit lattice above the roof
        for j in range(3):
            if (i + j) % 2 == 0:
                acc.append(box((0.8, 0.8, 0.8), (-1.6 + i * 1.6, -1.6 + j * 1.6, 12.2), b=0.04))
    # interior: octagon seams, ceiling ring, bit columns
    for k in range(8):
        t = k * PI / 4 + PI / 8
        acc.append(box((0.12, 0.12, 7.6), (10.25 * math.cos(t), 10.25 * math.sin(t), 4.0), b=0))
    acc += [torus(5.6, 0.05, (0, 0, 0.05), maj_seg=8, min_seg=6), torus(8.8, 0.09, (0, 0, 7.6), maj_seg=8, min_seg=6)]
    for k, (x, y) in enumerate(((-7.2, -4.5), (7.2, -4.5), (-8.0, 2.0), (8.0, 2.0))):
        for j in range(rnd.randint(3, 6)):
            (acc if (j + k) % 3 == 0 else h2).append(box((0.9, 0.9, 0.9), (x, y, 0.45 + j * 1.0), b=0.04))
    anchor = room_basics(hull, h2, acc, sx)
    finish('world_bitdyad', hull, h2, acc, anchor, ms, extras=[orbit_obj])


if __name__ == '__main__':
    # screen side alternates (-X = screen on the left of the view, project panel on the right)
    command_tower(-3.0)
    armillary(3.0)
    prime_tower(-3.0)
    social_orbit(3.0)
    binary_vault(-3.0)
    print('worlds done ->', OUT)
