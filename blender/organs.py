"""Builds one organ: python -- <organ> <outdir> [preview]. Geometry: Human Reference Atlas and BodyParts3D, both CC BY 4.0."""
import sys; sys.path.insert(0, 'C:/Users/hp/Downloads/website-2/blender')
from organ_kit import *
import tissue as T, bp3d as B
a = sys.argv[sys.argv.index('--') + 1:]; organ, out = a[0], a[1]
reset(); parts = []
def cut(o, z, above=True, fill=True):
    only(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.bisect(plane_co=(0, 0, z), plane_no=(0, 0, 1), clear_outer=above, clear_inner=not above, use_fill=fill); bpy.ops.object.mode_set(mode='OBJECT')
def ribbon(name, pts, w, th, mat, n=36, k=14):
    """A fibrous band through points, w wide and th thick, flaring where it grips the bone."""
    from mathutils.geometry import interpolate_bezier
    P = [Vector(p) for p in pts]; path = []
    for i in range(n):
        f = i / (n - 1) * (len(P) - 1); j = min(int(f), len(P) - 2); u = f - j; a, b, c, d = P[max(j - 1, 0)], P[j], P[j + 1], P[min(j + 2, len(P) - 1)]
        path.append(.5 * ((2 * b) + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    V, F = [], []; out = (path[n // 2] - KC); out.z = 0; out.normalize()
    for i, p in enumerate(path):
        t = (path[min(i + 1, n - 1)] - path[max(i - 1, 0)]).normalized(); side = t.cross(out).normalized(); nn = side.cross(t); e = abs(i / (n - 1) - .5) * 2; g = 1 + .35 * e ** 4
        for q in range(k):
            A = q / k * 2 * math.pi; r = 1 + .06 * noise.noise(Vector((q * .9, i * .12, w * 900))); V.append(p + side * math.cos(A) * w * g * r + nn * math.sin(A) * th * r)
    for i in range(n - 1):
        for q in range(k): F.append((i * k + q, i * k + (q + 1) % k, (i + 1) * k + (q + 1) % k, (i + 1) * k + q))
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return add(o, mat)
def add(o, m, name=None):
    if name: o.name = name
    material(o, m); parts.append(o); return o

if organ == 'brain':
    inner = r'thalam|putamen|pallidus|caudate|hippocamp|amygdal|ventricle|fornix|callosum|claustrum|accumbens|septal|subthal|nigra|red_nucleus|commissure|aqueduct|habenul|pineal|mammill|HTH|geniculate|stria|basal_forebrain|nuclear|nucleus|reuniens|pulvinar|optic_radiation|midline|bed_|central_canal|deep_nuclei|_nuclei'
    g = group(hra('brain'), [('chiasm', 'optic_chiasm|optic_tract|olfactory_(bulb|tract)'), ('thalamus', 'thalamus|pulvinar|HTH|hypothal|geniculate|habenul|midline|reuniens|centromedian|parafascic'), ('hippocampus', 'hippocamp|amygdal|fornix|mammill'), ('basal', 'putamen|pallidus|caudate|accumbens|claustrum'), ('callosum', 'callosum|commissure'), ('drop1', inner), ('cerebellum_L', 'cerebell.*_L$'), ('cerebellum_R', 'cerebell.*_R$'), ('stem', 'pons|pontine|medulla|midbrain|peduncle|colliculus|olive|tegment|pretectal'), ('hemi_L', '_L$'), ('hemi_R', '_R$')])
    bpy.data.objects.remove(g.pop('drop1'))
    budget(g['hemi_L'], 62000); budget(g['hemi_R'], 62000); budget(g['cerebellum_L'], 14000); budget(g['cerebellum_R'], 14000); budget(g['stem'], 9000)
    for k in ('thalamus', 'hippocampus', 'basal', 'callosum'): budget(g[k], 7000)
    cx = T.cortex()
    for s in ('L', 'R'):
        o = g['hemi_' + s]; t = bvh([o]); vs = o.data.vertices; random.seed(3); st = [(random.choice(vs).co.copy(), None) for _ in range(500)]
        st = [x for x in st if t.ray_cast(x[0] + (x[0] - bounds([o])[0].lerp(bounds([o])[1], .5)).normalized() * 1e-3, (x[0] - bounds([o])[0].lerp(bounds([o])[1], .5)).normalized(), .1)[0] is None]
        for nm, m, sd, n in (('artery', T.vessel('artery'), 2, 90), ('vein', T.vessel('vein'), 12, 100)):
            v = grow(t, st[sd * 10:sd * 10 + n], .00085, .085, .0012, sd, .11, 3, .3, .8, f'vessels_{s}_{nm}', 2.2); budget(v, 20000); add(v, m)
        add(o, cx)
    add(g['cerebellum_L'], T.deep((.40, .13, .095), (.54, .24, .18))); add(g['cerebellum_R'], g['cerebellum_L'].data.materials[0]); add(g['stem'], T.deep((.60, .36, .26), (.48, .24, .17)))
    add(g['thalamus'], T.deep((.62, .30, .24), (.74, .44, .34))); add(g['hippocampus'], T.deep((.70, .40, .22), (.80, .55, .34))); add(g['basal'], T.deep((.50, .20, .18), (.62, .30, .25))); add(g['callosum'], T.deep((.84, .74, .60), (.76, .62, .48))); add(g['chiasm'], T.deep((.84, .74, .56), (.78, .64, .44)))
if organ == 'lungs':
    g = group(hra('lung', 'trachea', 'bronchus'), [('cart', 'cartilage'), ('airway', 'bronch(us|i)$|trachea|carina|bronchus_'), ('drop', 'hilum'), ('L_upper', r'(left_(anterior|apical|posterior)_broncho|lingula.*segment)'), ('L_lower', r'left_.*segm'), ('R_middle', r'right_(lateral|medial)_broncho'), ('R_upper', r'right_(anterior|apical|posterior)_broncho'), ('R_lower', r'right_.*segm')])
    if 'drop' in g: bpy.data.objects.remove(g.pop('drop'))
    m = T.lung()
    for k in ('L_upper', 'L_lower', 'R_upper', 'R_middle', 'R_lower'): mod(g[k], 'WELD', merge_threshold=.00012); budget(g[k], 30000); mod(g[k], 'SMOOTH', factor=.4, iterations=2); add(g[k], m)
    # the airway tree keeps branching into the lobes
    lobes = {k: bvh([g[k]]) for k in ('L_upper', 'L_lower', 'R_upper', 'R_middle', 'R_lower')}; air = g['airway']; random.seed(4)
    vs = [v.co.copy() for v in air.data.vertices]; tips = [c for c in vs if (c.z < .50)]; tree = []; vt = []
    def inside(p, t):
        c, n, _, d = t.find_nearest(p); return c is not None and (p - c).dot(n) < -.002
    def twig(p, d, r, L, k, t, dst):
        pts = []; n = int(L / .0016)
        for i in range(n):
            q = p * 160; d = (d + Vector((noise.noise(q), noise.noise(q + Vector((40, 0, 0))), noise.noise(q + Vector((0, 40, 0))))) * .22).normalized(); p = p + d * .0016
            if not inside(p, t): break
            pts.append((p.copy(), r * (1 - .45 * i / n)))
        if len(pts) > 3:
            dst.append(pts)
            if k < 4:
                u = d.orthogonal().normalized(); u.rotate(Matrix.Rotation(random.uniform(0, 6.28), 3, d))
                for s in (-1, 1): twig(pts[-1][0], (d + u * s * random.uniform(.45, .85)).normalized(), r * .66, L * .76, k + 1, t, dst)
    for k, t in lobes.items():
        c = [p for p in tips if inside(p, t)]; lo, hi = bounds([g[k]]); mid = (lo + hi) / 2
        for p in random.sample(c, min(len(c), 26)): twig(p, ((mid - p).normalized() + Vector((random.gauss(0, .8), random.gauss(0, .8), random.gauss(0, .8)))).normalized(), .0017, .024, 0, t, tree); twig(p, Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))).normalized(), .0013, .022, 1, t, vt)
    add(budget(air, 26000), T.airway()); add(budget(g['cart'], 9000), T.cartilage()); add(budget(tubes(tree, 'twigs', 1), 60000), air.data.materials[0]); add(budget(tubes(vt, 'lung_vessels', 1), 34000), T.vessel('artery'))
if organ == 'uterus':
    g = group(hra('uterus', 'ovary-l', 'ovary-r', 'tube-l', 'tube-r'), [('ovary', 'ovary'), ('fimbriae', 'fibria|infundibulum'), ('tubes', 'tube|ostium'), ('drop', 'internal_cervical|external_cervical'), ('cervix', 'cervi|lower_uterine'), ('body', 'uterus|cornua')])
    if 'drop' in g: bpy.data.objects.remove(g.pop('drop'))
    mod(g['ovary'], 'SUBSURF', levels=3, render_levels=3)
    for v in g['ovary'].data.vertices: q = v.co * 1000; v.co += v.normal * (.0009 * noise.noise(q * .16) + .0005 * max(0, .5 - noise.voronoi(q * .22)[0][0]))
    mod(g['body'], 'REMESH', mode='VOXEL', voxel_size=.0006, use_smooth_shade=True); mod(g['body'], 'SMOOTH', factor=.5, iterations=8); budget(g['body'], 40000)
    cut(g['cervix'], .0175, above=False)
    for v in g['tubes'].data.vertices: v.co += v.normal * .0007
    budget(g['ovary'], 14000); body_c = sum(bounds([g['body']]), Vector()) / 2
    for s in (-1, 1):
        tv = [v.co for o in (g['tubes'], g['fimbriae']) for v in o.data.vertices if (v.co.x - body_c.x) * s > .012]; far = max(abs(c.x - body_c.x) for c in tv); rows = []; N = 44; M = 18
        for i in range(N):
            u = i / (N - 1); x = body_c.x + s * (.010 + (far * .93 - .010) * u); near = [c for c in tv if abs(c.x - x) < .0016] or [min(tv, key=lambda c: abs(c.x - x))]; top = min(near, key=lambda c: c.z)
            low = Vector((body_c.x + s * (.004 + .044 * u ** .9), body_c.y + .003, .0225 + .030 * u ** 1.5)); top = Vector((x, top.y, top.z + .0006))
            for j in range(M): w = j / (M - 1); p = top.lerp(low, w); p.y += .0022 * math.sin(u * 17 + w * 2) * math.sin(w * math.pi) + .0012 * noise.noise(p * 260); rows.append(p)
        me = bpy.data.meshes.new('lig'); me.from_pydata(rows, [], [(i * M + j, i * M + j + 1, (i + 1) * M + j + 1, (i + 1) * M + j) for i in range(N - 1) for j in range(M - 1)]); o = bpy.data.objects.new(f'ligament_{"LR"[s < 0]}', me); bpy.context.scene.collection.objects.link(o); mod(o, 'SUBSURF', levels=1, render_levels=1); mod(o, 'SOLIDIFY', thickness=.0008, offset=0); add(o, T.gut((.42, .10, .085), (.60, .23, .18), 2.2))
        lt = bvh([o]); lv = o.data.vertices; random.seed(8 + s); add(grow(lt, [(random.choice(lv).co.copy(), Vector((s, 0, .3))) for _ in range(26)], .0004, .03, .0009, 3, .12, 3, .3, .5, f'v_lig_{"LR"[s < 0]}'), T.vessel('artery' if s > 0 else 'vein'))
    pink = T.deep((.42, .10, .085), (.58, .20, .16)); t = bvh([g['body']]); random.seed(6); vs = g['body'].data.vertices; st = [(random.choice(vs).co.copy(), None) for _ in range(90)]
    add(g['body'], T.gut((.38, .075, .06), (.55, .17, .13), 1.3)); add(g['cervix'], pink); add(g['tubes'], T.gut((.46, .10, .08), (.62, .22, .17), 2)); add(g['fimbriae'], T.deep((.52, .085, .08), (.68, .21, .17))); add(g['ovary'], T.deep((.66, .43, .33), (.54, .25, .19)))
    add(grow(t, st[:50], .00042, .03, .0009, 4, .1, 3, .2, .7, 'v_artery'), T.vessel('artery')); add(grow(t, st[50:], .00045, .03, .0009, 9, .1, 3, .2, .7, 'v_vein'), T.vessel('vein'))
if organ == 'knee':
    g = group(hra('knee-l'), [('patella', 'patella'), ('tibia', 'tibia'), ('fibula', 'fibula'), ('meniscus', 'meniscus'), ('cartilage', 'articular_cartilage'), ('femur', '.')])
    mod(g['femur'], 'WELD', merge_threshold=.0004)
    for k, n in (('femur', 1), ('tibia', 2), ('fibula', 2), ('patella', 3), ('meniscus', 1), ('cartilage', 3)): mod(g[k], 'SUBSURF', levels=n, render_levels=n)
    KC = Vector((.115, .075, -.378)); cut(g['femur'], -.245); cut(g['tibia'], -.515, False); cut(g['fibula'], -.505, False)
    for k in ('femur', 'tibia', 'fibula', 'patella'):
        for v in g[k].data.vertices: q = v.co * 1000; v.co += v.normal * (.00055 * noise.noise(q * .07) + .00022 * noise.noise(q * .3))
    b = T.bone(); m = T.cartilage(); l = T.ligament()
    for k in ('femur', 'tibia', 'fibula', 'patella'): add(budget(g[k], 40000), b)
    # joint cartilage: a pale shell over the lower femur, where it glides
    c = g['femur'].copy(); c.data = g['femur'].data.copy(); bpy.context.scene.collection.objects.link(c); only(c); import bmesh; bm = bmesh.new(); bm.from_mesh(c.data)
    keep = lambda f: (lambda p, n: (p.z < -.352 and n.z < .25 and (n.y < .55 or p.z < -.366)) or (p.z < -.335 and n.y < -.55 and .098 < p.x < .135))(f.calc_center_median(), f.normal)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if not keep(f)], context='FACES'); bmesh.ops.smooth_vert(bm, verts=[v for v in bm.verts if v.is_boundary], factor=.5); bm.to_mesh(c.data); bm.free(); mod(c, 'SOLIDIFY', thickness=-.0016, offset=1); add(c, m, 'cartilage_femur'); bpy.data.objects.remove(g['cartilage'])
    add(g['meniscus'], T.deep((.60, .46, .35), (.72, .60, .48)))
    F = bvh([g['femur']]); TB = bvh([g['tibia']]); PT = bvh([g['patella']]); FB = bvh([g['fibula']]); on = lambda t, *p: t.find_nearest(Vector(p))[0]
    ribbon('acl', [on(F, .128, .094, -.358), (.120, .080, -.370), on(TB, .110, .064, -.386)], .0052, .0034, l); ribbon('pcl', [on(F, .106, .070, -.362), (.112, .092, -.372), on(TB, .116, .106, -.392)], .0056, .0038, l)
    ribbon('mcl', [on(F, .070, .080, -.350) , on(F, .072, .078, -.366) + Vector((-.002, 0, 0)), on(TB, .078, .078, -.392) + Vector((-.0025, 0, 0)), on(TB, .088, .074, -.440)], .0068, .0019, l); ribbon('lcl', [on(F, .165, .085, -.350), (.1665, .094, -.376), on(FB, .162, .104, -.402)], .0034, .0024, l)
    ribbon('patellar_tendon', [on(PT, .126, .022, -.374), (.122, .020, -.392), (.118, .034, -.412), on(TB, .114, .040, -.432)], .0088, .0028, l); ribbon('quadriceps_tendon', [on(PT, .126, .024, -.332), (.125, .026, -.312), (.124, .034, -.285), (.123, .043, -.250)], .0095, .0034, l)
if organ == 'gut':
    m = T.gut(); ob = lambda n, *k, **kw: B.obj(n, B.files(*k, **kw))
    liver = [f for f in B.files('liver') if 'segment' in B.LEAF[f][1] and 'hepatovenous' in B.LEAF[f][1] or 'caudate lobe of liver' == B.LEAF[f][1]]
    L = B.obj('liver', liver); mod(L, 'REMESH', mode='VOXEL', voxel_size=.0014, use_smooth_shade=True); mod(L, 'SMOOTH', factor=.5, iterations=6); budget(L, 34000)
    st = ob('stomach', 'stomach'); es = ob('esophagus', 'esophagus'); du = ob('duodenum', 'duodenum'); si = ob('small_intestine', 'small intestine', minus=('duodenum',)); sp = ob('spleen', 'spleen'); gb = ob('gallbladder', 'gallbladder')
    for o, k in ((st, 2), (es, 1), (du, 1), (si, 1), (sp, 2), (gb, 1)): mod(o, 'SUBSURF', levels=k, render_levels=k)
    cut(es, 1.215); li = budget(ob('large_intestine', 'large intestine'), 40000); pa = budget(B.obj('pancreas', [f for f in B.files('pancreas') if 'duct' not in B.LEAF[f][1]]), 12000)
    add(L, T.liver()); add(st, T.gut((.50, .15, .12), (.66, .29, .22), .8)); add(es, T.gut((.44, .11, .09), (.58, .22, .17))); add(du, T.gut((.52, .18, .11), (.66, .30, .20))); add(si, T.gut((.54, .15, .12), (.72, .32, .25), 1.2)); add(li, T.gut((.42, .135, .085), (.60, .27, .175), .9)); add(gb, T.deep((.05, .10, .02), (.12, .17, .035))); add(pa, T.deep((.62, .32, .14), (.74, .46, .24))); add(sp, T.deep((.13, .014, .022), (.22, .03, .038)))
print('ORGAN', organ, sum(tris(o) for o in parts), {o.name: tris(o) for o in parts})
if parts:
    bpy.ops.wm.save_as_mainfile(filepath=f'{R}assets-src/work/{organ}.blend')
    show = [o for o in parts if not (organ == 'lungs' and o.name in ('twigs', 'lung_vessels'))]
    studio(show, f'{out}/{organ}.png', *({'brain': (62, 14), 'lungs': (14, 6), 'uterus': (8, 6), 'gut': (10, 4), 'knee': (24, 6)}.get(organ, (20, 8))), res=640, spp=20, zoom={'brain': 1.1, 'uterus': 1.02, 'knee': 1.15}.get(organ, 1.35))
