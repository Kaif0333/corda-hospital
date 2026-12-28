"""The whole body for the web, from BodyParts3D (CC BY 4.0). python -- <layer>: skin | bones | organs | muscles"""
import sys, time; sys.path.insert(0, 'C:/Users/hp/Downloads/website-2/blender')
from organ_kit import *
import bp3d as B
layer = sys.argv[sys.argv.index('--') + 1]; t0 = time.time(); reset(); OUT = f'{R}assets-src/work/web'; os.makedirs(OUT, exist_ok=True); obs = []
def paint(o, col, col2=None, f=45, special=None):
    """Colour per vertex: base tone broken up by noise; special(co, name) may override."""
    n = len(o.data.vertices); c = np.zeros((n, 3), np.float32); a, b = np.array(col), np.array(col2 or col)
    for i, v in enumerate(o.data.vertices): k = min(1, max(0, .5 + noise.fractal(v.co * f, .8, 2, 3) * .9)); c[i] = a + (b - a) * k
    COL[o.name] = c; obs.append(o); return o
COL = {}
def make(name, fs, n): o = B.obj(name, fs); o.data.materials.clear(); mod(o, 'WELD', merge_threshold=.00005); return budget(o, n)
if layer == 'skin':
    o = make('skin', B.files('skin', 'integument'), 400000); hair = set(B.files('hair', 'set of hairs'))
    # medical model: the pelvis front is a plain smooth surface
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data); isl = []; seen = set()
    for v in bm.verts:
        if v in seen: continue
        st, g = [v], []; seen.add(v)
        while st:
            x = st.pop(); g.append(x)
            for e in x.link_edges:
                y = e.other_vert(x)
                if y not in seen: seen.add(y); st.append(y)
        isl.append(g)
    isl.sort(key=len, reverse=True); print('ISLANDS', [len(g) for g in isl[:8]]); bmesh.ops.delete(bm, geom=[v for g in isl[1:] for v in g], context='VERTS')
    def near(v): p = v.co; return max(0, 1 - (abs(p.x) / .075) ** 4) * max(0, 1 - (abs(p.z - .80) / .105) ** 4) * (1 if p.y < .015 else max(0, 1 - (p.y - .015) / .03))
    bm.verts.ensure_lookup_table(); zone = [(v, near(v)) for v in bm.verts if near(v) > .01]; print('ZONE', len(zone), min(v.co.y for v, _ in zone))
    for it in range(500):
        new = [(v, k, sum((e.other_vert(v).co for e in v.link_edges), Vector()) / len(v.link_edges)) for v, k in zone]
        for v, k, c in new: v.co = v.co.lerp(c, k)
    bm.to_mesh(o.data); bm.free(); budget(o, 70000); mod(o, 'SMOOTH', factor=.5, iterations=2); paint(o, (.62, .40, .30))
if layer == 'bones':
    o = make('bones', B.files('bone organ', 'tooth', minus=()), 190000); paint(o, (.72, .61, .44), (.86, .78, .62), 60); c = make('cartilage', B.files('cartilage organ', 'intervertebral disk', 'cartilage organ component'), 34000); paint(c, (.56, .52, .46), (.70, .66, .60))
if layer == 'organs':
    F = lambda *k, **kw: B.files(*k, **kw)
    paint(make('brain', F('brain'), 60000), (.44, .19, .145), (.60, .31, .24), 90)
    h = bpy.data.objects.new; hr = F('heart'); paint(make('heart', hr, 30000), (.30, .022, .02), (.46, .07, .05), 90)
    lu = make('lungs', F('left lung', 'right lung'), 26000); paint(lu, (.46, .15, .13), (.64, .29, .25), 70)
    lv = [f for f in F('liver') if 'segment' in B.LEAF[f][1] and 'hepatovenous' in B.LEAF[f][1] or 'caudate lobe of liver' == B.LEAF[f][1]]; o = B.obj('liver', lv); mod(o, 'REMESH', mode='VOXEL', voxel_size=.002, use_smooth_shade=True); mod(o, 'SMOOTH', factor=.5, iterations=5); paint(budget(o, 14000), (.13, .014, .01), (.21, .035, .022), 60)
    paint(make('stomach', F('stomach', 'esophagus'), 12000), (.50, .16, .13), (.66, .30, .23)); paint(make('small_intestine', F('small intestine'), 34000), (.54, .16, .13), (.70, .32, .25)); paint(make('large_intestine', F('large intestine'), 26000), (.44, .14, .09), (.60, .27, .18))
    paint(make('kidneys', F('kidney'), 14000), (.24, .035, .03), (.34, .07, .055)); paint(make('spleen', F('spleen'), 3000), (.14, .016, .024), (.22, .03, .04)); paint(make('bladder', F('urinary bladder'), 4000), (.60, .34, .26), (.70, .44, .34))
    paint(make('arteries', F('systemic arterial system', 'artery', minus=('heart',)), 90000), (.42, .02, .018), (.55, .05, .04)); paint(make('veins', F('systemic venous system', 'vein', minus=('heart',)), 80000), (.06, .02, .06), (.10, .04, .10))
if layer == 'muscles':
    o = make('muscles', B.files('muscle organ', 'zone of muscle organ'), 330000); me = o.data; pt = np.zeros(len(me.polygons), np.int32); me.attributes['part'].data.foreach_get('value', pt); n = len(me.vertices); co = np.zeros(n * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); vp = np.zeros(n, np.int32)
    lv = np.zeros(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', lv); lt = np.zeros(len(me.polygons), np.int32); me.polygons.foreach_get('loop_total', lt); vp[lv] = np.repeat(pt, lt); c = np.zeros((n, 3), np.float32); red, dk, ten = np.array((.33, .045, .035)), np.array((.20, .018, .016)), np.array((.66, .50, .38))
    for p in np.unique(vp):
        ix = np.where(vp == p)[0]; q = co[ix] - co[ix].mean(0); w, V = np.linalg.eigh(q.T @ q); ax = q @ V[:, 2]; L = max(np.abs(ax).max(), 1e-5); u = np.abs(ax) / L; el = (w[2] / max(w[1], 1e-12)) ** .5; tn = np.clip((u - (.80 if el > 3 else .93)) / .14, 0, 1)[:, None]; ang = q @ V[:, 1] / max(np.abs(q @ V[:, 1]).max(), 1e-5)
        fib = (.5 + .5 * np.sin(ang * 38 + np.sin(ax * 90) * .7))[:, None]; c[ix] = (red * (.55 + .45 * fib) + dk * (.45 - .45 * fib)) * (1 - tn) + ten * tn
    COL[o.name] = c; obs.append(o)
s = bpy.context.scene; s.render.engine = 'CYCLES'; s.render.bake.target = 'VERTEX_COLORS'; s.cycles.use_denoising = False; s.world = bpy.data.worlds.new('w'); wm = bpy.data.materials.new('m'); wm.use_nodes = True
for o in obs: o.data.materials.clear(); o.data.materials.append(wm)
print('READY', round(time.time() - t0), {o.name: tris(o) for o in obs})
for o in obs:
    if layer == 'skin': ao = np.ones((len(o.data.vertices), 1), np.float32)
    else:
        for x in obs: x.hide_render = layer == 'organs' and x is not o
        at = o.data.color_attributes.new('a', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = at; s.cycles.samples = 24; wd = s.world; only(o); bpy.ops.object.bake(type='AO', target='VERTEX_COLORS'); q = np.empty(len(o.data.vertices) * 4, np.float32); o.data.color_attributes['a'].data.foreach_get('color', q); ao = np.clip(q.reshape(-1, 4)[:, :1], .03, 1); o.data.color_attributes.remove(o.data.color_attributes['a'])
    c = COL[o.name] * ao ** np.array([.5, .85, .8], np.float32); at = o.data.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.concatenate([c, ao], 1).astype(np.float32).ravel()); o.data.color_attributes.active_color = at; o.data.color_attributes.render_color_index = 0
    if 'part' in o.data.attributes: o.data.attributes.remove(o.data.attributes['part'])
    if 'parts' in o: del o['parts']
    if 'c' in o: del o['c']
nt = wm.node_tree; cn = nt.nodes.new('ShaderNodeVertexColor'); cn.layer_name = 'Color'; nt.links.new(cn.outputs[0], nt.nodes['Principled BSDF'].inputs[0])
for x in obs: x.hide_render = False; x.select_set(True)
bpy.ops.wm.save_as_mainfile(filepath=f'{R}assets-src/work/body-{layer}.blend')
bpy.ops.export_scene.gltf(filepath=f'{OUT}/body-{layer}.glb', export_format='GLB', use_selection=True, export_apply=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False); print('BODY', layer, round(time.time() - t0), 's')
