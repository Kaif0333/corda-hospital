"""Shared steps for every organ: import, group, budget, vessels, look-dev render, bake, export."""
import bpy, re, math, random, sys, os, numpy as np
from mathutils import Vector, noise, Matrix
from mathutils.bvhtree import BVHTree
R = 'C:/Users/hp/Downloads/website-2/'
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def only(o):
    for x in bpy.context.selected_objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o
def hra(*fs):
    for f in fs: bpy.ops.import_scene.gltf(filepath=f'{R}assets-src/hra/{f}.glb')
    return [o for o in bpy.data.objects if o.type == 'MESH']
def join(obs, name):
    for x in bpy.context.selected_objects: x.select_set(False)
    for o in obs:
        if o.data.users > 1: o.data = o.data.copy()
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; m = o.matrix_world.copy(); o.parent = None; o.matrix_world = m; o.name = name
    only(o); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return o
def group(obs, rules, drop=True):
    g = {}
    for o in obs:
        n = re.sub(r'\.\d+$', '', o.name); p = next((k for k, pat in rules if re.search(pat, n)), None)
        if p: g.setdefault(p, []).append(o)
        elif drop: bpy.data.objects.remove(o)
    out = {}
    for k, v in g.items(): out[k] = join(v, k); out[k].data.materials.clear()
    return out
def mod(o, kind, **kw):
    only(o); m = o.modifiers.new('m', kind)
    for k, v in kw.items(): setattr(m, k, v)
    bpy.ops.object.modifier_apply(modifier=m.name)
def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)
def budget(o, n):
    t = tris(o)
    if t > n: mod(o, 'DECIMATE', ratio=n / t)
    return o
def bvh(obs):
    V, F = [], []
    for o in obs:
        b = len(V); V += [v.co.copy() for v in o.data.vertices]; F += [[i + b for i in p.vertices] for p in o.data.polygons]
    return BVHTree.FromPolygons(V, F)
def grow(surface, starts, r, L, step, seed=1, branch=.085, depth=3, sink=.35, wander=.55, name='vessels', spread=2.2, inside=None, shallow=None):
    """Branching vessels that creep over a surface. starts = [(point, direction or None)]."""
    random.seed(seed); taken, trees = [], []
    def go(p, d, r, L, k):
        pts = []; N = int(L / step)
        for i in range(N):
            q = p / step; j = Vector((noise.noise(q * .17 + Vector((0, 0, 9 * k + seed))), noise.noise(q * .17 + Vector((31, seed, 0))), noise.noise(q * .17 + Vector((seed, 57, 0)))))
            c, n, _, _ = surface.find_nearest(p + d * step)
            if c is None or (c - p).length < step * .2: break
            if inside and surface.ray_cast(c + n * step * .4, n, inside)[0] is not None: break
            t = i / max(1, N); rr = r * (1 - .72 * t)
            if i > 6 and any((c - x).length < rr * spread for x in taken[-5000::3]): break
            pts.append((c + n * rr * sink, rr)); e = (c - p).normalized() + j * wander; d = (e - n * e.dot(n)).normalized(); p = c
            if k < depth and i > 4 and random.random() < branch:
                b = (d + n.cross(d) * random.choice((-1, 1)) * random.uniform(.6, 1.1)).normalized(); go(c, b, rr * .68, L * (1 - t) * random.uniform(.45, .85), k + 1)
        if len(pts) > 4: trees.append(pts); taken.extend(c for c, _ in pts)
    for p, d in starts:
        c, n, _, _ = surface.find_nearest(p)
        d = d or Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))); d = (d - n * d.dot(n)).normalized(); go(c, d, r * random.uniform(.6, 1.1), L * random.uniform(.5, 1.1), 0)
    return tubes(trees, name)
def tubes(trees, name, res=1):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1; cu.bevel_resolution = res; cu.use_fill_caps = True
    for pts in trees:
        s = cu.splines.new('POLY'); s.points.add(len(pts) - 1)
        for q, (c, r) in zip(s.points, pts): q.co = (*c, 1); q.radius = r
    o = bpy.data.objects.new(name, cu); bpy.context.scene.collection.objects.link(o); only(o); bpy.ops.object.convert(target='MESH'); return bpy.context.view_layer.objects.active
def material(o, m): o.data.materials.clear(); o.data.materials.append(m); o.data.shade_smooth()
def bounds(obs):
    p = np.concatenate([np.array([o.matrix_world @ Vector(c) for c in o.bound_box]) for o in obs]); return Vector(p.min(0)), Vector(p.max(0))
def studio(obs, out, yaw=20, pitch=8, res=800, spp=36, zoom=1.0, target=None, hdr='brown_photostudio_02'):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = spp; s.cycles.use_denoising = True; s.cycles.max_bounces = 6
    s.render.resolution_x = s.render.resolution_y = res; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.render.film_transparent = True
    if not s.world:
        w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; nt = w.node_tree; e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(f'{R}assets-src/hdri/{hdr}.hdr'); bg = nt.nodes.get('Background') or nt.nodes.new('ShaderNodeBackground')
        nt.links.new(e.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .5
    lo, hi = bounds(obs); c = target or (lo + hi) / 2; r = (hi - lo).length / 2; k = r / .1
    if 'key' not in bpy.data.objects:
        for nm, p, size, power, col in (('key', (-.25, -.3, .35), .18, 5, (1, .93, .84)), ('rim', (.35, .25, .15), .2, 7, (1, .75, .5)), ('cool', (-.35, .2, -.1), .2, 2.5, (.5, .85, .9))):
            l = bpy.data.lights.new(nm, 'AREA'); l.size = size * k; l.energy = power * k * k; l.color = col; o = bpy.data.objects.new(nm, l); o.location = c + Vector(p) * k; o.rotation_euler = (-Vector(p)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
        cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(cam); s.camera = cam; cam.data.lens = 85; cam.data.clip_start = .01 * k
    a, b = math.radians(yaw), math.radians(pitch); d = Vector((math.sin(a) * math.cos(b), -math.cos(a) * math.cos(b), math.sin(b))); cam = s.camera
    cam.location = c + d * (r * 5.0 / zoom); cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); s.render.filepath = out; bpy.ops.render.render(write_still=True)

def smooth_fat(o, times=14):
    """Fat fades into the muscle around the vessels instead of ending in a hard edge."""
    at = o.data.attributes['fat']; f = np.zeros(len(at.data), np.float32); at.data.foreach_get('value', f); E = np.zeros(len(o.data.edges) * 2, np.int32); o.data.edges.foreach_get('vertices', E); E = E.reshape(-1, 2); dg = np.bincount(E.ravel(), minlength=len(f)) + 1.
    for _ in range(times): f = (f + np.bincount(E[:, 0], f[E[:, 1]], len(f)) + np.bincount(E[:, 1], f[E[:, 0]], len(f))) / dg
    at.data.foreach_set('value', np.clip(f * 1.15, 0, 1).astype(np.float32))
