"""The scanned lung lobes, fitted around the airways of the full body, as a light web model."""
import sys; sys.path.insert(0, 'C:/Users/hp/Downloads/website-2/blender')
from organ_kit import *
reset()
with bpy.data.libraries.load(f'{R}assets-src/work/lungs.blend') as (src, dst): dst.objects = [n for n in src.objects if re.match(r'^[LR]_', n)]
lobes = [o for o in dst.objects if o and o.type == 'MESH']; [bpy.context.scene.collection.objects.link(o) for o in lobes]
for o in lobes: o.parent = None
bpy.context.view_layer.update(); blo, bhi = bounds(lobes); alo, ahi = Vector((-0.117, -0.178, 1.015)), Vector((0.126, -0.02, 1.356)); sc = Vector((1.062, 1.034, 1.22)); ac, bc = (alo + ahi) / 2, (blo + bhi) / 2; ac.z = 1.325 - (bhi.z - blo.z) * sc.z / 2; F = Matrix.Translation(ac) @ Matrix.Diagonal((*sc, 1)) @ Matrix.Translation(-bc)
for o in lobes:
    o.data.transform(F @ o.matrix_world); o.matrix_world = Matrix(); o.data.materials.clear(); [o.data.color_attributes.remove(c) for c in list(o.data.color_attributes)]
    only(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, 9000 / max(1, tris(o))); bpy.ops.object.modifier_apply(modifier='d'); o.data.shade_smooth()
    ca = o.data.color_attributes.new('Color', 'BYTE_COLOR', 'POINT')
    for v in o.data.vertices: k = noise.voronoi(v.co * 95)[0]; e = min(1, (k[1] - k[0]) * 5); n = .5 + .5 * noise.noise(v.co * 26); ca.data[v.index].color = (.30 + .36 * e * (.7 + .3 * n), .10 + .20 * e * n + .03, .09 + .17 * e * n + .03, 1)
j = join(lobes, 'lungs'); bpy.ops.object.select_all(action='DESELECT'); j.select_set(True); bpy.ops.export_scene.gltf(filepath=f'{R}assets-src/work/web/body-lungs.glb', export_format='GLB', use_selection=True, export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=True); print('LUNGS', tris(j), [round(x, 3) for x in bounds([j])[0]], [round(x, 3) for x in bounds([j])[1]])
