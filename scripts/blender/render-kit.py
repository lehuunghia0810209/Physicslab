"""PhysicsLab instrument kit: renders every apparatus sprite from one set of materials and one studio light.

    blender -b --factory-startup -P scripts/blender/render-kit.py -- [name ...]

1 Blender unit = 10 scene px. The camera is orthographic and looks down a few degrees, so tops and depth
are visible while horizontal distances stay exact. Each sprite is cropped to its projected bounds; its size and
the anchor (projection of the world origin: the contact point) go to src/engines/apparatus-manifest.js.
Appearance only: no physics lives here.
"""
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "kit"
MANIFEST = ROOT / "src" / "engines" / "apparatus-manifest.js"
SCALE = 3
R90 = math.radians(90)


# ── studio ────────────────────────────────────────────────────────────────
def studio(samples=96):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = kind
            prefs.get_devices()
            for d in prefs.devices:
                d.use = d.type == kind
            s.cycles.device = "GPU"
            break
        except TypeError:
            continue
    s.cycles.samples, s.cycles.use_denoising = samples, True
    s.cycles.film_transparent_glass = True
    s.render.film_transparent = True
    s.render.image_settings.file_format = "WEBP"
    s.render.image_settings.color_mode = "RGBA"
    s.render.image_settings.quality = 88
    s.view_settings.view_transform = "Standard"
    world = bpy.data.worlds.new("w")
    s.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = next(n for n in nt.nodes if n.type == "BACKGROUND")
    # Horizon bands: metal needs something to reflect.
    tc, sep, ramp = nt.nodes.new("ShaderNodeTexCoord"), nt.nodes.new("ShaderNodeSeparateXYZ"), nt.nodes.new("ShaderNodeValToRGB")
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value, mr.inputs["From Max"].default_value = -1, 1
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    nt.links.new(sep.outputs["Z"], mr.inputs[0])
    nt.links.new(mr.outputs[0], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], bg.inputs[0])
    els = ramp.color_ramp.elements
    els[0].position, els[0].color = 0.0, (0.10, 0.11, 0.12, 1)
    els[1].position, els[1].color = 1.0, (0.92, 0.94, 0.95, 1)
    for p, v in ((0.44, 0.13), (0.5, 0.36), (0.56, 0.8), (0.68, 0.34), (0.82, 0.66)):
        e = els.new(p)
        e.color = (v, v * 1.01, v * 1.03, 1)
    bg.inputs["Strength"].default_value = 0.75
    for loc, energy, size in (((-22, -30, 38), 11000, 14), ((30, -10, 16), 2600, 10), ((4, 26, 26), 3000, 12), ((-6, -70, 14), 16000, 34)):
        light = bpy.data.lights.new("softbox", "AREA")
        light.energy, light.size = energy, size
        ob = bpy.data.objects.new("softbox", light)
        s.collection.objects.link(ob)
        ob.location = loc
        ob.rotation_euler = (Vector((0, 0, 5)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    MATS.clear()


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1,)


MATS = {}


def mat(colour, metal=0.0, rough=0.4, coat=0.0, bump=0.0, bump_scale=6.0, grain=None, glass=0.0, emit=0.0, stretch=None):
    key = (colour, metal, rough, coat, bump, bump_scale, grain, glass, emit, stretch)
    if key in MATS:
        return MATS[key]
    m = bpy.data.materials.new("m")
    m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    i = b.inputs
    i["Base Color"].default_value = lin(colour)
    i["Metallic"].default_value, i["Roughness"].default_value = metal, rough
    if "Coat Weight" in i:
        i["Coat Weight"].default_value = coat
    if glass:
        i["Transmission Weight"].default_value, i["IOR"].default_value = glass, 1.45
    if emit:
        i["Emission Color"].default_value, i["Emission Strength"].default_value = lin(colour), emit
    if grain or bump:
        tc, mp, nz = nt.nodes.new("ShaderNodeTexCoord"), nt.nodes.new("ShaderNodeMapping"), nt.nodes.new("ShaderNodeTexNoise")
        nt.links.new(tc.outputs["Object"], mp.inputs[0])
        nt.links.new(mp.outputs[0], nz.inputs["Vector"])
        nz.inputs["Scale"].default_value, nz.inputs["Detail"].default_value = bump_scale, 5
        if stretch:
            mp.inputs["Scale"].default_value = stretch
        if grain:
            r = nt.nodes.new("ShaderNodeValToRGB")
            r.color_ramp.elements[0].position, r.color_ramp.elements[0].color = 0.36, lin(grain)
            r.color_ramp.elements[1].position, r.color_ramp.elements[1].color = 0.64, lin(colour)
            nt.links.new(nz.outputs[0], r.inputs[0])
            nt.links.new(r.outputs[0], i["Base Color"])
        if bump:
            bp = nt.nodes.new("ShaderNodeBump")
            bp.inputs["Strength"].default_value = bump
            bp.inputs["Distance"].default_value = 0.1
            nt.links.new(nz.outputs[0], bp.inputs["Height"])
            nt.links.new(bp.outputs[0], i["Normal"])
    MATS[key] = m
    return m


alu = lambda: mat("c9ced1", 1, 0.3, bump=0.05, bump_scale=3, stretch=(0.05, 4, 8))
steel = lambda: mat("b4babd", 1, 0.16)
dark = lambda: mat("23282a", 0.1, 0.34, 0.4)
enamel = lambda: mat("66716f", 0.1, 0.36, 0.5, bump=0.35, bump_scale=2.2)      # hammertone instrument grey
brass = lambda: mat("e6bc62", 1, 0.24)
copper = lambda: mat("c96f3a", 1, 0.22)
rubber = lambda: mat("191b1c", 0, 0.75)
cream = lambda: mat("f4f2ea", 0, 0.5)
beech = lambda: mat("d6a871", 0, 0.45, 0.25, grain="b07c45", bump_scale=1.1, stretch=(0.1, 1.2, 2.6), bump=0.05)
walnut = lambda: mat("9a6a42", 0, 0.45, 0.3, grain="66411f", bump_scale=1.0, stretch=(0.14, 1.2, 2.6), bump=0.05)
teal = lambda: mat("1c8a79", 0.35, 0.3, 0.5)
orange = lambda: mat("d8582b", 0.25, 0.32, 0.5)
red = lambda: mat("c2321f", 0.05, 0.3, 0.6)
blue = lambda: mat("22559c", 0.05, 0.3, 0.6)
glass = lambda: mat("f2fbfb", 0, 0.22, glass=1.0)


# ── primitives ────────────────────────────────────────────────────────────
def finish(ob, m, bevel=0.0, seg=4):
    ob.data.materials.append(m)
    if bevel:
        mod = ob.modifiers.new("b", "BEVEL")
        mod.width, mod.segments, mod.limit_method = bevel, seg, "ANGLE"
    for p in ob.data.polygons:
        p.use_smooth = True
    ob.data.set_sharp_from_angle(angle=math.radians(35))
    return ob


def box(x, y, z, w, d, h, m, bevel=0.12, rot=(0, 0, 0)):
    """Centre x, y; z is the bottom."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + h / 2), rotation=rot)
    ob = bpy.context.object
    ob.scale = (w, d, h)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(ob, m, bevel)


def cyl(x, y, z, r, depth, m, axis="z", bevel=0.08, r2=None, verts=72):
    """z is the centre for x/y axes and the bottom for the z axis."""
    rot = {"z": (0, 0, 0), "y": (R90, 0, 0), "x": (0, R90, 0)}[axis]
    zc = z + depth / 2 if axis == "z" else z
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=(x, y, zc), rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=depth, location=(x, y, zc), rotation=rot)
    return finish(bpy.context.object, m, bevel)


def ball(x, y, z, r, m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=r, location=(x, y, z))
    return finish(bpy.context.object, m)


def ring(x, y, z, major, minor, m, axis="y"):
    rot = {"y": (R90, 0, 0), "x": (0, R90, 0), "z": (0, 0, 0)}[axis]
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, location=(x, y, z), rotation=rot,
                                     major_segments=96, minor_segments=20)
    return finish(bpy.context.object, m)


def wire(points, r, m):
    c = bpy.data.curves.new("wire", "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps = "3D", r, 6, True
    s = c.splines.new("POLY")
    s.points.add(len(points) - 1)
    for p, co in zip(s.points, points):
        p.co = (*co, 1)
    ob = bpy.data.objects.new("wire", c)
    bpy.context.scene.collection.objects.link(ob)
    c.materials.append(m)
    return ob


def helix(length, radius, turns, r, m, x=0.0, z=0.0, y=0.0):
    n = turns * 40
    return wire([(x + length * i / n, y + radius * math.sin(i / 40 * math.tau), z + radius * math.cos(i / 40 * math.tau)) for i in range(n + 1)], r, m)


def lathe(profile, m, x=0.0, y=0.0, z=0.0, axis="z"):
    """profile: [(radius, height)]"""
    mesh = bpy.data.meshes.new("lathe")
    n, verts, faces = 96, [], []
    for r, h in profile:
        for k in range(n):
            a = k / n * math.tau
            verts.append((r * math.cos(a), r * math.sin(a), h))
    for j in range(len(profile) - 1):
        for k in range(n):
            a, b = j * n + k, j * n + (k + 1) % n
            faces.append((a, b, b + n, a + n))
    mesh.from_pydata(verts, [], faces)
    ob = bpy.data.objects.new("lathe", mesh)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = (x, y, z)
    if axis == "x":
        ob.rotation_euler = (0, R90, 0)
    if axis == "y":
        ob.rotation_euler = (R90, 0, 0)
    bpy.context.view_layer.update()
    return finish(ob, m)


# ── render ────────────────────────────────────────────────────────────────
def shoot(name, pitch=9, shadow=False, pad=0.25):
    s = bpy.context.scene
    bpy.context.view_layer.update()
    p = math.radians(pitch)
    up, right = Vector((0, math.sin(p), math.cos(p))), Vector((1, 0, 0))
    xs, ys = [], []
    dg = bpy.context.evaluated_depsgraph_get()
    for ob in s.objects:
        if ob.type in {"MESH", "CURVE"}:
            ev = ob.evaluated_get(dg)
            me = ev.to_mesh()
            for v in me.vertices:
                w = ob.matrix_world @ v.co
                xs.append(w.dot(right))
                ys.append(w.dot(up))
    x0, x1, y0, y1 = min(xs) - pad, max(xs) + pad, min(ys) - pad, max(ys) + pad
    if shadow:
        bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, 0))
        bpy.context.object.is_shadow_catcher = True
        x0, x1, y0 = x0 - 1.4, x1 + 1.8, y0 - 0.5
    w, h = x1 - x0, y1 - y0
    cam = bpy.data.cameras.new("cam")
    cam.type, cam.ortho_scale, cam.clip_end = "ORTHO", max(w, h), 500
    ob = bpy.data.objects.new("cam", cam)
    s.collection.objects.link(ob)
    centre = right * ((x0 + x1) / 2) + up * ((y0 + y1) / 2)
    ob.location = centre + Vector((0, -math.cos(p), math.sin(p))) * 120
    ob.rotation_euler = (R90 - p, 0, 0)
    s.camera = ob
    s.render.resolution_x, s.render.resolution_y = round(w * 10 * SCALE), round(h * 10 * SCALE)
    OUT.mkdir(parents=True, exist_ok=True)
    s.render.filepath = str(OUT / f"{name}.webp")
    bpy.ops.render.render(write_still=True)
    data = json.loads(MANIFEST.read_text().split("export default", 1)[1].rstrip("; \n")) if MANIFEST.exists() else {}
    # w, h: size in scene px; x, y: the world origin measured from the sprite's top-left corner.
    data[name] = {"w": round(w * 10, 1), "h": round(h * 10, 1), "x": round(-x0 * 10, 1), "y": round(y1 * 10, 1)}
    MANIFEST.write_text("// Generated by scripts/blender/render-kit.py\nexport default " + json.dumps(dict(sorted(data.items()))).replace("}, ", "},\n ") + ";\n")


# ── instruments ───────────────────────────────────────────────────────────
def cart(body):
    """Dynamics cart, 120 px long; origin between the wheels on the rail. The front plate is left clear for the mass."""
    box(0, 0, 1.5, 11.6, 5.2, 3.0, body, 0.45)
    box(0, 0, 4.5, 10.6, 4.4, 0.5, alu(), 0.12)
    for x in (-4.6, 4.6):
        box(x, 0, 5.0, 0.7, 4.4, 1.1, alu(), 0.12)
    box(0, -2.62, 1.9, 7.4, 0.12, 2.2, dark(), 0.05)
    for x in (-5.95, 5.95):
        cyl(x, 0, 2.7, 0.55, 0.5, rubber(), "x", 0.15)
    for x in (-3.9, 3.9):
        for y in (-2.1, 2.1):
            cyl(x, y, 1.25, 1.25, 0.6, rubber(), "y", 0.2)
            cyl(x, y - 0.32, 1.25, 0.78, 0.12, steel(), "y", 0.05)
            cyl(x, y - 0.42, 1.25, 0.22, 0.12, dark(), "y", 0.03)


def weight(w, h):
    cyl(0, 0, 0, w, h, brass(), bevel=0.16)
    cyl(0, 0, h, w * 0.34, 0.4, brass(), bevel=0.08)


def glider(body):
    """Air-track glider: straddles the triangular rail; origin on the rail ridge line."""
    for s in (-1, 1):
        box(0, s * 1.35, -0.4, 11.4, 0.3, 4.0, body, 0.08, rot=(s * math.radians(42), 0, 0))
    box(0, 0, 2.7, 11.4, 1.5, 0.4, body, 0.12)
    box(0, 0, 3.1, 2.2, 0.16, 3.6, dark(), 0.04)
    for x in (-6.2, 6.2):
        ring(x, 0, 1.7, 0.75, 0.13, steel(), "y")
    for x in (-3.6, 3.6):
        cyl(x, 0, 3.0, 0.22, 1.1, steel())


def air_track():
    a = mat("b9c0c3", 0.85, 0.5, bump=0.05, bump_scale=3, stretch=(0.05, 4, 8))
    for s in (-1, 1):
        box(0, s * 1.5, -1.95, 92, 0.3, 4.2, a, 0.06, rot=(s * math.radians(42), 0, 0))
    lean = math.radians(42)
    for i in range(45):
        for t in (0.9, -0.5):
            y, z = -1.5 + math.sin(lean) * t - math.cos(lean) * 0.16, 0.15 + math.cos(lean) * t + math.sin(lean) * 0.16
            hole = cyl(-44 + i * 2 + (t < 0), y, z, 0.16, 0.04, rubber(), "y", 0, verts=16)
            hole.rotation_euler = (R90 - lean, 0, 0)
    box(0, 0, -3.9, 92, 4.4, 0.8, enamel(), 0.15)
    for x in (-36, 36):
        box(x, 0, -6.4, 7, 6, 1.2, dark(), 0.25)
        cyl(x, 0, -5.4, 0.8, 1.6, steel())
    for x in (-46, 46):
        box(x, 0, -3.8, 0.8, 5, 5.0, enamel(), 0.2)


def dynamics_track(length=92):
    a = alu()
    box(0, 0, -1.5, length, 6.6, 1.5, a, 0.12)
    for y in (-2.1, 2.1):
        box(0, y, -0.02, length, 0.55, 0.1, dark(), 0.02)
    box(0, -3.34, -1.0, length, 0.06, 0.45, dark(), 0.02)
    for x in (-length / 2, length / 2):
        box(x, 0, -1.7, 0.7, 7.0, 1.9, dark(), 0.15)
    for x in (-length * 0.4, length * 0.4):
        box(x, 0, -2.9, 5, 7.4, 1.4, enamel(), 0.25)
        for y in (-2.8,):
            cyl(x, y, -3.7, 0.75, 0.9, rubber(), bevel=0.15)


def ramp_board():
    """62-unit beech board hinged at the origin (its lower end); no shadow: it is drawn rotated."""
    box(31, 0, -1.3, 62, 6.2, 1.3, beech(), 0.12)
    for y in (-2.9,):
        box(31, y, 0, 62, 0.35, 0.3, alu(), 0.05)
    cyl(0, 0, -0.65, 0.95, 6.8, steel(), "y", 0.1)
    box(61.7, 0, -1.4, 0.7, 6.5, 2.4, alu(), 0.12)


def bench_top():
    """Laboratory table edge: 100 units of beech worktop, origin on the front top edge."""
    box(0, 5, -2.4, 104, 10, 2.4, beech(), 0.25)


def stand(height=44):
    box(3, 0, 0, 17, 9, 1.1, enamel(), 0.35)
    cyl(-3, 0, 1.0, 0.95, 0.9, dark(), bevel=0.12)
    cyl(-3, 0, 1.0, 0.42, height, steel(), bevel=0.12)


def stand_arm():
    """Boss head with a 16-unit arm; origin = hook point under the arm's end."""
    cyl(-8, 0, 0.9, 0.36, 17, steel(), "x", 0.1)
    box(-15.6, 0, 0.0, 2.2, 2.4, 1.9, enamel(), 0.25)
    cyl(-15.6, -1.7, 0.95, 0.62, 1.1, dark(), "y", 0.15)
    ring(0, 0, 0.35, 0.42, 0.12, steel(), "y")


def spring(length, radius, turns, r):
    helix(length, radius, turns, r, steel())
    for x in (0, length):
        ring(x + (0.6 if x else -0.6), 0, 0, 0.6, r, steel(), "y")


def slotted(w, h):
    """Hanging brass mass; origin = the hook point above it."""
    wire([(0, 0, 0), (0.55, 0, -0.35), (0.45, 0, -1.0), (0, 0, -1.3), (0, 0, -2.6)], 0.14, steel())
    cyl(0, 0, -2.6 - h, w, h, brass(), bevel=0.2)
    cyl(0, 0, -2.7, w * 0.4, 0.45, brass(), bevel=0.1)
    cyl(0, 0, -2.65 - h * 0.5, w + 0.02, 0.12, mat("8d6a25", 1, 0.4), bevel=0)


def wood_block():
    box(0, 0, 0, 12.4, 7.0, 6.6, walnut(), 0.22)
    box(0, -3.52, 2.2, 6.2, 0.1, 2.4, cream(), 0.05)
    ring(6.75, 0, 3.1, 0.5, 0.13, brass(), "y")
    cyl(6.25, 0, 3.1, 0.3, 0.3, brass(), "x", 0.05)


def dynamometer():
    """Spring balance, 26 units, pulls to +x; origin = left hook. The white scale window is left clear."""
    wire([(0.0, 0, 0.0), (0.5, 0, 0.55), (1.1, 0, 0.3), (1.2, 0, 0), (3, 0, 0)], 0.16, steel())
    cyl(12.6, 0, 0, 1.7, 19.6, enamel(), "x", 0.3)
    cyl(3.0, 0, 0, 1.85, 1.0, dark(), "x", 0.15)
    cyl(22.6, 0, 0, 1.85, 1.0, dark(), "x", 0.15)
    box(12.6, -1.55, -0.95, 16.8, 0.4, 1.9, cream(), 0.1)
    ring(24.4, 0, 0, 1.1, 0.2, steel(), "y")


def magnet():
    """Bar magnet, 17 units, N (red) at +x; origin at its centre."""
    box(-4.25, 0, -1.7, 8.5, 3.4, 3.4, blue(), 0.2)
    box(4.25, 0, -1.7, 8.5, 3.4, 3.4, red(), 0.2)
    box(0, -1.74, -1.7, 0.35, 0.06, 3.4, cream(), 0.01)


def induction_coil():
    """Solenoid seen from the side, open end facing the magnet at +x; origin at its axis centre."""
    n = 17
    for i in range(n):
        ring(-5.6 + i * 0.7, 0, 0, 6.4, 0.34, copper(), "x")
    for x in (-6.5, 6.5):
        ring(x, 0, 0, 6.5, 0.62, dark(), "x")
    lathe([(5.9, -6.4), (5.9, 6.4)], mat("30383a", 0, 0.6), axis="x")
    box(0, 0, -9.7, 15.5, 9, 1.3, walnut(), 0.25)
    for x in (-4.6, 4.6):
        box(x, 0, -8.5, 1.2, 6.5, 2.4, dark(), 0.2)
    for x in (-5.6, 5.6):
        cyl(x, -3.4, -8.4, 0.6, 1.1, brass(), bevel=0.12)


def lens_holder():
    """Biconvex lens in a brass ring, turned 24 degrees so the glass reads; origin on the rail under it."""
    ax = 14.0
    prof = [(0.02, -1.25)] + [(7.4 * math.sin(t), -1.25 * (1 - (7.4 * math.sin(t) / 7.4) ** 2) - 0.12) for t in [k / 14 * R90 for k in range(1, 15)]]
    prof += [(r, -h) for r, h in reversed(prof)]
    lens = lathe(prof, mat("dff4f6", 0, 0.0, glass=1.0), axis="x", z=ax)
    edge = ring(0, 0, ax, 7.55, 0.42, brass(), "x")
    for ob in (lens, edge):
        ob.rotation_euler[2] = math.radians(-24)
    foot(ax - 7.7)


def foot(top):
    cyl(0, 0, 1.8, 0.4, top - 1.8, steel(), bevel=0.05)
    cyl(0, 0, 1.6, 0.85, 2.4, dark(), bevel=0.15)
    box(0, 0, 0, 5.2, 6.0, 1.7, enamel(), 0.3)
    cyl(0, -3.3, 0.9, 0.6, 0.9, dark(), "y", 0.12)


def candle_foot():
    foot(8.0)
    cyl(0, 0, 7.8, 2.0, 0.5, brass(), bevel=0.1)


def candle():
    """Wax candle body, 9 units; origin at its base. The flame is drawn live."""
    cyl(0, 0, 0, 1.05, 9.0, mat("f3ead6", 0, 0.42, 0.2), bevel=0.25)
    cyl(0, 0, 9.0, 0.09, 0.8, dark(), bevel=0)


def optical_screen():
    """White screen in a frame, turned to face the lens; origin on the rail."""
    foot(6.4)
    a = math.radians(-66)
    box(0, 0, 6.2, 15.5, 0.5, 15.6, enamel(), 0.15, rot=(0, 0, a))
    s = box(0.0, 0, 6.9, 14.0, 0.62, 14.2, cream(), 0.05, rot=(0, 0, a))
    return s


def optical_rail():
    box(0, 0, -1.4, 92, 5.4, 1.4, dark(), 0.2)
    box(0, -2.74, -1.15, 91, 0.08, 0.95, alu(), 0.02)
    for x in (-40, 40):
        box(x, 0, -2.7, 8, 8, 1.4, enamel(), 0.3)


def dial(r):
    """Instrument dial seen from the front (pitch 0). Face left blank: the scale and needle are live. Origin at the pivot."""
    lathe([(r - 0.3, -0.9), (r + 0.55, -0.9), (r + 0.62, -0.5), (r + 0.62, 0.9), (r + 0.3, 1.3), (r - 0.05, 1.3), (r - 0.18, 0.6), (r - 0.18, 0.0)], steel(), axis="y")
    cyl(0, 0.4, 0, r - 0.05, 0.4, cream(), "y", 0)


def pressure_gauge():
    dial(5.0)
    cyl(0, 0.4, -7.7, 0.8, 2.4, brass(), bevel=0.1)
    cyl(0, 0.4, -8.6, 1.15, 1.0, brass(), bevel=0.12, verts=6)


def stopwatch():
    dial(6.4)
    cyl(0, 0, 6.9, 0.7, 1.4, steel(), bevel=0.12)
    cyl(0, 0, 8.2, 1.15, 1.1, steel(), bevel=0.2)
    for s in (-1, 1):
        ob = cyl(s * 5.2, 0, 5.2, 0.55, 1.6, steel(), bevel=0.12)
        ob.rotation_euler[1] = s * math.radians(45)


def meter():
    """Moving-coil meter in a bakelite case, 19 x 17 units; window blank. Origin at the bottom centre."""
    box(0, 0, 0, 19, 4, 17, dark(), 0.9)
    box(0, -2.0, 5.6, 16.6, 0.3, 10.2, cream(), 0.3)
    box(0, -2.05, 0.9, 16.6, 0.2, 4.0, enamel(), 0.2)
    for x in (-6.2, 6.2):
        cyl(x, -2.5, 2.9, 1.0, 1.0, brass(), "y", 0.15)
        cyl(x, -3.1, 2.9, 0.65, 0.7, red() if x > 0 else rubber(), "y", 0.12)


def gas_cylinder():
    """Glass cylinder lying on two cradles, closed end at x=0, bore 44 units long and 17 high; origin = axis at the closed end."""
    lathe([(8.5, 0), (8.9, 0), (8.9, 46), (8.5, 46)], glass(), axis="x")
    cyl(-0.7, 0, 0, 9.6, 1.5, enamel(), "x", 0.25)
    ring(46, 0, 0, 8.9, 0.5, enamel(), "x")
    for x in (8, 38):
        box(x, 0, -11.6, 3.4, 13, 3.4, dark(), 0.3)
    box(23, 0, -12.8, 50, 15, 1.4, enamel(), 0.3)


def piston():
    """Piston head with its rod to +x; origin = the face touching the gas."""
    cyl(1.2, 0, 0, 8.35, 2.4, alu(), "x", 0.18)
    for x in (0.7, 1.7):
        ring(x, 0, 0, 8.36, 0.16, rubber(), "x")
    cyl(17, 0, 0, 0.75, 30, steel(), "x", 0.1)
    cyl(32.3, 0, 0, 2.6, 1.4, dark(), "x", 0.35)


def helmholtz():
    """One field coil standing on its foot, axis along x turned 20 degrees; origin at the coil centre."""
    for i in range(5):
        for rr in (13.0, 13.55, 14.1):
            ring(-0.9 + i * 0.45, 0, 0, rr, 0.27, copper(), "x")
    for x in (-1.35, 1.35):
        ring(x, 0, 0, 13.55, 0.75, dark(), "x")
    for ob in list(bpy.context.scene.objects):
        if ob.type == "MESH":
            ob.rotation_euler[2] = math.radians(18)
    box(0, 0, -16.6, 5, 9, 2.4, enamel(), 0.35)


def electron_tube():
    """Spherical deflection tube with its electron gun; origin at the sphere centre."""
    lathe([(0.02, -10.9)] + [(10.9 * math.sin(t), -10.9 * math.cos(t)) for t in [k / 40 * math.pi for k in range(1, 40)]] + [(0.02, 10.9)], glass())
    cyl(0, 0, -14.4, 1.9, 4.2, glass(), bevel=0.2)
    cyl(0, 0, -16.6, 2.5, 3.0, dark(), bevel=0.3)
    box(0, 0, -18.0, 12, 9, 1.6, enamel(), 0.35)


def launcher_barrel():
    """Origin = the pivot; bore along +x, muzzle at x = 11."""
    cyl(3.6, 0, 0, 1.75, 14.8, alu(), "x", 0.2)
    cyl(10.4, 0, 0, 2.05, 1.2, brass(), "x", 0.2)
    cyl(11.02, 0, 0, 1.35, 0.1, rubber(), "x", 0)
    cyl(-4.3, 0, 0, 2.05, 1.8, dark(), "x", 0.25)
    cyl(-6.3, 0, 0, 0.45, 2.6, steel(), "x", 0.1)
    ball(-7.9, 0, 0, 0.95, red())
    for x in (1.4, 5.6):
        cyl(x, 0, 0, 1.86, 0.5, dark(), "x", 0.1)


def launcher_stand():
    """Origin = the pivot, 7.5 units above the table."""
    box(0, 0, -7.5, 17, 9, 1.1, enamel(), 0.35)
    for y in (-2.6, 2.6):
        box(0, y, -6.5, 4.2, 0.6, 8.0, dark(), 0.25)
    cyl(0, -3.1, 0, 1.15, 0.8, brass(), "y", 0.15)
    for x in (-7, 7):
        cyl(x, -3.2, -6.5, 0.45, 0.5, brass(), bevel=0.08)


def photogate():
    """Origin on the rail; the beam sits 9 units up."""
    box(0, 2.9, 0, 2.6, 1.2, 13, dark(), 0.25)
    box(0, 0, 12, 2.6, 7.0, 1.6, dark(), 0.3)
    box(0, -2.9, 8.0, 2.2, 1.1, 4.4, dark(), 0.25)
    cyl(0, -3.55, 9.4, 0.38, 0.2, mat("ff5a36", 0, 0.3, emit=2.5), "y", 0.03)


def pulley():
    lathe([(0.5, -0.7), (2.6, -0.7), (2.1, 0), (2.6, 0.7), (0.5, 0.7)], alu(), axis="y")
    cyl(0, -0.75, 0, 0.55, 0.5, brass(), "y", 0.1)


def crank_wheel():
    """Hand wheel, front view; origin at the hub. The handle is live."""
    ring(0, 0, 0, 5.4, 0.55, enamel(), "y")
    for k in range(5):
        a = k / 5 * math.tau + R90
        ob = cyl(2.7 * math.cos(a), 0, 2.7 * math.sin(a), 0.36, 5.0, steel(), "x", 0.05)
        ob.rotation_euler = (0, R90 - a, 0)
    cyl(0, -0.3, 0, 1.3, 1.6, brass(), "y", 0.2)


def wave_driver():
    """Vibration generator; origin = the top of its driving rod."""
    box(0, 0, -13.4, 13, 9, 9.4, enamel(), 0.6)
    cyl(0, 0, -4.0, 2.8, 0.7, dark(), bevel=0.15)
    cyl(0, 0, -3.4, 0.4, 3.4, steel(), bevel=0.05)
    cyl(-3.4, -4.6, -9.0, 1.3, 0.8, dark(), "y", 0.2)
    for x in (1.6, 4.4):
        cyl(x, -4.7, -9.0, 0.55, 0.9, red() if x > 3 else rubber(), "y", 0.12)


def end_post():
    """Clamp post for a rope end; origin = the clamp jaw."""
    cyl(2.2, 0, -13.4, 0.5, 21, steel(), bevel=0.12)
    box(1.2, 0, -0.9, 3.6, 2.4, 1.8, dark(), 0.25)
    box(2.2, 0, -14.4, 10, 8, 1.2, enamel(), 0.35)


def wall_block():
    """Fixed end for a horizontal spring; origin = the hook on its right face."""
    box(-2.4, 0, -6, 2.6, 8, 13, enamel(), 0.3)
    ring(-0.6, 0, 0, 0.6, 0.18, steel(), "y")


def oscillator_mass():
    """Block on a guide rod; origin = its centre."""
    box(0, 0, -3.4, 9.0, 6.6, 6.8, orange(), 0.35)
    box(0, -3.34, -1.3, 5.6, 0.1, 2.6, cream(), 0.05)
    for x in (-4.7, 4.7):
        cyl(x, 0, 0, 1.0, 0.5, steel(), "x", 0.1)


def charge(positive):
    cyl(0, 0, -5.2, 0.4, 3.6, mat("e7f2f3", 0, 0.05, glass=0.7), bevel=0.05)
    cyl(0, 0, -6.0, 2.2, 0.8, dark(), bevel=0.2)
    ball(0, 0, 0, 2.3, red() if positive else blue())


def battery():
    """Two-cell holder seen from above, 12 x 6 units; origin at its centre. + at +x."""
    box(0, 0, -1.2, 12, 6.4, 1.2, dark(), 0.35)
    for y in (-1.45, 1.45):
        cyl(0, y, 0.55, 1.25, 9.6, mat("26302f", 0.3, 0.3, 0.6), "x", 0.12)
        cyl(3.4, y, 0.55, 1.27, 2.9, copper(), "x", 0.1)
        cyl(5.0, y, 0.55, 0.45, 0.6, steel(), "x", 0.08)


def bulb(lit):
    """Lamp in a round holder seen from above at 35 degrees; origin at its centre."""
    cyl(0, 0, -1.6, 3.6, 1.2, dark(), bevel=0.3)
    cyl(0, 0, -0.5, 1.5, 1.6, brass(), bevel=0.15)
    if lit:
        ball(0, 0, 3.0, 2.2, mat("ffd98a", 0, 0.2, emit=2.2))
    else:
        ball(0, 0, 3.0, 2.2, glass())
        wire([(-0.7, 0, 1.4), (-0.7, 0, 3.0), (-0.35, 0, 3.4), (0, 0, 3.0), (0.35, 0, 3.4), (0.7, 0, 3.0), (0.7, 0, 1.4)], 0.09, copper())


def resistor():
    box(0, 0, -1.6, 12, 5, 1.0, dark(), 0.3)
    cyl(0, 0, 0.2, 1.35, 7.6, mat("dcc7a0", 0, 0.5, 0.2), "x", 0.3)
    for x, c in ((-2.4, "7a3b16"), (-1.0, "1c1c1c"), (0.4, "1c1c1c"), (2.4, "c9a23a")):
        cyl(x, 0, 0.2, 1.38, 0.6, mat(c, 0, 0.45), "x", 0.02)
    for x in (-4.6, 4.6):
        cyl(x, 0, 0.2, 0.18, 2.2, steel(), "x", 0.02)


def knife_switch(closed):
    box(0, 0, -1.6, 12, 5, 1.0, dark(), 0.3)
    for x in (-3.6, 3.6):
        box(x, 0, -0.6, 1.2, 1.8, 1.7, brass(), 0.12)
    a = 0 if closed else math.radians(-32)
    cx, cz = -3.6 + 4.2 * math.cos(a), 0.7 - 4.2 * math.sin(a)
    ob = box(cx, 0, cz - 0.15, 8.4, 0.9, 0.3, copper(), 0.06, rot=(0, a, 0))
    ex, ez = -3.6 + 8.6 * math.cos(a), 0.7 - 8.6 * math.sin(a)
    k = cyl(ex, 0, ez, 0.7, 2.0, red(), "x", 0.25)
    k.rotation_euler[1] = R90 + a


def panel_meter():
    """Round panel instrument seen from the front for the circuit board; origin at its centre."""
    dial(4.2)


JOBS = {
    "cart-teal": (lambda: cart(teal()), {}),
    "cart-orange": (lambda: cart(orange()), {}),
    "cart-grey": (lambda: cart(enamel()), {}),
    "weight-1": (lambda: weight(2.3, 1.3), {}),
    "weight-2": (lambda: weight(3.1, 1.9), {}),
    "glider-teal": (lambda: glider(teal()), {}),
    "glider-orange": (lambda: glider(orange()), {}),
    "air-track": (air_track, {}),
    "dynamics-track": (dynamics_track, {}),
    "ramp-board": (ramp_board, {}),
    "bench-top": (bench_top, {"pad": 0}),
    "stand": (stand, {}),
    "stand-arm": (stand_arm, {}),
    "spring-stiff": (lambda: spring(24, 2.0, 15, 0.26), {"pitch": 0}),
    "spring-soft": (lambda: spring(24, 2.3, 20, 0.16), {"pitch": 0}),
    "mass-100": (lambda: slotted(1.9, 2.2), {}),
    "mass-200": (lambda: slotted(2.4, 2.9), {}),
    "mass-500": (lambda: slotted(3.1, 4.2), {}),
    "mass-1000": (lambda: slotted(3.8, 5.6), {}),
    "wood-block": (wood_block, {}),
    "dynamometer": (dynamometer, {}),
    "magnet": (magnet, {}),
    "induction-coil": (lambda: (induction_coil(), turn(-32)), {"pitch": 10}),
    "lens": (lens_holder, {}),
    "candle-foot": (candle_foot, {}),
    "candle": (candle, {}),
    "optical-screen": (optical_screen, {}),
    "optical-rail": (optical_rail, {}),
    "pressure-gauge": (pressure_gauge, {"pitch": 0}),
    "stopwatch": (stopwatch, {"pitch": 0}),
    "meter": (meter, {"pitch": 0}),
    "gas-cylinder": (gas_cylinder, {"pitch": 6}),
    "piston": (piston, {"pitch": 6}),
    "helmholtz": (helmholtz, {}),
    "electron-tube": (electron_tube, {}),
    "launcher-barrel": (launcher_barrel, {"pitch": 0}),
    "launcher-stand": (launcher_stand, {}),
    "steel-ball": (lambda: ball(0, 0, 0, 1.5, steel()), {"pitch": 0}),
    "photogate": (photogate, {}),
    "pulley": (pulley, {"pitch": 0}),
    "crank-wheel": (crank_wheel, {"pitch": 0}),
    "wave-driver": (wave_driver, {}),
    "end-post": (end_post, {}),
    "wall-block": (wall_block, {}),
    "oscillator-mass": (oscillator_mass, {}),
    "charge-positive": (lambda: charge(True), {"pitch": 14}),
    "charge-negative": (lambda: charge(False), {"pitch": 14}),
    "battery": (battery, {"pitch": 52}),
    "bulb-off": (lambda: bulb(False), {"pitch": 40}),
    "bulb-on": (lambda: bulb(True), {"pitch": 40}),
    "resistor": (resistor, {"pitch": 40}),
    "switch-open": (lambda: knife_switch(False), {"pitch": 30}),
    "switch-closed": (lambda: knife_switch(True), {"pitch": 30}),
    "panel-meter": (panel_meter, {"pitch": 0}),
}


def turn(deg):
    """Turn everything built so far about the vertical axis through the origin."""
    m = __import__("mathutils").Matrix.Rotation(math.radians(deg), 4, "Z")
    bpy.context.view_layer.update()
    for ob in bpy.context.scene.objects:
        if ob.type in {"MESH", "CURVE"}:
            ob.matrix_world = m @ ob.matrix_world


if __name__ == "__main__":
    wanted = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    for name in wanted or JOBS:
        build, options = JOBS[name]
        studio()
        build()
        shoot(name, **options)
        print("KIT", name, flush=True)
