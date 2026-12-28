"""Studio pictures of single organs on a transparent ground.  python -- <outdir> <size> <spp> <organ,organ>"""
import sys, time; sys.path.insert(0, 'C:/Users/hp/Downloads/website-2/blender')
from organ_kit import *
import tissue as T
a = sys.argv[sys.argv.index('--') + 1:]; OUT, SIZE, SPP, ORGANS = a[0], int(a[1]), int(a[2]), a[3].split(','); os.makedirs(OUT, exist_ok=True)
YAW = dict(heart=0, brain=62, knee=28, uterus=4, cell=0, gut=6, lungs=10)

def dress_heart(H):
    names = list(H['names']); myo, fl, vv, pu = T.myocardium(), T.flesh(), T.valve(), T.vessel('pulmonary')
    mp = dict(LV=myo, RV=myo, LA=myo, RA=myo, septum=fl, papillary=fl, aorta=T.vessel('aorta'), pulmonary=pu, pulmonary_veins=pu, vena_cava=pu, coronary_arteries=T.vessel('artery'), coronary_veins=T.vessel('vein'))
    ms = [mp.get(n, vv) for n in names]; uq = list(dict.fromkeys(ms)); H.data.materials.clear(); [H.data.materials.append(m) for m in uq]
    p = np.zeros(len(H.data.polygons), np.int32); H.data.attributes['part'].data.foreach_get('value', p); H.data.polygons.foreach_set('material_index', np.array([uq.index(m) for m in ms], np.int32)[p]); H.data.shade_smooth(); smooth_fat(H)

def build_knee():
    """Whole femur, tibia, fibula and patella (BodyParts3D), sawn cleanly above and below the joint, with cartilage only where the bones meet."""
    import bmesh, bp3d
    from mathutils import bvhtree
    bpy.ops.wm.read_factory_settings(use_empty=True)
    n = T.N('knee'); base = n.mix(n.ramp(n.noise(18, 6, .62), .3, .7), (.70, .56, .36), (.50, .34, .19)); st = n.noise(130, 4, .6, 0, n.stretch(6, 6, .7)); base = n.mix(n.ramp(st, .5, .75, 0, .35), base, (.80, .68, .48)); base = n.mix(n.ramp(n.noise(120, 6, .7, 1.2), .52, .82, 0, .6), base, (.32, .17, .08)); base = T.cavity(n, .75, (.26, .12, .05), base, .010)
    cart = n.ramp(n.math('ADD', n.attr('cart'), n.math('MULTIPLY', n.math('SUBTRACT', n.noise(150, 4), .5), .22)), .40, .62); cut = n.attr('cut'); core = n.ramp(n.attr('core'), .16, .30)
    marrow = n.mix(n.ramp(n.voro(900, 'F1', n.warp(300, .002)), .15, .6), (.62, .34, .22), (.36, .10, .07)); base = n.mix(cart, base, (.72, .77, .77)); base = n.mix(n.math('MULTIPLY', cut, core), n.mix(cut, base, (.86, .78, .64)), marrow)
    rough = n.mix(cart, n.ramp(n.noise(60, 4), .3, .7, .36, .56), .13); h = n.math('MULTIPLY', n.math('ADD', n.math('MULTIPLY', st, .5), n.math('MULTIPLY', n.noise(260, 5, .7), .4)), n.math('SUBTRACT', 1, n.math('MULTIPLY', cart, .93)))
    mat = n.done(base, rough, h, .0009, .14, (1, .6, .4), .003, .15)
    fem, tib, fib, pat = [bp3d.obj(k, [f]) for k, f in (('femur', 'FJ3365'), ('tibia', 'FJ3387'), ('fibula', 'FJ3366'), ('patella', 'FJ3381'))]
    joint = max(v.co.z for v in tib.data.vertices); obs = [fem, tib, fib, pat]
    for o, z, up in ((fem, joint + .098, 1), (tib, joint - .104, -1), (fib, joint - .104, -1)):
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z), plane_no=(0, 0, up), clear_outer=True); bmesh.ops.holes_fill(bm, edges=[e for e in r['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]); bm.to_mesh(o.data); bm.free(); o['z'] = z
    for o in obs:
        m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .0008; m = o.modifiers.new('s', 'SMOOTH'); m.iterations = 7; m.factor = .5
        bpy.context.view_layer.objects.active = o; o.select_set(True); [bpy.ops.object.modifier_apply(modifier=k) for k in ('r', 's')]; o.select_set(False); material(o, mat)
    tree = {o.name: bvhtree.BVHTree.FromPolygons([v.co for v in o.data.vertices], [p.vertices for p in o.data.polygons]) for o in obs}
    for o in obs:
        near = {'femur': ('tibia', 'patella'), 'tibia': ('femur',), 'patella': ('femur',)}.get(o.name, ()); me = o.data; k = len(me.vertices); c, q, r = np.zeros(k), np.zeros(k), np.zeros(k); z = o.get('z')
        if z is not None: ring = np.array([v.co[:] for v in me.vertices if abs(v.co.z - z) < .002]); mid = (ring.min(0) + ring.max(0)) / 2; wide = (ring.max(0) - ring.min(0))[:2].min() / 2
        for i, v in enumerate(me.vertices):
            for t in near:
                hit = tree[t].find_nearest(v.co, .03)
                if hit[0] is None: continue
                away = (hit[0] - v.co).normalized().dot(v.normal); reach = .017 if t == 'patella' or o.name == 'patella' else .013
                c[i] = max(c[i], (1 - hit[3] / reach) * 1.5 * min(1, max(0, away * 1.6 + .25)))
            if z is not None and abs(v.co.z - z) < .0016 and abs(v.normal.z) > .8: q[i] = 1; r[i] = max(0, 1 - (v.co.xy - Vector(mid[:2])).length / wide)
        e = np.zeros(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2); deg = np.bincount(e.ravel(), minlength=k).clip(1)
        for _ in range(9): c = c * .4 + .6 * (np.bincount(e[:, 0], c[e[:, 1]], k) + np.bincount(e[:, 1], c[e[:, 0]], k)) / deg
        for name, val in (('cart', c.clip(0, 1)), ('cut', q), ('core', r)): me.attributes.new(name, 'FLOAT', 'POINT').data.foreach_set('value', val.astype(np.float32))
    return obs

for organ in ORGANS:
    t0 = time.time(); build_knee() if organ == 'knee' else bpy.ops.wm.open_mainfile(filepath=f'{R}assets-src/work/{organ}.blend'); s = bpy.context.scene
    obs = [o for o in bpy.data.objects if o.type == 'MESH' and len(o.data.polygons)]; [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type != 'MESH']
    if organ == 'heart': dress_heart(obs[0])
    if organ == 'lungs': gone = [o for o in obs if o.name in ('twigs', 'lung_vessels')]; obs = [o for o in obs if o not in gone]; [bpy.data.objects.remove(o) for o in gone]
    lo, hi = bounds(obs); c = (lo + hi) / 2; piv = bpy.data.objects.new('piv', None); s.collection.objects.link(piv); bpy.context.view_layer.update()
    for o in obs: m = o.matrix_world.copy(); o.parent = piv; o.matrix_world = Matrix.Translation(-c) @ m
    piv.rotation_euler = (0, 0, math.radians(YAW[organ])); bpy.context.view_layer.update(); lo, hi = bounds(obs); u = max(hi.z - lo.z, hi.x - lo.x) / .86; piv.location = -(lo + hi) / 2
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes.get('Background') or nt.nodes.new('ShaderNodeBackground'); e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(f'{R}assets-src/hdri/studio_small_08.hdr'); nt.links.new(e.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .30
    def area(p, size, power, col):
        l = bpy.data.lights.new('L', 'AREA'); l.size = size * u; l.energy = power * u * u; l.color = col; o = bpy.data.objects.new('L', l); v = Vector(p) * u; o.location = v; o.rotation_euler = (-v).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
    area((-1.1, -1.7, 1.5), .8, 58, (1, .96, .90)); area((1.3, .9, .5), .7, 52, (.78, .94, 1)); area((-1.3, .9, .2), .7, 22, (.80, 1, .94)); area((.9, -1.6, -.6), 1.2, 7, (.85, .97, 1))
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(cam); s.camera = cam; cam.data.lens = 100; cam.data.clip_start = .01 * u; cam.data.sensor_width = 36; loc = Vector((0, -100 / 36 * u * 1.02, (.62 if organ == 'knee' else .10) * u)); cam.location = loc; cam.rotation_euler = (-loc).to_track_quat('-Z', 'Y').to_euler()
    s.render.engine = 'CYCLES'; k = s.cycles; k.samples = SPP; k.use_denoising = True; k.max_bounces = 6; k.sample_clamp_indirect = 6; s.render.resolution_x = s.render.resolution_y = SIZE; s.render.film_transparent = True; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    k.device = 'GPU'; s.render.filepath = f'{OUT}/{organ}.png'; bpy.ops.render.render(write_still=True); print('ORGAN', organ, round(time.time() - t0), 's', flush=True)
