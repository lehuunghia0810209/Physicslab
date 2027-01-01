"""Apparatus of the PhysicsLab simulations and Laboratory benches as real-time meshes.
Run:  blender -b -P scripts/blender/build-lab-kit.py -- public/scene3d [preview-folder]
Writes mechanics.glb, optics.glb, vessels.glb and electro.glb. Same units, axes and naming as build-field-kit.py.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

args = sys.argv[sys.argv.index('--') + 1:]
OUT, PREVIEW = args[0], args[1] if len(args) > 1 else None
M['paint'] = material('paint', (.16, .42, .39), .1, .34, .7)       # tinted by the app: one cart per colour
M['wood'] = material('wood', (.66, .46, .28), 0, .55, .25)
M['surface'] = material('surface', (.70, .60, .46), 0, .6)
M['paper'] = material('paper', (.95, .945, .92), 0, .8)
M['iron'] = material('iron', (.27, .29, .30), .7, .45)
M['lens'] = material('lens', (.80, .93, .95), 0, .03, alpha=.3)
KITS = {'mechanics': [], 'optics': [], 'vessels': [], 'electro': []}


def part(kit, name):
    KITS[kit].append(name)
    return empty(name)


def extrude(name, outline, x0, x1, mat, parent, loc=(0, 0, 0), bevel=0):
    """Push a closed (y, z) outline along x."""
    bm = bmesh.new()
    a, b = [[bm.verts.new((x, y, z)) for y, z in outline] for x in (x0, x1)]
    n = len(outline)
    for i in range(n):
        bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    ends = [bm.faces.new(a[::-1]), bm.faces.new(b)]
    bmesh.ops.triangulate(bm, faces=ends)
    return obj(name, bm, mat, parent, loc, smooth=25)


def knob(parent, loc, axis='y', r=.1, mat='bakelite', turn=1):
    lathe('knob', [(0, .2), (r * .8, .2), (r, .17), (r, .05), (r * .45, .03), (r * .45, 0), (0, 0)], mat, parent, loc, axis, 20).rotation_euler.x *= turn


def foot(parent, x, y, top, low):
    rod('foot_screw', .045, low + .05, top + .16, 'steel', parent, (x, y, 0), steps=16)
    lathe('foot_wheel', [(0, .05), (.11, .05), (.12, .035), (.12, -.005), (.11, -.02), (0, -.02)], 'bakelite', parent, (x, y, top + .09), steps=20)
    lathe('foot_pad', [(0, .07), (.07, .07), (.12, .03), (.12, 0), (0, 0)], 'rubber', parent, (x, y, low), steps=20)


# ── Mechanics ──
LIP = [(-.55, 0), (-.55, -.20), (-.38, -.20), (-.38, -.15), (-.16, -.15), (-.16, -.30), (.16, -.30), (.16, -.15), (.38, -.15), (.38, -.20), (.55, -.20), (.55, 0),
       (.43, 0), (.39, -.045), (.29, -.045), (.25, 0), (.10, 0), (.10, -.03), (.03, -.03), (.03, -.09), (-.03, -.09), (-.03, -.03), (-.10, -.03), (-.10, 0), (-.25, 0), (-.29, -.045), (-.39, -.045), (-.43, 0)]
GROOVE = -.045    # wheels run in the two grooves


def rail(name, x0, x1, feet, kit='mechanics'):
    node = part(kit, name)
    extrude('rail', LIP, x0, x1, 'aluminium', node)
    for x in (x0, x1):
        s = 1 if x == x1 else -1
        box('cap', (.07, 1.16, .34), 'enamel_dark', node, (x + s * .035, 0, -.15), .02)
    for x in feet:
        box('cross', (.34, 1.7, .11), 'enamel_dark', node, (x, 0, -.355), .03)
        for y in (-.72, .72):
            foot(node, x, y, -.30, -.72)
    return node


rail('track', -5, 5, (-3.8, 3.8))

stop = part('mechanics', 'stop')                      # bumps with its face at x = 0, pointing to −x
box('stop_plate', (.10, .92, .52), 'enamel', stop, (.17, 0, .24), .03)
box('stop_foot', (.34, .5, .07), 'enamel', stop, (.28, 0, .035), .02)
lathe('stop_rubber', [(0, .12), (.10, .12), (.13, .09), (.13, 0), (0, 0)], 'rubber', stop, (.12, 0, .30), 'x', 24).rotation_euler.y = -math.pi / 2
knob(stop, (.34, 0, .07), 'z', .09)


def cart(name):
    node = part('mechanics', name)
    box('chassis', (1.66, .62, .13), 'aluminium', node, (0, 0, .215), .03)
    slab('body', 1.72, .84, .17, .10, .035, 'paint', node, (0, 0, .43))
    slab('tray', 1.34, .60, .03, .05, .008, 'enamel_dark', node, (0, 0, .452))
    for x in (-.89, .89):
        s = 1 if x > 0 else -1
        lathe('buffer', [(0, .07), (.10, .07), (.125, .05), (.125, 0), (0, 0)], 'rubber', node, (x - s * .03, 0, .33), 'x', 24).rotation_euler.y = s * math.pi / 2
        box('hook_plate', (.05, .2, .10), 'steel', node, (x - s * .05, 0, .2), .012)
    for x in (-.56, .56):
        rod('axle', .03, -.43, .43, 'steel', node, (x, 0, .135), 'y', 12)
        for y in (-.34, .34):
            box('fork', (.16, .05, .2), 'aluminium', node, (x, y * .78, .20), .012)
            wheel = empty(f'{name}_wheel', node, (x, y, .135))
            lathe('wheel_rim', [(.07, -.035), (.15, -.035), (.18, -.012), (.18, .012), (.15, .035), (.07, .035)], 'aluminium', wheel, (0, 0, 0), 'y', 36, closed=True)
            lathe('wheel_hub', [(0, -.045), (.075, -.045), (.075, .045), (0, .045)], 'bakelite', wheel, (0, 0, 0), 'y', 20)
            for i in range(3):
                a = TAU * i / 3
                rod('wheel_mark', .016, -.039, .039, 'paper', wheel, (.112 * math.cos(a), 0, .112 * math.sin(a)), 'y', 10)
    return node


cart('cart')

mass = part('mechanics', 'bar_mass')                  # 1.16 long, .15 high; sits on the tray, stacks upwards
slab('bar', 1.12, .46, .145, .05, .02, 'steel', mass, (0, 0, .145))
box('bar_groove', (.9, .03, .012), 'iron', mass, (0, 0, .143), 0)

gauge = part('mechanics', 'gauge')                    # spring balance: the hook holds the load at x = 0, the case is pulled away to +x
tube('gauge_hook', [(.0, .0, .0), (.05, .05, 0), (.12, .045, 0), (.14, 0, 0), (.30, 0, 0)], .016, 'steel', gauge)
rod('gauge_stem', .038, .28, 1.28, 'needle', gauge, axis='x', steps=14)
case = empty('gauge_case', gauge)
lathe('gauge_shell', [(.055, .38), (.15, .38), (.17, .41), (.17, 1.52), (.15, 1.55), (0, 1.55), (0, 1.50), (.055, 1.50)], 'enamel', case, (0, 0, 0), 'x', 32)
box('gauge_plate', (.96, .02, .2), 'paper', case, (.96, -.158, 0), .004)
for i in range(11):
    box('gauge_tick', (.01, .008, .12 if i % 5 == 0 else .07), 'bakelite', case, (.53 + i * .085, -.170, -.02 if i % 5 else 0), 0)
bm = bmesh.new(); bmesh.ops.create_circle(bm, segments=8, radius=.016)
bm.free()
tube('gauge_ring', [(1.64 + .09 * math.cos(a), 0, .09 * math.sin(a)) for a in [TAU * i / 20 for i in range(21)]], .016, 'steel', case)

winch = part('mechanics', 'winch')                    # the cord leaves the top of the drum at the origin
box('winch_case', (.9, .74, .9), 'enamel_dark', winch, (.58, .1, -.42), .05)
slab('winch_plate', .62, .5, .03, .06, .01, 'aluminium', winch, (.58, .1, .05))
for y in (-.40, .0):
    box('winch_cheek', (.44, .05, .52), 'aluminium', winch, (0, y, -.18), .015)
spool = empty('winch_spool', winch, (0, -.2, -.16))
lathe('spool', [(0, -.16), (.23, -.16), (.23, -.12), (.16, -.11), (.16, .11), (.23, .12), (.23, .16), (0, .16)], 'brass', spool, (0, 0, 0), 'y', 36)
for i in range(4):
    a = TAU * i / 4 + .4
    rod('spool_hole', .035, -.165, -.12, 'bakelite', spool, (.155 * math.cos(a) * .7, 0, .155 * math.sin(a) * .7), 'y', 12)
for z in (-.25, -.5):
    lathe('winch_lamp', [(0, .03), (.05, .03), (.06, 0), (0, 0)], 'north' if z > -.3 else 'brass', winch, (.58, -.27, z), 'y', 16).rotation_euler.x = math.pi / 2

block = part('mechanics', 'block')                    # wooden sliding block, origin in the middle of its sole
box('block_wood', (1.7, .92, .62), 'wood', block, (0, 0, .31), .035, 3)
tube('block_eye', [(.84, 0, .31), (.93, 0, .31), (.96, .05, .31), (1.03, .05, .31), (1.06, 0, .31), (1.03, -.05, .31), (.96, -.05, .31), (.93, 0, .31)], .016, 'brass', block)
lathe('block_washer', [(0, .02), (.06, .02), (.06, 0), (0, 0)], 'brass', block, (.85, 0, .31), 'x', 20)

plank = part('mechanics', 'plank')                    # the exchangeable surface; its top is z = 0
box('plank_top', (10, 1.5, .10), 'surface', plank, (0, 0, -.05), .012)
box('plank_base', (10.1, 1.56, .18), 'wood', plank, (0, 0, -.19), .03)
for x in (-4.99, 4.99):
    box('plank_clip', (.12, .5, .34), 'aluminium', plank, (x + (.05 if x > 0 else -.05), 0, -.13), .02)
for x in (-3.9, 3.9):
    box('plank_cross', (.4, 1.7, .10), 'enamel_dark', plank, (x, 0, -.33), .03)
    for y in (-.72, .72):
        foot(plank, x, y, -.28, -.72)

ramp = part('mechanics', 'ramp')                      # hinged at the origin, runs up along +x
extrude('ramp_rail', LIP, 0, 5.4, 'aluminium', ramp)
box('ramp_cap', (.07, 1.16, .34), 'enamel_dark', ramp, (5.43, 0, -.15), .02)
box('ramp_stop', (.10, .8, .46), 'enamel', ramp, (.10, 0, .2), .03)
lathe('ramp_rubber', [(0, .1), (.10, .1), (.13, .07), (.13, 0), (0, 0)], 'rubber', ramp, (.14, 0, .30), 'x', 24)
rod('ramp_pin', .07, -.78, .78, 'steel', ramp, (0, 0, -.18), 'y', 20)
box('ramp_clamp', (.34, .28, .24), 'enamel', ramp, (3.2, .66, -.12), .03)
rod('ramp_bolt', .04, .55, 1.0, 'steel', ramp, (3.2, 0, -.10), 'y', 14)
lathe('ramp_knob', [(0, .2), (.15, .2), (.18, .17), (.18, .05), (.08, .03), (.08, 0), (0, 0)], 'bakelite', ramp, (3.2, 1.0, -.10), 'y', 24).rotation_euler.x = -math.pi / 2

base = part('mechanics', 'ramp_base')                 # bed, hinge cheeks and the quadrant the ramp is clamped to
slab('bed', 7.0, 2.1, .16, .12, .03, 'enamel_dark', base, (2.7, .1, -.46))
for y in (-.68, .68):
    box('cheek', (.42, .1, .52), 'enamel', base, (0, y, -.28), .03)
bm = bmesh.new()
n, rows = 48, []
for i in range(n + 1):
    a = math.radians(-3 + 90 * i / n)
    rows.append([bm.verts.new((r * math.cos(a), y, r * math.sin(a))) for r, y in ((3.0, .80), (3.4, .80), (3.4, .88), (3.0, .88))])
for p, q in zip(rows, rows[1:]):
    for j in range(4):
        bm.faces.new((p[j], p[(j + 1) % 4], q[(j + 1) % 4], q[j]))
bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1])
obj('quadrant', bm, 'aluminium', base, (0, 0, -.18))
for i in range(0, 86):
    a = math.radians(i)
    long = .17 if i % 10 == 0 else .12 if i % 5 == 0 else .07
    tick = box('degree', (long, .006, .012 if i % 5 else .02), 'bakelite', base, ((3.38 - long / 2) * math.cos(a), .797, (3.38 - long / 2) * math.sin(a) - .18), 0)
    tick.rotation_euler = (0, -a, 0)
    if i % 10 == 0:
        text('degree_text', str(i), .13, 'bakelite', base, (3.12 * math.cos(a), .795, 3.12 * math.sin(a) - .18), (math.pi / 2, 0, 0))
box('quadrant_foot', (.5, .5, .3), 'enamel', base, (3.2, .84, -.36), .03)
rod('quadrant_post', .07, -.5, 3.24, 'steel', base, (.18, .95, 0))
box('quadrant_base', (.5, .4, .14), 'enamel', base, (.18, .95, -.41), .03)
for x in (-.5, 5.9):
    for y in (-.75, .95):
        lathe('bed_pad', [(0, .1), (.13, .1), (.13, 0), (0, 0)], 'rubber', base, (x, y, -.72), steps=20)

gun = part('mechanics', 'launcher')                   # the barrel turns about its muzzle, so the ball always starts at the origin
barrel = empty('launcher_barrel', gun)
lathe('barrel', [(.10, 0), (.15, 0), (.165, -.02), (.165, -.12), (.15, -.14), (.15, -1.5), (.17, -1.52), (.17, -1.66), (.12, -1.70), (0, -1.70), (0, -1.66), (.10, -1.6)], 'enamel', barrel, (0, 0, 0), 'x', 36)
lathe('barrel_mouth', [(.10, .004), (.13, .004), (.13, -.03), (.10, -.03)], 'brass', barrel, (0, 0, 0), 'x', 36, closed=True)
rod('plunger', .035, -2.05, -1.68, 'steel', barrel, axis='x', steps=14)
lathe('plunger_knob', [(0, -2.0), (.09, -2.0), (.11, -2.03), (.11, -2.12), (.09, -2.15), (0, -2.15)], 'bakelite', barrel, (0, 0, 0), 'x', 20)
box('barrel_bracket', (.9, .05, .12), 'aluminium', barrel, (-.62, .18, 0), .012)
box('launcher_plate', (.12, .06, 1.0), 'aluminium', gun, (0, .30, -.42), .02)
lathe('launcher_hub', [(0, .2), (.09, .2), (.09, 0), (0, 0)], 'steel', gun, (0, .17, 0), 'y', 24)
slab('launcher_base', 1.5, 1.1, .12, .1, .025, 'enamel_dark', gun, (-.35, .12, -.84))
box('launcher_upright', (.34, .16, .9), 'enamel', gun, (-.02, .40, -.42), .03)
bm = bmesh.new()
n, rows = 36, []
for i in range(n + 1):
    a = math.pi + math.pi / 2 * i / n
    rows.append([bm.verts.new((r * math.cos(a), y, r * math.sin(a))) for r, y in ((.62, .22), (1.0, .22), (1.0, .26), (.62, .26))])
for p, q in zip(rows, rows[1:]):
    for j in range(4):
        bm.faces.new((p[j], p[(j + 1) % 4], q[(j + 1) % 4], q[j]))
bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1])
for f in bm.faces: pass
obj('launcher_scale', bm, 'paper', gun)
for i in range(0, 91, 5):
    a = math.pi + math.radians(i)
    long = .14 if i % 15 == 0 else .08
    tick = box('angle_tick', (long, .006, .012), 'bakelite', gun, ((.98 - long / 2) * math.cos(a), .217, (.98 - long / 2) * math.sin(a)), 0)
    tick.rotation_euler = (0, -a, 0)
    if i % 30 == 0:
        text('angle_text', str(i), .12, 'bakelite', gun, (.74 * math.cos(a), .216, .74 * math.sin(a) + .01), (math.pi / 2, 0, 0))

ball = part('mechanics', 'ball')
lathe('ball', [(.095 * math.cos(a), .095 * math.sin(a)) for a in [(-.5 + i / 24) * math.pi for i in range(25)]], 'steel', ball, steps=32, smooth=60)

stand = part('mechanics', 'stand')                    # retort stand: bench is z = 0, rod stands at the origin
slab('stand_base', 2.3, 1.5, .14, .14, .03, 'enamel_dark', stand, (.55, 0, .16))
rod('stand_rod', .06, .1, 6.2, 'steel', stand, steps=24)
lathe('stand_nut', [(0, .30), (.1, .30), (.14, .26), (.14, .16), (0, .16)], 'aluminium', stand, steps=24)
for x in (-.45, 1.55):
    for y in (-.6, .6):
        lathe('stand_pad', [(0, .04), (.09, .04), (.09, 0), (0, 0)], 'rubber', stand, (x, y, 0), steps=16)

arm = part('mechanics', 'stand_arm')                  # clamps the rod at x = 0; the load hangs from (1.5, 0, 0)
box('boss', (.3, .32, .32), 'enamel', arm, (0, 0, .09), .04)
rod('boss_rod', .05, -.22, 1.66, 'steel', arm, (0, 0, .09), 'x', 20)
knob(arm, (0, -.16, .09), 'y', .1, turn=-1)
lathe('arm_collar', [(0, .1), (.09, .1), (.09, -.1), (0, -.1)], 'brass', arm, (1.5, 0, .09), 'x', 20)
tube('arm_hook', [(1.5, 0, .03), (1.5, 0, .0), (1.53, 0, -.05), (1.5, 0, -.09), (1.46, 0, -.06)], .016, 'steel', arm)

hang = part('mechanics', 'hook_mass')                 # hangs from its eye at the origin
tube('hook_eye', [(.05 * math.cos(a), 0, -.05 + .05 * math.sin(a)) for a in [TAU * i / 16 for i in range(17)]], .014, 'steel', hang)
rod('hook_stem', .025, -.30, -.09, 'steel', hang, steps=12)
lathe('hook_body', [(0, -.26), (.10, -.26), (.14, -.30), (.27, -.32), (.30, -.35), (.30, -.86), (.27, -.89), (0, -.89)], 'brass', hang, steps=40)

bob = part('mechanics', 'bob')                        # centre of mass at the origin
lathe('bob_ball', [(.23 * math.cos(a), .23 * math.sin(a)) for a in [(-.5 + i / 24) * math.pi for i in range(25)]], 'brass', bob, steps=40, smooth=60)
lathe('bob_cap', [(0, .30), (.04, .30), (.06, .28), (.06, .21), (0, .21)], 'steel', bob, steps=20)

anchor = part('mechanics', 'anchor')                  # fixed post for the horizontal spring; spring starts at the origin going to +x
box('anchor_plate', (.12, .9, .74), 'enamel', anchor, (-.14, 0, .02), .03)
box('anchor_foot', (.46, .6, .08), 'enamel', anchor, (-.3, 0, -.29), .02)
lathe('anchor_stud', [(0, .12), (.06, .12), (.09, .09), (.09, 0), (0, 0)], 'brass', anchor, (-.09, 0, 0), 'x', 24)
knob(anchor, (-.36, 0, -.25), 'z', .09)

# ── Optics ──
DOVE = [(-.30, 0), (-.46, -.16), (-.46, -.30), (-.24, -.30), (-.24, -.20), (.24, -.20), (.24, -.30), (.46, -.30), (.46, -.16), (.30, 0), (.10, 0), (.10, -.05), (-.10, -.05), (-.10, 0)]
bench = part('optics', 'optical_rail')
extrude('dove', DOVE, -5.3, 5.3, 'aluminium', bench)
for x in (-5.335, 5.335):
    box('dove_cap', (.07, .98, .34), 'enamel_dark', bench, (x, 0, -.15), .02)
for x in (-4.1, 4.1):
    box('dove_cross', (.36, 1.7, .11), 'enamel_dark', bench, (x, 0, -.355), .03)
    for y in (-.72, .72):
        foot(bench, x, y, -.30, -.72)

AXIS = 1.55                                           # height of the optical axis above the rail
carrier = part('optics', 'carrier')
extrude('saddle', [(-.60, -.34), (-.60, .16), (.60, .16), (.60, -.34), (.50, -.34), (.50, -.15), (.31, .02), (-.31, .02), (-.50, -.15), (-.50, -.34)], -.24, .24, 'enamel', carrier)
knob(carrier, (0, -.60, -.1), 'y', .11, turn=-1)
box('saddle_mark', (.012, .006, .2), 'needle', carrier, (0, -.603, .06), 0)
lathe('saddle_boss', [(0, .36), (.09, .36), (.11, .34), (.11, .16), (0, .16)], 'aluminium', carrier, steps=24)

ring = part('optics', 'lens_ring')                    # centre of the lens at the origin, axis along x
lathe('ring', [(.98, -.09), (1.10, -.09), (1.13, -.06), (1.13, .06), (1.10, .09), (.98, .09), (.98, .03), (1.01, .03), (1.01, -.03), (.98, -.03)], 'enamel_dark', ring, (0, 0, 0), 'x', 64, closed=True)
rod('ring_post', .05, -1.25, -1.10, 'steel', ring, steps=16)
glass = []
for i in range(13):
    r = 1.0 * i / 12
    glass.append((r, .17 * (1 - r * r) + .015))
lathe('lens_glass', [(r, h) for r, h in glass] + [(r, -h) for r, h in glass[::-1]], 'lens', ring, (0, 0, 0), 'x', 64, smooth=50)


screen = part('optics', 'screen')                     # receives the image on the face x = 0
box('screen_frame', (.07, 2.3, 2.3), 'enamel_dark', screen, (.05, 0, 0), .025)
bm = bmesh.new()
face = bm.faces.new([bm.verts.new(p) for p in ((0, -1.08, -1.08), (0, -1.08, 1.08), (0, 1.08, 1.08), (0, 1.08, -1.08))])
layer = bm.loops.layers.uv.new()
for loop in face.loops:
    loop[layer].uv = (.5 - loop.vert.co.y / 2.16, .5 + loop.vert.co.z / 2.16)
obj('screen_panel', bm, 'paper', screen, (.012, 0, 0))
rod('screen_post', .05, -1.3, -1.1, 'steel', screen, (.05, 0, 0), steps=16)

# ── Vessels ──
tank = part('vessels', 'tank')                        # 6 × 4.6 of water; its still surface is z = 0
W, D = 6.0, 4.6
for sx, sy, w, d in ((0, 1, W + .3, .1), (0, -1, W + .3, .1), (1, 0, .1, D + .1), (-1, 0, .1, D + .1)):
    box('tank_wall', (w, d, .30), 'aluminium', tank, (sx * (W / 2 + .05), sy * (D / 2 + .05), -.02), .02)
box('tank_floor', (W, D, .04), 'paper', tank, (0, 0, -.30), 0)
box('tank_tray', (W + .24, D + .24, .10), 'enamel_dark', tank, (0, 0, -.37), .03)
for x in (-2.7, 2.7):
    for y in (-2.0, 2.0):
        foot(tank, x, y, -.44, -.86)
beam = part('vessels', 'dipper_beam')                 # carries the two vibrators over the left part of the tank; origin at the surface
box('beam', (.22, D + .5, .16), 'enamel', beam, (0, 0, 1.12), .03)
for y in (-D / 2 - .16, D / 2 + .16):
    box('beam_post', (.2, .12, 1.3), 'enamel', beam, (0, y, .5), .02)
    knob(beam, (0, y * 1.03, .2), 'y', .09, turn=-1 if y < 0 else 1)
dipper = part('vessels', 'dipper')                    # ball touches the water at the origin
lathe('dipper_ball', [(.11 * math.cos(a), .11 * math.sin(a)) for a in [(-.5 + i / 16) * math.pi for i in range(17)]], 'steel', dipper, steps=28, smooth=60)
rod('dipper_stem', .025, .09, .86, 'steel', dipper, steps=12)
motor = part('vessels', 'dipper_motor')
lathe('motor', [(0, .55), (.17, .55), (.2, .52), (.2, .08), (.17, .05), (.05, .05), (.05, 0), (0, 0)], 'aluminium', motor, (0, 0, .78), steps=32)
lathe('motor_band', [(.2, .34), (.205, .34), (.205, .26), (.2, .26)], 'north', motor, (0, 0, .78), steps=32)

LONG = 5.4
gas = part('vessels', 'gas_cylinder')                 # glass from x = 0 (closed end) to 5.4, axis along x
lathe('gas_glass', [(1.0, 0), (1.06, 0), (1.06, LONG), (1.0, LONG)], 'glass', gas, (0, 0, 0), 'x', 64, closed=True)
box('gas_end', (.24, 2.5, 2.5), 'enamel', gas, (-.12, 0, 0), .05, 3)
lathe('gas_seal', [(0, .02), (.99, .02), (.99, 0), (0, 0)], 'aluminium', gas, (0, 0, 0), 'x', 56)
lathe('gas_ring', [(1.0, -.02), (1.24, -.02), (1.26, 0), (1.26, .16), (1.24, .18), (1.0, .18)], 'enamel', gas, (LONG - .08, 0, 0), 'x', 64, closed=True)
for y, z in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
    if (y, z) != (-1, 1):
        rod('gas_tie', .035, -.1, LONG, 'steel', gas, (0, y * 1.1 * .76, z * 1.1 * .76 + (.02 if z > 0 else -.02)), 'x', 14)
for x in (.0, LONG):
    box('gas_cradle', (.3, 2.1, .44), 'enamel_dark', gas, (x - (.1 if x == 0 else 0), 0, -1.42), .04)
box('gas_bed', (LONG + .7, .5, .12), 'enamel_dark', gas, (LONG / 2, 0, -1.58), .03)
rod('gas_pipe', .05, 1.2, 1.55, 'brass', gas, (-.12, 0, 0), steps=16)
piston = part('vessels', 'piston')                    # gas is at x < 0
lathe('piston_head', [(0, 0), (.96, 0), (.985, .02), (.985, .10), (.96, .11), (.96, .16), (.985, .17), (.985, .28), (.96, .30), (0, .30)], 'aluminium', piston, (0, 0, 0), 'x', 56)
for h in (.125, ):
    lathe('piston_seal', [(.95, h), (.992, h), (.992, h + .03), (.95, h + .03)], 'rubber', piston, (0, 0, 0), 'x', 56, closed=True)
rod('piston_rod', .085, .3, 3.2, 'steel', piston, axis='x', steps=24)
lathe('piston_grip', [(0, 3.1), (.13, 3.1), (.16, 3.13), (.16, 3.27), (.13, 3.3), (0, 3.3)], 'bakelite', piston, (0, 0, 0), 'x', 24)
rod('piston_bar', .09, -.55, .55, 'bakelite', piston, (3.2, 0, 0), 'y', 20)
dial = part('vessels', 'pressure_gauge')              # face towards −y, centre at the origin
lathe('dial_case', [(0, .16), (.62, .16), (.70, .12), (.72, .04), (.72, -.1), (.68, -.12), (.66, -.06), (0, -.06)], 'brass', dial, (0, 0, 0), 'y', 56)
bm = bmesh.new()
bmesh.ops.create_circle(bm, cap_ends=True, segments=56, radius=.665)
layer = bm.loops.layers.uv.new()
for f in bm.faces:
    for loop in f.loops:
        loop[layer].uv = (.5 + loop.vert.co.x / 1.33, .5 + loop.vert.co.y / 1.33)
obj('dial_face', bm, 'paper', dial, (0, -.064, 0), (math.pi / 2, 0, 0))
hand = empty('dial_hand', dial, (0, -.085, 0))
box('hand', (.022, .006, .58), 'needle', hand, (0, 0, .19), 0)
lathe('hand_hub', [(0, .03), (.05, .03), (.05, 0), (0, 0)], 'bakelite', hand, (0, -.02, 0), 'y', 20)
rod('dial_stem', .07, -.95, -.68, 'brass', dial, (0, .03, 0), steps=16)
heater = part('vessels', 'heater')
slab('heater_plate', 3.6, .9, .07, .1, .02, 'iron', heater, (0, 0, 0))
box('heater_base', (3.3, .7, .14), 'enamel_dark', heater, (0, 0, -.14), .03)

can = part('vessels', 'overflow_can')                 # bench at z = 0; rim of the spout at z = 2.4
lathe('can_glass', [(0, .06), (1.1, .06), (1.1, 2.95), (1.16, 2.95), (1.16, 0), (0, 0)], 'glass', can, steps=64)
tube('can_spout', [(1.10, 0, 2.28), (1.35, 0, 2.30), (1.62, 0, 2.18), (1.78, 0, 1.98)], .085, 'glass', can, 20)
lathe('can_foot', [(0, .0), (1.24, 0), (1.24, -.07), (0, -.07)], 'enamel_dark', can, steps=56)
jar = part('vessels', 'measuring_jar')                # inner radius .42, graduation drawn by the app
lathe('jar_glass', [(0, .06), (.42, .06), (.42, 1.70), (.47, 1.72), (.47, 0), (0, 0)], 'glass', jar, steps=48)
lathe('jar_foot', [(0, 0), (.62, 0), (.64, -.02), (.64, -.08), (0, -.08)], 'enamel_dark', jar, steps=40)

# ── Electro: the alternator of the induction bench ──
stator = part('electro', 'stator')                    # rotor axis is the y axis through the origin
for s in (-1, 1):
    box('pole', (.62, .8, .8), 'iron', stator, (s * 1.62, 0, 0), .03)
    box('limb', (.4, .8, 2.6), 'iron', stator, (s * 2.55, 0, -.9), .03)
    box('pole_arm', (.9, .8, .5), 'iron', stator, (s * 2.2, 0, 0), .03)
    box('bobbin', (.05, 1.2, 1.2), 'bakelite', stator, (s * 1.62 - s * .06 + s * .08, 0, 0), .02)
    box('bobbin', (.05, 1.2, 1.2), 'bakelite', stator, (s * 2.33, 0, 0), .02)
    for layer_i in range(2):
        for i in range(9):
            x, e = s * (1.70 + .066 * i), .50 + .05 * layer_i
            pts, c = [], .1
            for cx, cz, st in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)):
                for k in range(5):
                    a = (st + k / 4) * math.pi / 2
                    pts.append((x, cx * (e - c) + c * math.cos(a), cz * (e - c) + c * math.sin(a)))
            tube('winding', pts + pts[:1], .03, 'copper', stator, 8)
box('yoke', (5.5, .8, .4), 'iron', stator, (0, 0, -2.1), .03)
slab('stator_bed', 6.2, 2.2, .14, .12, .03, 'enamel_dark', stator, (0, 0, -2.3))
for y in (-.85, .85):
    box('bearing', (.22, .1, 2.2), 'enamel', stator, (0, y, -1.2), .03)
    lathe('bearing_cup', [(0, .07), (.16, .07), (.16, -.07), (0, -.07)], 'brass', stator, (0, y, 0), 'y', 28)
rotor = part('electro', 'rotor')                      # north end at +x when the angle is zero
box('rotor_n', (1.1, .56, .56), 'north', rotor, (.57, 0, 0), .04, 3)
box('rotor_s', (1.1, .56, .56), 'south', rotor, (-.57, 0, 0), .04, 3)
lathe('rotor_collar', [(0, .36), (.2, .36), (.2, -.36), (0, -.36)], 'brass', rotor, (0, 0, 0), 'y', 32)
rod('rotor_shaft', .06, -1.35, 1.05, 'steel', rotor, axis='y', steps=20)
lathe('crank_wheel', [(0, -1.30), (.5, -1.30), (.54, -1.27), (.54, -1.19), (.5, -1.16), (0, -1.16)], 'aluminium', rotor, (0, 0, 0), 'y', 44)
rod('crank_grip', .075, -1.75, -1.28, 'bakelite', rotor, (.36, 0, 0), 'y', 20)
text('rotor_n_text', 'N', .34, 'engraving', rotor, (.72, -.283, 0), (math.pi / 2, 0, 0))
text('rotor_s_text', 'S', .34, 'engraving', rotor, (-.72, -.283, 0), (math.pi / 2, 0, 0))

bpy.context.view_layer.update()
join()
os.makedirs(OUT, exist_ok=True)


def family(name):
    root = bpy.data.objects[name]
    return [root, *root.children_recursive]


for kit, names in KITS.items():
    bpy.ops.object.select_all(action='DESELECT')
    tris = 0
    for name in names:
        for o in family(name):
            o.select_set(True)
            if o.type == 'MESH':
                tris += sum(len(p.vertices) - 2 for p in o.data.polygons)
    path = os.path.join(OUT, f'{kit}.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=False, export_apply=True, export_cameras=False, export_lights=False, export_animations=False, export_extras=False)
    print('LAB KIT', kit, len(names), 'parts', tris, 'triangles', os.path.getsize(path), 'bytes')

if PREVIEW:
    scene = bpy.context.scene
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=60)
    M['floor'] = material('floor', (.86, .87, .86), 0, .8)
    obj('floor', bm, 'floor', None, (0, 0, -3.2))
    world = bpy.data.worlds.new('w'); scene.world = world; world.use_nodes = True
    next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (.8, .83, .84, 1)
    light = bpy.data.lights.new('key', 'AREA'); light.energy = 2600; light.size = 7
    key = bpy.data.objects.new('key', light); bpy.context.collection.objects.link(key); key.location = (-6, -9, 13)
    key.rotation_euler = (Vector((0, 0, 0)) - key.location).to_track_quat('-Z', 'Y').to_euler()
    cam = bpy.data.cameras.new('cam'); cam.lens = 42
    eye = bpy.data.objects.new('cam', cam); bpy.context.collection.objects.link(eye); eye.location = (4, -24, 13)
    eye.rotation_euler = (Vector((0, 0, 0)) - eye.location).to_track_quat('-Z', 'Y').to_euler()
    scene.camera = eye; scene.render.engine = 'CYCLES'; scene.cycles.samples = 40; scene.cycles.use_denoising = True
    try:
        prefs = bpy.context.preferences.addons['cycles'].preferences
        prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
        for d in prefs.devices: d.use = True
        scene.cycles.device = 'GPU'
    except Exception as error:
        print('CPU render', error)
    scene.render.resolution_x, scene.render.resolution_y = 1600, 900
    for kit, names in KITS.items():
        for other in KITS.values():
            for name in other: bpy.data.objects[name].location = (0, 0, -100)
        x, y = -9.0, 4.5
        for name in names:
            pts = [o.matrix_world.inverted() and (o.matrix_local @ Vector(c)) for o in family(name) if o.type == 'MESH' for c in o.bound_box]
            lo, hi = min(p.x for p in pts), max(p.x for p in pts)
            if x + hi - lo > 10: x, y = -9.0, y - 4.2
            bpy.data.objects[name].location = (x - lo, y, -min(p.z for p in pts) - 3.1); x += hi - lo + .6
        scene.render.filepath = os.path.join(PREVIEW, f'kit-{kit}.png')
        bpy.ops.render.render(write_still=True)
