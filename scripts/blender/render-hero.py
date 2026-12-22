"""Home page still life: the instruments students use in PhysicsLab, on one bench.

    blender -b --factory-startup -P scripts/blender/render-hero.py -- light|dark [preview]
"""
import importlib.util
import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

spec = importlib.util.spec_from_file_location("kit", Path(__file__).with_name("render-kit.py"))
kit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(kit)
args = sys.argv[sys.argv.index("--") + 1:]
dark, preview = args[0] == "dark", "preview" in args

kit.studio(48 if preview else 320)
s = bpy.context.scene


def put(build, x, y, z=0, turn=0, tilt=0):
    before = set(s.objects)
    build()
    bpy.context.view_layer.update()
    m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, "Z") @ Matrix.Rotation(math.radians(tilt), 4, "Y")
    for ob in set(s.objects) - before:
        ob.matrix_world = m @ ob.matrix_world


# Seamless studio sweep: bench and wall are one surface.
tone = kit.mat("323a38" if dark else "e9ecea", 0, 0.7, 0, bump=0.06, bump_scale=0.6)
profile = [(-90, 0), (46, 0)] + [(46 + 24 * math.sin(a), 24 - 24 * math.cos(a)) for a in [k / 16 * kit.R90 for k in range(1, 17)]] + [(70, 160)]
mesh = bpy.data.meshes.new("sweep")
verts = [(x, y, z) for y, z in profile for x in (-260, 260)]
mesh.from_pydata(verts, [], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(profile) - 1)])
sweep = bpy.data.objects.new("sweep", mesh)
s.collection.objects.link(sweep)
kit.finish(sweep, tone)

put(lambda: kit.stand(46), 30, 20, turn=12)
put(kit.stand_arm, 43, 22.5, 40, turn=12)
# The spring and its brass mass are live on the page (src/pages/home-hero.js); this is the hook they hang from.
put(kit.induction_coil, 74, 14, 11.0, turn=-38)
put(kit.magnet, 56, -7, 1.8, turn=24)
put(kit.lens_holder, 15, 5, turn=48)
put(lambda: kit.cart(kit.teal()), 34, -9, turn=-22)
put(lambda: kit.weight(2.3, 1.3), 34, -9, 5.0)
put(lambda: kit.ball(0, 0, 1.5, 1.5, kit.steel()), 17, -13)
put(lambda: kit.ball(0, 0, 1.1, 1.1, kit.steel()), 22.5, -17)
put(lambda: kit.weight(3.1, 1.9), 71, -9)
put(lambda: kit.weight(2.3, 1.3), 71, -9, 2.2)

s.view_settings.exposure = 0.0 if dark else 0.1
# The kit lights sit close to one instrument; a whole table needs them broad and far.
for ob in s.objects:
    if ob.type == "LIGHT" and ob.data.energy == 15000:
        ob.location, ob.data.size, ob.data.energy = (-60, -40, 90), 34, 52000
        ob.rotation_euler = (Vector((38, 4, 8)) - ob.location).to_track_quat("-Z", "Y").to_euler()
    elif ob.type == "LIGHT" and ob.data.energy == 5200:
        ob.location, ob.data.size, ob.data.energy = (62, 40, 74), 24, 30000
        ob.rotation_euler = (Vector((44, 2, 4)) - ob.location).to_track_quat("-Z", "Y").to_euler()
if dark:
    next(n for n in s.world.node_tree.nodes if n.type == "BACKGROUND").inputs["Strength"].default_value = 0.3
    for ob in s.objects:
        if ob.type == "LIGHT":
            ob.data.energy *= 1.0 if ob.location.y > -60 else 0.05
else:
    for ob in s.objects:
        if ob.type == "LIGHT" and ob.location.y < -60:
            ob.data.energy *= 0.3

cam = bpy.data.cameras.new("cam")
cam.lens, cam.clip_end = 41, 800
ob = bpy.data.objects.new("cam", cam)
s.collection.objects.link(ob)
target = Vector((21, 8, 22.5))
ob.location = (21, -146, 46)
ob.rotation_euler = (target - ob.location).to_track_quat("-Z", "Y").to_euler()
cam.dof.use_dof, cam.dof.focus_distance, cam.dof.aperture_fstop = True, 150, 0.6
s.camera = ob
s.render.film_transparent = False
s.render.resolution_x, s.render.resolution_y = 2200, 1000
s.render.resolution_percentage = 40 if preview else 100
s.render.image_settings.color_mode = "RGB"
s.render.image_settings.quality = 82
s.render.filepath = str(kit.ROOT / "public" / "kit" / f"hero-{args[0]}.webp")
from bpy_extras.object_utils import world_to_camera_view
bpy.context.view_layer.update()
hook, below = (world_to_camera_view(s, ob, Vector((43, 22.5, z))) for z in (39.7, 29.7))
print("HOOK", round(hook.x, 4), round(1 - hook.y, 4), "10 units =", round(hook.y - below.y, 4), "of the height")
bpy.ops.render.render(write_still=True)
