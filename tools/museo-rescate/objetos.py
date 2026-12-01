"""Modela los objetos del mercado del museo de la Ley de Rescate (sin marcas) y los escribe en
museo-rescate/luz/objetos.{json,bin}.   blender -b -P tools/museo-rescate/objetos.py [-- vista.png]
Unidades: metros, frente hacia -Y, base en z=0. En la página: (x, z, -y)."""
import bpy, bmesh, math, random, json, sys, struct, os
from mathutils import Vector, Matrix
RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); SAL = os.path.join(RAIZ, 'museo-rescate', 'luz')
bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(5); R = random.uniform
MATS = {}
def mat(c, rug=.6, met=0.0, etq=None, emi=0, c2=None, g=None):
    """c2 y g: segundo color y cómo se reparte por vértice (z abajo-arriba · n manchas · p puntas · e exterior claro)"""
    k = (c, rug, met, etq, emi, c2, g)
    if k not in MATS:
        m = bpy.data.materials.new(f'm{len(MATS)}'); m['k'] = json.dumps(dict(c=c, r=rug, m=met, e=etq, l=emi, c2=c2, g=g)); m.use_nodes = True
        b = m.node_tree.nodes['Principled BSDF']; h = c.lstrip('#'); rgb = [(int(h[i:i+2], 16) / 255) ** 2.2 for i in (0, 2, 4)]
        b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = met; MATS[k] = m
    return MATS[k]
ACT = []
def obj(me, m, loc=(0, 0, 0), rot=(0, 0, 0), esc=(1, 1, 1), suave=True, bis=0, sub=0):
    o = bpy.data.objects.new('o', me); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; o.scale = esc; me.materials.clear(); me.materials.append(m)
    if bis: b = o.modifiers.new('b', 'BEVEL'); b.width = bis; b.segments = 2; b.limit_method = 'ANGLE'
    if sub: s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = sub
    for p in me.polygons: p.use_smooth = suave
    ACT.append(o); return o
def malla(f):
    me = bpy.data.meshes.new('me'); bm = bmesh.new(); f(bm); bm.normal_update(); bm.to_mesh(me); bm.free(); return me
def caja(w, d, h, m, loc=(0, 0, 0), rot=(0, 0, 0), bis=.006):
    def f(bm): bmesh.ops.create_cube(bm, size=1); [setattr(v, 'co', Vector((v.co.x * w, v.co.y * d, (v.co.z + .5) * h))) for v in bm.verts]
    o = obj(malla(f), m, loc, rot, bis=bis); [setattr(p, 'use_smooth', bool(bis)) for p in o.data.polygons]; return o
def esfera(r, m, loc=(0, 0, 0), esc=(1, 1, 1), rot=(0, 0, 0), seg=16, def_=None):
    def f(bm):
        bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(6, seg * 5 // 8), radius=r)
        if def_: [setattr(v, 'co', def_(v.co)) for v in bm.verts]
    return obj(malla(f), m, loc, rot, esc)
def torno(perfil, m, loc=(0, 0, 0), rot=(0, 0, 0), seg=20, uv=False):
    """perfil: [(r, z)…] girado alrededor de Z"""
    me = bpy.data.meshes.new('t'); V = []; F = []; n = len(perfil)
    for i in range(seg + 1 if uv else seg):
        a = 2 * math.pi * i / seg + math.pi / 2
        for r, z in perfil: V.append((r * math.cos(a), r * math.sin(a), z))
    for i in range(seg):
        j = i + 1 if uv else (i + 1) % seg
        for k in range(n - 1): F.append((i * n + k, j * n + k, j * n + k + 1, i * n + k + 1))
    me.from_pydata(V, [], F); me.update()
    if uv:
        l = me.uv_layers.new(name='UVMap'); z0, z1 = perfil[0][1], perfil[-1][1]
        for li, lo in enumerate(me.loops): i = lo.vertex_index; l.data[li].uv = ((i // n) / seg, (V[i][2] - z0) / (z1 - z0))
    return obj(me, m, loc, rot)
def tubo(pts, radios, m, seg=10):
    me = bpy.data.meshes.new('tb'); V = []; F = []
    for i, p in enumerate(pts):
        p = Vector(p); d = (Vector(pts[min(i + 1, len(pts) - 1)]) - Vector(pts[max(i - 1, 0)])).normalized(); q = d.to_track_quat('Z', 'Y').to_matrix()
        for s in range(seg): a = 2 * math.pi * s / seg; V.append(p + q @ Vector((math.cos(a) * radios[i], math.sin(a) * radios[i], 0)))
    for i in range(len(pts) - 1):
        for s in range(seg): t = (s + 1) % seg; F.append((i * seg + s, i * seg + t, (i + 1) * seg + t, (i + 1) * seg + s))
    F.append(tuple(reversed(range(seg)))); F.append(tuple((len(pts) - 1) * seg + s for s in range(seg))); me.from_pydata(V, [], F); me.update(); return obj(me, m)
def etiqueta(base, w, h, x, z, txt, col, tam=10, yf=-.3):
    """parche con UV proyectado sobre la cara frontal de un objeto"""
    me = bpy.data.meshes.new('e'); V = []; F = []; n = tam
    for j in range(n + 1):
        for i in range(n + 1): V.append((x + w * (i / n - .5), yf, z + h * (j / n - .5)))
    for j in range(n):
        for i in range(n): a = j * (n + 1) + i; F.append((a, a + 1, a + n + 2, a + n + 1))
    me.from_pydata(V, [], F); me.update(); l = me.uv_layers.new(name='UVMap')
    for li, lo in enumerate(me.loops): k = lo.vertex_index; l.data[li].uv = ((k % (n + 1)) / n, (k // (n + 1)) / n)
    o = obj(me, mat(col, .7, 0, txt)); s = o.modifiers.new('sw', 'SHRINKWRAP'); s.target = base; s.wrap_method = 'PROJECT'; s.use_project_y = True; s.use_project_z = False; s.use_negative_direction = False; s.use_positive_direction = True; s.offset = .0025; return o
def bolsa(w, d, h, c, txt, ce='#ffffff', loc=(0, 0, 0), rug=.45, sello=True, rz=0):
    """bolsa inflada con sello arriba"""
    nx, nz = 12, 14; me = bpy.data.meshes.new('b'); V = []; F = []; ring = 2 * nx
    for j in range(nz + 1):
        t = j / nz; gro = (math.sin(math.pi * min(1, (t + .16) / 1.12)) ** .55 if t < .97 else .0) if sello else 1; gro = max(gro, .03)
        an = 1 - .05 * math.sin(math.pi * t); z = h * t
        for k in range(ring):
            a = 2 * math.pi * k / ring; ca, sa = math.cos(a), math.sin(a); ex = .42
            px = math.copysign(abs(ca) ** ex, ca) * w / 2 * an; py = math.copysign(abs(sa) ** .75, sa) * d / 2 * gro
            ar = .0028 * math.sin(k * 2.3 + j * 1.7) + .002 * math.sin(k * 5.1 - j * 2.2); V.append((px, py + ar * gro, z + (ar * .8 if 0 < j < nz else 0)))
    for j in range(nz):
        for k in range(ring): q = (k + 1) % ring; F.append((j * ring + k, j * ring + q, (j + 1) * ring + q, (j + 1) * ring + k))
    F.append(tuple(reversed(range(ring)))); F.append(tuple(nz * ring + k for k in range(ring))); me.from_pydata(V, [], F); me.update()
    b = obj(me, mat(c, rug)); e = etiqueta(b, w * .66, h * .5, 0, h * .46, txt, ce)
    for o in (b, e): o.matrix_world = Matrix.Translation(loc) @ Matrix.Rotation(rz, 4, 'Z')
    e.modifiers['sw'].target = b; return b
def paquete(w, d, h, c, txt, ce, loc=(0, 0, 0), rz=0):
    """bolsa de papel con doblez"""
    def f(bm):
        bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts: v.co = Vector((v.co.x * w, v.co.y * d * (1 if v.co.z < 0 else .86), (v.co.z + .5) * h))
        bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=5, use_grid_fill=True)
        for v in bm.verts:
            t = v.co.z / h; k = math.sin(math.pi * t); v.co.y *= 1 + .12 * k; v.co.x *= 1 + .03 * k; v.co += Vector((R(-1, 1), R(-1, 1), 0)) * .0016
    b = obj(malla(f), mat(c, .85), bis=0); top = caja(w * .96, d * .5, .03, mat(c, .85), (0, 0, h), bis=.008); e = etiqueta(b, w * .7, h * .52, 0, h * .47, txt, ce)
    for o in (b, top, e): o.matrix_world = Matrix.Translation(loc) @ Matrix.Rotation(rz, 4, 'Z') @ o.matrix_world.copy() if o is top else Matrix.Translation(loc) @ Matrix.Rotation(rz, 4, 'Z')
    top.matrix_world = Matrix.Translation(loc) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Translation((0, 0, h)); return b
def botella(perf, c, tapa, loc, rug=.18, txt=None, ce='#fff', ez=(.08, .17), er=.067):
    torno(perf, mat(c, rug), loc); rz = perf[-1][0] + .004; zt = perf[-1][1]
    torno([(0.001, zt + .028), (rz, zt + .026), (rz + .001, zt - .004), (rz - .003, zt - .006)][::-1], mat(tapa, .4), loc)
    if txt: torno([(er, ez[0]), (er, ez[1])], mat(ce, .6, 0, '~' + txt), loc, seg=24, uv=True)

# ── frutas y verduras
def manzana(c, l, s=1):
    def d(v): r = math.hypot(v.x, v.y); z = v.z - .03 * math.exp(-(r / .028) ** 2) * (1 if v.z > 0 else -.7); return Vector((v.x * (1 + .1 * v.z / .07), v.y * (1 + .1 * v.z / .07), z * .95))
    esfera(.07 * s, mat(c, .28, 0, None, 0, '#d9a03a' if c == '#c8281f' else '#d8c65a', 'm'), l, def_=d, rot=(R(-.4, .4), R(-.4, .4), R(0, 6)), seg=24); tubo([(l[0], l[1], l[2] + .035 * s), (l[0] + .006, l[1], l[2] + .06 * s), (l[0] + .014, l[1], l[2] + .085 * s)], [.004, .003, .0035], mat('#5b3c22', .8), 6)
def naranja(l): esfera(.066, mat('#ef8419', .45, 0, None, 0, '#f6a53a', 'n'), l, def_=lambda v: v * (1 + .012 * math.sin(v.x * 900) * math.sin(v.z * 800)), seg=24); torno([(.0, .004), (.009, .0), (.004, .006)], mat('#5c7a2c', .8), (l[0], l[1], l[2] + .063), seg=6)
def banano(l, rz, k):
    M = Matrix.Translation(l) @ Matrix.Rotation(rz, 4, 'Z'); P = [M @ Vector((.0, math.cos(a) * .14 - .1, math.sin(a) * .13 + .01 * k)) for a in [i / 9 * 2.0 + .25 for i in range(10)]]
    tubo(P, [.006, .012, .021, .025, .027, .027, .025, .021, .012, .008], mat('#f2c62f', .45, 0, None, 0, '#5d4a1c', 'p'), 8)
def zanahoria(l, rz):
    M = Matrix.Translation(l) @ Matrix.Rotation(rz, 4, 'Z'); P = [M @ Vector((i / 8 * .26, 0, 0)) for i in range(9)]; tubo(P, [.004, .011, .017, .021, .025, .027, .029, .03, .018], mat('#e9751c', .55, 0, None, 0, '#c9580f', 'n'), 10)
    for k in range(6): a = R(-.5, .5); tubo([M @ Vector((.25, 0, 0)), M @ Vector((.31, a * .06, .02 + R(0, .03))), M @ Vector((.37, a * .12, .02 + R(0, .05)))], [.005, .006, .002], mat('#3f8a35', .7), 5)
def tomate(l): esfera(.062, mat('#cf2f21', .22, 0, None, 0, '#e2592c', 'm'), l, seg=20, def_=lambda v: Vector((v.x * (1 + .05 * math.cos(5 * math.atan2(v.y, v.x))), v.y * (1 + .05 * math.cos(5 * math.atan2(v.y, v.x))), v.z * .82 - .014 * math.exp(-((v.x ** 2 + v.y ** 2) / .0006)) * (v.z > 0)))); [tubo([(l[0], l[1], l[2] + .042), (l[0] + .02 * math.cos(a), l[1] + .02 * math.sin(a), l[2] + .047), (l[0] + .035 * math.cos(a), l[1] + .035 * math.sin(a), l[2] + .04)], [.004, .004, .001], mat('#3d7a2e', .7), 5) for a in [i * 1.257 for i in range(5)]]
def lechuga(l):
    for k in range(16):
        a = k * 2.4; t = k / 16; r = .105 * (1 - t * .55)
        def d(v, a=a): return Vector((v.x, v.y, v.z)) + Vector((0, 0, .012 * math.sin(9 * math.atan2(v.y, v.x) + a * 3)))
        esfera(r, mat(['#4f9433', '#6fb044', '#93c95c'][k % 3], .6, 0, None, 0, '#d8ecae', 'n'), (l[0] + math.cos(a) * .045 * (1 - t), l[1] + math.sin(a) * .045 * (1 - t), l[2] + .05 + t * .045), (1, .34, .95), (R(-.25, .25) + .5 * (1 - t), 0, a), seg=12, def_=d)
def papa(l, s=1): esfera(.07 * s, mat('#b98c54', .85, 0, None, 0, '#8d6738', 'n'), l, (1.35, 1, .88), (R(-.3, .3), R(-.3, .3), R(0, 6)), seg=20, def_=lambda v: v * (1 + .05 * math.sin(v.x * 60) + .04 * math.sin(v.y * 70 + v.z * 50)))
O = {}
def nuevo(n, f): ACT.clear(); f(); O[n] = list(ACT)
def frutas():
    for x, y, z, c in [(-.2, -.06, .065, '#c8281f'), (-.07, -.1, .065, '#c8281f'), (-.14, .05, .065, '#8fb536'), (-.13, -.04, .165, '#c8281f')]: manzana(c, (x, y, z))
    for p in [(.08, -.09, .066), (.2, -.06, .066), (.13, .05, .066), (.14, -.04, .17)]: naranja(p)
    for k in range(4): banano((.0 + k * .03 - .04, .1, .06 + k * .012), -.35 + k * .22, k)
nuevo('frutas', frutas)
def verduras():
    lechuga((-.18, .05, 0)); [tomate(p) for p in [(-.03, -.09, .05), (.09, -.1, .05), (.02, .03, .05), (.03, -.05, .135)]]; [zanahoria((.06, .12 - k * .075, .03 + (k == 1) * .045), -.2 + k * .12) for k in range(3)]
nuevo('verduras', verduras)
def granos(c, n=26, s=1.0, l=(0, -.13)):
    for _ in range(n): esfera(.011 * s, mat(c, .35), (l[0] + R(-.2, .2), l[1] + R(-.035, .03), .008 * s), (1.45, 1, .75), (0, 0, R(0, 6)), seg=8)
nuevo('frijol', lambda: (bolsa(.26, .14, .33, '#7d2c20', 'FRÍJOL', '#f6ead2', (-.15, .03, 0), rz=.08), bolsa(.26, .14, .33, '#7d2c20', 'FRÍJOL', '#f6ead2', (.15, .05, 0), rz=-.1), granos('#7a2318')))
nuevo('lenteja', lambda: (bolsa(.26, .14, .33, '#8d7c3f', 'LENTEJA', '#f6f0dc', (-.15, .03, 0), rz=-.06), bolsa(.26, .14, .33, '#8d7c3f', 'LENTEJA', '#f6f0dc', (.15, .05, 0), rz=.1), granos('#7d6b2f', 40, .62)))
def sal():
    for x in (-.17, 0, .17): torno([(0, 0), (.066, 0), (.07, .006), (.07, .25), (.066, .258), (0, .258)], mat('#2d63a8', .5), (x, .02, 0), seg=24); torno([(.0712, .05), (.0712, .2)], mat('#ffffff', .6, 0, '~SAL'), (x, .02, 0), seg=24, uv=True); caja(.035, .02, .006, mat('#d9dde2', .3, .8), (x + .02, .0, .258), bis=.002)
nuevo('sal', sal)
def cafe(): paquete(.2, .13, .32, '#3b2116', 'CAFÉ', '#d9b98a', (-.13, .04, 0), .1); paquete(.2, .13, .32, '#3b2116', 'CAFÉ', '#d9b98a', (.12, .06, 0), -.08); granos('#2e180e', 30, .85)
nuevo('cafe', cafe)
nuevo('azucar', lambda: (paquete(.21, .13, .3, '#f3eef0', 'AZÚCAR', '#e58fa6', (-.13, .04, 0), -.08), paquete(.21, .13, .3, '#f3eef0', 'AZÚCAR', '#e58fa6', (.13, .05, 0), .1), [caja(.024, .024, .024, mat('#ffffff', .5), (R(-.18, .18), R(-.15, -.1), 0), (0, 0, R(0, 2)), bis=.003) for _ in range(9)]))
PA = [(0, 0), (.06, 0), (.066, .008), (.066, .075), (.06, .1), (.06, .16), (.066, .185), (.064, .225), (.045, .27), (.022, .3), (.02, .34)]
nuevo('aceite', lambda: [botella(PA, '#e3b021', '#b8321f', (x, .02, 0), .12, 'ACEITE', '#fff6dc', (.1, .165), .0665) for x in (-.18, 0, .18)])
def pasta():
    bolsa(.26, .12, .33, '#d8a53a', 'PASTA', '#1f4f93', (-.14, .04, 0), rz=.06)
    for k in range(46): a, r = R(0, 6.28), .034 * math.sqrt(R(0, 1)); tubo([(.15 + math.cos(a) * r, .0 + math.sin(a) * r, 0), (.15 + math.cos(a) * r * 1.25, math.sin(a) * r * 1.25, .3 + R(-.01, .01))], [.0032, .0032], mat('#e8c877', .6), 5)
    torno([(.041, .13), (.041, .165)], mat('#b8321f', .6), (.15, 0, 0))
nuevo('pasta', pasta)
nuevo('harina', lambda: (paquete(.21, .13, .31, '#efe6d3', 'HARINA', '#c79a52', (-.13, .04, 0), .07), paquete(.21, .13, .31, '#efe6d3', 'HARINA', '#c79a52', (.13, .05, 0), -.07)))
nuevo('arroz', lambda: (bolsa(.27, .15, .34, '#f1eee6', 'ARROZ', '#2c8a4b', (-.15, .03, 0), rz=.07), bolsa(.27, .15, .34, '#f1eee6', 'ARROZ', '#2c8a4b', (.15, .05, 0), rz=-.07)))
nuevo('papa', lambda: [papa((x, y, z), s) for x, y, z, s in [(-.21, -.04, .06, 1), (-.03, -.07, .06, 1.05), (.16, -.04, .06, .95), (-.13, .09, .06, 1), (.07, .09, .06, 1), (-.1, .0, .15, .95), (.08, 0, .15, 1)]])
def pan():
    def d(v): return Vector((v.x, v.y, max(v.z, -.045)))
    esfera(.1, mat('#a9641f', .7, 0, None, 0, '#dba863', 'z'), (-.1, .04, .05), (1.6, .9, 1.05), (0, 0, .15), seg=20, def_=d)
    for k in range(4): tubo([(-.2 + k * .055, -.03 + k * .008, .112), (-.185 + k * .055, .0, .136), (-.175 + k * .055, .04, .148), (-.165 + k * .055, .08, .136), (-.16 + k * .055, .11, .112)], [.004, .007, .008, .007, .004], mat('#e2b777', .85), 6)
    for x, y, z in [(.15, -.06, .04), (.25, .03, .04), (.12, .08, .04), (.18, .01, .1)]: esfera(.07, mat('#b9752c', .6, 0, None, 0, '#e8c083', 'z'), (x, y, z), (1, 1, .72), seg=16)
nuevo('pan', pan)
def carne():
    caja(.46, .32, .035, mat('#f4f4f2', .55), (0, 0, 0), bis=.014)
    for x, y, rz, s in [(-.1, 0, .2, 1), (.11, -.01, -.3, .85)]:
        dd = lambda v: Vector((v.x * (1 + .16 * math.cos(2.2 * math.atan2(v.y, v.x))), v.y, v.z)); esfera(.12 * s, mat('#f2dccb', .5), (x, y, .05), (1, .82, .24), (0, 0, rz), def_=dd); esfera(.112 * s, mat('#a92b2b', .32, 0, None, 0, '#c65a50', 'n'), (x, y, .054), (.98, .8, .25), (0, 0, rz), def_=dd)
        for k in range(4): tubo([(x - .06 + R(-.02, .02), y - .05 + k * .032, .081), (x, y - .045 + k * .03, .0835), (x + .06, y - .05 + k * .032 + R(-.01, .01), .08)], [.0025, .0035, .002], mat('#f3ddd2', .5), 5)
nuevo('carne', carne)
def leche():
    for x, rz in [(-.14, .1), (.13, -.1)]:
        M = Matrix.Translation((x, .03, 0)) @ Matrix.Rotation(rz, 4, 'Z'); w, h = .17, .24; me = bpy.data.meshes.new('l'); s = w / 2
        me.from_pydata([(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0), (-s, -s, h), (s, -s, h), (s, s, h), (-s, s, h), (-s * .97, 0, h + .075), (s * .97, 0, h + .075), (-s * .97, 0, h + .1), (s * .97, 0, h + .1)], [], [(3, 2, 1, 0), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 9, 8), (6, 7, 8, 9), (5, 6, 9), (7, 4, 8), (8, 9, 11, 10), (9, 8, 10, 11)]); me.update()
        b = obj(me, mat('#f7f8fa', .4), suave=False); b.matrix_world = M; e = etiqueta(b, w * .98, h * .72, 0, h * .42, 'LECHE', '#2f6fc4', 2); e.matrix_world = M
nuevo('leche', leche)
def huevos():
    caja(.5, .34, .045, mat('#8f8b7e', .95), (0, 0, 0), bis=.015)
    for i in range(4):
        for j in range(3): x, y = -.18 + i * .12, -.115 + j * .115; torno([(.035, .04), (.054, .075), (.057, .062)], mat('#8f8b7e', .95), (x, y, 0), seg=12); esfera(.043, mat(['#e8c9a2', '#dcb489', '#efd8ba'][(i + j) % 3], .5, 0, None, 0, '#cfa277', 'n'), (x, y, .098), def_=lambda v: Vector((v.x * (1 - v.z * 2.6), v.y * (1 - v.z * 2.6), v.z * 1.32)))
nuevo('huevos', huevos)
# ── lo que sigue en el texto
def celular(x, rz):
    g = [caja(.145, .016, .29, mat('#17191d', .25, .3), bis=.014), caja(.131, .002, .274, mat('#4da0e8', .15, 0, 'CEL', 1), (0, -.0088, .008), bis=0), caja(.09, .1, .012, mat('#c9ccd1', .4), (0, .03, 0), bis=.004)]; M = Matrix.Translation((x, .02, .012)) @ Matrix.Rotation(rz, 4, 'Z')
    for o in g[:2]: o.matrix_world = M @ Matrix.Rotation(-.24, 4, 'X') @ Matrix.Translation(o.location)
    pl = g[1].data; l = pl.uv_layers.new(name='UVMap'); [setattr(l.data[i], 'uv', (pl.vertices[lo.vertex_index].co.x / .131 + .5, pl.vertices[lo.vertex_index].co.z / .274)) for i, lo in enumerate(pl.loops)]
    g[2].matrix_world = Matrix.Translation((x, .04, 0)) @ Matrix.Rotation(rz, 4, 'Z')
nuevo('celular', lambda: [celular(x, r) for x, r in [(-.2, .12), (0, 0), (.2, -.12)]])
def compu():
    caja(.5, .34, .016, mat('#a9adb5', .35, .7), (0, -.02, 0), bis=.008); caja(.43, .14, .002, mat('#2a2c31', .6), (0, .05, .0165), bis=0); caja(.14, .09, .0015, mat('#9a9ea6', .3, .6), (0, -.12, .0165), bis=0)
    for j in range(4):
        for i in range(12): caja(.03, .026, .004, mat('#3b3e45', .5), (-.2 + i * .0364, -.0 + j * .033, .018), bis=0)
    t = caja(.5, .012, .33, mat('#a9adb5', .35, .7), bis=.006); p = caja(.472, .002, .3, mat('#5b8fd0', .15, 0, 'PC', 1), bis=0); M = Matrix.Translation((0, .15, .016)) @ Matrix.Rotation(-.22, 4, 'X'); t.matrix_world = M; p.matrix_world = M @ Matrix.Translation((0, -.0072, .016))
    l = p.data.uv_layers.new(name='UVMap'); [setattr(l.data[i], 'uv', (p.data.vertices[lo.vertex_index].co.x / .472 + .5, p.data.vertices[lo.vertex_index].co.z / .3)) for i, lo in enumerate(p.data.loops)]
nuevo('computador', compu)
def internet():
    caja(.44, .27, .07, mat('#202328', .45), (0, 0, .01), bis=.02); [caja(.32, .004, .004, mat('#33373d', .5), (0, -.06 + k * .03, .0805), bis=0) for k in range(6)]
    for x in (-.19, -.065, .065, .19): tubo([(x, .12, .06), (x, .13, .14), (x * 1.05, .135, .36)], [.013, .012, .009], mat('#202328', .45), 10)
    for k in range(5): caja(.018, .003, .007, mat('#1ffce3', .4, 0, None, 1), (-.12 + k * .05, -.1355, .045), bis=0)
nuevo('internet', internet)
PV = [(0, 0), (.044, 0), (.048, .006), (.048, .19), (.042, .225), (.02, .27), (.0165, .29), (.0165, .36)]
PW = [(0, 0), (.058, 0), (.062, .006), (.062, .17), (.05, .2), (.022, .225), (.02, .26)]
nuevo('licores', lambda: (botella(PV, '#2b1520', '#7a1f2b', (-.2, .03, 0), .12, 'VINO', '#f3ead6', (.06, .15), .0488), botella(PV, '#1d2b1b', '#1d1d1f', (-.07, .0, 0), .12, 'VINO', '#f3ead6', (.06, .15), .0488), botella(PW, '#b4651d', '#22201d', (.08, .02, 0), .1, 'RON', '#efe0b8', (.05, .135), .0628), botella([(0, 0), (.05, 0), (.053, .006), (.053, .22), (.04, .25), (.019, .28), (.018, .32)], '#d8e4e0', '#c0392b', (.22, .03, 0), .1, 'ANÍS', '#d94f3a', (.07, .17), .0538)))
def lata(x, y, c, t): torno([(0, .003), (.04, 0), (.054, .008), (.058, .016), (.058, .205), (.05, .222), (.05, .228), (.046, .226), (.044, .219), (0, .219)], mat('#c9ccd1', .25, .9), (x, y, 0), seg=22); torno([(.0584, .018), (.0584, .203)], mat(c, .28, .2, '~' + t), (x, y, 0), seg=22, uv=True)
nuevo('cerveza', lambda: [lata(-.16 + i * .15, .06 - j * .13, '#d9a21f', 'CERVEZA') for i in range(3) for j in range(2)])
def cig():
    for x, rz in [(-.2, .15), (-.06, -.05)]:
        M = Matrix.Translation((x, .02, 0)) @ Matrix.Rotation(rz, 4, 'Z'); b = caja(.12, .05, .16, mat('#f3f2ee', .5), bis=.003); t = caja(.122, .052, .06, mat('#b3392f', .5), bis=.003); b.matrix_world = M; t.matrix_world = M @ Matrix.Translation((0, 0, .16)); e = etiqueta(b, .118, .09, 0, .07, 'TABACO', '#d8d6cf', 2); e.matrix_world = M
    for k in range(3): tubo([(.06 + k * .03, -.1, .009), (.06 + k * .03 + .05, -.02, .009)], [.0085, .0085], mat('#fbfaf6', .8), 10); tubo([(.06 + k * .03 - .022, -.135, .009), (.06 + k * .03, -.1, .009)], [.0086, .0086], mat('#d99a4e', .8), 10)
    caja(.045, .03, .17, mat('#6a4bd0', .35), (.12, .05, 0), bis=.012); caja(.024, .02, .035, mat('#1d1d20', .4), (.12, .05, .17), bis=.008); caja(.045, .03, .17, mat('#1fa58f', .35), (.21, .06, 0), bis=.012); caja(.024, .02, .035, mat('#1d1d20', .4), (.21, .06, .17), bis=.008)
nuevo('cigarrillos', cig)
PG = [(0, .004), (.03, 0), (.052, .012), (.058, .04), (.05, .085), (.055, .13), (.058, .16), (.055, .21), (.035, .26), (.019, .285), (.018, .31)]
nuevo('gaseosas', lambda: (botella(PG, '#2a0f0c', '#5b3f8c', (-.18, .02, 0), .12, 'NEGRA', '#5b3f8c', (.125, .205), .0588), botella(PG, '#e8791c', '#f1f1f1', (-.03, .04, 0), .12, 'NARANJA', '#2c8a4b', (.125, .205), .0588), botella(PG, '#6aa83c', '#f1f1f1', (.12, .02, 0), .12, 'LIMÓN', '#f4e04a', (.125, .205), .0588), lata(.24, -.02, '#5b3f8c', 'NEGRA')))
def cajas():
    for w, d, h, l, rz in [(.36, .3, .25, (-.08, .02, 0), .1), (.22, .2, .16, (.2, .05, 0), -.25), (.2, .17, .12, (-.06, .03, .25), -.15)]:
        M = Matrix.Translation(l) @ Matrix.Rotation(rz, 4, 'Z'); b = caja(w, d, h, mat('#b58a55', .9), bis=.004); c = caja(.05, d + .003, h + .002, mat('#d9c19a', .35), bis=.002); s = caja(w * .985, .004, .0015, mat('#8d6a3f', .9), bis=0); e = caja(w * .34, .002, h * .42, mat('#f6f6f4', .7, 0, 'ENVÍO'), bis=0)
        for o, p in ((b, (0, 0, 0)), (c, (0, 0, -.0)), (s, (0, 0, h + .0012)), (e, (w * .24, -d / 2 - .0018, h * .3))): o.matrix_world = M @ Matrix.Translation(p)
        l2 = e.data.uv_layers.new(name='UVMap'); [setattr(l2.data[i], 'uv', (e.data.vertices[lo.vertex_index].co.x / (w * .34) + .5, e.data.vertices[lo.vertex_index].co.z / (h * .42))) for i, lo in enumerate(e.data.loops)]
nuevo('plataformas', cajas)

from mathutils import noise
exec(open(os.path.join(os.path.dirname(__file__), 'figuras.py')).read())
exec(open(os.path.join(os.path.dirname(__file__), 'personajes.py')).read())
exec(open(os.path.join(os.path.dirname(__file__), 'deficit.py')).read())
exec(open(os.path.join(os.path.dirname(__file__), 'mercado2.py')).read())
exec(open(os.path.join(os.path.dirname(__file__), 'vaca.py')).read())
exec(open(os.path.join(os.path.dirname(__file__), 'anfitriones.py')).read())

# ── exportar
bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); BIN = bytearray(); IDX = {}
def pone(b): 
    while len(BIN) % 4: BIN.append(0)
    o = len(BIN); BIN.extend(b); return o
from mathutils import noise
def mezcla(k, p, vi, nv, z0, z1, o):
    g = k['g']; t = (p.z - z0) / max(1e-6, z1 - z0)
    if not g: return 0
    if g == 'z': f = max(0, 1 - t * 2.2)
    elif g == 'n': f = .5 + .9 * noise.noise(p * 34) + .35 * noise.noise(p * 90)
    elif g == 'm': f = max(0, 1.25 * noise.noise(p * 13) + .5 * (t - .55))
    elif g == 'p': u = vi / nv; f = max(0, 1 - min(u, 1 - u) * 11)
    elif g == 'v': f = max(0, min(1, (noise.noise(p * 3.1 + Vector((3.7, 1.2, 8.1))) - .06) * 14))
    elif g == 'h': a = o.data.attributes.get('cav'); f = a.data[vi].value if a else .5 + .9 * noise.noise(p * 34)
    else: f = 0
    return max(0, min(255, round(f * 255)))
tot = 0
for n, objs in O.items():
    partes = {}
    for o in objs:
        ev = o.evaluated_get(dg); me = ev.to_mesh(); me.calc_loop_triangles(); k = o.data.materials[0]['k']; kj = json.loads(k); bz = [c for v in me.vertices for c in [(o.matrix_world @ v.co).z]]; zmin, zmax = min(bz), max(bz); nverts = len(me.vertices); P = partes.setdefault(k, dict(v={}, V=[], N=[], U=[], I=[], X=[])); mw = o.matrix_world; nm = mw.to_3x3().inverted_safe().transposed(); uv = me.uv_layers[0].data if me.uv_layers and json.loads(k)['e'] else None; cn = me.corner_normals
        for t in me.loop_triangles:
            for li in t.loops:
                p = mw @ me.vertices[me.loops[li].vertex_index].co; q = (nm @ Vector(cn[li].vector)).normalized(); u = uv[li].uv if uv else (0, 0); key = (*[round(x, 4) for x in p], *[round(x, 1) for x in q], round(u[0], 3), round(u[1], 3))
                if key not in P['v']: P['v'][key] = len(P['V']); P['V'].append((p.x, p.z, -p.y)); P['N'].append((q.x, q.z, -q.y)); P['U'].append((u[0], u[1])); P['X'].append(mezcla(kj, p, me.loops[li].vertex_index, nverts, zmin, zmax, o))
                P['I'].append(P['v'][key])
        ev.to_mesh_clear()
    L = []
    for k, P in partes.items():
        nv = len(P['V']); assert nv < 65536
        # 1 unidad = 1/15000 m en int16: alcanza ±2,18 m
        a = pone(struct.pack(f'<{nv*3}h', *[max(-32767, min(32767, round(c * 15000))) for v in P['V'] for c in v])); b = pone(struct.pack(f'<{nv*3}b', *[round(c * 127) for v in P['N'] for c in v])); c = pone(struct.pack(f'<{nv*2}H', *[max(0, min(65535, round(c * 65535))) for v in P['U'] for c in v])) if json.loads(k)['e'] else -1; d = pone(struct.pack(f"<{len(P['I'])}H", *P['I']))
        x = pone(struct.pack(f'<{nv}B', *P['X'])) if json.loads(k)['g'] else -1
        L.append(dict(x=x, mat=json.loads(k), nv=nv, ni=len(P['I']), p=a, n=b, u=c, i=d)); tot += len(P['I']) // 3
    IDX[n] = L
os.makedirs(SAL, exist_ok=True); json.dump(IDX, open(os.path.join(SAL, 'objetos.json'), 'w'), separators=(',', ':'), ensure_ascii=False); import gzip; open(os.path.join(SAL, 'objetos.binz'), 'wb').write(gzip.compress(bytes(BIN), 9, mtime=0))
print('OBJETOS', len(IDX), 'triángulos', tot, 'bytes', len(BIN), {n: sum(p['ni'] for p in l) // 3 for n, l in IDX.items() if n[:2] in ('c_', 'co') or n in ('p0', 'p3')})

if '--' in sys.argv:                     # hoja de contacto para revisar
    solo = sys.argv[sys.argv.index('--') + 2:] ; i = 0; sc = bpy.context.scene
    for n, objs in O.items():
        if solo and not any(n.startswith(x) for x in solo):
            for o in objs: o.hide_render = True
            continue
        M = Matrix.Translation(((i % 8) * (1.5 if solo else .72), 0, -(i // 8) * (2 if solo else .62)))
        for o in objs: o.matrix_world = M @ o.matrix_world
        i += 1
    W = 7 * (1.5 if solo else .72); cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); cam.data.lens = 46; sc.camera = cam; z = -(max(0, i - 1) // 8) * (2 if solo else .62) / 2 + (.8 if solo else .15); cam.location = (W / 2, -W * 1.75, z + W * .18); cam.rotation_euler = (Vector((W / 2, 0, z)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    for loc, e in [((0, -W, W * .8), 60 * W * W), ((W, -W * .6, W * .4), 22 * W * W)]: l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = W * .6; o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (Vector((W / 2, 0, z)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
    w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.62, .65, .7, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .5; sc.world = w
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; sc.cycles.use_denoising = True; sc.render.resolution_x = 1600; sc.render.resolution_y = 900; sc.render.filepath = sys.argv[sys.argv.index('--') + 1]; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices(); [setattr(d, 'use', d.type == 'METAL') for d in pr.devices]; sc.cycles.device = 'GPU'; bpy.ops.render.render(write_still=True)
