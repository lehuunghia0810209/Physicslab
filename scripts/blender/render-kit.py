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
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "kit"
MANIFEST = ROOT / "src" / "engines" / "apparatus-manifest.js"
SCALE = 3
R90 = math.radians(90)


# ── studio ────────────────────────────────────────────────────────────────
def studio(samples=160):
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
    bg.inputs["Strength"].default_value = 0.6
    for loc, energy, size in (((-24, -26, 40), 15000, 9), ((34, -8, 14), 2200, 8), ((10, 30, 24), 5200, 10), ((-6, -70, 14), 9500, 30)):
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
dark = lambda: mat("23282a", 0.35, 0.44, 0.1)
enamel = lambda: mat("66716f", 0.1, 0.36, 0.5, bump=0.35, bump_scale=2.2)      # hammertone instrument grey
brass = lambda: mat("e6bc62", 1, 0.24)
copper = lambda: mat("c96f3a", 1, 0.22)
rubber = lambda: mat("191b1c", 0, 0.75)
cream = lambda: mat("f4f2ea", 0, 0.5)
beech = lambda: mat("d6a871", 0, 0.45, 0.25, grain="b07c45", bump_scale=1.1, stretch=(0.1, 1.2, 2.6), bump=0.05)
walnut = lambda: mat("9a6a42", 0, 0.45, 0.3, grain="66411f", bump_scale=1.0, stretch=(0.14, 1.2, 2.6), bump=0.05)
teal = lambda: mat("1c8a79", 0.6, 0.4, bump=0.03, bump_scale=9)      # bead-blasted anodising, not gloss paint
orange = lambda: mat("d8582b", 0.5, 0.42, bump=0.03, bump_scale=9)
red = lambda: mat("c2321f", 0.05, 0.3, 0.6)
blue = lambda: mat("22559c", 0.05, 0.3, 0.6)
glass = lambda: mat("f2fbfb", 0, 0.22, glass=1.0)


def clear_glass(tint="eaf4f3", body=0.1, rough=0.07):
    """Thin laboratory glass: see-through, brighter and more reflective towards the rim."""
    key = ("clear", tint, body, rough)
    if key in MATS:
        return MATS[key]
    m = bpy.data.materials.new("clear")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out, mix, tr, gl = (nt.nodes.new(k) for k in ("ShaderNodeOutputMaterial", "ShaderNodeMixShader", "ShaderNodeBsdfTransparent", "ShaderNodeBsdfGlossy"))
    lw, mr = nt.nodes.new("ShaderNodeLayerWeight"), nt.nodes.new("ShaderNodeMapRange")
    tr.inputs[0].default_value = lin(tint)
    gl.inputs["Roughness"].default_value = rough
    lw.inputs["Blend"].default_value = 0.35
    mr.inputs["To Min"].default_value, mr.inputs["To Max"].default_value = body, 0.85
    nt.links.new(lw.outputs["Facing"], mr.inputs[0])
    nt.links.new(mr.outputs[0], mix.inputs[0])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(gl.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs[0])
    MATS[key] = m
    return m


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
def shoot(name, pitch=9, shadow=False, pad=0.25, scale=SCALE, frame=None):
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
    if frame:
        x0, x1, y0, y1 = frame
    w, h = x1 - x0, y1 - y0
    cam = bpy.data.cameras.new("cam")
    cam.type, cam.ortho_scale, cam.clip_end = "ORTHO", max(w, h), 500
    ob = bpy.data.objects.new("cam", cam)
    s.collection.objects.link(ob)
    centre = right * ((x0 + x1) / 2) + up * ((y0 + y1) / 2)
    ob.location = centre + Vector((0, -math.cos(p), math.sin(p))) * 120
    ob.rotation_euler = (R90 - p, 0, 0)
    s.camera = ob
    s.render.resolution_x, s.render.resolution_y = round(w * 10 * scale), round(h * 10 * scale)
    OUT.mkdir(parents=True, exist_ok=True)
    s.render.filepath = str(OUT / f"{name}.webp")
    bpy.ops.render.render(write_still=True)
    data = json.loads(MANIFEST.read_text().split("export default", 1)[1].rstrip("; \n")) if MANIFEST.exists() else {}
    # w, h: size in scene px; x, y: the world origin measured from the sprite's top-left corner.
    data[name] = {"w": round(w * 10, 1), "h": round(h * 10, 1), "x": round(-x0 * 10, 1), "y": round(y1 * 10, 1)}
    MANIFEST.write_text("// Generated by scripts/blender/render-kit.py\nexport default " + json.dumps(dict(sorted(data.items()))).replace("}, ", "},\n ") + ";\n")


# ── instruments ───────────────────────────────────────────────────────────
def cart(body):
    """Dynamics cart, 120 px long; origin between the wheels on the rail. The front plate is left clear for the mass.
    The turning wheels are the separate sprite "cart-wheel", laid over the front pair."""
    box(0, 0, 1.7, 11.2, 4.7, 2.8, body, 0.3)
    for z in (1.95, 4.05):                                              # extrusion ribs along the sides
        box(0, -2.4, z, 11.2, 0.16, 0.2, body, 0.05)
    for x in (-5.55, 5.55):                                             # end plates
        box(x, 0, 1.5, 0.45, 5.0, 3.15, dark(), 0.12)
        screw(x, -2.5, 2.1, r=0.17), screw(x, -2.5, 4.1, r=0.17)
    box(0, 0, 4.5, 10.8, 4.6, 0.32, alu(), 0.08)                        # tray with a milled channel
    for y in (-2.1, 2.1):
        box(0, y, 4.8, 10.8, 0.28, 0.42, alu(), 0.06)
    for x in (-4.6, 4.6):
        box(x, 0, 4.8, 0.55, 4.0, 1.15, alu(), 0.1)
        screw(x, -2.02, 5.4, r=0.17)
    box(0, -2.52, 1.95, 7.4, 0.14, 2.2, dark(), 0.06)
    for x in (-3.35, 3.35):
        screw(x, -2.62, 2.25, r=0.13), screw(x, -2.62, 3.85, r=0.13)
    for x in (-5.95, 5.95):
        cyl(x, 0, 2.7, 0.3, 0.7, steel(), "x", 0.05)
        cyl(x * 1.02, 0, 2.7, 0.58, 0.34, rubber(), "x", 0.12)
    for x in (-3.9, 3.9):
        box(x, 0, 0.75, 1.5, 4.3, 1.3, dark(), 0.12)
        for y in (-2.1, 2.1):
            wheel(x, y)


def weight(w, h):
    cyl(0, 0, 0, w, h, brass(), bevel=0.14)
    cyl(0, 0, h * 0.46, w + 0.02, h * 0.1, mat("a57f35", 1, 0.4), bevel=0)
    cyl(0, 0, h - 0.02, w * 0.8, 0.05, mat("c79c47", 1, 0.36), bevel=0)
    knurl(0, 0, h, w * 0.34, 0.5, brass(), "z", 22)


def glider(body):
    """Air-track glider: straddles the triangular rail; origin on the rail ridge line."""
    for s in (-1, 1):
        box(0, s * 1.35, -0.4, 11.4, 0.26, 4.0, body, 0.07, rot=(s * math.radians(42), 0, 0))
    box(0, 0, 2.7, 11.4, 1.5, 0.42, body, 0.12)
    box(0, 0, 3.1, 2.6, 1.2, 0.4, alu(), 0.06)
    box(0, 0, 3.4, 2.2, 0.16, 3.3, dark(), 0.05)
    for x in (-1.0, 1.0):
        screw(x, -0.62, 3.3, r=0.13)
    for x in (-5.55, 5.55):
        box(x, 0, 0.9, 0.35, 2.2, 1.9, dark(), 0.08)
    for x in (-6.2, 6.2):                                               # sprung bumper loops
        ring(x, 0, 1.7, 0.75, 0.1, steel(), "y")
        cyl(x * 0.93, 0, 1.7, 0.2, 0.5, brass(), "x", 0.04)
    for x in (-3.6, 3.6):
        cyl(x, 0, 3.0, 0.2, 1.2, steel())
        knurl(x, 0, 2.95, 0.42, 0.35, steel(), "z", 18)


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
    box(0, 0, -1.5, length, 6.6, 1.5, a, 0.1)
    for y in (-2.1, 2.1):
        box(0, y, -0.02, length, 0.55, 0.1, dark(), 0.02)
    box(0, -3.31, -0.98, length - 1, 0.06, 0.42, rubber(), 0.0)          # T-slot in the front face
    for z in (-0.5, -1.08):
        box(0, -3.34, z, length - 1, 0.08, 0.07, steel(), 0.02)
    for x in (-length / 2, length / 2):
        box(x, 0, -1.75, 0.75, 7.0, 2.0, dark(), 0.18)
        screw(x, -3.52, -0.35, r=0.17), screw(x, -3.52, -1.2, r=0.17)
    for x in (-length * 0.4, length * 0.4):
        box(x, 0, -2.7, 5, 7.0, 1.2, enamel(), 0.2)
        screw(x - 1.7, -3.52, -2.1, r=0.2), screw(x + 1.7, -3.52, -2.1, r=0.2)
        cyl(x, -2.8, -3.3, 0.28, 0.8, steel(), bevel=0.03)
        knurl(x, -2.8, -3.2, 0.72, 0.28, steel(), "z", 26)
        cyl(x, -2.8, -3.75, 0.85, 0.42, rubber(), bevel=0.1)


def ramp_board():
    """62-unit beech board hinged at the origin (its lower end); no shadow: it is drawn rotated."""
    box(31, 0, -1.3, 62, 6.2, 1.3, beech(), 0.12)
    box(31, -2.9, 0, 62, 0.35, 0.3, alu(), 0.05)
    box(31, -3.13, -0.42, 61, 0.05, 0.16, alu(), 0.0)
    for x in (4, 16, 28, 40, 52):
        screw(x, -3.14, -0.86, r=0.14)
    cyl(0, 0, -0.65, 0.95, 6.8, steel(), "y", 0.1)
    screw(0, -3.45, -0.65, r=0.5)
    box(61.7, 0, -1.4, 0.7, 6.5, 2.4, alu(), 0.12)


def bench_top():
    """Laboratory table edge: 100 units of beech worktop, origin on the front top edge."""
    box(0, 5, -2.4, 104, 10, 2.4, beech(), 0.25)


def stand(height=44):
    box(3, 0, 0.2, 17, 9, 0.95, enamel(), 0.35)
    box(3, 0, 1.05, 14.6, 6.8, 0.16, enamel(), 0.08)
    for x in (-3.9, 9.9):
        cyl(x, -3.4, 0, 0.7, 0.4, rubber(), bevel=0.08)
    cyl(-3, 0, 1.0, 1.15, 0.5, dark(), bevel=0.12)
    cyl(-3, 0, 1.4, 0.8, 0.9, steel(), bevel=0.1, verts=6)
    cyl(-3, 0, 1.0, 0.42, height, steel(), bevel=0.16)


def stand_arm():
    """Boss head with a 16-unit arm; origin = hook point under the arm's end."""
    cyl(-8, 0, 0.9, 0.36, 17, steel(), "x", 0.1)
    box(-15.6, 0, -0.1, 2.3, 2.4, 2.1, enamel(), 0.3)
    box(-14.1, 0, 0.2, 0.9, 1.6, 1.4, enamel(), 0.2)
    cyl(-15.6, -1.5, 0.95, 0.3, 1.0, steel(), "y", 0.04)
    knurl(-15.6, -2.0, 0.95, 0.8, 0.6, dark(), "y", 20)
    cyl(0.35, 0, 0.9, 0.5, 0.3, dark(), "x", 0.08)
    ring(0, 0, 0.35, 0.42, 0.12, steel(), "y")


def spring(length, radius, turns, r):
    helix(length, radius, turns, r, steel())
    for x in (0, length):
        ring(x + (0.6 if x else -0.6), 0, 0, 0.6, r, steel(), "y")


def slotted(w, h):
    """Hanging brass mass; origin = the hook point above it."""
    hook = [(0.5 * math.sin(t), 0, -0.5 + 0.5 * math.cos(t)) for t in [k / 14 * math.pi for k in range(15)]]
    wire(hook + [(0, 0, -1.4), (0, 0, -2.6)], 0.13, steel())
    cyl(0, 0, -2.6 - h, w, h, brass(), bevel=0.18)
    cyl(0, 0, -2.62, w * 0.76, 0.05, mat("c79c47", 1, 0.36), bevel=0)
    knurl(0, 0, -2.62, w * 0.38, 0.42, brass(), "z", 22)
    for t in (0.36, 0.64):
        cyl(0, 0, -2.6 - h * t - 0.06, w + 0.02, 0.12, mat("8d6a25", 1, 0.42), bevel=0)


def wood_block():
    box(0, 0, 0.16, 12.4, 7.0, 6.44, walnut(), 0.2)
    box(0, 0, 0, 12.2, 6.8, 0.3, mat("4a2c17", 0, 0.8), 0.05)           # the rubbing sole
    box(0, -3.52, 2.1, 6.6, 0.1, 2.6, brass(), 0.08)
    box(0, -3.57, 2.3, 6.0, 0.1, 2.2, cream(), 0.04)
    cyl(6.24, 0, 3.1, 0.8, 0.14, brass(), "x", 0.03)
    cyl(6.35, 0, 3.1, 0.24, 0.4, brass(), "x", 0.05)
    ring(6.75, 0, 3.1, 0.5, 0.13, brass(), "y")


def dynamometer():
    """Spring balance, 26 units, pulls to +x; origin = left hook. The white scale window is left clear."""
    wire([(0.0, 0, 0.0), (0.12, 0, 0.35), (0.5, 0, 0.55), (0.9, 0, 0.42), (1.15, 0, 0.12), (1.5, 0, 0), (3, 0, 0)], 0.16, steel())
    cyl(1.9, 0, 0, 0.34, 0.5, brass(), "x", 0.05, verts=6)
    cyl(12.6, 0, 0, 1.7, 19.6, enamel(), "x", 0.2)
    for x, s in ((3.0, 1), (22.6, -1)):
        knurl(x, 0, 0, 1.92, 1.1, dark(), "x", 40)
        cyl(x + s * 0.75, 0, 0, 1.78, 0.18, steel(), "x", 0.04)
    box(12.6, -1.5, -1.12, 17.4, 0.4, 2.24, steel(), 0.12)
    box(12.6, -1.6, -0.95, 16.8, 0.35, 1.9, cream(), 0.06)
    cyl(23.6, 0, 0, 0.42, 1.0, steel(), "x", 0.06)
    ring(24.4, 0, 0, 1.1, 0.2, steel(), "y")


def magnet():
    """Bar magnet, 17 units, N (red) at +x; origin at its centre."""
    box(-4.2, 0, -1.7, 8.6, 3.4, 3.4, mat("22559c", 0.1, 0.46, 0.15, bump=0.12, bump_scale=3), 0.28)
    box(4.2, 0, -1.7, 8.6, 3.4, 3.4, mat("b32d1c", 0.1, 0.46, 0.15, bump=0.12, bump_scale=3), 0.28)
    box(0, 0, -1.72, 0.5, 3.44, 3.44, alu(), 0.1)
    for s in (-1, 1):
        box(s * 8.35, 0, -1.55, 0.36, 3.1, 3.1, steel(), 0.12)


def induction_coil():
    """Solenoid seen from the side, open end facing the magnet at +x; origin at its axis centre."""
    n = 27
    for i in range(n):
        ring(-5.6 + i * 11.2 / (n - 1), 0, 0, 6.4, 0.235, mat("b8602f", 1, 0.3), "x")
    for x in (-6.4, 6.4):
        s = 1 if x > 0 else -1
        lathe([(5.5, -0.35), (7.05, -0.35), (7.15, -0.2), (7.15, 0.2), (7.05, 0.35), (5.5, 0.35), (5.5, -0.35)], dark(), x=x, axis="x")
        for k in range(6):
            a = k / 6 * math.tau + 0.5
            screw(x + s * 0.4, 6.75 * math.cos(a), 6.75 * math.sin(a), "x", 0.2)
    lathe([(5.9, -6.4), (5.9, 6.4)], mat("30383a", 0, 0.6), axis="x")
    lathe([(5.5, -6.6), (5.5, 6.6)], mat("3a4345", 0, 0.5), axis="x")
    box(0, 0, -9.7, 15.5, 9, 1.2, walnut(), 0.25)
    box(0, 0, -8.55, 14.2, 7.8, 0.14, walnut(), 0.06)
    for x in (-4.6, 4.6):
        box(x, 0, -8.5, 1.0, 6.5, 2.4, dark(), 0.2)
        screw(x, -3.28, -7.7, r=0.2)
    for x in (-5.6, 5.6):
        cyl(x, -3.4, -8.4, 0.62, 0.35, dark(), bevel=0.06)
        cyl(x, -3.4, -8.1, 0.22, 1.1, brass(), bevel=0.04)
        knurl(x, -3.4, -7.75, 0.55, 0.6, brass(), "z", 20)


def lens_holder():
    """Biconvex lens in a brass ring, turned 24 degrees so the glass reads; origin on the rail under it."""
    ax = 14.0
    prof = [(0.02, -1.25)] + [(7.4 * math.sin(t), -1.25 * (1 - (7.4 * math.sin(t) / 7.4) ** 2) - 0.12) for t in [k / 14 * R90 for k in range(1, 15)]]
    prof += [(r, -h) for r, h in reversed(prof)]
    parts = [lathe(prof, mat("dff4f6", 0, 0.0, glass=1.0), axis="x", z=ax),
             lathe([(7.25, -0.75), (7.9, -0.75), (8.0, -0.6), (8.0, 0.6), (7.9, 0.75), (7.25, 0.75), (7.25, -0.75)], dark(), axis="x", z=ax),
             ring(0, 0, ax, 7.98, 0.13, brass(), "x")]
    parts += [ring(x, 0, ax, 7.5, 0.18, brass(), "x") for x in (-0.72, 0.72)]
    bpy.context.view_layer.update()
    spin = Matrix.Rotation(math.radians(-24), 4, "Z")
    for ob in parts:
        ob.matrix_world = spin @ ob.matrix_world
    knurl(0, 0, ax + 7.9, 0.5, 0.9, brass(), "z", 18)
    foot(ax - 7.9)


def foot(top):
    """Rail carriage with a post socket and a clamping thumb-screw."""
    cyl(0, 0, 1.8, 0.4, top - 1.8, steel(), bevel=0.05)
    cyl(0, 0, 1.5, 1.05, 0.5, enamel(), bevel=0.1)
    cyl(0, 0, 1.9, 0.78, 2.1, dark(), bevel=0.12)
    knurl(1.35, -0.2, 3.1, 0.42, 0.7, steel(), "x", 16)
    cyl(0.9, -0.2, 3.1, 0.16, 0.6, steel(), "x", 0.02)
    box(0, 0, 0, 5.2, 6.0, 1.55, enamel(), 0.22)
    for x in (-2.0, 2.0):
        screw(x, -3.05, 0.95, r=0.2)
    knurl(0, -3.35, 0.7, 0.62, 0.7, dark(), "y", 22)


def candle_foot():
    foot(8.0)
    lathe([(0.3, 0), (2.0, 0.05), (2.3, 0.3), (2.25, 0.42), (1.9, 0.24), (0.3, 0.2)], brass(), z=7.8)
    cyl(0, 0, 7.9, 1.25, 0.55, brass(), bevel=0.06)


def candle():
    """Wax candle body, 9 units; origin at its base. The flame is drawn live."""
    wax = mat("f3ead6", 0, 0.5, 0.1)
    lathe([(0.02, 0), (1.0, 0), (1.05, 0.15), (1.02, 4.0), (1.0, 8.6), (0.9, 8.95), (0.7, 8.9), (0.35, 8.7), (0.02, 8.68)], wax)
    for a, h, r in ((-1.9, 6.6, 0.2), (-1.1, 7.6, 0.16)):
        x, y = math.cos(a), math.sin(a)
        cyl(x, y, h, r, 8.8 - h, wax, bevel=0.1, verts=24)
        ball(x, y, h, r * 1.25, wax)
    cyl(0, 0, 8.7, 0.09, 1.1, dark(), bevel=0)


def optical_screen():
    """White screen in a frame, turned to face the lens; origin on the rail."""
    foot(6.4)
    a = math.radians(-66)
    box(0, 0, 6.2, 15.5, 0.5, 15.6, dark(), 0.12, rot=(0, 0, a))
    box(0, 0, 6.9, 14.0, 0.62, 14.2, cream(), 0.05, rot=(0, 0, a))
    box(0, 0, 5.6, 1.6, 1.6, 0.9, enamel(), 0.15)


def optical_rail():
    box(0, 0, -0.55, 92, 3.8, 0.55, alu(), 0.06)                         # dovetail top
    box(0, 0, -1.4, 92, 5.4, 0.9, dark(), 0.12)
    box(0, -2.72, -1.12, 91, 0.06, 0.5, alu(), 0.01)
    for x in (-46, 46):
        box(x, 0, -1.45, 0.5, 5.6, 1.5, enamel(), 0.12)
    for x in (-40, 40):
        box(x, 0, -2.5, 8, 7.4, 1.1, enamel(), 0.25)
        for d in (-3, 3):
            screw(x + d, -3.72, -1.95, r=0.2)
            cyl(x + d, -2.6, -2.75, 0.7, 0.4, rubber(), bevel=0.08)


def dial(r):
    """Instrument dial seen from the front (pitch 0). Face left blank: the scale and needle are live. Origin at the pivot."""
    lathe([(r - 0.3, -0.9), (r + 0.55, -0.9), (r + 0.62, -0.5), (r + 0.62, 0.7), (r + 0.5, 0.82), (r + 0.3, 0.86), (r + 0.26, 1.24), (r - 0.05, 1.3), (r - 0.18, 0.6), (r - 0.18, 0.0)], steel(), axis="y")
    ring(0, -0.84, 0, r + 0.42, 0.05, dark(), "y")
    cyl(0, 0.4, 0, r - 0.05, 0.4, cream(), "y", 0)


def pressure_gauge():
    dial(5.0)
    cyl(0, 0.4, -7.7, 0.8, 2.4, brass(), bevel=0.1)
    for k in range(5):
        ring(0, 0.4, -7.3 + k * 0.32, 0.8, 0.07, brass(), "z")
    cyl(0, 0.4, -8.6, 1.15, 1.0, brass(), bevel=0.12, verts=6)


def stopwatch():
    dial(6.4)
    cyl(0, 0, 6.9, 0.7, 1.4, steel(), bevel=0.12)
    knurl(0, 0, 8.1, 1.15, 1.2, steel(), "z", 24)
    ring(0, 0, 9.6, 0.9, 0.16, steel(), "y")
    for s in (-1, 1):
        for d, r, h in ((5.2, 0.42, 1.6), (5.85, 0.72, 0.7)):
            cyl(s * d, 0, d, r, h, steel(), bevel=0.08).rotation_euler[1] = s * math.radians(45)


def meter():
    """Moving-coil meter in a bakelite case, 19 x 17 units; window blank. Origin at the bottom centre."""
    box(0, 0, 0.3, 19, 4, 16.7, mat("1f2425", 0.05, 0.4, 0.25, bump=0.1, bump_scale=5), 0.9)
    for x in (-7, 7):
        cyl(x, -0.6, 0, 0.9, 0.5, rubber(), bevel=0.08)
    box(0, -1.95, 5.35, 17.1, 0.3, 10.7, steel(), 0.3)
    box(0, -2.05, 5.6, 16.6, 0.3, 10.2, cream(), 0.26)
    box(0, -2.05, 0.9, 16.6, 0.2, 4.0, enamel(), 0.2)
    for x in (-7.7, 7.7):
        for z in (1.3, 4.5):
            screw(x, -2.18, z, r=0.2)
    cyl(0, -2.2, 3.9, 0.5, 0.2, dark(), "y", 0.05)
    box(0, -2.32, 3.82, 0.8, 0.05, 0.14, steel(), 0)
    for x in (-6.2, 6.2):
        cyl(x, -2.4, 2.9, 1.15, 0.4, brass(), "y", 0.08)
        knurl(x, -3.0, 2.9, 0.95, 0.9, red() if x > 0 else dark(), "y", 24)
        cyl(x, -3.5, 2.9, 0.34, 0.2, brass(), "y", 0.03)


def gas_cylinder():
    """Glass cylinder lying on two cradles, closed end at x=0, bore 44 units long and 17 high; origin = axis at the closed end."""
    lathe([(8.9, 0), (8.9, 46)], clear_glass(rough=0.3), axis="x")     # soft reflections: the gas behind must stay readable
    cyl(-0.7, 0, 0, 9.6, 1.5, enamel(), "x", 0.22)
    cyl(-1.5, 0, 0, 5.4, 0.3, enamel(), "x", 0.1)
    lathe([(8.55, -0.6), (9.45, -0.6), (9.55, -0.45), (9.55, 0.45), (9.45, 0.6), (8.55, 0.6), (8.55, -0.6)], enamel(), x=46, axis="x")
    for a in (0.62, 2.52, -0.62, -2.52):                                 # tie rods clamp the glass between the flanges
        y, z = 9.15 * math.cos(a), 9.15 * math.sin(a)
        cyl(23, y, z, 0.2, 47.4, steel(), "x", 0.02)
        for x in (-1.6, 46.9):
            cyl(x, y, z, 0.42, 0.4, steel(), "x", 0.05, verts=6)
    for x in (8, 38):
        box(x, 0, -11.6, 3.4, 13, 3.0, dark(), 0.3)
        box(x, 0, -9.3, 3.0, 9, 0.5, rubber(), 0.15)
        screw(x - 1.0, -6.52, -10.6, r=0.24), screw(x + 1.0, -6.52, -10.6, r=0.24)
    box(23, 0, -12.8, 50, 15, 1.4, enamel(), 0.3)
    for x in (0.5, 45.5):
        screw(x, -7.52, -12.1, r=0.24)


def piston():
    """Piston head with its rod to +x; origin = the face touching the gas."""
    cyl(1.2, 0, 0, 8.35, 2.4, alu(), "x", 0.14)
    for x in (0.55, 1.2, 1.85):
        ring(x, 0, 0, 8.3, 0.15, rubber(), "x")
    cyl(2.7, 0, 0, 2.2, 0.7, alu(), "x", 0.15)
    cyl(3.3, 0, 0, 1.25, 0.8, steel(), "x", 0.08, verts=6)
    cyl(17, 0, 0, 0.75, 30, steel(), "x", 0.1)
    knurl(32.3, 0, 0, 2.6, 1.4, dark(), "x", 34)
    cyl(33.1, 0, 0, 1.5, 0.3, steel(), "x", 0.08)


def helmholtz():
    """One field coil standing on its foot, axis along x turned 18 degrees; origin at the coil centre."""
    for i in range(7):
        for rr in (12.95, 13.35, 13.75, 14.12):
            ring(-0.96 + i * 0.32, 0, 0, rr, 0.18, mat("b8602f", 1, 0.3), "x")
    for x in (-1.35, 1.35):
        s = 1 if x > 0 else -1
        lathe([(12.55, -0.22), (14.6, -0.22), (14.7, -0.1), (14.7, 0.1), (14.6, 0.22), (12.55, 0.22), (12.55, -0.22)], dark(), x=x, axis="x")
        for k in range(10):
            a = k / 10 * math.tau
            screw(x + s * 0.26, 13.6 * math.cos(a), 13.6 * math.sin(a), "x", 0.26)
    lathe([(12.55, -1.35), (12.55, 1.35)], dark(), axis="x")
    turn(18)
    box(0, 0, -16.6, 5, 9, 1.6, enamel(), 0.3)
    box(0, 0, -15.1, 3.6, 4.4, 1.4, enamel(), 0.25)
    for x in (-1.8, 1.8):
        screw(x, -4.55, -15.8, r=0.24)
        cyl(x * 0.55, -2.9, -15.0, 0.3, 1.2, brass(), bevel=0.05)
        knurl(x * 0.55, -2.9, -14.4, 0.5, 0.6, red() if x > 0 else dark(), "z", 16)


def electron_tube():
    """Spherical deflection tube with its electron gun; origin at the sphere centre."""
    clear = clear_glass()
    ball(0, 0, 0, 10.9, clear)
    cyl(0, 0, -14.4, 1.9, 4.2, clear, bevel=0.2)
    for z in (-13.6, -12.6, -11.6):
        cyl(0, 0, z, 1.1, 0.18, steel(), bevel=0.02)
    for a in range(3):
        cyl(0.8 * math.cos(a * 2.1), 0.8 * math.sin(a * 2.1), -14.0, 0.09, 3.2, steel(), bevel=0, verts=12)
    cyl(0, 0, -16.6, 2.5, 2.6, dark(), bevel=0.3)
    for z in (-15.9, -15.2):
        ring(0, 0, z, 2.5, 0.09, steel(), "z")
    box(0, 0, -18.0, 12, 9, 1.5, enamel(), 0.35)
    for x in (-5, 5):
        screw(x, -4.55, -17.2, r=0.24)
    for x in (-3.6, 3.6):
        cyl(x, -3.4, -16.6, 0.25, 0.8, brass(), bevel=0.04)
        knurl(x, -3.4, -16.2, 0.5, 0.6, red() if x > 0 else dark(), "z", 16)


def launcher_barrel():
    """Origin = the pivot; bore along +x, muzzle at x = 11."""
    cyl(3.6, 0, 0, 1.7, 14.8, alu(), "x", 0.15)
    for z in (-0.75, 0.75):                                              # milled grooves
        box(3.5, -1.42, z - 0.14, 6.4, 0.3, 0.28, dark(), 0.05)
    cyl(10.4, 0, 0, 2.05, 1.2, brass(), "x", 0.16)
    cyl(9.6, 0, 0, 1.86, 0.4, brass(), "x", 0.06)
    cyl(11.02, 0, 0, 1.35, 0.1, rubber(), "x", 0)
    knurl(-4.3, 0, 0, 2.05, 1.8, dark(), "x", 34)
    cyl(-5.4, 0, 0, 1.2, 0.5, steel(), "x", 0.1)
    cyl(-6.3, 0, 0, 0.42, 2.6, steel(), "x", 0.08)
    ball(-7.9, 0, 0, 0.95, red())
    for x in (-1.9, 1.6, 8.2):
        cyl(x, 0, 0, 1.84, 0.42, dark(), "x", 0.08)


def launcher_stand():
    """Origin = the pivot, 7.5 units above the table."""
    box(0, 0, -7.3, 17, 9, 0.95, enamel(), 0.35)
    for x in (-7.2, 7.2):
        cyl(x, -3.4, -7.5, 0.7, 0.4, rubber(), bevel=0.06)
        knurl(x, -3.2, -6.4, 0.62, 0.5, brass(), "z", 22)
    for y in (-2.6, 2.6):
        box(0, y, -6.5, 4.2, 0.6, 8.0, dark(), 0.25)
        box(0, y, -6.5, 6.4, 0.6, 1.4, dark(), 0.2)
    for x in (-2.4, 2.4):
        screw(x, -2.95, -5.8, r=0.24)
    knurl(0, -3.2, 0, 1.25, 0.9, brass(), "y", 28)
    screw(0, -3.72, 0, r=0.4)


def photogate():
    """Origin on the rail; the beam sits 9 units up."""
    body = mat("23282a", 0.1, 0.5, 0.1, bump=0.08, bump_scale=6)
    box(0, 0.6, 0, 3.6, 6.4, 0.7, enamel(), 0.15)
    box(0, 2.9, 0, 2.6, 1.2, 13, body, 0.25)
    box(0, 0, 12, 2.6, 7.0, 1.6, body, 0.3)
    box(0, -2.9, 7.6, 2.3, 1.1, 5.2, body, 0.25)
    box(0, -3.46, 11.2, 1.5, 0.06, 0.8, alu(), 0.02)
    cyl(0, -3.5, 9.4, 0.62, 0.14, steel(), "y", 0.03)
    cyl(0, -3.58, 9.4, 0.38, 0.12, mat("ff5a36", 0, 0.3, emit=2.0), "y", 0.03)
    screw(0, -3.5, 8.2, r=0.16)


def pulley():
    lathe([(0.5, -0.7), (2.5, -0.7), (2.6, -0.55), (2.1, 0), (2.6, 0.55), (2.5, 0.7), (0.5, 0.7)], alu(), axis="y")
    for k in range(5):
        a = k / 5 * math.tau + R90
        cyl(1.35 * math.cos(a), -0.7, 1.35 * math.sin(a), 0.38, 0.06, rubber(), "y", 0, verts=32)
    cyl(0, -0.75, 0, 0.55, 0.5, brass(), "y", 0.1)
    screw(0, -1.02, 0, r=0.26)


def crank_wheel():
    """Hand wheel, front view; origin at the hub. The handle is live."""
    lathe([(4.85, -0.45), (5.7, -0.55), (5.95, -0.3), (5.95, 0.3), (5.7, 0.55), (4.85, 0.45), (4.85, -0.45)], enamel(), axis="y")
    ring(0, -0.5, 0, 5.35, 0.12, steel(), "y")
    for k in range(5):
        a = k / 5 * math.tau + R90
        ob = cyl(2.9 * math.cos(a), 0, 2.9 * math.sin(a), 0.42, 4.6, enamel(), "x", 0.05)
        ob.rotation_euler = (0, R90 - a, 0)
    cyl(0, -0.3, 0, 1.45, 1.4, enamel(), "y", 0.2)
    knurl(0, -1.1, 0, 0.85, 0.5, brass(), "y", 24)
    screw(0, -1.42, 0, r=0.34)


def wave_driver():
    """Vibration generator; origin = the top of its driving rod."""
    box(0, 0, -13.2, 13, 9, 9.2, enamel(), 0.6)
    for x in (-5, 5):
        cyl(x, -3, -13.4, 0.8, 0.5, rubber(), bevel=0.08)
    lathe([(3.4, 0), (3.5, 0.15), (3.4, 0.5), (2.7, 0.55), (2.2, 0.3), (1.2, 0.45), (0.9, 0.8), (0.02, 0.8)], dark(), z=-4.05)
    ring(0, 0, -3.6, 3.05, 0.14, steel(), "z")
    cyl(0, 0, -3.4, 0.4, 3.4, steel(), bevel=0.05)
    cyl(0, 0, -0.9, 0.62, 0.5, brass(), bevel=0.06, verts=6)
    box(0, -4.52, -12.0, 11.4, 0.12, 6.6, dark(), 0.15)
    for x in (-5.2, 5.2):
        for z in (-11.6, -5.9):
            screw(x, -4.64, z, r=0.17)
    knurl(-2.9, -5.0, -8.6, 1.5, 0.9, dark(), "y", 30)
    box(-2.9, -5.5, -8.4, 0.16, 0.08, 1.1, cream(), 0.02)
    for x in (1.4, 4.0):
        cyl(x, -4.7, -8.6, 0.8, 0.3, brass(), "y", 0.05)
        cyl(x, -5.0, -8.6, 0.55, 0.7, red() if x > 3 else rubber(), "y", 0.1)


def end_post():
    """Clamp post for a rope end; origin = the clamp jaw."""
    cyl(2.2, 0, -13.4, 0.5, 21, steel(), bevel=0.16)
    box(1.2, 0, -0.9, 3.6, 2.4, 1.8, dark(), 0.25)
    knurl(2.2, -1.5, 0, 0.72, 0.6, steel(), "y", 20)
    screw(0.2, -1.28, 0, r=0.2)
    box(2.2, 0, -14.2, 10, 8, 1.0, enamel(), 0.35)
    cyl(2.2, 0, -13.3, 0.95, 0.7, steel(), bevel=0.08, verts=6)
    for x in (-1.8, 6.2):
        cyl(x, -3.0, -14.4, 0.7, 0.4, rubber(), bevel=0.06)


def wall_block():
    """Fixed end for a horizontal spring; origin = the hook on its right face."""
    box(-2.4, 0, -6, 2.6, 8, 13, enamel(), 0.3)
    for z in (-4.8, 5.8):
        screw(-2.4, -4.05, z, r=0.34)
    cyl(-0.95, 0, 0, 1.2, 0.25, steel(), "x", 0.05)
    ring(-0.6, 0, 0, 0.6, 0.18, steel(), "y")


def oscillator_mass():
    """Block on a guide rod; origin = its centre."""
    box(0, 0, -3.4, 8.4, 6.6, 6.8, orange(), 0.3)
    for x in (-4.3, 4.3):
        box(x, 0, -3.3, 0.4, 6.4, 6.6, dark(), 0.12)
        cyl(x * 1.09, 0, 0, 1.1, 0.4, steel(), "x", 0.08)
    box(0, -3.34, -1.45, 6.0, 0.1, 2.9, steel(), 0.08)
    box(0, -3.4, -1.3, 5.6, 0.1, 2.6, cream(), 0.04)
    for x in (-3.5, 3.5):
        for z in (-2.7, 2.7):
            screw(x, -3.34, z, r=0.2)


def charge(positive):
    """Charged sphere on an insulating glass stem."""
    cyl(0, 0, -5.2, 0.4, 3.6, mat("e7f2f3", 0, 0.05, glass=0.7), bevel=0.05)
    lathe([(0.02, 0.75), (0.9, 0.75), (1.1, 0.5), (2.1, 0.3), (2.3, 0.15), (2.3, 0)], dark(), z=-6.0)
    cyl(0, 0, -2.6, 0.6, 0.5, brass(), bevel=0.05)
    ball(0, 0, 0, 2.3, mat("b32d1c", 0.35, 0.36) if positive else mat("22559c", 0.35, 0.36))


def battery():
    """Two-cell holder seen from above, 12 x 6 units; origin at its centre. + at +x."""
    box(0, 0, -1.2, 12, 6.4, 1.2, dark(), 0.35)
    for x in (-5.6, 5.6):
        box(x, 0, -0.2, 0.7, 6.2, 1.7, dark(), 0.15)
    for y in (-1.45, 1.45):
        cyl(-1.0, y, 0.55, 1.25, 6.4, mat("26302f", 0.2, 0.42, 0.3), "x", 0.06)
        cyl(3.2, y, 0.55, 1.25, 2.9, mat("c07a3c", 1, 0.32), "x", 0.1)
        cyl(1.76, y, 0.55, 1.265, 0.12, cream(), "x", 0)
        cyl(4.8, y, 0.55, 0.45, 0.5, steel(), "x", 0.08)
        helix(0.9, 0.75, 3, 0.09, steel(), x=-5.2, y=y, z=0.55)


def bulb(lit):
    """Lamp in a round holder seen from above at 35 degrees; origin at its centre."""
    cyl(0, 0, -1.6, 3.6, 1.1, dark(), bevel=0.25)
    cyl(0, 0, -0.6, 2.6, 0.3, mat("d9d6cb", 0, 0.35, 0.3), bevel=0.08)
    for x in (-3.05, 3.05):
        screw(x, 0, -0.52, "z", 0.3)
    cyl(0, 0, -0.5, 1.45, 1.6, brass(), bevel=0.12)
    for k in range(4):
        ring(0, 0, -0.15 + k * 0.36, 1.46, 0.1, brass(), "z")
    ball(0, 0, 3.0, 2.2, clear_glass("ffcf70", 0.16) if lit else clear_glass())
    if lit:                                                              # the filament lights its own holder
        light = bpy.data.lights.new("filament", "POINT")
        light.energy, light.color, light.shadow_soft_size = 420, (1, 0.72, 0.34), 0.4
        ob = bpy.data.objects.new("filament", light)
        bpy.context.scene.collection.objects.link(ob)
        ob.location = (0, 0, 3.2)
    wire([(-0.7, 0, 1.4), (-0.7, 0, 3.0), (-0.35, 0, 3.4), (0, 0, 3.0), (0.35, 0, 3.4), (0.7, 0, 3.0), (0.7, 0, 1.4)], 0.17 if lit else 0.09, mat("ffe0a0", 0, 0.5, emit=18) if lit else copper())


def resistor():
    box(0, 0, -1.6, 12, 5, 1.0, dark(), 0.3)
    body = [(0.02, -3.9), (1.0, -3.85), (1.4, -3.5), (1.45, -3.0), (1.3, -2.5), (1.22, -2.2), (1.22, 2.2), (1.3, 2.5), (1.45, 3.0), (1.4, 3.5), (1.0, 3.85), (0.02, 3.9)]
    lathe(body, mat("d8c199", 0, 0.55, 0.15), z=0.2, axis="x")
    for x, c, r in ((-3.0, "7a3b16", 1.47), (-1.2, "1c1c1c", 1.24), (0.2, "1c1c1c", 1.24), (3.0, "c9a23a", 1.47)):
        cyl(x, 0, 0.2, r, 0.6, mat(c, 0, 0.5), "x", 0.02)
    for x in (-4.6, 4.6):
        cyl(x, 0, 0.2, 0.17, 1.6, steel(), "x", 0.02)
        cyl(x * 1.09, 0, -0.65, 0.62, 0.9, brass(), bevel=0.06, verts=6)
        screw(x * 1.09, 0, 0.2, "z", 0.36)


def knife_switch(closed):
    box(0, 0, -1.6, 12, 5, 1.0, dark(), 0.3)
    for x in (-5.0, 5.0):
        for y in (-1.8, 1.8):
            screw(x, y, -0.62, "z", 0.22)
    for x in (-3.6, 3.6):
        box(x, 0, -0.6, 1.7, 2.4, 0.3, brass(), 0.06)
        for y in (-0.62, 0.62):
            box(x, y, -0.4, 1.1, 0.24, 1.6, brass(), 0.06)
    cyl(-3.6, 0, 0.7, 0.26, 1.9, steel(), "y", 0.04)
    a = 0 if closed else math.radians(-32)
    cx, cz = -3.6 + 4.2 * math.cos(a), 0.7 - 4.2 * math.sin(a)
    box(cx, 0, cz - 0.15, 8.4, 0.7, 0.3, copper(), 0.05, rot=(0, a, 0))
    ex, ez = -3.6 + 8.9 * math.cos(a), 0.7 - 8.9 * math.sin(a)
    k = cyl(ex, 0, ez, 0.72, 2.4, mat("b32d1c", 0, 0.42, 0.2), "x", 0.3)
    k.rotation_euler[1] = R90 + a


def panel_meter():
    """Round panel instrument seen from the front for the circuit board; origin at its centre."""
    dial(4.2)


def screw(x, y, z, axis="y", r=0.26):
    """Socket-head cap screw; the head faces -y (front) or +z (top)."""
    if axis == "y":
        cyl(x, y, z, r, 0.16, steel(), "y", 0.04, verts=32)
        cyl(x, y - 0.07, z, r * 0.52, 0.06, rubber(), "y", 0, verts=6)
    elif axis == "x":
        cyl(x, y, z, r, 0.16, steel(), "x", 0.04, verts=32)
    else:
        cyl(x, y, z, r, 0.16, steel(), "z", 0.04, verts=32)
        cyl(x, y, z + 0.13, r * 0.52, 0.06, rubber(), "z", 0, verts=6)


def knurl(x, y, z, r, depth, m, axis="y", teeth=30):
    """Thumb-knob with a grooved rim, for anything a hand turns."""
    cyl(x, y, z, r * 0.93, depth, m, axis, 0.06)
    for k in range(teeth):
        a = k / teeth * math.tau
        u, v = r * 0.93 * math.cos(a), r * 0.93 * math.sin(a)
        p = {"y": (x + u, y, z + v), "x": (x, y + u, z + v), "z": (x + u, y + v, z + depth * 0.08)}[axis]
        cyl(*p, r * 0.075, depth * 0.84, m, axis, 0, verts=8)


def wheel(x=0.0, y=0.0, z=1.25):
    """Rubber-tyred alloy wheel, radius 1.25 units; seen from the front."""
    cyl(x, y, z, 1.25, 0.62, rubber(), "y", 0.16)
    lathe([(0.98, 0.33), (0.98, 0.4), (0.86, 0.42), (0.8, 0.3)], alu(), x, y, z, "y")
    cyl(x, y - 0.26, z, 0.84, 0.14, mat("6f787b", 1, 0.42), "y", 0.02)
    for k in range(5):
        a = k / 5 * math.tau + R90
        cyl(x + 0.52 * math.cos(a), y - 0.31, z + 0.52 * math.sin(a), 0.19, 0.1, rubber(), "y", 0, verts=28)
    cyl(x, y - 0.38, z, 0.25, 0.16, steel(), "y", 0.05, verts=6)


def surface(m, depth):
    """Worktop running out of the picture towards the viewer; origin on its rear edge."""
    box(0, -depth / 2, -1.5, 104, depth, 1.5, m, 0.1)


def puck(body):
    """Air puck seen from straight above: spring-steel bumper ring of radius 5, exactly the collision radius. Origin at its centre."""
    lathe([(4.5, 0.2), (5.0, 0.35), (5.0, 1.3), (4.5, 1.45), (4.5, 0.2)], steel())
    cyl(0, 0, 0.3, 4.45, 1.3, body, bevel=0.2)
    lathe([(3.55, 1.61), (3.45, 1.52), (3.25, 1.52), (3.15, 1.61)], dark())
    for k in range(6):
        a = k / 6 * math.tau + R90
        screw(3.95 * math.cos(a), 3.95 * math.sin(a), 1.6, "z", 0.2)


def bench_beech():
    """Beech bench with its front apron; origin on the front top edge."""
    box(0, 9.5, -2.0, 104, 19, 2.0, beech(), 0.25)
    box(0, 10, -6.4, 104, 18.4, 4.4, mat("8f6a40", 0, 0.55, 0.1, grain="6f4d2a", bump_scale=1.1, stretch=(0.1, 1.2, 2.6)), 0.05)


def wall(night):
    """Plaster wall of the laboratory with window light (day) or a lamp pool (night). Kept low in contrast: labels sit on it."""
    for ob in [o for o in bpy.context.scene.objects if o.type == "LIGHT"]:
        bpy.data.objects.remove(ob)
    next(n for n in bpy.context.scene.world.node_tree.nodes if n.type == "BACKGROUND").inputs["Strength"].default_value = 0.3 if night else 1.5
    box(0, 0.5, -27, 96, 1, 54, mat("343b39" if night else "dfe4e1", 0, 0.85, bump=0.1, bump_scale=0.7), 0)

    def lamp(loc, target, energy, size):
        light = bpy.data.lights.new("l", "AREA")
        light.energy, light.size = energy, size
        ob = bpy.data.objects.new("l", light)
        bpy.context.scene.collection.objects.link(ob)
        ob.location = loc
        ob.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    if night:
        lamp((-14, -34, 44), (-6, 0, 2), 17000, 18)
        return
    lamp((-20, -60, 50), (0, 0, 0), 16000, 40)
    lamp((-74, -88, 62), (-14, 0, 4), 52000, 9)
    m, c, f = mat("222222", 0, 1), Vector((-44, -44, 33)), 9
    frame = []
    for u in (-3 * f, -f, f, 3 * f):                                     # window frame between the sun and the wall
        frame.append(box(c.x + u * 0.55, c.y, c.z - 24, 1.6 if abs(u) == f else f * 1.4, 0.4, 48, m, 0))
    for v in (-19, 0, 19):
        frame.append(box(c.x, c.y, c.z + v - (0.5 if v == 0 else 5), 70, 0.4, 1.0 if v == 0 else 10, m, 0))
    for ob in frame:
        ob.visible_camera = False


def breadboard():
    """Black anodised optical table with its grid of tapped holes; origin on the rear edge."""
    surface(mat("23292a", 0.6, 0.5, bump=0.05, bump_scale=8), 40)
    for i in range(33):
        for j in range(12):
            x, y = -48 + i * 3, -1.6 - j * 3
            cyl(x, y, -0.03, 0.34, 0.05, rubber(), bevel=0, verts=20)
            ring(x, y, 0.01, 0.38, 0.05, mat("7d8789", 1, 0.35), "z")


def source_charge(positive):
    """Charged sphere of the field table seen from straight above, seated in an insulating cup; radius 2.3. Origin at its centre."""
    lathe([(2.0, -1.9), (2.9, -1.9), (3.0, -1.7), (2.9, -1.3), (2.2, -1.1)], dark())
    ring(0, 0, -1.25, 2.55, 0.12, brass(), "z")
    ball(0, 0, 0, 2.3, mat("b32d1c", 0.35, 0.36) if positive else mat("22559c", 0.35, 0.36))


def test_charge():
    """Small test charge in a clear insulating ring, seen from above; radius 1. The sign is drawn live."""
    lathe([(1.45, 0), (1.75, 0), (1.75, 0.35), (1.45, 0.35), (1.45, 0)], brass())
    ball(0, 0, 0, 1.0, mat("d9dddb", 0.2, 0.34, 0.3))


def bezel(w, h, t, m):
    """Flat rectangular frame seen from above, outer size w x h, bar width t, with a screw in every corner."""
    for y in (-(h - t) / 2, (h - t) / 2):
        box(0, y, 0, w, t, 0.8, m, 0.14)
    for x in (-(w - t) / 2, (w - t) / 2):
        box(x, 0, 0.01, t, h - 2 * t + 0.2, 0.78, m, 0.14)
    for x in (-(w - t) / 2, (w - t) / 2):
        for y in (-(h - t) / 2, (h - t) / 2):
            screw(x, y, 0.84, "z", 0.42)


def field_chamber():
    """Vacuum chamber between two field coils, seen along the field. Clear window of radius 17; the copper winding makes B."""
    lathe([(17.0, 0), (17.0, 1.5), (17.2, 1.7), (18.9, 1.7), (19.0, 1.5), (19.0, 0)], enamel())
    lathe([(17.02, 1.66), (17.5, 1.78), (17.55, 1.6)], steel())
    for k in range(12):
        a = (k + 0.5) / 12 * math.tau
        screw(18.2 * math.cos(a), 18.2 * math.sin(a), 1.76, "z", 0.34)
    for k in range(6):
        ring(0, 0, 0.75, 19.3 + k * 0.34, 0.18, mat("b8602f", 1, 0.3), "z")
    lathe([(21.1, 0), (21.1, 1.3), (21.25, 1.45), (21.65, 1.45), (21.75, 1.3), (21.75, 0)], dark())


def coil_edge():
    """The same field coil seen edge-on (axis vertical), radius 10.5; origin at its centre."""
    for k in range(7):
        ring(0, 0, -0.84 + k * 0.28, 10.3, 0.17, mat("b8602f", 1, 0.3), "z")
    cyl(0, 0, -0.9, 10.2, 1.8, dark(), bevel=0)
    for z in (-1.3, 1.0):
        cyl(0, 0, z, 10.9, 0.3, dark(), bevel=0.08)


def pivot_stand(height):
    """Stand with a bearing that carries the spinning magnet; origin at the bearing, foot height units below."""
    box(0, 0, -height, 6.4, 7, 1.0, enamel(), 0.25)
    for x in (-2.5, 2.5):
        screw(x, -3.52, -height + 0.5, r=0.24)
    cyl(0, 0, -height + 1.0, 1.1, 0.5, dark(), bevel=0.1)
    cyl(0, 0, -height + 1.0, 0.42, height - 1.4, steel(), bevel=0.05)
    cyl(0, 0, 0, 1.1, 1.6, enamel(), "y", 0.15)


def module_plate():
    """Plug-in circuit module seen from above, 12.6 x 8.4 units, sockets at x = -5 and 5; origin at its centre."""
    box(0, 0, -1.0, 12.6, 8.4, 1.0, mat("d2d6cd", 0, 0.6, bump=0.03, bump_scale=9), 0.4)
    for x in (-5, 5):
        cyl(x, 0, -0.05, 1.0, 0.25, dark(), bevel=0.08)
        lathe([(0.45, 0.2), (0.8, 0.2), (0.8, 0.42), (0.45, 0.42), (0.45, 0.2)], brass(), x=x)
        for y in (-3.3, 3.3):
            screw(x * 1.05, y, 0.06, "z", 0.28)


def circuit_panel(night):
    """Perforated panel that holds the modules, seen from above: 100 x 56 units, hole pitch 2; origin at its centre."""
    box(0, 0, -1, 104, 60, 1, mat("2a3130" if night else "c3cbc7", 0, 1.0, bump=0.04, bump_scale=8), 0)
    hole, cutter = mat("151a19" if night else "9aa5a0", 0, 0.8), None
    for i in range(49):
        for j in range(27):
            x, y = -48 + i * 2, -26 + j * 2
            if cutter is None:
                cutter = cyl(x, y, 0.0, 0.2, 0.03, hole, bevel=0, verts=16)
            else:
                ob = cutter.copy()                                       # shares the mesh: 1300 holes stay cheap
                ob.location = (x, y, 0.015)
                bpy.context.scene.collection.objects.link(ob)


def heater(on):
    """Flat electric heater that lies between the cylinder cradles; origin under its centre."""
    box(0, 0, 0, 24, 9, 0.8, dark(), 0.2)
    box(0, 0, 0.8, 23, 8, 0.25, mat("d8d3c6", 0, 0.6), 0.08)
    glow = mat("ff5a1e", 0, 0.5, emit=2.2) if on else mat("6f655d", 0.8, 0.45)
    for k in range(3):
        helix(20, 0.42, 26, 0.13, glow, x=-10, y=-2.4 + k * 2.2, z=1.45)
    for x in (-11, 11):
        cyl(x, -4.6, 0.4, 0.3, 0.3, brass(), "y", 0.05)


def ice_tray():
    """Steel tray of ice cubes, same footprint as the heater; origin under its centre."""
    box(0, 0, 0, 24, 9, 0.25, steel(), 0.08)
    for y in (-4.4, 4.4):
        box(0, y, 0.1, 24, 0.22, 0.9, steel(), 0.06)
    for x in (-11.9, 11.9):
        box(x, 0, 0.1, 0.22, 8.8, 0.9, steel(), 0.06)
    ice = mat("cfe9f6", 0, 0.16, 0.4, glass=0.35, bump=0.2, bump_scale=1.4)
    for i in range(10):
        for j in range(3):
            a = math.radians((i * 37 + j * 53) % 50 - 25)
            box(-10.3 + i * 2.28, -2.8 + j * 2.7, 0.3, 1.9, 1.9, 1.5 + 0.25 * ((i + j) % 3), ice, 0.3, rot=(math.radians((i * 13) % 9 - 4), 0, a))


def rod_lock():
    """Collar on the piston rod with a red clamping screw above it; origin on the rod axis."""
    lathe([(0.8, -0.9), (1.9, -0.9), (2.0, -0.75), (2.0, 0.75), (1.9, 0.9), (0.8, 0.9), (0.8, -0.9)], enamel(), axis="x")
    cyl(0, 0, 1.8, 0.34, 2.0, steel(), bevel=0.05)
    knurl(0, 0, 3.6, 1.15, 0.8, red(), "z", 22)


def module_plate_3():
    """Module plate with a third socket at y = -5 for the rheostat and the changeover switch."""
    box(0, -1.05, -1.0, 12.6, 10.5, 1.0, mat("d2d6cd", 0, 0.6, bump=0.03, bump_scale=9), 0.4)
    for x, y in ((-5, 0), (5, 0), (0, -5)):
        cyl(x, y, -0.05, 1.0, 0.25, dark(), bevel=0.08)
        lathe([(0.45, 0.2), (0.8, 0.2), (0.8, 0.42), (0.45, 0.42), (0.45, 0.2)], brass(), x=x, y=y)
    for x in (-5.25, 5.25):
        for y in (-5.3, 3.3):
            screw(x, y, 0.06, "z", 0.28)


def rheostat():
    """Slide rheostat, 12 units long: ceramic tube wound with wire under a steel guide rod. The slider is a sprite of its own."""
    for x in (-5.2, 5.2):
        box(x, 0, -1.6, 0.9, 5.2, 3.6, dark(), 0.18)
        screw(x, -1.7, 2.02, "z", 0.3)
    cyl(0, -0.3, 0.2, 1.35, 9.6, mat("d9d5c8", 0, 0.6), "x", 0.05)
    helix(8.4, 1.44, 44, 0.085, copper(), x=-4.2, y=-0.3, z=0.2)
    cyl(0, 1.5, 1.5, 0.24, 10.2, steel(), "x", 0.03)


def rheostat_slider():
    box(0, 0.7, 1.1, 1.7, 3.6, 0.95, dark(), 0.2)
    box(0, -1.15, 1.2, 0.8, 0.7, 0.7, brass(), 0.08)
    cyl(0, 1.2, 2.5, 0.62, 1.2, red(), bevel=0.16)


def changeover(second):
    """Two-way knife switch seen from above: common pivot at the left, way 1 at the right, way 2 below."""
    box(0, -0.2, -1.4, 9.4, 6.2, 0.9, dark(), 0.3)
    ends = ((3.0, 1.0), (1.4, -2.2))
    for x, y in ((-3.0, 1.0),) + ends:
        cyl(x, y, -0.3, 0.75, 0.5, brass(), bevel=0.08)
        screw(x, y, 0.02, "z", 0.4)
    x, y = ends[second]
    a = math.atan2(y - 1.0, x + 3.0)
    n = math.hypot(x + 3.0, y - 1.0)
    box(-3.0 + n / 2 * math.cos(a), 1.0 + n / 2 * math.sin(a), 0.32, n + 0.9, 0.75, 0.28, copper(), 0.06, rot=(0, 0, a))
    cyl(-3.0 + n * 0.82 * math.cos(a), 1.0 + n * 0.82 * math.sin(a), 1.1, 0.62, 1.4, red(), bevel=0.2)
    cyl(-3.0, 1.0, 0.7, 0.42, 0.3, steel(), bevel=0.05)


def push_button(down):
    box(0, 0, -1.6, 8.4, 6.0, 1.1, dark(), 0.35)
    cyl(0, 0, -0.35, 2.3, 0.5, steel(), bevel=0.12)
    cyl(0, 0, 0.05 if down else 0.55, 1.75, 0.8 if down else 1.8, red(), bevel=0.3)


def dc_supply():
    """Small bench supply seen from the front: blank display above, knob below. Origin at its centre."""
    box(0, 0, -3.4, 10.6, 5.0, 6.8, enamel(), 0.35)
    box(0, -2.55, -3.1, 9.8, 0.3, 6.2, dark(), 0.12)
    box(0, -2.75, 0.0, 7.6, 0.2, 2.5, mat("0d1413", 0, 0.25, 0.4), 0.08)
    knurl(0, -3.0, -1.5, 1.05, 0.9, steel(), "y", 26)
    for x, m in ((-3.2, red()), (3.2, rubber())):
        cyl(x, -3.0, -1.5, 0.62, 0.8, m, "y", 0.1)


def multimeter():
    """Hand multimeter seen from the front: blank display above, blank selector disc below. Origin at its centre."""
    box(0, 0, -4.1, 6.4, 2.6, 8.2, mat("c9931f", 0, 0.45, 0.25), 0.6)
    box(0, -1.0, -3.7, 5.6, 0.9, 7.4, dark(), 0.35)
    box(0, -1.5, 0.9, 4.7, 0.2, 2.0, mat("b9c7b4", 0, 0.35, 0.3), 0.08)
    cyl(0, -1.6, -1.5, 1.7, 0.4, mat("39413f", 0.2, 0.45), "y", 0.08)


JOBS = {
    "module-plate-3": (module_plate_3, {"pitch": 90}),
    "rheostat": (rheostat, {"pitch": 58}),
    "rheostat-slider": (rheostat_slider, {"pitch": 58}),
    "changeover-1": (lambda: changeover(0), {"pitch": 72}),
    "changeover-2": (lambda: changeover(1), {"pitch": 72}),
    "button-up": (lambda: push_button(False), {"pitch": 48}),
    "button-down": (lambda: push_button(True), {"pitch": 48}),
    "dc-supply": (dc_supply, {"pitch": 10}),
    "multimeter": (multimeter, {"pitch": 6}),
    "source-positive": (lambda: source_charge(True), {"pitch": 90}),
    "source-negative": (lambda: source_charge(False), {"pitch": 90}),
    "test-charge": (test_charge, {"pitch": 90}),
    "field-frame": (lambda: bezel(88, 56, 1.8, mat("66716f", 0, 0.85)), {"pitch": 90, "scale": 2, "pad": 0}),
    "field-chamber": (field_chamber, {"pitch": 90, "scale": 2}),
    "coil-edge": (coil_edge, {"pitch": 5}),
    "pivot-stand": (lambda: pivot_stand(15.8), {}),
    "module-plate": (module_plate, {"pitch": 90}),
    "circuit-panel-day": (lambda: circuit_panel(False), {"pitch": 90, "scale": 1.5, "frame": (-50, 50, -28, 28)}),
    "circuit-panel-night": (lambda: circuit_panel(True), {"pitch": 90, "scale": 1.5, "frame": (-50, 50, -28, 28)}),
    "heater-off": (lambda: heater(False), {"pitch": 12}),
    "heater-on": (lambda: heater(True), {"pitch": 12}),
    "ice-tray": (ice_tray, {"pitch": 12}),
    "rod-lock": (rod_lock, {"pitch": 6}),
    "cart-teal": (lambda: cart(teal()), {}),
    "cart-orange": (lambda: cart(orange()), {}),
    "cart-grey": (lambda: cart(enamel()), {}),
    "cart-wheel": (lambda: wheel(z=0), {"pitch": 0}),
    "wall-day": (lambda: wall(False), {"pitch": 0, "scale": 1.5, "frame": (-48, 48, -27, 27)}),
    "wall-night": (lambda: wall(True), {"pitch": 0, "scale": 1.5, "frame": (-48, 48, -27, 27)}),
    "bench-grey": (lambda: surface(mat("cdd4d1", 0, 0.62, grain="c4ccc9", bump=0.02, bump_scale=9), 60), {"pitch": 18, "scale": 2, "frame": (-48, 48, -16, 0.4)}),
    "bench-beech": (bench_beech, {"scale": 2, "frame": (-48, 48, -6, 3.2)}),
    "breadboard": (breadboard, {"pitch": 24, "scale": 2, "frame": (-48, 48, -14, 0.4)}),
    "puck-teal": (lambda: puck(teal()), {"pitch": 90}),
    "puck-orange": (lambda: puck(orange()), {"pitch": 90}),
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
    "gas-cylinder": (gas_cylinder, {"pitch": 6, "scale": 2}),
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
    m = Matrix.Rotation(math.radians(deg), 4, "Z")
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
