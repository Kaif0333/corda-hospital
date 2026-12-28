"""Loads BodyParts3D (CC BY 4.0) elements by anatomical name, as numpy meshes in metres with Z up."""
import bpy, os, collections, numpy as np
ROOT = 'C:/Users/hp/Downloads/website-2/assets-src/bp3d'
def _map(f):
    d = collections.defaultdict(set)
    for l in open(f'{ROOT}/{f}', encoding='utf-8').read().splitlines()[1:]:
        a = l.split('\t'); d[a[1]].add(a[2])
    return d
ISA, PART = _map('isa_element_parts.txt'), _map('partof_element_parts.txt')
LEAF = {}  # element file -> its most specific name
for d in (PART, ISA):
    for k, v in d.items():
        for f in v:
            if f not in LEAF or len(v) < LEAF[f][0]: LEAF[f] = (len(v), k)
def files(*names, minus=()):
    s = set()
    for n in names: s |= ISA.get(n, set()) | PART.get(n, set())
    for n in minus: s -= ISA.get(n, set()) | PART.get(n, set())
    return sorted(s)
def read(f):
    v, t = [], []
    for l in open(f'{ROOT}/isa/isa_BP3D_4.0_obj_99/{f}.obj'):
        if l.startswith('v '): v.append(l.split()[1:4])
        elif l.startswith('f '): t.append([int(x.split('/')[0]) - 1 for x in l.split()[1:4]])
    return np.array(v, dtype=np.float64) / 1000, np.array(t, dtype=np.int32)
def obj(name, fs, col=None):
    """One object from many element files. Keeps a per-face 'part' index and the list of part names."""
    V, T, P, off = [], [], [], 0
    for i, f in enumerate(fs):
        v, t = read(f); V.append(v); T.append(t + off); P.append(np.full(len(t), i, np.int32)); off += len(v)
    V, T, P = np.concatenate(V), np.concatenate(T), np.concatenate(P)
    me = bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel())
    me.loops.add(T.size); me.loops.foreach_set('vertex_index', T.ravel())
    me.polygons.add(len(T)); me.polygons.foreach_set('loop_start', np.arange(0, T.size, 3, dtype=np.int32))
    a = me.attributes.new('part', 'INT', 'FACE'); a.data.foreach_set('value', P)
    me.update(calc_edges=True); me.validate(); me.shade_smooth()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if col:
        m = bpy.data.materials.new(name); m.diffuse_color = (*col, 1); me.materials.append(m)
    o['parts'] = [LEAF[f][1] for f in fs]
    return o
