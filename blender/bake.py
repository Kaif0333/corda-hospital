"""Bakes one organ for the web: python -- <organ> <size>. Colour (with fold shading), normal and AO/roughness sheets, plus a GLB whose parts stay separate so they can be picked and moved."""
import sys, time; sys.path.insert(0, 'C:/Users/hp/Downloads/website-2/blender')
from organ_kit import *
import tissue as T
a = sys.argv[sys.argv.index('--') + 1:]; organ, size = a[0], int(a[1]); t0 = time.time(); OUT = f'{R}assets-src/work/web'; os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=f'{R}assets-src/work/{organ}.blend'); s = bpy.context.scene
THIN = re.compile(r'^(vessels|v_|coronary|twigs|lung_vessels)')
if organ == 'heart':
    H = bpy.data.objects['heart']; names = list(H['names']); smooth_fat(H); only(H)
    myo, fl = T.myocardium(), T.flesh(); mats = {'LV': myo, 'RV': myo, 'LA': myo, 'RA': myo, 'septum': fl, 'papillary': fl, 'aorta': T.vessel('aorta'), 'pulmonary': T.vessel('pulmonary'), 'coronary_arteries': T.vessel('artery'), 'coronary_veins': T.vessel('vein')}
    mats['pulmonary_veins'] = mats['vena_cava'] = mats['pulmonary']; vv = T.valve(); H.data.materials.clear()
    for i, n in enumerate(names): m = bpy.data.materials.new(f'p{i}'); H.data.materials.append(m)
    pid = np.zeros(len(H.data.polygons), np.int32); H.data.attributes['part'].data.foreach_get('value', pid); H.data.polygons.foreach_set('material_index', pid)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT')
    P = {}
    for o in [o for o in bpy.data.objects if o.type == 'MESH']:
        n = names[int(o.data.materials[0].name[1:])]; o.name = n; o.data.materials.clear(); o.data.materials.append(mats.get(n, vv)); P[n] = o
    ctr = lambda o: sum((v.co for v in o.data.vertices), Vector()) / len(o.data.vertices)
    m, tr = ctr(P['valve_mitral']), ctr(P['valve_tricuspid']); apex = max((v.co for v in P['LV'].data.vertices), key=lambda c: (c - m).length); no = (tr - m).cross(apex - m).normalized(); no = no if no.y < 0 else -no
    # four-chamber plane: both valves and the tip of the heart lie on it
    import bmesh
    def halve(o, fill):
        n = o.name; src = o.data; made = []
        for front in (True, False):
            bm = bmesh.new(); bm.from_mesh(src); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5)
            r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=m, plane_no=no, clear_inner=front, clear_outer=not front)
            for f in bm.faces: f.material_index = 0; f.smooth = True
            k = 0
            if fill:
                cut = [g for g in r['geom_cut'] if isinstance(g, bmesh.types.BMEdge)]; deg = {}
                for e in cut:
                    for v in e.verts: deg[v] = deg.get(v, 0) + 1
                loose = [v for v, d in deg.items() if d == 1]
                while len(loose) > 1:  # scan holes leave the outline open: join the nearest loose ends
                    v = loose.pop(); w = min(loose, key=lambda x: (x.co - v.co).length); loose.remove(w); cut.append(bm.edges.get((v, w)) or bm.edges.new((v, w)))
                fs = [f for f in bmesh.ops.triangle_fill(bm, use_beauty=True, edges=cut)['geom'] if isinstance(f, bmesh.types.BMFace)]; k = len(fs); want = -no if front else no
                for f in fs:
                    f.material_index = 1; f.smooth = False
                    if f.normal.dot(want) < 0: f.normal_flip()
                bmesh.ops.split_edges(bm, edges=cut); inner = list({e for f in fs if f.is_valid for e in f.edges if not e.is_boundary and e.calc_length() > .0015})
                if inner: bmesh.ops.subdivide_edges(bm, edges=inner, cuts=3, use_grid_fill=True)
            me = bpy.data.meshes.new(n); bm.to_mesh(me); bm.free()
            for mt in src.materials: me.materials.append(mt)
            if fill: me.materials.append(fl)
            x = bpy.data.objects.new(('front_' if front else 'back_') + n, me); s.collection.objects.link(x); made.append(k)
        bpy.data.objects.remove(o); print('CAP', n, made)
    for n in ('LV', 'RV', 'LA', 'RA', 'septum', 'papillary'): halve(P[n], True)
    for n in ('coronary_arteries', 'coronary_veins', 'aorta', 'pulmonary'): halve(P[n], n in ('aorta', 'pulmonary'))
    print('PLANE', [round(x, 5) for x in m], [round(x, 5) for x in no], 'apex', [round(x, 5) for x in apex])
ms = [o for o in bpy.data.objects if o.type == 'MESH' and len(o.data.polygons)]; thin = [o for o in ms if THIN.match(o.name.replace('front_', '').replace('back_', ''))]; fat = [o for o in ms if o not in thin]
if organ != 'heart':
    s.render.engine = 'CYCLES'; s.cycles.use_denoising = False; s.render.bake.target = 'VERTEX_COLORS'
    if not s.world: s.world = bpy.data.worlds.new('w')
    for o in ms:
        if o in thin: continue
        if organ == 'lungs' and '_' in o.name and o.name[0] in 'LR': mod(o, 'SUBSURF', levels=1, render_levels=1, subdivision_type='SIMPLE'); mod(o, 'SMOOTH', factor=.5, iterations=2)
        if organ in ('uterus', 'gut', 'knee') and tris(o) < 14000: mod(o, 'SUBSURF', levels=1, render_levels=1)
    for o in ms:
        mt = o.material_slots[0].material; nt = mt.node_tree; got = {}
        for nm, kind, spp, node in (('c', 'EMIT', 4, 'bake_colour'), ('r', 'EMIT', 2, 'bake_rough'), ('a', 'AO', 48, 'full')):
            at = o.data.color_attributes.new(nm, 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = at; nt.links.new(nt.nodes[node].outputs[0], nt.nodes['out'].inputs[0]); s.cycles.samples = spp; only(o); bpy.ops.object.bake(type=kind, target='VERTEX_COLORS')
            q = np.empty(len(o.data.vertices) * 4, np.float32); o.data.color_attributes[nm].data.foreach_get('color', q); got[nm] = q.reshape(-1, 4)
        k = np.clip(got['a'][:, :1], .02, 1); c = np.clip(got['c'][:, :3], 0, 1) * k ** np.array([.55, 1.0, .95], np.float32); out = np.concatenate([c, k], 1).astype(np.float32)
        for nm in ('c', 'r', 'a'): o.data.color_attributes.remove(o.data.color_attributes[nm])
        at = o.data.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', out.ravel()); o.data.color_attributes.active_color = at; o.data.color_attributes.render_color_index = 0
        o['rough'] = round(float(got['r'][:, 0].mean()), 3)
        while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
    print('BAKED verts', round(time.time() - t0))
    tex = bpy.data.materials.new('tissue'); tex.use_nodes = True; cn = tex.node_tree.nodes.new('ShaderNodeVertexColor'); cn.layer_name = 'Color'; tex.node_tree.links.new(cn.outputs[0], tex.node_tree.nodes['Principled BSDF'].inputs[0])
    for o in ms: o.data.materials.clear(); o.data.materials.append(tex); o.data.polygons.foreach_set('material_index', np.zeros(len(o.data.polygons), np.int32))
    for x in bpy.data.objects: x.select_set(x in ms)
    lo, hi = bounds(ms); print('BOUNDS', [round(x, 4) for x in lo], [round(x, 4) for x in hi])
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{organ}.glb', export_format='GLB', use_selection=True, export_apply=True, export_extras=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
    print('WEB', organ, sum(tris(o) for o in ms), 'tris', len(ms), 'parts', round(time.time() - t0), 's'); sys.exit()
for o in fat:
    if o.name.startswith(('ligament',)) and False: pass
    while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.uv_layers.new(name='UVMap')
for x in bpy.context.selected_objects: x.select_set(False)
for o in fat: o.select_set(True)
bpy.context.view_layer.objects.active = fat[0]
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(70), island_margin=0, area_weight=0, correct_aspect=True)
bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.0022, rotate=True); bpy.ops.object.mode_set(mode='OBJECT'); print('UV', round(time.time() - t0))
s.render.engine = 'CYCLES'; s.cycles.use_denoising = False; s.render.bake.margin = 10; s.render.bake.use_clear = False
if not s.world: s.world = bpy.data.worlds.new('w')
allm = {sl.material for o in fat for sl in o.material_slots if sl.material}
def bake(name, kind, spp, out_node=None, px=size, bg=(0, 0, 0)):
    im = bpy.data.images.new(name, px, px, alpha=False, float_buffer=False); im.generated_color = (*bg, 1); im.colorspace_settings.name = 'sRGB' if name == 'colour' else 'Non-Color'
    for m in allm:
        nt = m.node_tree; n = nt.nodes.get('target') or nt.nodes.new('ShaderNodeTexImage'); n.name = 'target'; n.image = im; nt.nodes.active = n
        nt.links.new(nt.nodes[out_node or 'full'].outputs[0], nt.nodes['out'].inputs[0])
    s.cycles.samples = spp; bpy.ops.object.bake(type=kind); arr = np.empty(px * px * 4, np.float32); im.pixels.foreach_get(arr); print('BAKED', name, round(time.time() - t0)); return arr.reshape(px, px, 4)
for x in bpy.context.selected_objects: x.select_set(False)
for o in fat: o.select_set(True)
half = size // 2
col = bake('colour', 'EMIT', 3, 'bake_colour'); ro = bake('rough', 'EMIT', 2, 'bake_rough', half); ao = bake('ao', 'AO', 14, None, half, (1, 1, 1)); nor = bake('normal', 'NORMAL', 2, None, size, (.5, .5, 1))
def blur(x):  # AO is noisy at low samples: a small box blur is enough
    y = x.copy()
    for ax in (0, 1): y = (np.roll(y, 1, ax) + y * 2 + np.roll(y, -1, ax)) / 4
    return y
aog = blur(blur(blur(ao[..., 0]))); up = np.kron(aog, np.ones((2, 2), np.float32)); lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055)
c = lin(col[..., :3]) if col[..., :3].max() <= 1 else col[..., :3]
k = np.clip(up, 0, 1)[..., None]; c = c * (k ** np.array([.55, 1.0, .95], np.float32))  # folds go warm and dark, like light passing through tissue
def save(arr, name):
    h = arr.shape[0]; im = bpy.data.images.new('s_' + name, h, h, alpha=False); im.colorspace_settings.name = 'Non-Color'; full = np.ones((h, h, 4), np.float32); full[..., :3] = np.clip(arr, 0, 1); im.pixels.foreach_set(full.ravel()); im.filepath_raw = f'{OUT}/{organ}_{name}.png'; im.file_format = 'PNG'; im.save()
save(srgb(c), 'col'); save(nor[..., :3], 'nor'); orm = np.stack([aog, ro[..., 0], np.zeros_like(aog)], -1); save(orm, 'orm')
# plain materials for the web; textures are attached by the build step
tex = bpy.data.materials.new('tissue'); tex.use_nodes = True
flat = {}
def thinmat(o):
    k = 'vein' if 'vein' in o.name else 'airway' if 'twig' in o.name else 'artery'
    if k not in flat: m = bpy.data.materials.new(k); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs[0].default_value = {'vein': (.085, .017, .05, 1), 'artery': (.50, .045, .032, 1), 'airway': (.60, .24, .18, 1)}[k]; b.inputs['Roughness'].default_value = .3; flat[k] = m
    return flat[k]
for o in ms:
    m = thinmat(o) if o in thin else tex; o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set('material_index', np.zeros(len(o.data.polygons), np.int32))
    for at in [x.name for x in o.data.attributes if x.name in ('fat', 'part')]: o.data.attributes.remove(o.data.attributes[at])
for x in bpy.data.objects: x.select_set(x in ms)
lo, hi = bounds(ms); print('BOUNDS', [round(x, 4) for x in lo], [round(x, 4) for x in hi])
bpy.ops.export_scene.gltf(filepath=f'{OUT}/{organ}.glb', export_format='GLB', use_selection=True, export_apply=True, export_image_format='NONE', export_tangents=False)
print('WEB', organ, sum(tris(o) for o in ms), 'tris', len(ms), 'parts', round(time.time() - t0), 's')
