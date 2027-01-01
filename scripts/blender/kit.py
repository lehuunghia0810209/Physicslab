"""Modelling helpers and materials shared by the instrument kits (build-field-kit.py, build-lab-kit.py).
One Blender unit is 0.1 m, z is up; files are exported z-up so scene axes are the physics axes.
"""
import bpy, bmesh, math
from mathutils import Matrix, Vector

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


def join(moving=()):
    """Join static siblings that share a parent and a material, so each instrument is a few draw calls."""
    groups = {}
    for o in [o for o in bpy.data.objects if o.type == 'MESH' and o.name.split('.')[0] not in moving and o.data.users == 1]:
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
