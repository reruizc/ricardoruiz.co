# Se ejecuta dentro de objetos.py, después de personajes.py. Don Déficit (sala 2): sentado, frente hacia −Y, por piezas para animarlo.
# La carne se funde: cada pieza junta varias formas, se rehace como una sola piel (remesh), se le suben arrugas, verrugas y nervios y se aligera.
from mathutils.bvhtree import BVHTree
RD = random.Random(11)
PIEL_D = mat('#868a67', .55, 0, None, 0, '#191611', 'h'); PANZA_D = mat('#9c9774', .55, 0, None, 0, '#2c261f', 'h'); CRU = mat('#8c3d3a', .4, 0, None, 0, '#4a1216', 'n'); GAR = mat('#15120f', .25); CUE = mat('#7a6a4d', .5, 0, None, 0, '#191410', 'p'); TELA_D = mat('#2b2531', .9); BOCA_D = mat('#2a0609', .5); DIE_D = mat('#d9cb98', .25, 0, None, 0, '#6b4a1c', 'p'); ENC = mat('#7d2230', .25, 0, None, 0, '#3d0d16', 'n'); PELO_D = mat('#17120e', .8)
def carne(f, vox, m, tris, disp=None, verrugas=0, corte=None, suaviza=5, escala=9):
    i0 = len(ACT); f(); L = ACT[i0:]; del ACT[i0:]; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); bm = bmesh.new()
    for o in L: me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); bm.from_mesh(me)
    me = bpy.data.meshes.new('c'); bm.to_mesh(me); bm.free()
    for o in L: bpy.data.objects.remove(o)
    def aplica(me, mods):
        t = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(t)
        for tipo, kv in mods:
            q = t.modifiers.new('q', tipo)
            for k, v in kv.items(): setattr(q, k, v)
        bpy.context.view_layer.update(); r = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t); return r
    me = aplica(me, [('REMESH', dict(mode='VOXEL', voxel_size=vox)), ('SMOOTH', dict(factor=.5, iterations=suaviza))])
    bm = bmesh.new(); bm.from_mesh(me); bm.normal_update(); bm.verts.ensure_lookup_table(); N = [v.normal.copy() for v in bm.verts]; C = [(bm.verts[RD.randrange(len(bm.verts))].co.copy(), RD.uniform(.5, 1)) for _ in range(verrugas)]
    for v, n in zip(bm.verts, N):
        p = v.co.copy(); d = .006 * noise.noise(p * 22) + .0035 * noise.noise(p * 55)
        if disp: d += disp(p, n)
        for c, k in C:
            r = .026 * k * (escala / 9); q = (p - c).length
            if q < r: d += .018 * k * (escala / 9) * (1 - (q / r) ** 2)
        v.co = p + n * d
    if corte is not None: bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, corte[0]), plane_no=(0, 0, corte[1]), clear_outer=True)
    bmesh.ops.triangulate(bm, faces=bm.faces[:]); n0 = len(bm.faces); bm.to_mesh(me); bm.free(); me = aplica(me, [('DECIMATE', dict(ratio=min(1, tris / n0)))]) if n0 > tris else me
    bm = bmesh.new(); bm.from_mesh(me); bm.normal_update(); bm.verts.ensure_lookup_table(); cav = [sum(v.normal.dot((e.other_vert(v).co - v.co).normalized()) for e in v.link_edges) / max(1, len(v.link_edges)) for v in bm.verts]
    for _ in range(2): cav = [(cav[v.index] + sum(cav[e.other_vert(v).index] for e in v.link_edges) / max(1, len(v.link_edges))) / 2 for v in bm.verts]
    val = [max(0, min(1, .3 + 4.8 * cav[v.index] + .5 * noise.noise(v.co * escala * .9) + .22 * noise.noise(v.co * 44))) for v in bm.verts]; bm.to_mesh(me); bm.free(); a = me.attributes.new('cav', 'FLOAT', 'POINT'); a.data.foreach_set('value', val); return obj(me, m)
def arbol(o): return BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices], [p.vertices[:] for p in o.data.polygons])
def pua(p, d, l, r, m=CUE, seg=8, dobla=(0, 0, 0)):
    p, d, q = Vector(p), Vector(d).normalized(), Vector(dobla); return tubo([p - d * l * .25, p, p + d * l * .45 + q * .35, p + d * l * .8 + q * .8, p + d * l + q * 1.2], [r * 1.05, r, r * .68, r * .3, .0015], m, seg)
def nervio(T, pts, r, m):      # cordón pegado a la piel: cada punto se lanza contra el árbol
    P = []
    for a, b in pts:
        h = T.ray_cast(Vector(a), (Vector(b) - Vector(a)).normalized())
        if h[0]: P.append(h[0] + h[1] * r * .25)
    if len(P) > 2: tubo(P, [r * (.35 + .65 * math.sin(math.pi * (i + .5) / len(P))) for i in range(len(P))], m, 6)

def glo_cuerpo():
    def f():
        anillos([(0, .1, 0, .64, .52), (0, .1, .12, .77, .6), (0, .1, .32, .78, .6), (0, .09, .5, .7, .55), (0, .09, .6, .72, .56), (0, .09, .78, .66, .52), (0, .09, .9, .65, .5), (0, .1, 1.06, .67, .48), (0, .1, 1.2, .67, .44), (0, .1, 1.32, .6, .38), (0, .06, 1.43, .44, .32), (0, .02, 1.5, .33, .27)], GP, 44)
        esfera(.42, GP, (0, .3, 1.28), (1.15, .75, .75), (.3, 0, 0), seg=24)      # joroba
        for s in (-1, 1):
            esfera(.27, GP, (s * .27, -.23, 1.1), (1.08, .72, .95), (.25, 0, s * .15), seg=24); esfera(.27, GP, (s * .53, .06, 1.27), (1, .95, .95), seg=22); esfera(.2, GP, (s * .3, .16, 1.46), (1.2, 1, .8), (0, s * .5, 0), seg=18)
            miembro([(s * .34, .02, .26), (s * .56, -.36, .34), (s * .7, -.72, .3), (s * .74, -1.0, .2)], [.33, .31, .24, .16], GP, 5, 18); esfera(.14, GP, (s * .64, -.62, .46), (1, 1, .7), seg=16); esfera(.17, GP, (s * .76, -1.12, .13), (.9, 1.4, .72), (0, 0, s * .12), seg=18)
            for k in range(4): x = s * (.655 + .072 * k); miembro([(x, -1.22, .13), (x + s * .008, -1.33, .14), (x + s * .012, -1.42, .075)], [.062, .058, .05], GP, 3, 10)
            for k in range(4): z = .95 - .0 * k; miembro([(s * .16, -.4 + .02 * k, 1.0 - .0), (s * .3, -.4, .97)], [.02, .02], GP, 2, 6)
        for z, r, y in [(1.41, .35, .0), (1.48, .31, -.02), (1.54, .28, -.03)]: anillos([(0, y, z - .035, r * .86, r * .74), (0, y, z - .02, r * .97, r * .84), (0, y, z, r, r * .87), (0, y, z + .02, r * .97, r * .84), (0, y, z + .035, r * .86, r * .74)], GP, 30)
        for z, y in [(.62, .5), (.82, .47), (1.02, .42)]: esfera(.3, GP, (0, y - .06, z), (1.7, .62, .36), seg=20)
    def d(p, n):
        r = 0
        if p.z > .85 and p.y > -.1: r += .012 * math.sin(p.z * 46 + 3 * noise.noise(p * 4)) * max(0, 1 - abs(p.x) * 1.6)      # costillas y pliegues de la espalda
        if p.y < -.3 and p.z < .6: r += .008 * math.sin(p.y * 60 + p.x * 12)
        return r
    c = carne(f, .021, PIEL_D, 15000, d, verrugas=70, suaviza=6)
    for s in (-1, 1):
        for k in range(4): x = s * (.667 + .072 * k); pua((x, -1.425, .075), (s * .05, -1, -.12), .15 - .012 * k, .034, GAR, 8, (0, 0, -.03))
        for k, (x, y, z, l) in enumerate([(.5, .2, 1.5, .2), (.64, .1, 1.47, .17), (.72, -.02, 1.36, .14)]): pua((s * x, y, z), (s * .7, .25, .9), l, .04, CUE, 8, (s * .02, .04, 0))
        alf(miembro([(s * .33, .06, .22), (s * .5, -.24, .3), (s * .6, -.46, .3)], [.37, .345, .32], TELA_D, 4, 18))
        for k in range(16):      # borde roto del pantalón
            a = 2 * math.pi * k / 16; w = .22; P0 = Vector((s * .6, -.46, .3)); e1, e2 = Vector((.94, s * .33, 0)), Vector((0, 0, 1)); q = lambda b, r, t: P0 + (e1 * math.cos(b) + e2 * math.sin(b)) * r + Vector((s * .38, -.92, .0)) * t
            me = bpy.data.meshes.new('j'); me.from_pydata([q(a - w, .32, -.02), q(a + w, .32, -.02), q(a + .05, .318, .05 + .07 * RD.random())], [], [(0, 1, 2), (0, 2, 1)]); me.update(); obj(me, TELA_D, suave=False)
    anillos([(0, .1, .0, .7, .58), (0, .1, .13, .81, .64), (0, .1, .3, .815, .635), (0, .1, .4, .76, .6)], TELA_D, 40)
    T = arbol(c)
    for k in range(9): z = 1.62 - k * .13; h = T.ray_cast(Vector((0, 2, z)), Vector((0, -1, 0))); pua(h[0] if h[0] else (0, .5, z), (0, 1, .55), .22 - .012 * k, .058 - .003 * k, CUE, 10, (0, .0, .06))
    for s in (-1, 1):
        for j in range(3): nervio(T, [((s * (.9 + .02 * i), -.5 - .1 * j, 1.5 - .07 * i - .08 * j), (s * .3, .1, 1.35 - .06 * i - .08 * j)) for i in range(7)], .011, CRU)
    P = []      # cadena con monedas
    for k in range(41):
        a = -1.25 + 2.5 * k / 40; x = .37 * math.sin(a); z = 1.5 - .22 * math.cos(a) ** 1.5 * (1 if math.cos(a) > 0 else 0); h = T.ray_cast(Vector((x, -2, z)), Vector((0, 1, 0)))
        if h[0]: P.append(h[0] + h[1] * .018)
    OR_ = mat('#c9962f', .3, .9); tubo(P, [.016 + .006 * (k % 2) for k in range(len(P))], OR_, 8)
    for k in range(4, len(P) - 4, 4): p = P[k] + Vector((0, -.015, -.062)); torno([(0, -.007), (.052, -.007), (.056, 0), (.052, .007), (0, .007)], OR_, p, (math.pi / 2 - .25, 0, RD.uniform(-.2, .2)), seg=16); tubo([P[k], p + Vector((0, 0, .05))], [.008, .008], OR_, 6)
nuevo('glo_cuerpo', glo_cuerpo)

def glo_panza():      # gira alrededor de su propio centro: se infla en la página; la correa va a z −.085…+.085
    def f(): esfera(.62, GP, (0, 0, 0), (1.08, 1.04, .9), seg=48, def_=lambda v: Vector((v.x * (1 + .05 * max(0, -v.z / .62) - .05 * max(0, v.z / .62)), v.y * (1 + .08 * max(0, -v.z / .62)), v.z)))
    def d(p, n):
        r = 0; q = math.hypot(p.x, p.z + .26)
        if p.y < 0 and q < .1: r -= .075 * (1 - q / .1) ** .7
        if p.y < 0: r += .007 * math.sin(p.x * 70 + 5 * noise.noise(p * 5)) * max(0, min(1, (abs(p.z) - .12) * 6)) * max(0, -p.z * 2.4) - (.010 if abs(math.sin(p.z * 14 + .6)) < .13 and abs(p.z) > .14 else 0)
        return r
    c = carne(f, .02, PANZA_D, 7500, d, verrugas=26, suaviza=2); T = arbol(c)
    for s, z0, dz in [(-1, .42, -.03), (1, .46, -.035), (-1, -.16, -.045), (1, -.2, -.035)]:
        for j in range(3): nervio(T, [(((s * (.12 + .1 * i + .06 * j)) * 1.6, -1.4, z0 + dz * i * (j + .6) + .05 * math.sin(i * 1.9 + j)), (0, 0, (z0 + dz * i * (j + .6)) * .6)) for i in range(7)], .0095 - .0015 * j, mat('#5b4450', .5))
    # cicatriz cosida
    S_ = [(-.05, .5), (-.02, .42), (.05, .34), (.07, .26), (.13, .17)]; P = []
    for x, z in S_: h = T.ray_cast(Vector((x * 1.5, -1.4, z)), Vector((-x * .35, 1.4, -z * .15)).normalized()); P.append(h[0] + h[1] * .003)
    miembro(P, [.01, .02, .022, .018, .008], CRU, 4, 8)
    for k in range(7): a = k / 6 * (len(P) - 1); i = min(int(a), len(P) - 2); q = P[i].lerp(P[i + 1], a - i); tubo([q + Vector((-.05, .004, .014)), q + Vector((-.02, -.018, .004)), q + Vector((.02, -.018, -.004)), q + Vector((.05, .004, -.014))], [.006, .007, .007, .006], GAR, 6)
nuevo('glo_panza', glo_panza)

def dientes(n, a0, a1, rx, ry, y0, z, s, L):      # s = −1 hacia abajo
    for k in range(n):
        a = a0 + (a1 - a0) * (k + .5) / n + RD.uniform(-.03, .03); l = L(k) * RD.uniform(.85, 1.15); c, e = math.cos(a), math.sin(a); p = Vector((rx * c, y0 - ry * e, z)); pua(p, (c * .28 + RD.uniform(-.16, .16), -e * .3 + RD.uniform(-.1, .1), s), l, .021 + .1 * max(0, l - .07) * .9, DIE_D, 8, (-c * .012, e * .014, 0)); esfera(.026, ENC, p + Vector((0, 0, -s * .006)), (1, 1, 1.1), seg=8)
def glo_cabeza():      # origen en la bisagra de la quijada; plana por debajo
    def f():
        esfera(.31, GP, (0, -.05, .1), (1.02, 1.0, .96), seg=36, def_=lambda v: Vector((v.x * (1 - .2 * max(0, v.z / .31)), v.y, v.z))); esfera(.2, GP, (0, .14, .16), (1.15, .9, 1.05), seg=20)
        miembro([(-.31, -.2, .27), (-.17, -.315, .262), (-.05, -.35, .2), (0, -.36, .205), (.05, -.35, .2), (.17, -.315, .262), (.31, -.2, .27)], [.045, .062, .058, .05, .058, .062, .045], GP, 5, 12)      # ceño en V
        for s in (-1, 1):
            esfera(.1, GP, (s * .21, -.24, .1), (1.15, .9, .75), (0, 0, s * -.4), seg=18); miembro([(s * .3, -.12, .16), (s * .25, -.26, .12), (s * .13, -.33, .06)], [.04, .045, .04], GP, 4, 10)      # pómulos
            esfera(.042, GP, (s * .055, -.385, .118), (1.15, 1, .95), seg=12); esfera(.06, GP, (s * .16, .0, .37), (1, 1, .7), seg=12)
            miembro([(s * .28, .04, .14), (s * .36, .05, .2), (s * .47, .09, .3)], [.075, .07, .012], GP, 5, 12)      # oreja de punta
            miembro([(s * .1, -.37, .1), (s * .2, -.33, .03), (s * .27, -.24, -.03)], [.016, .02, .016], GP, 4, 8)      # surco de la mueca
        miembro([(0, -.31, .27), (0, -.37, .19), (0, -.4, .13)], [.034, .04, .056], GP, 4, 12); esfera(.34, GP, (0, -.04, .02), (1.0, 1.0, .5), seg=30)
    def d(p, n):
        r = 0
        if p.z > .28 and p.y < 0: r += .0085 * math.sin(p.z * 105 + 2.2 * math.cos(p.x * 14)) * max(0, 1 - abs(p.x) * 3.4)      # arrugas de la frente
        for s in (-1, 1):
            q = math.hypot(p.x - s * .118, (p.z - .165) * 1.15)
            if p.y < -.1 and q < .075: r -= .05 * (1 - (q / .075) ** 2)      # cuenca
            q = math.hypot(p.x - s * .042, p.z - .1)
            if p.y < -.36 and q < .024: r -= .04 * (1 - q / .024)
            if abs(p.x) > .2 and p.z < .12: r += .005 * math.sin(p.z * 120 - abs(p.x) * 60)
        return r
    c = carne(f, .0105, PIEL_D, 11000, d, verrugas=34, corte=(-.012, -1), suaviza=3, escala=14); torno([(0, .04), (.16, .03), (.262, 0), (.285, -.008)], BOCA_D, (0, -.07, .0), seg=30)
    P = [(.318 * math.cos(a), -.05 - .318 * math.sin(a), .0 + .03 * math.sin(a) ** 6 + .006 * math.sin(a * 23)) for a in [math.pi * k / 40 for k in range(41)]]; tubo(P, [.022 + .009 * abs(math.sin(k * .9)) for k in range(41)], CRU, 8); tubo([(x * .9, -.05 + (y + .05) * .9, z - .02) for x, y, z in P], [.026] * 41, ENC, 8)
    dientes(15, .14 * math.pi, .86 * math.pi, .286, .286, -.05, -.02, -1, lambda k: .17 if k in (3, 11) else .115 if k in (5, 9) else .075)
    for s in (-1, 1):
        esfera(.046, mat('#1a0504', .3), (s * .118, -.258, .165), (1.1, .8, 1), seg=16); esfera(.036, mat('#ffb629', .3, 0, None, 1), (s * .117, -.283, .163), (1.1, .75, .82), (0, s * -.35, 0), seg=16); esfera(.0125, mat('#080303', .2), (s * .115, -.306, .162), (.6, .5, 2.1), (0, s * -.12, 0), seg=10)
        pu = [(s * .15, .03, .34), (s * .29, .06, .41), (s * .41, .05, .52), (s * .425, .0, .65), (s * .36, -.05, .74)]; miembro(pu, [.066, .056, .044, .028, .004], CUE, 6, 12)
        for k in range(6): u = k / 6; i = min(int(u * 3.4), 3); q = Vector(pu[i]).lerp(Vector(pu[i + 1]), u * 3.4 - i); e = (Vector(pu[i + 1]) - Vector(pu[i])).normalized(); tubo([q + (e.orthogonal() * math.cos(b) + e.cross(e.orthogonal()) * math.sin(b)) * (.066 - .042 * u) for b in [2 * math.pi * j / 14 for j in range(15)]], [.008] * 15, mat('#4d4130', .6), 5)
        tubo([(s * .4 + .016 * math.cos(b), .07, .205 + .022 * math.sin(b)) for b in [2 * math.pi * j / 14 for j in range(15)]], [.0055] * 15, mat('#d9ab45', .3, .9), 6)
        for k in range(9): a = .5 + k * .23; x, y = s * (.05 + .03 * k), .12 + .16 * math.sin(a); tubo([(x, y, .34 - .016 * k), (x * 1.15, y + .08, .33 - .03 * k), (x * 1.25, y + .13, .16 - .03 * k), (x * 1.2 + s * .02, y + .12, -.02 - .02 * (k % 3))], [.011, .01, .007, .001], PELO_D, 5)
    for k in range(3): tubo([(-.1 + .1 * k, -.34, -.04), (-.1 + .1 * k, -.342, -.1 - .03 * (k % 2)), (-.1 + .1 * k + .004, -.342, -.15 - .05 * (k % 2))], [.004, .0028, .0055], mat('#cfd6b4', .1), 6)      # baba
nuevo('glo_cabeza', glo_cabeza)
def glo_quijada():
    def f():
        esfera(.31, GP, (0, -.06, -.1), (1.1, 1.06, .72), seg=36, def_=lambda v: Vector((v.x, v.y, min(v.z, .1)))); esfera(.17, GP, (0, -.29, -.2), (1.25, .7, .6), seg=20); esfera(.23, GP, (0, -.12, -.27), (1.2, .95, .5), seg=22)
        for s in (-1, 1): esfera(.1, GP, (s * .27, -.06, -.1), (.8, 1.2, 1), seg=14); miembro([(s * .3, -.12, -.06), (s * .24, -.28, -.14), (s * .1, -.36, -.17)], [.04, .045, .04], GP, 4, 10)
        pua((0, -.42, -.2), (0, -1, -.35), .09, .045, GP)
    c = carne(f, .0115, PIEL_D, 6500, lambda p, n: .006 * math.sin(p.z * 95 + p.x * 16) * (1 if p.z < -.1 else 0), verrugas=22, corte=(.004, 1), suaviza=3, escala=14); torno([(0, -.05), (.18, -.04), (.27, -.006), (.295, .004)], BOCA_D, (0, -.07, 0), seg=30)
    P = [(.33 * math.cos(a), -.06 - .325 * math.sin(a), -.004 - .03 * math.sin(a) ** 6 + .006 * math.sin(a * 19)) for a in [math.pi * k / 40 for k in range(41)]]; tubo(P, [.024 + .009 * abs(math.sin(k * .8)) for k in range(41)], CRU, 8); tubo([(x * .9, -.06 + (y + .06) * .9, z + .014) for x, y, z in P], [.026] * 41, ENC, 8)
    dientes(14, .15 * math.pi, .85 * math.pi, .292, .288, -.06, .014, 1, lambda k: .2 if k in (2, 11) else .08)
    miembro([(0, .08, -.02), (0, -.12, .03), (.01, -.3, .03), (.03, -.42, -.04), (.05, -.47, -.14)], [.1, .115, .095, .06, .035], mat('#a3394a', .25, 0, None, 0, '#4d1020', 'n'), 5, 12)
    for s in (-1, 1): miembro([(.05, -.465, -.12), (.05 + s * .03, -.485, -.19), (.05 + s * .055, -.47, -.25)], [.03, .02, .003], mat('#a3394a', .25, 0, None, 0, '#4d1020', 'n'), 4, 8)
nuevo('glo_quijada', glo_quijada)
def glo_sup():
    def f(): miembro([(0, 0, .06), (0, 0, -.12), (0, 0, -.32), (0, 0, -.46)], [.2, .19, .165, .13], GP, 5, 18); esfera(.15, GP, (0, 0, -.46), seg=16); esfera(.14, GP, (0, .06, -.22), (1.05, 1, 1.5), seg=16); esfera(.11, GP, (0, -.07, -.2), (1.2, 1, 1.6), seg=14)
    c = carne(f, .017, PIEL_D, 2600, lambda p, n: .006 * math.sin(p.z * 70 + p.x * 9), verrugas=10); T = arbol(c); pua((0, .13, -.5), (0, 1, -.5), .14, .04)
    for j in range(3): nervio(T, [((.5 * math.sin(j * 2 + .22 * i), .5 * math.cos(j * 2 + .22 * i), -.05 - .055 * i), (0, 0, -.05 - .055 * i)) for i in range(7)], .011, CRU)
nuevo('glo_sup', glo_sup)
def glo_ant():
    D_ = [(-.078, .17), (-.026, .2), (.026, .195), (.078, .16)]
    def f():
        miembro([(0, 0, 0), (0, 0, -.16), (0, 0, -.34), (0, 0, -.43)], [.145, .15, .105, .082], GP, 5, 18); esfera(.108, GP, (0, 0, -.5), (1.12, .66, 1.05), seg=18); miembro([(.09, -.01, -.46), (.155, -.04, -.53), (.16, -.08, -.6)], [.042, .038, .03], GP, 4, 10)
        for x, l in D_: miembro([(x, 0, -.545), (x * 1.18, -.035, -.555 - l * .55), (x * 1.14, -.1, -.555 - l * .88)], [.038, .034, .026], GP, 4, 10); esfera(.041, GP, (x * 1.18, -.03, -.555 - l * .52), seg=10)
    c = carne(f, .0125, PIEL_D, 4200, lambda p, n: .004 * math.sin(p.z * 120 + p.x * 20), verrugas=12, suaviza=3); T = arbol(c)
    for x, l in D_: pua((x * 1.14, -.1, -.555 - l * .88), (0, -.55, -.85), .14, .026, GAR, 8, (0, -.03, .02))
    pua((.16, -.08, -.6), (.1, -.6, -.8), .12, .026, GAR, 8, (0, -.03, .02)); pua((0, .1, -.12), (0, 1, .1), .13, .035); pua((0, .09, -.25), (0, 1, .1), .1, .03)
    for j in range(4): nervio(T, [((.5 * math.sin(j * 1.6 + .2 * i), .5 * math.cos(j * 1.6 + .2 * i), -.04 - .065 * i), (0, 0, -.04 - .065 * i)) for i in range(7)], .0095, CRU)
nuevo('glo_ant', glo_ant)
