"""Render the PhysicsLab bench apparatus sprites (orthographic, transparent WebP).

    blender -b --factory-startup -P scripts/blender/render-apparatus.py

Units: 1 Blender unit = 10 canvas px. Each sprite is framed exactly to (w, h) with the
contact surface on its bottom edge, so canvas code can anchor it without fudge offsets.
Appearance only: no physics lives here.
"""
import math
from pathlib import Path

import bpy
from mathutils import Vector

OUT = Path(__file__).resolve().parents[2] / "public" / "apparatus"
SCALE = 3  # render pixels per canvas pixel (crisp on projectors and HiDPI)


def reset(w, h):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 64
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.render.resolution_x, scene.render.resolution_y = round(w * SCALE), round(h * SCALE)
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.quality = 90
    scene.view_settings.view_transform = "Standard"
    cam = bpy.data.cameras.new("cam")
    cam.type = "ORTHO"
    cam.ortho_scale = max(w, h) / 10
    cam_ob = bpy.data.objects.new("cam", cam)
    scene.collection.objects.link(cam_ob)
    cam_ob.location = (0, -50, h / 20)
    cam_ob.rotation_euler = (math.radians(90), 0, 0)
    scene.camera = cam_ob
    world = bpy.data.worlds.new("w")
    scene.world = world
    world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (0.55, 0.62, 0.7, 1)
    bg.inputs["Strength"].default_value = 0.55
    for name, loc, energy in (("key", (-12, -22, 20), 3200), ("rim", (16, -6, 12), 1400)):
        light = bpy.data.lights.new(name, "AREA")
        light.energy, light.size = energy, 9
        ob = bpy.data.objects.new(name, light)
        scene.collection.objects.link(ob)
        ob.location = loc
        ob.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler()


def srgb(hex_colour):
    def lin(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return tuple(lin(int(hex_colour[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1,)


def material(colour, metal=0.0, rough=0.4):
    mat = bpy.data.materials.new(colour)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = srgb(colour)
    bsdf.inputs["Metallic"].default_value = metal
    bsdf.inputs["Roughness"].default_value = rough
    return mat


def finish(ob, mat, bevel=0.0):
    ob.data.materials.append(mat)
    if bevel:
        mod = ob.modifiers.new("bevel", "BEVEL")
        mod.width, mod.segments = bevel, 4
    for poly in ob.data.polygons:
        poly.use_smooth = True
    if hasattr(ob.data, "set_sharp_from_angle"):
        ob.data.set_sharp_from_angle(angle=math.radians(35))
    return ob


def box(x, z, w, h, mat, depth=3.0, y=0.0, bevel=0.2):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z))
    ob = bpy.context.object
    ob.scale = (w, depth, h)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(ob, mat, bevel)


def disc(x, z, r, mat, depth=1.0, y=0.0, bevel=0.1):
    """Cylinder whose axis points at the camera (wheel, hub, pivot)."""
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=r, depth=depth, location=(x, y, z),
                                        rotation=(math.radians(90), 0, 0))
    return finish(bpy.context.object, mat, bevel)


def torus(x, z, major, minor, mat, y=0.0, rot=(math.radians(90), 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, location=(x, y, z), rotation=rot,
                                     major_segments=64, minor_segments=16)
    return finish(bpy.context.object, mat)


def save(name):
    OUT.mkdir(parents=True, exist_ok=True)
    bpy.context.scene.render.filepath = str(OUT / f"{name}.webp")
    bpy.ops.render.render(write_still=True)


def cart(name, colour):
    w, h = 105, 90
    reset(w, h)
    body, plate = material(colour, 0.15, 0.32), material("13323d", 0.0, 0.55)
    alu, tyre = material("c3d0d8", 0.9, 0.3), material("1b2831", 0.0, 0.7)
    box(0, 5.55, 10.3, 5.8, body, depth=3.4, bevel=0.9)
    box(0, 5.35, 8.4, 3.9, plate, depth=0.4, y=-1.75, bevel=0.45)  # mass label sits here
    box(0, 8.6, 6.4, 0.55, alu, depth=2.6, bevel=0.12)             # load deck
    box(0, 2.55, 9.2, 0.7, alu, depth=2.8, bevel=0.15)             # axle rail
    for x in (-2.85, 2.85):
        disc(x, 1.72, 1.7, tyre, depth=0.9, y=-1.9, bevel=0.3)
        disc(x, 1.72, 1.08, alu, depth=0.3, y=-2.4)
        disc(x, 1.72, 0.3, tyre, depth=0.3, y=-2.6)
    for x in (-4.45, 4.45):
        disc(x, 7.45, 0.24, alu, depth=0.3, y=-1.8)
    save(name)


def wood_block():
    w, h = 105, 66
    reset(w, h)
    mat = material("b9854d", 0.0, 0.55)
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    coord, mapping = nt.nodes.new("ShaderNodeTexCoord"), nt.nodes.new("ShaderNodeMapping")
    noise, ramp = nt.nodes.new("ShaderNodeTexNoise"), nt.nodes.new("ShaderNodeValToRGB")
    mapping.inputs["Scale"].default_value = (0.12, 1.0, 2.6)  # stretched noise reads as grain
    noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = 1.0, 5.0
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[0].color = 0.4, srgb("8c5a2e")
    ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = 0.62, srgb("d3a267")
    nt.links.new(coord.outputs["Object"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    brass = material("d9b25a", 1.0, 0.28)
    box(0, 3.2, 9.8, 6.4, mat, depth=4.0, bevel=0.35)
    box(0, 3.2, 5.6, 2.9, material("4a2f1a", 0.0, 0.6), depth=0.2, y=-2.05, bevel=0.3)  # mass label plate
    torus(4.9, 3.0, 0.42, 0.11, brass, y=-1.2)  # pull hook for the dynamometer
    save("wood-block")


def coil():
    w, h = 204, 240
    reset(w, h)
    copper, former = material("d9803f", 1.0, 0.27), material("24414e", 0.0, 0.5)
    brass, base = material("d9b25a", 1.0, 0.3), material("39515e", 0.2, 0.5)
    zc, radius, length, turns = 13.2, 8.6, 12.0, 14
    curve = bpy.data.curves.new("winding", "CURVE")
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution, curve.use_fill_caps = "3D", 0.3, 6, True
    spline = curve.splines.new("POLY")
    steps = turns * 48
    spline.points.add(steps)
    # Helix axis is turned 28 degrees from the view direction so the turns read as a solenoid.
    yaw = math.radians(62)
    ca, sa = math.cos(yaw), math.sin(yaw)
    for i in range(steps + 1):
        a = i / 48 * math.tau
        along = -length / 2 + length * i / steps
        ry, rz = radius * math.cos(a), radius * math.sin(a)
        spline.points[i].co = (along * sa + ry * ca, -along * ca + ry * sa, zc + rz, 1)
    wire = bpy.data.objects.new("winding", curve)
    bpy.context.scene.collection.objects.link(wire)
    wire.data.materials.append(copper)
    for end in (-length / 2 - 0.55, length / 2 + 0.55):
        torus(end * sa, zc, radius, 0.5, former, y=-end * ca, rot=(0, math.radians(90), yaw - math.radians(90)))
    for x in (-4.6, 4.6):
        box(x, 2.9, 1.2, 4.0, base, depth=3, bevel=0.25)
    box(0, 0.8, 15.5, 1.6, base, depth=6, bevel=0.35)
    for x in (-6.4, 6.4):
        disc(x, 0.85, 0.45, brass, depth=0.5, y=-3.1)  # output terminals
    save("coil")


def launcher():
    reset(84, 30)  # barrel: breech at the left edge, pivot at (12, 15); a reset drops all materials
    steel, brass = material("8fa5b5", 0.9, 0.3), material("d9b25a", 1.0, 0.3)
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=1.05, depth=7.4, location=(0.3, 0, 1.5),
                                        rotation=(0, math.radians(90), 0))
    finish(bpy.context.object, steel, 0.12)
    for x, r in ((-3.25, 1.45), (3.85, 1.3)):
        bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=r, depth=0.75, location=(x, 0, 1.5),
                                            rotation=(0, math.radians(90), 0))
        finish(bpy.context.object, brass, 0.12)
    save("launcher-barrel")
    reset(64, 30)  # carriage: pivot at top centre
    steel, brass, dark = material("8fa5b5", 0.9, 0.3), material("d9b25a", 1.0, 0.3), material("1f3644", 0.4, 0.45)
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=3.6, radius2=1.5, depth=1.9, location=(0, 0, 1.55),
                                    rotation=(0, 0, math.radians(45)))
    finish(bpy.context.object, dark, 0.2)
    box(0, 0.35, 6.2, 0.7, steel, depth=4, bevel=0.15)
    disc(0, 2.3, 0.6, brass, depth=0.5, y=-2.0)
    save("launcher-base")


cart("cart-teal", "3fbfae")
cart("cart-orange", "ea8660")
wood_block()
coil()
launcher()
print("apparatus sprites ->", OUT)
