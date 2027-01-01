"""Draws the props of the roleplay characters as real 3D objects (Blender, `pip install bpy pillow numpy`).
  python scripts/make_character_props.py OUT_DIR shades            every view of the shades, one PNG each (shades 0/3, 1/3, 2/3 = in three parts at once)
  python scripts/make_character_props.py OUT_DIR shades 12 0       one view: yaw 12, pitch 0 (degrees)
  python scripts/make_character_props.py OUT_DIR chain
  python scripts/make_character_props.py OUT_DIR pack DEST_DIR     puts the shades views in one picture, adds the soft shadows
Units: 1 = the distance between the eyes. 0,0,0 = the middle between the eyes. x = right in the picture, z = up, the face looks to -y.
Yaw + = the face turns to the right of the picture, pitch + = it looks down. No green anywhere, also not in reflections:
the streamer sits in front of a green screen. Keep YAWS, PITCHES and the sizes the same as in site/assets/characters/aura-seth/art.json."""
import sys, math, pathlib
YAWS, PITCHES = list(range(-36, 37, 6)), list(range(-18, 19, 9))
SHADES = dict(w=3.3, h=1.5, px=704)                                # picture size in units, and its width in pixels
CHAIN = dict(w=2.6, h=2.1, px=640)


def scene(size):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; r = s.render
    r.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 40; s.cycles.use_denoising = True
    s.cycles.max_bounces = 6; r.film_transparent = True; r.use_persistent_data = True
    r.resolution_x = size['px']; r.resolution_y = round(size['px'] * size['h'] / size['w'])
    r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'
    w = bpy.data.worlds.new('w'); s.world = w
    w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.10, .10, .115, 1)
    dist = 11                                                       # a webcam at arm's length
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(cam); s.camera = cam
    cam.location = (0, -dist, 0); cam.rotation_euler = (math.pi / 2, 0, 0)
    cam.data.sensor_width = 36; cam.data.lens = 36 * dist / size['w']
    def light(loc, target, sx, sy, power, colour):
        from mathutils import Vector
        d = bpy.data.lights.new('l', 'AREA'); d.shape = 'RECTANGLE'; d.size = sx; d.size_y = sy; d.energy = power; d.color = colour
        o = bpy.data.objects.new('l', d); s.collection.objects.link(o); o.location = loc
        o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    light((-4.5, -7, 5), (0, 0, 0), 4.5, 2.2, 900, (1, .98, .95))   # window, upper left
    light((6, -4, 1.5), (0, 0, 0), .9, 5, 330, (.86, .9, 1))        # thin strip on the right
    light((0, -8, -4), (0, 0, 0), 6, 1.2, 130, (.95, .92, 1))       # the monitor below
    light((0, 3, 6), (0, 0, 0), 5, 2, 260, (1, .95, .9))            # edge light from behind
    return bpy, s


def material(bpy, name, colour, metal, rough, coat=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*colour, 1); p.inputs['Metallic'].default_value = metal; p.inputs['Roughness'].default_value = rough
    p.inputs['Coat Weight'].default_value = coat; p.inputs['Coat Roughness'].default_value = .03
    return m


def tube(bpy, s, pts, radius, mat, cyclic=False, parent=None, squash=None):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = radius; c.bevel_resolution = 5; c.resolution_u = 6
    sp = c.splines.new('NURBS'); sp.points.add(len(pts) - 1); sp.use_cyclic_u = cyclic; sp.use_endpoint_u = not cyclic; sp.order_u = 4
    for q, p in zip(sp.points, pts): q.co = (*p, 1)
    o = bpy.data.objects.new('t', c); c.materials.append(mat); s.collection.objects.link(o); o.parent = parent
    if squash: o.scale = squash
    return o


def holdout(bpy, s, loc, scale, parent=None, box=False):
    """the head or neck: not drawn, but it hides what is behind it"""
    if box: bpy.ops.mesh.primitive_cube_add(size=2, location=loc)
    else: bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=1, location=loc)
    o = bpy.context.object
    o.scale = scale; o.is_holdout = True; o.parent = parent
    for a in ('visible_glossy', 'visible_diffuse', 'visible_shadow'): setattr(o, a, False)


def wrap(x): return -.30 + .15 * x * x                              # the front bends back around the face


def outline(side, n=72, grow=0.):
    """a big soft square lens, a little wider at the top"""
    pts = []
    for i in range(n):
        a = 2 * math.pi * i / n; c, q = math.cos(a), math.sin(a); e = 2 / 3.3
        x = math.copysign(abs(c) ** e, c) * (.515 + grow); z = math.copysign(abs(q) ** e, q) * (.475 + grow)
        x *= 1 + .07 * z / .475 * (1 if c * side > 0 else .25)       # the outer upper corner reaches out
        z += .035 * (x * side) - (.05 if q < 0 else 0) * (1 - abs(c))
        pts.append((side * .575 + x, z - .07))
    return pts


def shades(out, views):
    bpy, s = scene(SHADES); root = bpy.data.objects.new('root', None); s.collection.objects.link(root)
    gold = material(bpy, 'gold', (.95, .60, .19), 1, .16); lens = material(bpy, 'lens', (.006, .006, .008), 0, .08, 1); tip = material(bpy, 'tip', (.012, .010, .010), 0, .25, .6)
    for side in (-1, 1):
        o = outline(side); cx, cz = side * .575, -.07
        rings, verts, faces = 9, [], []
        for r in range(rings + 1):                                   # a slightly domed lens
            k = r / rings
            for x, z in o:
                X, Z = cx + (x - cx) * k, cz + (z - cz) * k
                verts.append((X, wrap(X) - .075 * (1 - k * k), Z))
        n = len(o)
        for r in range(rings):
            for i in range(n): faces.append((r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i))
        m = bpy.data.meshes.new('lens'); m.from_pydata(verts, [], faces); m.materials.append(lens)
        for p in m.polygons: p.use_smooth = True
        ob = bpy.data.objects.new('lens', m); s.collection.objects.link(ob); ob.parent = root
        tube(bpy, s, [(x, wrap(x) - .012, z) for x, z in o], .026, gold, True, root)
        hx = side * 1.135
        tube(bpy, s, [(side * 1.07, wrap(1.07) - .02, .20), (hx, wrap(1.1), .20), (side * 1.20, .05, .19), (side * 1.235, .45, .17), (side * 1.235, .72, .15)], .030, gold, False, root)
        tube(bpy, s, [(side * 1.235, .70, .15), (side * 1.235, .80, .14), (side * 1.23, .95, .12), (side * 1.20, 1.1, .09)], .042, tip, False, root)
    tube(bpy, s, [(-.125, wrap(.1) - .005, .205), (-.05, wrap(0) - .03, .235), (.05, wrap(0) - .03, .235), (.125, wrap(.1) - .005, .205)], .026, gold, False, root)
    tube(bpy, s, [(-.075, wrap(.1) - .005, .03), (-.03, wrap(0) - .03, .075), (.03, wrap(0) - .03, .075), (.075, wrap(.1) - .005, .03)], .024, gold, False, root)
    holdout(bpy, s, (0, 1.42, .1), (1.19, 1.5, 1.9), root)
    holdout(bpy, s, (0, 1.4, .1), (1.20, 1.15, 1.6), root, True)     # the far arm never looks past the face
    for yaw, pitch in views:
        root.rotation_euler = (math.radians(pitch), 0, math.radians(yaw)); s.render.filepath = str(out / f'shades_{yaw}_{pitch}.png'); bpy.ops.render.render(write_still=True)


def chain(out):
    bpy, s = scene(CHAIN); from mathutils import Vector, Matrix
    gold = material(bpy, 'gold', (.93, .56, .15), 1, .2)
    def at(t):                                                       # t from -1 (one side of the neck) over the chest to 1
        a = t * math.pi * .56
        return Vector((.90 * math.sin(a) * (1 - .12 * math.cos(a)), .35 - .62 * math.cos(a), .18 - 1.15 * (.5 + .5 * math.cos(a)) ** 2))
    P = [at(i / 2000 * 2 - 1) for i in range(2001)]; L = [0]
    for a, b in zip(P, P[1:]): L.append(L[-1] + (b - a).length)
    n = round(L[-1] / .118); step = L[-1] / n; j = 0; proto = None
    for i in range(n + 1):
        while j < 1999 and L[j + 1] < i * step: j += 1
        p = P[j]; T = (P[min(2000, j + 8)] - P[max(0, j - 8)]).normalized(); out_ = Vector((p.x * .8, p.y - .45, .25)).normalized()
        N = (out_ - T * out_.dot(T)).normalized(); B = T.cross(N)
        if proto is None:
            pts = [(.118 * math.copysign(abs(math.cos(a)) ** .8, math.cos(a)), .078 * math.copysign(abs(math.sin(a)) ** .8, math.sin(a)), .018 * math.sin(2 * a)) for a in [2 * math.pi * k / 24 for k in range(24)]]
            proto = tube(bpy, s, pts, .034, gold, True); o = proto
        else: o = bpy.data.objects.new('link', proto.data); s.collection.objects.link(o)
        o.matrix_world = Matrix.Translation(p + Vector((0, 0, .55))) @ Matrix((T, B, N)).transposed().to_4x4() @ Matrix.Rotation(math.radians(33), 4, 'X')   # every link lies over the next: a curb chain
    holdout(bpy, s, (0, .55, 1.15), (.80, .78, 1.15))
    s.render.filepath = str(out / 'chain.png'); bpy.ops.render.render(write_still=True)


def soften(im, unit, down, blur, dark, inside):
    """a soft shadow on the skin or the clothes right under the prop. inside(x, y) = 0 to 1 keeps it off everything else (green screen!)"""
    import numpy as np
    from PIL import Image, ImageChops, ImageFilter
    w, h = im.size; a = ImageChops.offset(im.getchannel('A'), 0, round(down * unit)).filter(ImageFilter.GaussianBlur(blur * unit))
    y, x = np.mgrid[0:h, 0:w]; m = inside((x - w / 2) / unit, (y - h / 2) / unit)
    under = Image.new('RGBA', im.size, (26, 14, 10, 0)); under.putalpha(Image.fromarray((np.asarray(a) * m * dark).clip(0, 255).astype('uint8')))
    return Image.alpha_composite(under, im)


def pack(out, dest):
    """all views in one picture, the chain, both with their shadow → site/assets/characters/aura-seth"""
    import numpy as np
    from PIL import Image
    dest = pathlib.Path(dest); w = SHADES['px']; h = round(w * SHADES['h'] / SHADES['w']); unit = w / SHADES['w']; im = Image.new('RGBA', (w * len(YAWS), h * len(PITCHES)))
    for r, p in enumerate(PITCHES):
        for c, y in enumerate(YAWS):
            mid = .9 * math.sin(math.radians(y)) * -1                # the middle of the head moves away from where the face points
            face = lambda X, Y: np.clip((1 - np.hypot((X - mid * .55) / .98, (Y - .25) / 1.25)) * 5, 0, 1) * np.clip((.72 - Y) * 6, 0, 1)
            im.paste(soften(Image.open(out / f'shades_{y}_{p}.png'), unit, .075, .05, .5, face), (c * w, r * h))
    im.save(dest / 'shades.webp', quality=86, alpha_quality=92, method=6)
    u = CHAIN['px'] / CHAIN['w']; chest = lambda X, Y: np.clip((1 - np.abs(X) / .78) * 5, 0, 1) * np.clip((Y + .1) * 4, 0, 1)
    im = Image.open(out / 'chain.png'); top = im.getbbox()[1]; fade = np.clip((np.arange(im.height) - top) / (.28 * u), 0, 1)[:, None]      # the ends go behind the neck
    im.putalpha(Image.fromarray((np.asarray(im.getchannel('A')) * fade).astype('uint8')))
    soften(im, u, .06, .045, .5, chest).save(dest / 'chain.webp', quality=90, alpha_quality=95, method=6)
    print(im.size, [(f.name, f.stat().st_size // 1024) for f in dest.glob('*.webp')])


if __name__ == '__main__':
    out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True); what = sys.argv[2]; rest = sys.argv[3:]
    if what == 'chain': chain(out)
    elif what == 'pack': pack(out, rest[0])
    elif len(rest) == 2: shades(out, [(int(rest[0]), int(rest[1]))])
    else:
        i, n = map(int, (rest or ['0/1'])[0].split('/')); shades(out, [(y, p) for y in YAWS for p in PITCHES][i::n])
