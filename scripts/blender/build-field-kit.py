"""Instruments of PhysicsLab Field as real-time meshes.
Run:  blender -b -P scripts/blender/build-field-kit.py -- public/field/field-kit.glb [preview.png]
One Blender unit is 0.1 m, z is up, and the file is exported z-up so scene axes are the physics axes.
Each top-level empty is one instrument; parts that move in the app are their own child nodes.
"""
import bpy, bmesh, math, sys
from mathutils import Matrix, Vector

args = sys.argv[sys.argv.index('--') + 1:]
OUT, PREVIEW = args[0], args[1] if len(args) > 1 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
TAU = math.tau


def material(name, color, metallic=0.0, roughness=0.5, coat=0.0, alpha=1.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    node = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    node.inputs['Base Color'].default_value = (*[((c + .055) / 1.055) ** 2.4 if c > .04045 else c / 12.92 for c in color], 1)
    node.inputs['Metallic'].default_value = metallic
    node.inputs['Roughness'].default_value = roughness
    node.inputs['Coat Weight'].default_value = coat
    node.inputs['Coat Roughness'].default_value = 0.12
    if alpha < 1:
        node.inputs['Alpha'].default_value = alpha
        mat.surface_render_method = 'BLENDED'
    return mat


M = {
    'enamel': material('enamel', (.43, .50, .485), .15, .36, .6),
    'enamel_dark': material('enamel_dark', (.13, .16, .16), .15, .46, .3),
    'phenolic': material('phenolic', (.155, .10, .08), 0, .30, .6),
    'aluminium': material('aluminium', (.80, .82, .82), 1, .34),
    'steel': material('steel', (.66, .68, .69), 1, .20),
    'brass': material('brass', (.80, .62, .32), 1, .26),
    'copper': material('copper', (.79, .40, .23), 1, .27),
    'bakelite': material('bakelite', (.075, .07, .07), 0, .26, .8),
    'rubber': material('rubber', (.06, .065, .065), 0, .85),
    'ceramic': material('ceramic', (.90, .88, .83), 0, .22, .7),
    'north': material('north', (.72, .14, .10), 0, .30, .7),
    'south': material('south', (.11, .27, .54), 0, .30, .7),
    'engraving': material('engraving', (.95, .94, .90), 0, .6),
    'dial': material('dial', (.95, .94, .90), 0, .7),
    'needle': material('needle', (.84, .22, .10), 0, .4),
    'sheet': material('sheet', (.80, .82, .82), 1, .38, alpha=.34),
    'glass': material('glass', (.9, .97, .95), 0, .04, alpha=.14),
}


def empty(name, parent=None, loc=(0, 0, 0)):
    node = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(node)
    node.parent, node.location = parent, loc
    return node


def obj(name, bm, mat, parent, loc=(0, 0, 0), rot=None, smooth=35, uv=False):
    mesh = bpy.data.meshes.new(name)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if uv:  # cube projection in world size, for the tiling hammertone grain
        layer = bm.loops.layers.uv.new()
        for face in bm.faces:
            axis = max(range(3), key=lambda i: abs(face.normal[i]))
            for loop in face.loops:
                c = loop.vert.co
                loop[layer].uv = (c[(axis + 1) % 3], c[(axis + 2) % 3])
    bm.to_mesh(mesh); bm.free()
    mesh.materials.append(M[mat])
    node = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(node)
    node.parent, node.location = parent, loc
    if rot is not None:
        node.rotation_euler = rot
    mesh.shade_smooth()
    mesh.set_sharp_from_angle(angle=math.radians(smooth))
    return node


def box(name, size, mat, parent, loc=(0, 0, 0), bevel=.02, segments=2, rot=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Diagonal((*size, 1)))
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=segments, profile=.5, affect='EDGES')
    return obj(name, bm, mat, parent, loc, rot, uv=mat.startswith('enamel'))


def slab(name, width, depth, height, corner, bevel, mat, parent, loc=(0, 0, 0)):
    """Plate with rounded corners and a soft top edge; loc is the centre of the top face."""
    bm = bmesh.new()
    ring = []
    for cx, cy, start in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)):
        for i in range(9):
            a = (start + i / 8) * math.pi / 2
            ring.append((cx * (width / 2 - corner) + corner * math.cos(a), cy * (depth / 2 - corner) + corner * math.sin(a)))
    levels = [(-height, 0), (-bevel, 0), (-bevel * .3, bevel * .3), (0, bevel)]
    rows = []
    for z, inset in levels:
        fx, fy = (width - 2 * inset) / width, (depth - 2 * inset) / depth
        rows.append([bm.verts.new((x * fx, y * fy, z)) for x, y in ring])
    n = len(ring)
    for low, high in zip(rows, rows[1:]):
        for i in range(n):
            bm.faces.new((low[i], low[(i + 1) % n], high[(i + 1) % n], high[i]))
    bm.faces.new(rows[-1]); bm.faces.new(rows[0][::-1])
    return obj(name, bm, mat, parent, loc, uv=mat.startswith('enamel'))


def lathe(name, profile, mat, parent, loc=(0, 0, 0), axis='z', steps=40, closed=False, smooth=35):
    """Revolve (radius, height) points about the z axis, then lay the axis along x, y or z."""
    bm = bmesh.new()
    rows = []
    for i in range(steps):
        c, s = math.cos(TAU * i / steps), math.sin(TAU * i / steps)
        rows.append([bm.verts.new((max(r, 1e-5) * c, max(r, 1e-5) * s, h)) for r, h in profile])
    count = len(profile)
    for i in range(steps):
        a, b = rows[i], rows[(i + 1) % steps]
        for j in range(count if closed else count - 1):
            k = (j + 1) % count
            bm.faces.new((a[j], b[j], b[k], a[k]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5)
    rot = {'z': None, 'x': (0, math.pi / 2, 0), 'y': (-math.pi / 2, 0, 0)}[axis]
    return obj(name, bm, mat, parent, loc, rot, smooth=smooth, uv=mat.startswith('enamel'))


def rod(name, r, low, high, mat, parent, loc=(0, 0, 0), axis='z', steps=24, edge=.012):
    e = min(edge, r * .45)
    return lathe(name, [(0, low), (r - e, low), (r, low + e), (r, high - e), (r - e, high), (0, high)], mat, parent, loc, axis, steps)


def tube(name, points, r, mat, parent, steps=12):
    """Bent rod through the points."""
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution, curve.use_fill_caps = '3D', r, 3, True
    spline = curve.splines.new('POLY')
    spline.points.add(len(points) - 1)
    for p, q in zip(spline.points, points):
        p.co = (*q, 1)
    temp = bpy.data.objects.new(name + '_c', curve)
    bpy.context.collection.objects.link(temp)
    mesh = bpy.data.meshes.new_from_object(temp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(temp)
    bm = bmesh.new(); bm.from_mesh(mesh)
    return obj(name, bm, mat, parent)


def text(name, body, size, mat, parent, loc, rot=(0, 0, 0), depth=.002, align='CENTER'):
    curve = bpy.data.curves.new(name, 'FONT')
    curve.body, curve.size, curve.extrude, curve.align_x, curve.align_y = body, size, depth, align, 'CENTER'
    curve.resolution_u = 3
    temp = bpy.data.objects.new(name + '_c', curve)
    bpy.context.collection.objects.link(temp)
    mesh = bpy.data.meshes.new_from_object(temp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(temp)
    bm = bmesh.new(); bm.from_mesh(mesh)
    return obj(name, bm, mat, parent, loc, rot)


def arc(r, a0, a1, n):
    return [(r * math.cos(a0 + (a1 - a0) * i / n), r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]


def screw(parent, loc, r=.035, mat='brass', axis='z'):
    return lathe('screw', [(0, .018), (r * .7, .018), (r, .008), (r, 0), (0, 0)], mat, parent, loc, axis, 16)


# ── Instrument base: the same plinth carries all three chambers. Its top face is z = 0. ──
base = empty('base')
slab('plinth', 5.3, 5.3, .46, .34, .05, 'enamel', base, (0, 0, -.03))
slab('deck', 4.72, 4.72, .05, .16, .012, 'enamel_dark', base)
slab('plinth_trim', 5.36, 5.36, .035, .36, .012, 'aluminium', base, (0, 0, -.40))
for sx in (1, -1):
    for sy in (1, -1):
        lathe('foot', [(0, -.62), (.2, -.62), (.23, -.60), (.23, -.52), (.17, -.49), (0, -.49)], 'rubber', base, (sx * 2.25, sy * 2.25, 0), steps=28)
        screw(base, (sx * 2.5, sy * 2.5, -.03), .05)
plate = box('nameplate', (1.72, .02, .2), 'brass', base, (-1.5, -2.655, -.225), .008)
text('nameplate_text', 'PHYSICSLAB FIELD', .125, 'bakelite', base, (-1.5, -2.667, -.225), (math.pi / 2, 0, 0), .003)
for i, x in enumerate((1.25, 1.6, 1.95)):   # polarity marks under the binding posts, earth on the right
    if i < 2:
        text('mark', '+\u2212'[i], .13, 'engraving', base, (x, -2.653, -.105), (math.pi / 2, 0, 0), .002)
    else:
        box('mark', (.008, .004, .04), 'engraving', base, (x, -2.653, -.088), 0)
        for k in range(3):
            box('mark', (.10 - k * .032, .004, .008), 'engraving', base, (x, -2.653, -.11 - k * .018), 0)
for i, x in enumerate((1.25, 1.6, 1.95)):   # binding posts
    lathe('terminal', [(0, .2), (.05, .2), (.075, .17), (.075, .07), (.05, .05), (.09, .03), (.09, 0), (0, 0)], ('north', 'south', 'brass')[i], base, (x, -2.64, -.225), 'y', 20).rotation_euler = (math.pi / 2, 0, 0)

# ── Rear height gauge. Marks give the height z in centimetres from the centre of the chamber, 15 cm above the deck. ──
posts = empty('posts')
for sx in (1, -1):
    at = (sx * 2.2, 2.2, 0)
    slab('post_foot', .42, .24, .07, .05, .014, 'enamel_dark', posts, (at[0], at[1], .07))
    for dx in (-.15, .15):
        screw(posts, (at[0] + dx, at[1], .07), .03, 'steel')
    box('post', (.15, .05, 3.24), 'aluminium', posts, (at[0], at[1], 1.66), .008)
    for i in range(1, 32):
        size = .10 if i % 5 == 0 else .055
        box('post_mark', (size, .004, .009 if i % 5 == 0 else .005), 'bakelite', posts, (at[0] + sx * (.075 - size / 2), at[1] - .0255, i * .1), 0)
        if i % 5 == 0:
            text('post_number', str(i - 15).replace('-', '\u2212'), .1, 'bakelite', posts, (at[0] - sx * .16, at[1] - .02, i * .1), (math.pi / 2, 0, 0), .003)
    lathe('post_boss', [(0, .06), (.05, .06), (.065, .045), (.065, -.045), (.05, -.06), (0, -.06)], 'bakelite', posts, (at[0], at[1] - .03, 3.2), 'y', 20)
rod('post_bar', .028, -2.34, 2.34, 'steel', posts, (0, 2.2, 3.2), 'x', 18)

# ── Supports: origin at the deck, the app stretches `stem` (unit height) and slides `collar`. ──
# The probe stands on steel; a charged ball needs an insulating stem, so its support is ebonite with a ceramic insulator.
for name, metal in (('support', 'steel'), ('support_charge', 'bakelite')):
    support = empty(name)
    lathe('support_foot', [(0, .075), (.05, .075), (.06, .06), (.12, .05), (.165, .032), (.17, .02), (.17, 0), (0, 0)], 'enamel_dark', support, steps=36)
    lathe('support_ring', [(.05, .072), (.05, .10), (.035, .112), (0, .112)], 'brass', support, steps=24)
    rod('stem', .0165 if metal == 'steel' else .021, 0, 1, metal, support, steps=16, edge=.0)
    if metal == 'steel':
        clamp = lathe('collar', [(0, .05), (.036, .05), (.044, .04), (.044, -.04), (.036, -.05), (0, -.05)], 'bakelite', support, steps=20)
        lathe('collar_knob', [(0, .12), (.022, .12), (.028, .11), (.028, .085), (.012, .08), (.012, .03), (0, .03)], 'brass', clamp, axis='x', steps=16)

# ── Charged balls: radius .12, on a ribbed ceramic insulator. ──
for name, mat in (('ball_positive', 'north'), ('ball_negative', 'south')):
    node = empty(name)
    lathe(name + '_shell', [(0, .12)] + [(.12 * math.sin(a), .12 * math.cos(a)) for a in [math.pi * i / 28 for i in range(1, 28)]] + [(0, -.12)], mat, node, steps=44, smooth=60)
    lathe(name + '_neck', [(.03, -.105), (.045, -.118), (.045, -.145), (.02, -.15)], 'brass', node, steps=24)
    ribs = [(.028, -.145)]
    for i in range(4):
        z = -.158 - i * .034
        ribs += [(.030, z), (.052, z - .008), (.052, z - .016), (.030, z - .024)]
    lathe(name + '_insulator', ribs + [(.03, -.30), (0, -.30)], 'ceramic', node, steps=28, smooth=50)

# ── Probe: the red bead is the sensing point and the origin; ceramic tip, brass ferrule, grip. ──
probe = empty('probe')
lathe('probe_bead', [(0, .036)] + [(.036 * math.sin(math.pi * i / 12), .036 * math.cos(math.pi * i / 12)) for i in range(1, 12)] + [(0, -.036)], 'needle', probe, steps=24, smooth=60)
lathe('probe_tip', [(.014, -.03), (.016, -.05), (.019, -.14), (0, -.14)], 'ceramic', probe, steps=20)
lathe('probe_ferrule', [(.019, -.125), (.032, -.133), (.032, -.155), (.042, -.165), (.042, -.18), (0, -.18)], 'brass', probe, steps=24)
grip = [(.047, -.175)]
for i in range(4):
    z = -.19 - i * .024
    grip += [(.052, z), (.052, z - .013), (.045, z - .016), (.045, z - .021)]
lathe('probe_grip', grip + [(.050, -.29), (.042, -.315), (.022, -.33), (0, -.33)], 'bakelite', probe, steps=24)

# ── Bar magnet 12 × 3 × 3 cm along x on a cradle. Origin at the centre of the magnet. ──
magnet = empty('magnet')
for sign, mat, letter in ((1, 'north', 'N'), (-1, 'south', 'S')):
    box('pole_' + letter, (.6, .3, .3), mat, magnet, (sign * .3, 0, 0), .014)
    text('letter_' + letter, letter, .2, 'engraving', magnet, (sign * .36, 0, .1505), (0, 0, 0), .001)
    text('letter_front_' + letter, letter, .2, 'engraving', magnet, (sign * .36, -.1505, 0), (math.pi / 2, 0, 0), .001)
for x in (-.2, .2):
    box('cradle', (.07, .40, .05), 'aluminium', magnet, (x, 0, -.176), .01)
    for y in (-.18, .18):
        box('cheek', (.07, .025, .14), 'aluminium', magnet, (x, y, -.10), .008)
box('cradle_bar', (.52, .09, .05), 'aluminium', magnet, (0, 0, -.222), .01)

# ── Straight conductor: copper rod through the deck with an insulated bridge. Origin at the deck. ──
wire = empty('wire')
lathe('wire_bush', [(.02, .09), (.05, .09), (.06, .075), (.06, .05), (.13, .035), (.14, .015), (.14, 0), (.02, 0)], 'bakelite', wire, steps=32)
lathe('wire_cap', [(0, 3.42), (.05, 3.41), (.065, 3.39), (.065, 3.27), (.05, 3.25), (0, 3.25)], 'bakelite', wire, steps=24)
rod('wire_rod', .02, 0, 3.3, 'copper', wire, steps=18, edge=0)

# ── Coil stand for the loop and the solenoid (the winding itself follows the sliders). Unit height, clamp drawn apart. ──
coil_stand = empty('coil_stand')
rod('coil_stand_arm', .03, 0, 1, 'aluminium', coil_stand, steps=16)
clamp = empty('coil_clamp')   # origin where the wire is held; terminals face away from the coil (+y)
box('coil_clamp_block', (.24, .13, .13), 'bakelite', clamp, (0, .035, 0), .018)
for x in (-.065, .065):
    lathe('coil_clamp_terminal', [(0, .12), (.024, .12), (.03, .108), (.03, .035), (.038, .028), (.038, 0), (0, 0)], 'brass', clamp, (x, .10, 0), 'y', 16)
foot = empty('coil_foot')
slab('coil_foot_plate', .5, .34, .06, .07, .014, 'enamel_dark', foot, (0, 0, .06))
lathe('coil_foot_boss', [(0, .15), (.045, .15), (.055, .14), (.055, .075), (.075, .058), (0, .058)], 'brass', foot, steps=24)

# ── Helmholtz pair, radius 1.6, spacing 1.6, axis along z of `coil_tilt`. ──
pair = empty('coil_pair')
turn = empty('coil_turntable', pair)
lathe('turntable', [(.42, .06), (1.98, .06), (2.02, .045), (2.02, 0), (.42, 0)], 'enamel', turn, (0, 0, -2.1), steps=72)
lathe('turntable_scale', [(1.80, .0625), (1.96, .0625)], 'aluminium', turn, (0, 0, -2.1), steps=72)
for k in range(12):   # azimuth of the coil axis in degrees
    a = TAU * k / 12
    text('turntable_number', str(k * 30), .095, 'bakelite', turn, (1.71 * math.cos(a), 1.71 * math.sin(a), -2.1 + .061), (0, 0, a + math.pi / 2), .002)
bm = bmesh.new()
for i in range(72):
    a, major = TAU * i / 72, i % 6 == 0
    length = .13 if major else .07
    bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((1.95 - length / 2, 0, .0645)) @ Matrix.Diagonal((length, .012 if major else .006, .002, 1)))
obj('turntable_marks', bm, 'bakelite', turn, (0, 0, -2.1))
for s in (1, -1):   # fork: the tilt axis is y
    y = s * 1.93
    slab('fork_foot', .5, .16, .07, .03, .012, 'aluminium', turn, (0, y, -1.97))
    bm = bmesh.new()
    outline = [(-.17, -2.0), (.17, -2.0), (.075, -.12)] + [(x, z) for x, z in arc(.13, -math.pi * .32, math.pi * 1.32, 14)] + [(-.075, -.12)]
    front = [bm.verts.new((x, -.03, z)) for x, z in outline]; back = [bm.verts.new((x, .03, z)) for x, z in outline]
    bm.faces.new(front); bm.faces.new(back[::-1])
    for i in range(len(outline)):
        k = (i + 1) % len(outline)
        bm.faces.new((front[i], back[i], back[k], front[k]))
    bmesh.ops.bevel(bm, geom=[e for e in bm.edges if abs(e.verts[0].co.y - e.verts[1].co.y) < 1e-6], offset=.008, segments=2, affect='EDGES')
    obj('fork_arm', bm, 'aluminium', turn, (0, y, 0))
    lathe('fork_knob', [(0, .17), (.07, .17), (.09, .15)] + [(.09 + (.007 if i % 2 else 0), .14 - i * .012) for i in range(7)] + [(.09, .05), (.05, .035), (.05, 0), (0, 0)], 'bakelite', turn, (0, y + s * .03, 0), 'y', 28).rotation_euler = (-s * math.pi / 2, 0, 0)
tilt = empty('coil_tilt', turn)
former = [(1.50, -.13), (1.625, -.13), (1.625, -.105), (1.535, -.105), (1.535, .105), (1.625, .105), (1.625, .13), (1.50, .13)]
winding = [(1.54, -.095)]
for i in range(9):
    z = -.085 + i * .02125
    winding += [(1.69 - .045 * abs(i - 4) / 4 + .0106 * math.cos(a), z + .0106 * math.sin(a)) for a in (-1.2, -.6, 0, .6, 1.2)]
winding += [(1.54, .095)]
shared = {}
for s in (1, -1):
    for name, profile, mat in (('former', former, 'phenolic'), ('winding', winding, 'copper')):
        if name in shared:
            node = bpy.data.objects.new('coil_' + name, shared[name]); bpy.context.collection.objects.link(node)
            node.parent, node.location = tilt, (0, 0, s * .8)
        else:
            node = lathe('coil_' + name, profile, mat, tilt, (0, 0, s * .8), steps=112, closed=True, smooth=50)
            shared[name] = node.data
    box('coil_block', (.2, .12, .16), 'bakelite', tilt, (1.77, 0, s * .8), .015)
    for y in (-.03, .03):
        lathe('coil_terminal', [(0, .1), (.018, .1), (.022, .09), (.022, .02), (.03, .015), (.03, 0), (0, 0)], 'brass', tilt, (1.87, y, s * .8), 'x', 14)
for a in (45, 135, 225, 315):   # spacer bars between the two formers
    x, y = 1.575 * math.cos(math.radians(a)), 1.575 * math.sin(math.radians(a))
    rod('spacer', .028, -.68, .68, 'aluminium', tilt, (x, y, 0), steps=16)
for s in (1, -1):   # trunnions carry the pair on the fork
    box('trunnion_bar', (.12, .05, 1.36), 'aluminium', tilt, (0, s * 1.775, 0), .01)
    rod('trunnion', .05, 0, .13, 'steel', tilt, (0, s * 1.79, 0), 'y', 20).rotation_euler = (-s * math.pi / 2, 0, 0)

# ── Glass bulb, radius 1.2, on a pillar. ──
bulb = empty('bulb')
lathe('bulb_glass', [(1.2 * math.sin(math.pi * i / 48), -1.2 * math.cos(math.pi * i / 48)) for i in range(0, 49)], 'glass', bulb, steps=80, smooth=60)
lathe('bulb_collar', [(.16, -1.16), (.24, -1.17), (.26, -1.20), (.26, -1.27), (.16, -1.31), (.10, -1.31), (.10, -1.17)], 'brass', bulb, steps=40, closed=True)
lathe('bulb_socket', [(.15, -1.30), (.20, -1.32), (.20, -1.50), (.16, -1.54), (.09, -1.56), (0, -1.56)], 'bakelite', bulb, steps=36)
rod('bulb_pillar', .065, -2.1, -1.54, 'aluminium', bulb, steps=24)
lathe('bulb_foot', [(.07, -1.98), (.11, -2.0), (.24, -2.06), (.26, -2.08), (.26, -2.1), (0, -2.1)], 'enamel_dark', bulb, steps=40)

# ── Electrode discs: normal along z of `plates`. The sheet is see-through so the track stays visible. ──
plates = empty('plates')
for s, name in ((1, 'plate_upper'), (-1, 'plate_lower')):
    node = empty(name, plates, (0, 0, s * .8))
    lathe(name + '_sheet', [(0, s * .002), (.85, s * .002)], 'sheet', node, steps=64)
    lathe(name + '_rim', [(.86 + .016 * math.cos(TAU * i / 8), .016 * math.sin(TAU * i / 8)) for i in range(8)], 'aluminium', node, steps=64, closed=True, smooth=60)
    rod(name + '_stem', .02, 0, .36, 'brass', node, steps=14).rotation_euler = (0 if s > 0 else math.pi, 0, 0)

# ── Particle launcher: the muzzle is the origin, it fires along +x. ──
gun = empty('launcher')
lathe('launcher_nozzle', [(.012, 0), (.022, 0), (.03, -.02), (.055, -.13), (.055, -.16), (.012, -.16)], 'brass', gun, axis='x', steps=28, closed=True)
body = [(0, -.14), (.07, -.14), (.085, -.155)]
for i in range(6):
    z = -.17 - i * .03
    body += [(.085, z), (.085, z - .016), (.07, z - .019), (.07, z - .027)]
body += [(.085, -.36), (.085, -.50), (.065, -.53), (0, -.53)]
lathe('launcher_body', body, 'phenolic', gun, axis='x', steps=36)
lathe('launcher_cap', [(0, -.525), (.04, -.525), (.04, -.58), (.028, -.60), (0, -.60)], 'bakelite', gun, axis='x', steps=24)

stem = empty('launcher_stem', gun, (-.58, 0, 0))   # unit length along -x: the app stretches it to the glass
rod('launcher_rod', .018, -1, 0, 'steel', stem, axis='x', steps=14, edge=0)
seal = empty('launcher_seal', gun)
lathe('launcher_seal_disc', [(0, .02), (.05, .02), (.065, .008), (.065, -.02), (.04, -.035), (0, -.035)], 'brass', seal, axis='x', steps=24)

# ── Moving-coil meter: dial face on the sloping front, needle pivot is the origin of `meter_needle`. ──
meter = empty('meter')
bm = bmesh.new()
profile = [(-.55, 0), (.55, 0), (.55, 1.12), (.22, 1.12), (-.55, .42)]
w = .95
left = [bm.verts.new((-w, y, z)) for y, z in profile]; right = [bm.verts.new((w, y, z)) for y, z in profile]
bm.faces.new(left); bm.faces.new(right[::-1])
for i in range(5):
    k = (i + 1) % 5
    bm.faces.new((left[i], left[k], right[k], right[i]))
bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.05, segments=4, profile=.5, affect='EDGES')
obj('meter_case', bm, 'enamel', meter, uv=True)
slope = math.atan2(.70, .77)
panel = empty('meter_panel', meter, (0, -.165, .77))
panel.rotation_euler = (slope, 0, 0)
slab('meter_plate', 1.74, .94, .05, .09, .014, 'bakelite', panel, (0, 0, .03))
bm = bmesh.new()
layer = bm.loops.layers.uv.new()
face = bm.faces.new([bm.verts.new(p) for p in ((-.76, -.37, .036), (.76, -.37, .036), (.76, .37, .036), (-.76, .37, .036))])
for loop, uv in zip(face.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
    loop[layer].uv = uv
obj('meter_face', bm, 'dial', panel)
for y in (-.40, .40):
    box('meter_bezel', (1.66, .07, .08), 'bakelite', panel, (0, y, .06), .016)
for x in (-.795, .795):
    box('meter_bezel', (.07, .87, .08), 'bakelite', panel, (x, 0, .06), .016)
for x in (-.795, .795):
    for y in (-.40, .40):
        screw(panel, (x, y, .099), .022, 'steel')
bm = bmesh.new()
bm.faces.new([bm.verts.new(p) for p in ((-.765, -.37, .088), (.765, -.37, .088), (.765, .37, .088), (-.765, .37, .088))])
obj('meter_glass', bm, 'glass', panel)
needle = empty('meter_needle', panel, (0, -.27, .058))
box('meter_pointer', (.011, .55, .004), 'needle', needle, (0, .265, 0), 0)
box('meter_tail', (.022, .07, .004), 'needle', needle, (0, -.04, 0), 0)
lathe('meter_hub', [(0, .018), (.04, .018), (.05, .008), (.05, -.014), (0, -.014)], 'bakelite', needle, steps=28)
for x, mat in ((-.6, 'north'), (-.34, 'bakelite')):   # input terminals on the top
    lathe('meter_terminal', [(0, .17), (.045, .17), (.06, .155), (.06, .06), (.04, .045), (.07, .028), (.07, 0), (0, 0)], mat, meter, (x, .385, 1.12), steps=24)
lathe('meter_zero', [(0, .03), (.05, .03), (.058, .02), (.058, 0), (0, 0)], 'brass', meter, (.5, .385, 1.12), steps=24)
box('meter_zero_slot', (.08, .01, .006), 'bakelite', meter, (.5, .385, 1.151), 0, rot=(0, 0, .6))
for x in (-.75, .75):
    for y in (-.4, .4):
        lathe('meter_foot', [(0, 0), (.07, 0), (.07, -.04), (0, -.04)], 'rubber', meter, (x, y, 0), steps=20)

bpy.context.view_layer.update()
# Hidden-line economy: join static siblings that share a parent and a material, so each instrument is a few draw calls.
MOVING = {'stem', 'collar'}
groups = {}
for o in [o for o in bpy.data.objects if o.type == 'MESH' and o.name.split('.')[0] not in MOVING and o.data.users == 1]:
    groups.setdefault((o.parent.name, o.data.materials[0].name), []).append(o)
for (parent, mat), items in groups.items():
    if len(items) < 2:
        continue
    bpy.ops.object.select_all(action='DESELECT')
    for o in items:
        o.select_set(True)
    bpy.context.view_layer.objects.active = items[0]
    bpy.ops.object.join()
    items[0].name = f'{parent}_{mat}'

tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH')
print('FIELD KIT', len([o for o in bpy.data.objects if o.type == 'MESH']), 'meshes', tris, 'triangles')
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=False, export_apply=True, export_cameras=False, export_lights=False, export_animations=False, export_extras=False)

if PREVIEW:
    offsets = {'base': (0, 0, 0), 'posts': (0, 0, 0), 'coil_pair': (0, 0, 2.1), 'bulb': (0, 0, 2.1), 'plates': (0, 0, 2.1), 'launcher': (-.9, 0, 2.1), 'meter': (4.0, -1.6, -.6), 'magnet': (4, 1.2, 0), 'wire': (5.6, 1.2, -.6), 'support': (7.2, 0, 0), 'support_charge': (6.4, 0, 0), 'coil_clamp': (8, 0, 1), 'coil_foot': (8, 0, 0), 'ball_positive': (6.4, 0, 1.2), 'probe': (7.2, 0, 1.2), 'ball_negative': (7.2, -1, .6), 'coil_stand': (9, 0, 0)}
    for name, loc in offsets.items():
        bpy.data.objects[name].location = loc
        floor = bmesh.new(); bmesh.ops.create_grid(floor, x_segments=1, y_segments=1, size=40)
    M['floor'] = material('floor', (.86, .87, .86), 0, .8)
    obj('floor', floor, 'floor', None, (0, 0, -.62))
    world = bpy.data.worlds.new('w'); bpy.context.scene.world = world; world.use_nodes = True
    next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (.8, .83, .84, 1)
    light = bpy.data.lights.new('key', 'AREA'); light.energy = 1400; light.size = 5
    key = bpy.data.objects.new('key', light); bpy.context.collection.objects.link(key); key.location = (-5, -6, 10)
    key.rotation_euler = (Vector((2, 0, 0)) - key.location).to_track_quat('-Z', 'Y').to_euler()
    cam = bpy.data.cameras.new('cam'); cam.lens = 48
    eye = bpy.data.objects.new('cam', cam); bpy.context.collection.objects.link(eye); eye.location = (3.2, -14, 7)
    eye.rotation_euler = (Vector((2.6, 0, 1.0)) - eye.location).to_track_quat('-Z', 'Y').to_euler()
    scene = bpy.context.scene; scene.camera = eye; scene.render.engine = 'CYCLES'; scene.cycles.samples = 48; scene.cycles.use_denoising = True
    prefs = bpy.context.preferences.addons['cycles'].preferences
    try:
        prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
        for d in prefs.devices: d.use = True
        scene.cycles.device = 'GPU'
    except Exception as error:
        print('CPU render', error)
    scene.render.resolution_x, scene.render.resolution_y = 1600, 900
    scene.view_settings.view_transform = 'AgX'
    scene.render.filepath = PREVIEW
    bpy.ops.render.render(write_still=True)
