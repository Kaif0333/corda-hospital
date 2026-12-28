"""Procedural living-tissue materials. Every recipe gives colour, roughness and height, so it can be previewed in Cycles and baked to textures."""
import bpy
class N:
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear()
        s.co = s.add('ShaderNodeTexCoord').outputs['Object']
    def add(s, kind, **kw):
        n = s.t.nodes.new(kind)
        for k, v in kw.items(): setattr(n, k, v)
        return n
    def link(s, a, b): s.t.links.new(a, b)
    def put(s, sock, v):
        if hasattr(v, 'is_output'): s.link(v, sock)
        elif isinstance(v, (tuple, list)) and len(v) == 3 and sock.type == 'RGBA': sock.default_value = (*v, 1)
        elif sock.type == 'RGBA': sock.default_value = (v, v, v, 1)
        else: sock.default_value = v
    def attr(s, name): return s.add('ShaderNodeAttribute', attribute_name=name).outputs['Fac']
    def noise(s, scale, detail=4, rough=.55, dist=0, co=None, out=0):
        n = s.add('ShaderNodeTexNoise'); s.link(co or s.co, n.inputs['Vector']); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough; n.inputs['Distortion'].default_value = dist; return n.outputs[out]
    def voro(s, scale, feature='F1', co=None, rand=1):
        n = s.add('ShaderNodeTexVoronoi', feature=feature); s.link(co or s.co, n.inputs['Vector']); n.inputs['Scale'].default_value = scale; n.inputs['Randomness'].default_value = rand; return n.outputs['Distance']
    def math(s, op, a, b=0, c=0):
        n = s.add('ShaderNodeMath', operation=op); s.put(n.inputs[0], a); s.put(n.inputs[1], b); s.put(n.inputs[2], c); return n.outputs[0]
    def ramp(s, v, lo, hi, a=0, b=1):
        n = s.add('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); s.put(n.inputs[0], v)
        for i, x in enumerate((lo, hi, a, b)): n.inputs[i + 1].default_value = x
        return n.outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        n = s.add('ShaderNodeMix', data_type='RGBA', blend_type=mode); s.put(n.inputs[0], f); s.put(n.inputs[6], a); s.put(n.inputs[7], b); return n.outputs[2]
    def warp(s, scale, amount):
        n = s.add('ShaderNodeVectorMath', operation='MULTIPLY_ADD'); c = s.add('ShaderNodeTexNoise'); s.link(s.co, c.inputs['Vector']); c.inputs['Scale'].default_value = scale
        s.link(c.outputs[1], n.inputs[0]); n.inputs[1].default_value = (amount,) * 3; s.link(s.co, n.inputs[2]); return n.outputs[0]
    def stretch(s, x, y, z, co=None):
        n = s.add('ShaderNodeMapping'); s.link(co or s.co, n.inputs[0]); n.inputs[3].default_value = (x, y, z); return n.outputs[0]
    def done(s, colour, rough, height, depth=.0004, sss=.25, radius=(1, .2, .1), size=.004, coat=.6):
        out = s.add('ShaderNodeOutputMaterial'); b = s.add('ShaderNodeBsdfPrincipled'); bp = s.add('ShaderNodeBump')
        s.put(bp.inputs['Height'], height); bp.inputs['Distance'].default_value = depth; bp.inputs['Strength'].default_value = 1
        s.put(b.inputs['Base Color'], colour); s.put(b.inputs['Roughness'], rough); s.link(bp.outputs[0], b.inputs['Normal'])
        b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = radius; b.inputs['Subsurface Scale'].default_value = size
        b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .12
        e = s.add('ShaderNodeEmission'); s.put(e.inputs[0], colour); e.name = 'bake_colour'
        r = s.add('ShaderNodeEmission'); s.put(r.inputs[0], rough); r.name = 'bake_rough'
        s.link(b.outputs[0], out.inputs[0]); b.name = 'full'; out.name = 'out'; return s.m

def myocardium(fat=True):
    n = N('myocardium'); w = n.warp(38, .012)
    base = n.mix(n.ramp(n.noise(26, 5, .6), .35, .68), (.21, .016, .012), (.42, .062, .042))
    base = n.mix(n.ramp(n.noise(95, 6, .65, .6), .52, .8, 0, .65), base, (.52, .13, .095))
    fib = n.noise(60, 5, .6, 0, n.stretch(1, 7, 2.2, w)); base = n.mix(n.ramp(fib, .4, .7, 0, .42), base, (.13, .008, .008))
    cap = n.math('SUBTRACT', 1, n.ramp(n.voro(150, 'DISTANCE_TO_EDGE', n.warp(120, .006)), 0, .035)); cap = n.math('MULTIPLY', cap, n.ramp(n.noise(48, 3), .5, .66, 0, .75)); base = n.mix(cap, base, (.26, .008, .018))
    h = n.math('ADD', n.math('MULTIPLY', fib, .5), n.math('MULTIPLY', n.noise(330, 3), .28)); rough = n.ramp(n.noise(70, 4), .3, .7, .22, .42)
    if fat:
        f = n.math('ADD', n.attr('fat'), n.math('MULTIPLY', n.math('SUBTRACT', n.noise(130, 5, .65), .5), .75)); f = n.ramp(f, .2, .62)
        lob = n.voro(300, 'SMOOTH_F1', n.warp(160, .003)); fc = n.mix(n.ramp(lob, .1, .75), (.86, .60, .27), (.68, .33, .12)); fc = n.mix(n.ramp(n.noise(60, 4), .45, .75, 0, .5), fc, (.62, .20, .12))
        base = n.mix(n.math('MULTIPLY', f, .93), base, fc); h = n.math('ADD', h, n.math('MULTIPLY', n.math('MULTIPLY', f, n.math('SUBTRACT', 1, lob)), .9))
    return n.done(base, rough, h, .0007)
def vessel(kind):
    n = N(kind); a, b, c = {'artery': ((.50, .035, .026), (.66, .12, .085), (.74, .36, .25)), 'vein': ((.075, .018, .05), (.17, .04, .085), (.30, .12, .15)), 'aorta': ((.60, .13, .09), (.74, .30, .21), (.82, .56, .40)), 'pulmonary': ((.33, .06, .075), (.50, .17, .165), (.68, .40, .33))}[kind]
    base = n.mix(n.ramp(n.noise(55, 5, .6), .3, .7), a, b); base = n.mix(n.ramp(n.noise(110, 6, .7, 1), .52, .82, 0, .7), base, c)
    vv = n.math('SUBTRACT', 1, n.ramp(n.voro(120, 'DISTANCE_TO_EDGE', n.warp(90, .01)), 0, .03)); base = n.mix(n.math('MULTIPLY', vv, .5 if kind in ('aorta', 'pulmonary') else 0), base, (.36, .02, .02))
    ring = n.noise(80, 4, .6, 0, n.stretch(1, 1, 5)); return n.done(base, n.ramp(n.noise(90, 3), .3, .7, .2, .4), n.math('ADD', n.math('MULTIPLY', ring, .5), n.math('MULTIPLY', n.noise(300, 3), .3)), .0005)
def valve():
    n = N('valve'); base = n.mix(n.ramp(n.noise(70, 5), .3, .7), (.80, .62, .47), (.66, .33, .24)); return n.done(base, .3, n.noise(160, 5, .6, 0, n.stretch(1, 1, 5)), .0004, .4, (1, .4, .25), .003)
def flesh():
    n = N('flesh'); base = n.mix(n.ramp(n.noise(60, 6, .65), .3, .7), (.33, .024, .02), (.55, .10, .07)); f = n.noise(130, 5, .6, 0, n.stretch(1, 8, 3, n.warp(40, .02)))
    base = n.mix(n.ramp(f, .42, .68, 0, .55), base, (.72, .28, .2)); return n.done(base, n.ramp(n.noise(120, 3), .3, .7, .2, .38), f, .0006)
def cavity(n, amount=.8, colour=(.30, .02, .025), base=None, dist=.004):
    """Darkens and reddens folds."""
    a = n.add('ShaderNodeAmbientOcclusion', samples=8); a.inputs['Distance'].default_value = dist
    return n.mix(n.math('MULTIPLY', n.ramp(a.outputs[1], .85, .25), amount), base, colour)
def cortex():
    n = N('cortex'); base = n.mix(n.ramp(n.noise(40, 5, .6), .3, .7), (.40, .155, .115), (.56, .27, .205)); base = n.mix(n.ramp(n.noise(150, 6, .7, .8), .5, .8, 0, .5), base, (.64, .37, .28))
    cap = n.math('SUBTRACT', 1, n.ramp(n.voro(170, 'DISTANCE_TO_EDGE', n.warp(110, .012)), 0, .03)); base = n.mix(n.math('MULTIPLY', cap, n.ramp(n.noise(40, 3), .42, .62, 0, .65)), base, (.40, .025, .025)); base = cavity(n, 1, (.13, .008, .010), base, .009)
    return n.done(base, n.ramp(n.noise(90, 3), .3, .7, .2, .38), n.noise(210, 4), .0004, .35, (1, .35, .2), .003)
def deep(col, col2):
    n = N('deep'); base = n.mix(n.ramp(n.noise(70, 5), .3, .7), col, col2); return n.done(base, n.ramp(n.noise(90, 3), .3, .7, .25, .42), n.noise(180, 5), .0004, .3, (1, .4, .25), .003)
def lung():
    n = N('lung'); base = n.mix(n.ramp(n.noise(22, 5, .6), .3, .7), (.44, .125, .11), (.60, .25, .21)); cells = n.voro(210, 'DISTANCE_TO_EDGE', n.warp(70, .016)); base = n.mix(n.math('MULTIPLY', n.math('SUBTRACT', 1, n.ramp(cells, 0, .16, 0, 1)), n.ramp(n.noise(28, 4), .3, .7, .12, .55)), base, (.22, .045, .055))
    base = n.mix(n.ramp(n.noise(60, 6, .7, .6), .54, .76, 0, .7), base, (.17, .055, .075)); fine = n.voro(620, 'F1'); return n.done(cavity(n, .7, (.30, .05, .06), base, .008), n.ramp(n.noise(60, 4), .3, .7, .24, .42), n.math('ADD', n.math('MULTIPLY', n.ramp(cells, 0, .22), .38), n.math('MULTIPLY', fine, .3)), .0006, .35, (1, .3, .2), .004)
def cartilage():
    n = N('cartilage'); base = n.mix(n.ramp(n.noise(80, 5), .3, .7), (.80, .74, .66), (.62, .52, .46)); return n.done(base, n.ramp(n.noise(90, 3), .3, .7, .18, .32), n.noise(160, 4), .0003, .5, (1, .6, .45), .004)
def airway():
    n = N('airway'); base = n.mix(n.ramp(n.noise(60, 5), .3, .7), (.55, .17, .13), (.70, .36, .28)); return n.done(base, .28, n.noise(200, 4), .0003, .35)
def bone():
    n = N('bone'); base = n.mix(n.ramp(n.noise(16, 6, .62), .3, .7), (.80, .70, .52), (.62, .47, .30)); base = n.mix(n.ramp(n.noise(110, 6, .7, 1.2), .55, .85, 0, .55), base, (.42, .26, .14)); pits = n.voro(420, 'F1', n.warp(150, .004))
    st = n.noise(130, 4, .6, 0, n.stretch(6, 6, .7)); base = n.mix(n.ramp(st, .5, .75, 0, .35), base, (.88, .80, .64)); base = cavity(n, .6, (.33, .17, .08), base, .008)
    return n.done(base, n.ramp(n.noise(60, 4), .3, .7, .38, .58), n.math('ADD', n.math('MULTIPLY', st, .5), n.math('MULTIPLY', n.ramp(pits, .02, .2), .4)), .0005, .15, (1, .6, .35), .003, .15)
def ligament(axis=(9, 9, .8)):
    n = N('ligament'); f = n.noise(120, 5, .6, 0, n.stretch(*axis)); base = n.mix(n.ramp(f, .35, .7), (.62, .47, .36), (.86, .78, .66)); base = n.mix(n.ramp(n.noise(70, 4), .55, .8, 0, .5), base, (.60, .22, .17)); return n.done(base, .3, f, .0007, .35, (1, .5, .35), .003)
def liver():
    n = N('liver'); base = n.mix(n.ramp(n.noise(24, 5, .6), .3, .7), (.095, .011, .008), (.175, .026, .017)); lob = n.voro(260, 'DISTANCE_TO_EDGE', n.warp(120, .004)); base = n.mix(n.math('SUBTRACT', 1, n.ramp(lob, 0, .08, .35, 1)), base, (.25, .055, .035)); return n.done(cavity(n, .6, (.05, .006, .006), base, .01), n.ramp(n.noise(50, 4), .3, .7, .16, .32), n.math('MULTIPLY', lob, .8), .0004, .2)
def gut(a=(.48, .13, .10), b=(.68, .28, .21), scale=1):
    n = N('gut'); base = n.mix(n.ramp(n.noise(45 * scale, 5, .6), .3, .7), a, b); vv = n.math('SUBTRACT', 1, n.ramp(n.voro(95 * scale, 'DISTANCE_TO_EDGE', n.warp(60, .014)), 0, .035)); base = n.mix(n.math('MULTIPLY', vv, n.ramp(n.noise(30, 3), .38, .6, 0, .75)), base, (.38, .02, .025))
    f = n.noise(130, 4, .6, 0, n.stretch(4, 1, 1, n.warp(40, .03))); return n.done(cavity(n, .95, (.20, .018, .02), base, .010), n.ramp(n.noise(90, 3), .3, .7, .18, .36), n.math('ADD', n.math('MULTIPLY', f, .6), n.math('MULTIPLY', n.noise(30, 3), .5)), .0009, .35, (1, .3, .2), .004)
