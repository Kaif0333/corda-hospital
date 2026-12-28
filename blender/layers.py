"""Hero layers: the same body, same camera, seen as skin, muscle, organs and bone. python -- <outdir> <w> <h> <spp> <layers,comma>
Every layer lines up pixel for pixel, so the page can look through one into the next."""
import sys, time, json; sys.path.insert(0, 'C:/Users/hp/Downloads/website-2/blender')
from organ_kit import *
from bpy_extras.object_utils import world_to_camera_view
a = sys.argv[sys.argv.index('--') + 1:]; OUT, W, H, SPP, LAY = a[0], int(a[1]), int(a[2]), int(a[3]), a[4].split(','); t0 = time.time(); reset(); os.makedirs(OUT, exist_ok=True)
YAW = math.radians(float(a[5]) if len(a) > 5 else -20)
def load(layer):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{R}assets-src/work/web/body-{layer}.glb'); return [o for o in bpy.data.objects if o not in before and o.type == 'MESH']
def mat(name, rough, sss=0., coat=0., bump=0., scale=300., rad=(1, .3, .2), col=None, gain=1.):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = rad; b.inputs['Subsurface Scale'].default_value = .006; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .22
    if col: b.inputs[0].default_value = (*col, 1)
    else:
        v = nt.nodes.new('ShaderNodeVertexColor'); g = nt.nodes.new('ShaderNodeVectorMath'); g.operation = 'SCALE'; g.inputs['Scale'].default_value = gain; nt.links.new(v.outputs[0], g.inputs[0]); nt.links.new(g.outputs[0], b.inputs[0])
    if bump:
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 5; u = nt.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = .001; c = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(c.outputs['Object'], n.inputs['Vector']); nt.links.new(n.outputs[0], u.inputs['Height']); nt.links.new(u.outputs[0], b.inputs['Normal'])
    return m
M = dict(skin=mat('skin', .5, .25, 0, .15, 900, col=(.42, .25, .17)), muscles=mat('muscles', .38, .18, .35, .35, 420, gain=1.25), organs=mat('organs', .3, .22, .55, .22, 260, gain=1.2), bones=mat('bones', .52, .12, .08, .3, 380, gain=1.0))
objs = {}
for l in sorted(set(LAY) | {'skin'} | ({'bones'} if 'organs' in LAY else set())):
    objs[l] = load(l)
    for o in objs[l]:
        o.data.materials.clear(); o.data.materials.append(M[l]); o.data.shade_smooth(); o.hide_render = True
        ca = o.data.color_attributes
        if len(ca): ca.active_color_index = 0; ca.render_color_index = 0
if 'organs' in LAY:  # BodyParts3D has the airways but no lung surface: the scanned lobes are fitted around them
    air = next(o for o in objs['organs'] if o.name.startswith('lungs')); alo, ahi = bounds([air])
    with bpy.data.libraries.load(f'{R}assets-src/work/lungs.blend') as (src, dst): dst.objects = [n for n in src.objects if re.match(r'^[LR]_', n)]
    lobes = [o for o in dst.objects if o and o.type == 'MESH']; print('LOBES', [o.name for o in lobes])
    lm = bpy.data.materials.new('lung'); lm.use_nodes = True; ln = lm.node_tree; lb = ln.nodes['Principled BSDF']; tc = ln.nodes.new('ShaderNodeTexCoord'); vo = ln.nodes.new('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value = 95; no = ln.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 26; no.inputs['Detail'].default_value = 6
    ra = ln.nodes.new('ShaderNodeValToRGB'); ra.color_ramp.elements[0].position = .0; ra.color_ramp.elements[0].color = (.20, .055, .05, 1); ra.color_ramp.elements[1].position = .07; ra.color_ramp.elements[1].color = (.60, .27, .235, 1); r2 = ln.nodes.new('ShaderNodeValToRGB'); r2.color_ramp.elements[0].position = .35; r2.color_ramp.elements[0].color = (.62, .45, .45, 1); r2.color_ramp.elements[1].position = .65; r2.color_ramp.elements[1].color = (1, 1, 1, 1); mx = ln.nodes.new('ShaderNodeMixRGB'); mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1
    bu = ln.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .3; bu.inputs['Distance'].default_value = .0015
    for f, t in ((tc.outputs['Object'], vo.inputs['Vector']), (tc.outputs['Object'], no.inputs['Vector']), (vo.outputs['Distance'], ra.inputs[0]), (no.outputs[0], r2.inputs[0]), (ra.outputs[0], mx.inputs[1]), (r2.outputs[0], mx.inputs[2]), (mx.outputs[0], lb.inputs[0]), (vo.outputs['Distance'], bu.inputs['Height']), (bu.outputs[0], lb.inputs['Normal'])): ln.links.new(f, t)
    lb.inputs['Roughness'].default_value = .36; lb.inputs['Subsurface Weight'].default_value = .2; lb.inputs['Subsurface Scale'].default_value = .006; lb.inputs['Coat Weight'].default_value = .4; lb.inputs['Coat Roughness'].default_value = .2
    for o in lobes: o.data.materials.clear(); o.data.materials.append(lm); o.data.polygons.foreach_set('material_index', np.zeros(len(o.data.polygons), np.int32)); o.data.shade_smooth()
    for o in lobes: s0 = bpy.context.scene.collection.objects.link(o); o.parent = None
    bpy.context.view_layer.update(); blo, bhi = bounds(lobes); gr = Vector((1.10, 1.0, 1.04)); sc = Vector([(ahi[i] - alo[i]) * gr[i] / (bhi[i] - blo[i]) for i in range(3)]); sc.z = 1.22; ac, bc = (alo + ahi) / 2, (blo + bhi) / 2; ac.z = 1.325 - (bhi.z - blo.z) * sc.z / 2; F = Matrix.Translation(ac) @ Matrix.Diagonal((*sc, 1)) @ Matrix.Translation(-bc)
    for o in lobes: o.matrix_world = F @ o.matrix_world; o.hide_render = True
    print('FIT', [round(x, 3) for x in sc], [round(x, 3) for x in alo], [round(x, 3) for x in ahi]); objs['organs'].remove(air); objs['organs'] += lobes
print('LOADED', round(time.time() - t0), {l: [o.name for o in v] for l, v in objs.items()})
lo, hi = bounds(objs['skin']); print('SKIN', [round(x, 3) for x in lo], [round(x, 3) for x in hi]); ht = hi.z - lo.z; cx, cy = (lo.x + hi.x) / 2, (lo.y + hi.y) / 2
s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = SPP; s.cycles.use_denoising = True; s.cycles.max_bounces = 6; s.render.resolution_x, s.render.resolution_y = W, H; s.render.film_transparent = True; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
try:
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    s.cycles.device = 'GPU'
except Exception as e: print('CPU', e)
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; nt = w.node_tree; e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(f'{R}assets-src/hdri/studio_small_08.hdr'); bg = nt.nodes.get('Background') or nt.nodes.new('ShaderNodeBackground'); nt.links.new(e.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .28
# Camera: head to hips, the person stands right of centre and is turned a little towards the words.
top, bot = hi.z + ht * .045, lo.z + ht * .50; mid = (top + bot) / 2; span = top - bot; cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(cam); s.camera = cam; cam.data.lens = 85; cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 24; D = span * 85 / 24
d = Vector((math.sin(YAW), -math.cos(YAW), .02)).normalized(); c = Vector((cx, cy, mid)); cam.location = c + d * D; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); cam.data.shift_x = -(.665 - .5) * W / H if W > H else 0; cam.data.clip_start = .05
right = Vector((math.cos(YAW), math.sin(YAW), 0))
def area(p, size, power, col):
    l = bpy.data.lights.new('l', 'AREA'); l.size = size; l.energy = power; l.color = col; o = bpy.data.objects.new('l', l); q = c + right * p[0] + d * p[1] + Vector((0, 0, p[2])); o.location = q; o.rotation_euler = (c - q).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
area((-1.5, 1.2, .7), 1.1, 62, (1, .95, .88)); area((1.3, -.9, .5), .7, 48, (.80, .93, 1)); area((-1.2, -1.0, .2), .7, 16, (1, .86, .74)); area((.7, 1.9, -.2), 1.4, 9, (.85, .95, 1))
bpy.context.view_layer.update()
def at(p): v = world_to_camera_view(s, cam, p); return [round(v.x, 4), round(1 - v.y, 4)]
if 'organs' in LAY:
    spots = {}
    for o in objs['organs']: spots[o.name] = at(sum((o.matrix_world @ Vector(q) for q in o.bound_box), Vector()) / 8)
    json.dump(spots, open(f'{OUT}/spots.json', 'w'), indent=1); print('SPOTS', spots)
for l in LAY:
    for k, v in objs.items():
        for o in v: o.hide_render = k != l
    if l == 'organs':  # the back of the rib cage and spine stay behind the organs as a frame
        for o in objs['organs']: o.hide_render = False
    sys.stdout.flush(); s.render.filepath = f'{OUT}/{l}.png'; bpy.ops.render.render(write_still=True); print('DONE', l, round(time.time() - t0))
