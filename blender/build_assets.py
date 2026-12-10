"""
Builds the 3D environment assets for the Projects Showcase journey and exports them as GLB.

Run (needs the `bpy` module, e.g. `pip install bpy` in a venv):
    python blender/build_assets.py

Conventions
- Modelled Z-up; the glTF exporter converts to Y-up. Model "front" faces -Y in Blender (= +Z in three.js).
- Materials are intentionally few and named, so the web app can recolour them per project:
    Hull    – dark metal body
    Accent  – emissive trim (tinted per project in React, drives bloom)
    Crystal – emissive floating crystals
"""
import math
import os
import random


import bpy
import bmesh
from mathutils import Vector, noise

OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'public', 'models'))
os.makedirs(OUT, exist_ok=True)
ctx = bpy.context


# ---------------------------------------------------------------- helpers
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, metallic=0.0, rough=0.5, emit=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = rough
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = strength
    return m


def activate(o):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    ctx.view_layer.objects.active = o


def bake_transform(o):
    activate(o)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


def bevel(o, width=0.04, segments=2):
    activate(o)
    mod = o.modifiers.new('Bevel', 'BEVEL')
    mod.width = width
    mod.segments = segments
    mod.limit_method = 'ANGLE'
    bpy.ops.object.modifier_apply(modifier='Bevel')


def smooth(o, angle=35):
    activate(o)
    try:
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle))
    except Exception:
        bpy.ops.object.shade_smooth()


def box(size, loc, rot=(0, 0, 0), b=0.04):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = ctx.object
    o.scale = size
    bake_transform(o)
    if b:
        bevel(o, b)
    return o


def cyl(radius, depth, loc, verts=48, r2=None, rot=(0, 0, 0), b=0.03):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=radius, radius2=r2, depth=depth, location=loc, rotation=rot)
    o = ctx.object
    bake_transform(o)
    if b:
        bevel(o, b)
    return o


def torus(major, minor, loc, rot=(0, 0, 0), maj_seg=64, min_seg=8):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=maj_seg,
                                     minor_segments=min_seg, location=loc, rotation=rot)
    o = ctx.object
    bake_transform(o)
    return o


def join(objs, name, material):
    activate(objs[0])
    for o in objs:
        o.select_set(True)
    bpy.ops.object.join()
    o = ctx.object
    o.name = name
    o.data.name = name
    o.data.materials.clear()
    o.data.materials.append(material)
    smooth(o)
    return o


def export(objs, filename):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    path = os.path.join(OUT, filename)
    kwargs = dict(filepath=path, export_format='GLB', use_selection=True, export_apply=True,
                  export_cameras=False, export_lights=False, export_yup=True)
    props = bpy.ops.export_scene.gltf.get_rna_type().properties
    if 'export_vertex_color' in props:
        kwargs['export_vertex_color'] = 'ACTIVE'
    if 'export_draco_mesh_compression_enable' in props:
        kwargs['export_draco_mesh_compression_enable'] = False
    bpy.ops.export_scene.gltf(**kwargs)
    print(f'exported {filename}: {os.path.getsize(path) / 1024:.0f} KB')


# ---------------------------------------------------------------- planet
def colour_attr(obj, fn):
    me = obj.data
    attr = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for v in me.vertices:
        attr.data[v.index].color = (*fn(v.co), 1)
    me.color_attributes.active_color = attr


def build_planet():
    reset()
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=10)
    p = ctx.object
    p.name = 'Planet'
    for v in p.data.vertices:
        n = v.co.normalized()
        d = noise.fractal(n * 2.2, 0.55, 2.0, 5)
        v.co = n * (10 + d * 0.9)

    def tint(co):
        n = co.normalized()
        band = 0.5 + 0.5 * math.sin(n.z * 9 + noise.noise(n * 3) * 3)
        h = (co.length - 10) / 0.9
        base = Vector((0.10, 0.16, 0.38)).lerp(Vector((0.55, 0.32, 0.72)), band)
        return base.lerp(Vector((0.85, 0.9, 1.0)), max(0.0, h - 0.25) * 0.6)

    colour_attr(p, tint)
    m = make_mat('Planet', (1, 1, 1), rough=0.85)
    nt = m.node_tree
    ca = nt.nodes.new('ShaderNodeVertexColor')
    ca.layer_name = 'Col'
    nt.links.new(ca.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
    p.data.materials.append(m)
    smooth(p, 60)

    # ring (annulus with a gradient so it reads as dust bands)
    bm = bmesh.new()
    seg, r1, r2 = 128, 14.0, 23.0
    inner = [bm.verts.new((r1 * math.cos(i * math.tau / seg), r1 * math.sin(i * math.tau / seg), 0)) for i in range(seg)]
    outer = [bm.verts.new((r2 * math.cos(i * math.tau / seg), r2 * math.sin(i * math.tau / seg), 0)) for i in range(seg)]
    for i in range(seg):
        j = (i + 1) % seg
        bm.faces.new((inner[i], inner[j], outer[j], outer[i]))
    me = bpy.data.meshes.new('Ring')
    bm.to_mesh(me)
    bm.free()
    ring = bpy.data.objects.new('Ring', me)
    ctx.collection.objects.link(ring)

    def ring_tint(co):
        t = (co.length - r1) / (r2 - r1)
        band = 0.5 + 0.5 * math.sin(t * 38)
        c = Vector((0.55, 0.5, 0.75)).lerp(Vector((0.25, 0.3, 0.55)), band)
        return c * (1 - abs(t - 0.5) * 0.7)

    colour_attr(ring, ring_tint)
    rm = make_mat('Ring', (1, 1, 1), rough=0.9)
    rc = rm.node_tree.nodes.new('ShaderNodeVertexColor')
    rc.layer_name = 'Col'
    rm.node_tree.links.new(rc.outputs['Color'], rm.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    ring.data.materials.append(rm)
    ring.rotation_euler = (0.35, 0.2, 0)
    bake_transform(ring)
    export([p, ring], 'planet.glb')


# ---------------------------------------------------------------- rocks
def build_rocks():
    reset()
    rnd = random.Random(7)
    mat = make_mat('Rock', (0.16, 0.17, 0.25), metallic=0.3, rough=0.7)
    objs = []
    for i in range(3):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1)
        for v in bm.verts:
            v.co *= 0.7 + rnd.random() * 0.55
            v.co.z *= 0.75
        me = bpy.data.meshes.new(f'Rock_{i}')
        bm.to_mesh(me)
        bm.free()
        o = bpy.data.objects.new(f'Rock_{i}', me)
        ctx.collection.objects.link(o)
        me.materials.append(mat)
        activate(o)
        bpy.ops.object.shade_flat()
        objs.append(o)
    export(objs, 'rocks.glb')


if __name__ == '__main__':
    build_planet()
    build_rocks()
    print('done ->', OUT)
