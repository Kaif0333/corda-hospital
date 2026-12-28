"""Heart, stage 1: real scan geometry (Human Reference Atlas, CC BY 4.0) + grown surface vessels + fat in the grooves -> one UV-mapped mesh with a 'part' id per face."""
import bpy, re, random, math, numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
R = 'C:/Users/hp/Downloads/website-2/'
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
for f in ('heart', 'vessels'): bpy.ops.import_scene.gltf(filepath=f'{R}assets-src/hra/{f}.glb')
RULES = [  # (part, pattern, target triangles)
 ('LV', r'left_ventricle$', 26000), ('RV', r'right_ventricle$', 26000), ('septum', r'interventricular_septum', 7000), ('LA', r'left_cardiac_atrium', 12000), ('RA', r'right_cardiac_atrium', 14000),
 ('papillary', r'papillary', 6000), ('valve_aortic', r'aortic_valve', 3000), ('valve_pulmonary', r'pulmonary_valve', 3000), ('valve_mitral', r'mitral_valve', 4000), ('valve_tricuspid', r'tricuspid_valve', 4000),
 ('aorta', r'ascending_aorta|aortic_arch|brachiocephalic_artery|carotid_artery|subclavian_artery|descending_aorta_a', 15000), ('pulmonary', r'pulmonary_(artery|trunk)', 9000), ('pulmonary_veins', r'pulmonary_vein', 7000), ('vena_cava', r'superior_vena_cava', 5000),
 ('coronary_arteries', r'coronary_artery|descending_artery|circumflex|marginal_(branch|artery)$|diagonal|posterior_left_ventricular', 16000), ('coronary_veins', r'cardiac_vein|coronary_sinus|marginal_vein|oblique_vein|posterior_vein_of_left', 12000)]
parts = {}
for o in [o for o in bpy.data.objects if o.type == 'MESH']:
    n = re.sub(r'\.\d+$', '', o.name)
    p = next((p for p, pat, _ in RULES if re.search(pat, n) and 'Drummond' not in n), None)
    if p: parts.setdefault(p, []).append(o)
    else: bpy.data.objects.remove(o)
def join(obs, name):
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in obs: o.select_set(True); o.data = o.data.copy() if o.data.users > 1 else o.data
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; o.parent = None
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o.data.materials.clear(); return o
def mod(o, kind, **kw):
    m = o.modifiers.new('m', kind)
    for k, v in kw.items(): setattr(m, k, v)
    bpy.context.view_layer.objects.active = o
    for x in bpy.context.selected_objects: x.select_set(False)
    o.select_set(True); bpy.ops.object.modifier_apply(modifier=m.name)
def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)
P = {k: join(v, k) for k, v in parts.items()}
for k, o in P.items(): mod(o, 'WELD', merge_threshold=1e-5)
# trim the long vessels
for k, zmax, zmin in (('aorta', .556, .425), ('vena_cava', .528, None)):
    o = P[k]; bpy.context.view_layer.objects.active = o
    for x in bpy.context.selected_objects: x.select_set(False)
    o.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
    for z, up in ((zmax, True), (zmin, False)):
        if z is None: continue
        bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.bisect(plane_co=(0, 0, z), plane_no=(0, 0, 1), clear_outer=up, clear_inner=not up)
    bpy.ops.object.mode_set(mode='OBJECT')
for k in ('LV', 'RV', 'LA', 'RA'): mod(P[k], 'SUBSURF', levels=1, render_levels=1)
# --- where the main coronaries run
cor = [o.matrix_world @ v.co for k in ('coronary_arteries', 'coronary_veins') for o in [P[k]] for v in o.data.vertices]
kd = KDTree(len(cor)); [kd.insert(c, i) for i, c in enumerate(cor)]; kd.balance()
def bvh(keys):
    V, F = [], []
    for k in keys:
        b = len(V); V += [v.co.copy() for v in P[k].data.vertices]; F += [[i + b for i in p.vertices] for p in P[k].data.polygons]
    return BVHTree.FromPolygons(V, F)
walls = bvh(('LV', 'RV', 'LA', 'RA')); everything = bvh(('LV', 'RV', 'LA', 'RA', 'aorta', 'pulmonary', 'septum'))
def outer(p, n): return walls.ray_cast(p + n * 4e-4, n, .05)[0] is None
# --- fat: the grooves swell into soft lobes around the vessels
for k in ('LV', 'RV', 'LA', 'RA'):
    me = P[k].data; fat = np.zeros(len(me.vertices)); new = []
    for v in me.vertices:
        n = v.normal; d = kd.find(v.co)[2]; w = 0
        if d < .013 and outer(v.co, n):
            q = v.co * 1000; w = max(0, 1 - d / (.0075 + .005 * noise.noise(q * .09))); w = w * w * (3 - 2 * w)
            c = noise.voronoi(q * .30)[0]; lobe = min(1, (c[1] - c[0]) * 1.6)
            new.append((v.index, v.co + n * (w * (.0011 + .0013 * lobe + .0006 * noise.noise(q * .5)))))
        elif outer(v.co, n):
            q = v.co * 1000; new.append((v.index, v.co + n * (.00035 * noise.noise(q * .11) + .00012 * noise.noise(q * .42))))
        fat[v.index] = w
    for i, c in new: me.vertices[i].co = c
    a = me.attributes.new('fat', 'FLOAT', 'POINT'); a.data.foreach_set('value', fat); me.update()
# --- small vessels grown over the surface from the main ones
skin = bvh(('LV', 'RV', 'LA', 'RA'))
def grow(p, d, r, L, out, depth=0):
    pts = []; h = .0011
    for i in range(int(L / h)):
        q = p * 1000; j = Vector((noise.noise(q * .16 + Vector((0, 0, 9 * depth))), noise.noise(q * .16 + Vector((31, 0, 0))), noise.noise(q * .16 + Vector((0, 57, 0)))))
        hit = skin.find_nearest(p + d * h)
        if hit[0] is None: break
        c, n = hit[0], hit[1]
        if (c - p).length < h * .2 or not outer(c, n): break
        t = i / max(1, int(L / h)); rr = r * (1 - .72 * t)
        if i > 6 and any((c - x).length < rr * 2.2 for x in taken[-4000::3]): break
        pts.append((c + n * rr * .35, rr)); d2 = (c - p).normalized() + j * .55; d = (d2 - n * d2.dot(n)).normalized(); p = c
        if depth < 3 and i > 4 and random.random() < .085:
            side = random.choice((-1, 1)); b = (d + n.cross(d) * side * random.uniform(.6, 1.1)).normalized(); grow(c, b, rr * .68, L * (1 - t) * random.uniform(.45, .85), out, depth + 1)
    if len(pts) > 4: out.append(pts); taken.extend(c for c, _ in pts)
taken = []; trees = {'coronary_arteries': [], 'coronary_veins': []}
for k, count, r in (('coronary_arteries', 120, .00072), ('coronary_veins', 80, .00082)):
    vs = P[k].data.vertices; made = 0; tries = 0
    while made < count and tries < 900:
        tries += 1; v = random.choice(vs); hit = skin.find_nearest(v.co)
        if hit[0] is None or (hit[0] - v.co).length > .004 or not outer(hit[0], hit[1]): continue
        n = hit[1]; d = Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1) - .5)); d = (d - n * d.dot(n)).normalized()
        b = len(trees[k]); grow(hit[0], d, r * random.uniform(.6, 1.1), random.uniform(.02, .055), trees[k]); made += len(trees[k]) > b
for k, ts in trees.items():
    cu = bpy.data.curves.new(k, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1; cu.bevel_resolution = 1; cu.use_fill_caps = True
    for pts in ts:
        s = cu.splines.new('POLY'); s.points.add(len(pts) - 1)
        for q, (c, r) in zip(s.points, pts): q.co = (*c, 1); q.radius = r
    o = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(o)
    for x in bpy.context.selected_objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target='MESH')
    P[k] = join([P[k], bpy.context.view_layer.objects.active], k); print('GROWN', k, len(ts))
# --- budgets, part ids, one mesh, one UV sheet
for i, (k, _, target) in enumerate(RULES):
    o = P[k]; t = tris(o)
    if k.startswith('coronary'): target = 30000
    if t > target: mod(o, 'DECIMATE', ratio=target / t)
    a = o.data.attributes.new('part', 'INT', 'FACE'); a.data.foreach_set('value', np.full(len(o.data.polygons), i, np.int32))
    print('PART', i, k, tris(o))
H = join(list(P.values()), 'heart'); mod(H, 'TRIANGULATE'); H.data.shade_smooth()
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False)
bpy.ops.uv.smart_project(angle_limit=math.radians(72), island_margin=.0012, area_weight=0, correct_aspect=True, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
H['names'] = [k for k, _, _ in RULES]
bpy.ops.wm.save_as_mainfile(filepath=f'{R}assets-src/work/heart.blend')
bpy.ops.export_scene.gltf(filepath=f'{R}assets-src/work/heart-uv.glb', export_format='GLB', use_selection=True, export_materials='NONE', export_apply=True)
print('TOTAL', tris(H), 'uv layers', len(H.data.uv_layers))
