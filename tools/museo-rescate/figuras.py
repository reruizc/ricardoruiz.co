# Se ejecuta dentro de objetos.py (mismas funciones). Personas, muebles del Congreso y columnas.
def anillos(L, m, seg=18, cierra=True):
    """malla por secciones elípticas: L = [(x, y, z, rx, ry)…] de abajo hacia arriba"""
    me = bpy.data.meshes.new('a'); V = []; F = []
    for x, y, z, rx, ry in L:
        for s in range(seg): a = 2 * math.pi * s / seg; V.append((x + rx * math.cos(a), y + ry * math.sin(a), z))
    for i in range(len(L) - 1):
        for s in range(seg): t = (s + 1) % seg; F.append((i * seg + s, i * seg + t, (i + 1) * seg + t, (i + 1) * seg + s))
    if cierra: F.append(tuple(reversed(range(seg)))); F.append(tuple((len(L) - 1) * seg + s for s in range(seg)))
    me.from_pydata(V, [], F); me.update(); return obj(me, m)
def curva(pts, n=14):
    P = [Vector(p) for p in pts]; out = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for k in range(n): t = k / n; out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [P[-1]]
def miembro(pts, rad, m, n=5, seg=12):
    P = curva(pts, n); R_ = [rad[0] + 0] ; R_ = []
    for i in range(len(P)): u = i / (len(P) - 1) * (len(rad) - 1); k = min(int(u), len(rad) - 2); R_.append(rad[k] + (rad[k + 1] - rad[k]) * (u - k))
    return tubo(P, R_, m, seg)
def mano(p, m, s=1): return esfera(.042 * s, m, p, (.8, 1.35, .55), seg=12)

# ── Congreso: cuerpo sentado con los brazos sobre la mesa. Frente hacia −Y. La cabeza, el pelo largo y el cuello van aparte
def traje():
    m = mat('#ffffff', .8)
    anillos([(0, .04, .42, .17, .13), (0, .04, .5, .185, .14), (0, .035, .62, .165, .125), (0, .025, .74, .175, .125), (0, .02, .86, .195, .13), (0, .02, .95, .205, .125), (0, .025, 1.0, .19, .105), (0, .03, 1.035, .13, .085), (0, .035, 1.06, .075, .07)], m, 16)
    for s in (-1, 1):
        miembro([(s * .185, .03, .985), (s * .245, .015, .88), (s * .25, -.06, .77), (s * .2, -.2, .765), (s * .115, -.3, .775)], [.068, .064, .054, .045, .038], m, 3, 9)
        miembro([(s * .09, .02, .46), (s * .105, -.2, .5), (s * .11, -.38, .47), (s * .11, -.41, .25), (s * .11, -.39, .06)], [.095, .085, .066, .055, .045], m, 2, 8)
        caja(.085, .22, .06, mat('#ffffff', .8), (s * .11, -.45, 0), bis=.02)
def traje2():
    traje()
    for o in ACT: o.matrix_world = Matrix.Diagonal((.86, .95, 1, 1)) @ o.matrix_world
nuevo('c_traje', traje2)
CAB = Matrix.Translation((0, .015, 1.027)) @ Matrix.Diagonal((1.16, 1.12, 1.16, 1)) @ Matrix.Translation((0, -.02, -1.06))
def con_cab(f):
    f()
    for o in ACT: o.matrix_world = CAB @ o.matrix_world
def camisa():
    m = mat('#f6f6f4', .7); me = bpy.data.meshes.new('v'); me.from_pydata([(-.052, -.09, 1.02), (.052, -.09, 1.02), (0, -.128, .8), (-.04, -.04, 1.07), (.04, -.04, 1.07), (0, -.075, 1.06), (0, -.118, .95)], [], [(0, 2, 6), (6, 2, 1), (0, 6, 5), (5, 6, 1), (3, 0, 5), (5, 1, 4)]); me.update(); obj(me, m, suave=False)
    for s in (-1, 1): miembro([(s * .12, -.295, .775), (s * .1, -.32, .777)], [.041, .04], m, 2)
def camisa2():
    camisa()
    for o in ACT[1:]: o.matrix_world = Matrix.Diagonal((.86, .95, 1, 1)) @ o.matrix_world
nuevo('c_camisa', camisa2)
def pielc():
    m = mat('#ffffff', .6); anillos([(0, .03, 1.02, .066, .06), (0, .024, 1.08, .06, .058), (0, .02, 1.13, .06, .06)], m, 14)
    for s in (-1, 1): mano((s * .066, -.345, .782), m, .9)
nuevo('c_piel', pielc)
def cabeza():
    """elipsoide con forma de cabeza; la UV es la proyección frontal (3,0 × 3,94 distancias entre ojos, ojos a 47 % desde arriba)"""
    e = .062; me = bpy.data.meshes.new('h'); V = []; F = []; U = 22; N = 16; zc = 1.222
    for j in range(N + 1):
        v = math.pi * j / N
        for i in range(U):
            a = 2 * math.pi * i / U; x, y, z = math.sin(v) * math.cos(a), math.sin(v) * math.sin(a), math.cos(v)
            rx = 1.2 * e * (1 - .2 * max(0, -z) ** 1.5); ry = 1.45 * e * (1 - .1 * max(0, -z)); rz = (1.6 if z > 0 else 1.8) * e; q = Vector((x * rx, y * ry + .006, z * rz))
            if y < 0: q.y += .012 * max(0, 1 - abs(x) * 1.4) * max(0, 1 - abs(z + .12) * 4) * -1.0      # nariz apenas insinuada
            V.append((q.x, q.y, zc + q.z))
    for j in range(N):
        for i in range(U): t = (i + 1) % U; F.append((j * U + i, (j + 1) * U + i, (j + 1) * U + t, j * U + t))
    me.from_pydata(V, [], F); me.update(); l = me.uv_layers.new(name='UVMap'); zo = zc + .06 * e
    for li, lo in enumerate(me.loops): x, y, z = V[lo.vertex_index]; l.data[li].uv = (.5 + x / (3.0 * e), .53 + (z - zo) / (3.0 * e * 168 / 128))
    obj(me, mat('#ffffff', .7, 0, 'CARA'))
nuevo('c_cabeza', lambda: con_cab(cabeza))
def melena():
    m = mat('#ffffff', .55); V = []; F = []; seg = 18; L = [(1.335, .03, .03), (1.318, .07, .085), (1.27, .083, .102), (1.21, .088, .105), (1.14, .094, .1), (1.07, .1, .09), (1.0, .1, .07), (.955, .085, .05)]
    for z, rx, ry in L:
        for s in range(seg + 1): a = -.32 + (math.pi + .64) * s / seg; k = 1 + .03 * math.sin(a * 11 + z * 40); V.append((rx * k * math.cos(a), .016 + ry * k * math.sin(a), z))
    for i in range(len(L) - 1):
        for s in range(seg): F.append((i * (seg + 1) + s, i * (seg + 1) + s + 1, (i + 1) * (seg + 1) + s + 1, (i + 1) * (seg + 1) + s))
    me = bpy.data.meshes.new('m'); me.from_pydata(V, [], F); me.update(); o = obj(me, m); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .014; s.offset = 1
nuevo('c_melena', lambda: con_cab(melena))
def mesa():
    caja(.74, .4, .035, mat('#6d4a30', .4), (0, -.42, .71), bis=.008); [caja(.03, .36, .71, mat('#5a3c27', .5), (s * .35, -.42, 0), bis=.004) for s in (-1, 1)]
    caja(.16, .22, .006, mat('#f6f5f0', .8), (-.17, -.44, .746), (0, 0, .12), bis=0); torno([(0, 0), (.024, 0), (.028, .004), (.028, .075), (.025, .075), (.023, .01)], mat('#cfd8dc', .15), (.27, -.4, .746), seg=14)
    caja(.02, .02, .16, mat('#24272c', .4), (.2, -.52, .746), bis=.004); esfera(.016, mat('#24272c', .5), (.2, -.53, .91), (1, 1, 1.5), seg=10)
nuevo('c_mesa', mesa)
nuevo('c_frente', lambda: caja(.7, .025, .56, mat('#ffffff', .55), (0, -.595, .13), bis=.006))
def silla():
    m = mat('#26282d', .55); caja(.46, .44, .08, m, (0, .04, .36), bis=.025); s = caja(.46, .07, .58, m, (0, .25, .5), (-.1, 0, 0), bis=.03); torno([(.02, 0), (.02, .36)], mat('#8b9097', .3, .8), (0, .04, 0), seg=10); torno([(0, 0), (.2, 0), (.2, .02), (.02, .05)], mat('#8b9097', .3, .8), (0, .04, 0), seg=18)
nuevo('c_silla', silla)

# ── Hogares: diez personas de pie
def persona(sup, inf, zap, piel, pelo, est=1.0, falda=False, largo=False, gorro=None, baston=False, canas=False, delantal=None, bolso=None, ancho=1.0, brazo=0, cab=True):
    e = est; A = ancho; P = mat(piel, .6); S = mat(sup, .8); I = mat(inf, .8)
    for s in (-1, 1):
        caja(.085 * e, .23 * e, .075 * e, mat(zap, .5), (s * .09 * e, -.03 * e, 0), bis=.025 * e)
        if falda: miembro([(s * .09 * e, .02 * e, .55 * e), (s * .088 * e, .02 * e, .3 * e), (s * .088 * e, .02 * e, .06 * e)], [.06 * e, .05 * e, .036 * e], P)
        else: miembro([(s * .085 * e, .015 * e, .88 * e), (s * .095 * e, .0, .5 * e), (s * .09 * e, .015 * e, .05 * e)], [.1 * e * A, .075 * e, .058 * e], I)
        w = s == 1 and brazo; miembro([(s * .19 * e * A, .02 * e, 1.37 * e), (s * .25 * e * A, .02 * e, 1.14 * e), (s * .25 * e * A, (-.14 if w else -.02) * e, (1.0 if w else .92) * e)], [.06 * e, .05 * e, .042 * e], S); miembro([(s * .25 * e * A, (-.12 if w else -.02) * e, (1.01 if w else .94) * e), (s * .245 * e * A, (-.25 if w else -.05) * e, (1.02 if w else .82) * e)], [.038 * e, .03 * e], P, 4); mano((s * .245 * e * A, (-.28 if w else -.055) * e, (1.03 if w else .78) * e), P, e)
    if falda: anillos([(0, .015 * e, .42 * e, .25 * e * A, .2 * e), (0, .015 * e, .62 * e, .215 * e * A, .17 * e), (0, .015 * e, .85 * e, .175 * e * A, .13 * e), (0, .015 * e, .96 * e, .15 * e * A, .11 * e)], I, 24)
    else: anillos([(0, .015 * e, .82 * e, .15 * e * A, .115 * e), (0, .015 * e, .93 * e, .165 * e * A, .12 * e), (0, .015 * e, .99 * e, .16 * e * A, .115 * e)], I, 20)
    anillos([(0, .015 * e, .93 * e, .165 * e * A, .122 * e), (0, .01 * e, 1.08 * e, .155 * e * A, .115 * e), (0, .005 * e, 1.22 * e, .18 * e * A, .125 * e), (0, .01 * e, 1.34 * e, .19 * e * A, .115 * e), (0, .015 * e, 1.41 * e, .155 * e * A, .09 * e), (0, .02 * e, 1.45 * e, .075 * e, .07 * e)], S, 22)
    if delantal: caja(.24 * e, .02 * e, .5 * e, mat(delantal, .85), (0, -.125 * e * max(1, A), .72 * e), bis=.008)
    anillos([(0, .02 * e, 1.42 * e, .056 * e, .055 * e), (0, .012 * e, 1.53 * e, .054 * e, .056 * e)], P, 14)
    if cab: esfera(.112 * e, P, (0, 0, 1.63 * e), (.82, .95, 1.12), seg=20, def_=lambda v: Vector((v.x * (1 - .22 * max(0, -v.z / .112)), v.y, v.z))); esfera(.02 * e, P, (0, -.108 * e, 1.615 * e), (.75, 1, 1.1), seg=8); [esfera(.026 * e, P, (s * .094 * e, .012 * e, 1.62 * e), (.4, .8, 1.1), seg=8) for s in (-1, 1)]
    if cab: c = mat('#c9c9c6' if canas else pelo, .7); esfera(.121 * e, c, (0, .02 * e, 1.652 * e), (.84, .97, 1.03), (-.5, 0, 0), seg=20, def_=lambda v: v if v.z > .012 else Vector((v.x * .9, v.y * .9, v.z * .55 + .004)))
    if largo and cab: anillos([(0, .075 * e, 1.36 * e, .085 * e, .035 * e), (0, .07 * e, 1.5 * e, .098 * e, .05 * e), (0, .05 * e, 1.62 * e, .1 * e, .07 * e)], c, 16)
    if gorro and cab: esfera(.13 * e, mat(gorro, .4), (0, .0, 1.665 * e), (.92, 1.05, .9), seg=18, def_=lambda v: Vector((v.x, v.y, max(v.z, 0)))); torno([(.0, 0), (.145 * e, 0), (.148 * e, .012 * e), (.1 * e, .02 * e)], mat(gorro, .4), (0, -.012 * e, 1.665 * e))
    if baston: tubo([(.27 * e, -.3 * e, 0), (.262 * e, -.3 * e, 1.02 * e), (.262 * e, -.27 * e, 1.07 * e), (.262 * e, -.2 * e, 1.06 * e)], [.012, .012, .013, .012], mat('#5b3c22', .5), 8)
    if bolso: caja(.06 * e, .2 * e, .17 * e, mat(bolso, .6), (-.29 * e * A, .0, .74 * e), bis=.02)
# Tonos de piel, ropa y accesorios repartidos a propósito sin relación con el grupo de ingreso (1 a 10).
PERS = [dict(sup='#3d6eb8', inf='#3a3f4b', zap='#2b2b2d', piel='#c48e68', pelo='#33241a', est=1.0), dict(sup='#b5533c', inf='#34507a', zap='#e8e8e8', piel='#6b432d', pelo='#15100d', largo=True, est=.97, brazo=1), dict(sup='#8d949e', inf='#2a2d33', zap='#1c1c1e', piel='#e0b08c', pelo='#4a321f', canas=True, baston=True, est=.97, brazo=1), dict(sup='#f0ede6', inf='#2f5fa3', zap='#3b2a20', piel='#5d3826', pelo='#130e0b', falda=True, est=.96, bolso='#26272b'), dict(sup='#c99a3c', inf='#5b5347', zap='#4a3a2c', piel='#b98260', pelo='#20160f', delantal='#e9e1cf', ancho=1.05),
        dict(sup='#23272f', inf='#23272f', zap='#141416', piel='#8a5639', pelo='#1b130e', ancho=1.05), dict(sup='#7b5a94', inf='#4a4f57', zap='#26272b', piel='#d3a079', pelo='#6b4526', falda=True, largo=True, est=.96, bolso='#8d5a35'), dict(sup='#4f7a4a', inf='#2d3038', zap='#33302d', piel='#7d4d33', pelo='#17100c', gorro='#e2b21f', ancho=1.06), dict(sup='#d0704a', inf='#27324a', zap='#f0f0f0', piel='#9c6644', pelo='#1c1410', largo=True, est=.97), dict(sup='#2f8f9d', inf='#3b4250', zap='#4a3a2c', piel='#4f3022', pelo='#0f0b09', est=1.0)]
# las diez figuras p0…p9 ya no se usan (la sala 5 es un barrio): los vecinos salen de personajes.py con persona(cab=False)

# ── Columnas
MAR = mat('#ece7dc', .55, 0, None, 0, '#ddd6c8', 'n'); ROTO = mat('#bdb4a3', .9, 0, None, 0, '#a59b89', 'n')
def fuste(r0, r1, h, top=None, bot=None, seg=80, nz=10, m=MAR, caja_=True):
    """fuste estriado; top/bot: función (ángulo) → cuánto se corre el borde hacia adentro (rotura)"""
    me = bpy.data.meshes.new('f'); V = []; F = []
    for j in range(nz + 1):
        t = j / nz
        for s in range(seg):
            a = 2 * math.pi * s / seg; g = abs(math.sin(a * 10)) ** .6; r = (r0 + (r1 - r0) * t) * (.945 + .055 * g); z = h * t
            if top: z = min(z, h - top(a)) if t < 1 else h - top(a)
            if bot: z = max(z, bot(a)) if t > 0 else bot(a)
            V.append((r * math.cos(a), r * math.sin(a), z))
    for j in range(nz):
        for s in range(seg): q = (s + 1) % seg; F.append((j * seg + s, j * seg + q, (j + 1) * seg + q, (j + 1) * seg + s))
    me.from_pydata(V, [], F); me.update(); o = obj(me, m); L = [o]
    for fn, j, sg in ((top, nz, 1), (bot, 0, -1)):
        if not fn: continue
        W = []; G = []; A = 9; rr = r1 if sg == 1 else r0
        for k in range(A + 1):
            for s in range(seg): a = 2 * math.pi * s / seg; u = k / A; v0 = V[j * seg + s]; z = v0[2]; zc = (h - top(0) if sg == 1 else bot(0)); q0 = rr * .93 * (1 - u); X0, Y0 = (v0[0], v0[1]) if k == 0 else (q0 * math.cos(a), q0 * math.sin(a)); W.append((X0, Y0, z + (zc - z) * u + (.16 * noise.noise(Vector((X0 * 5, Y0 * 5, sg * 3.1))) + .07 * noise.noise(Vector((X0 * 17, Y0 * 17, 2)))) * (k > 0)))
        for k in range(A):
            for s in range(seg): q = (s + 1) % seg; f = (k * seg + s, k * seg + q, (k + 1) * seg + q, (k + 1) * seg + s); G.append(f if sg == 1 else f[::-1])
        m2 = bpy.data.meshes.new('r'); m2.from_pydata(W, [], G); m2.update(); L.append(obj(m2, ROTO, suave=False))
    return L
def grieta(sem, am): 
    ra = random.Random(sem); c = [(ra.uniform(.2, 1), ra.uniform(0, 6.28), k) for k in (1, 2, 3, 5, 8, 13)]
    return lambda a: am * (.5 + sum(x / k ** .7 * math.sin(k * a + f) for x, f, k in c) * .3 + .12 * ra.random())
def basa():
    caja(1.16, 1.16, .12, MAR, (0, 0, 0), bis=.012); torno([(.55, .12), (.57, .145), (.57, .175), (.545, .2), (.5, .21), (.49, .235), (.52, .255), (.53, .275), (.515, .295), (.48, .305)], MAR, seg=48)
nuevo('col_basa', basa); nuevo('col_fuste', lambda: fuste(.47, .43, 1.0, seg=100, nz=12))
def capitel():
    torno([(.42, 0), (.44, .02), (.425, .04), (.43, .07), (.52, .15), (.55, .185)], MAR, seg=48); caja(1.2, 1.2, .11, MAR, (0, 0, .185), bis=.012)
nuevo('col_capitel', capitel)
nuevo('col_tocon', lambda: fuste(.47, .455, .8, top=grieta(3, .42)))
nuevo('col_tocon2', lambda: fuste(.47, .455, .62, top=grieta(11, .34)))
def echada(sem):
    L = fuste(.455, .43, 1.0, top=None, bot=grieta(sem, .16), seg=80, nz=6)
    for o in L: o.matrix_world = Matrix.Translation((0, 0, .45)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')
nuevo('col_echada', lambda: echada(5))
def tambor(sem):
    L = fuste(.44, .425, .75, top=grieta(sem, .2), bot=grieta(sem + 4, .2), seg=80, nz=5)
    for o in L: o.matrix_world = Matrix.Translation((0, 0, .425)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')
nuevo('col_tambor', lambda: tambor(21))
def capcaido():
    capitel(); M = Matrix.Translation((0, 0, .5)) @ Matrix.Rotation(1.22, 4, 'Y')
    for o in ACT: o.matrix_world = M @ Matrix.Translation(o.location)
nuevo('col_capcaido', capcaido)
def escombro():
    for k in range(26):
        d = R(0, 1) ** .7 * .95; a = R(0, 6.28); s = R(.03, .15) * (1.15 - d * .6); x, y = math.cos(a) * d, math.sin(a) * d * .75; f = [R(.6, 1.2) for _ in range(3)]
        def de(v, f=f, k=k): return Vector((v.x * f[0], v.y * f[1], v.z * f[2])) * (1 + .22 * math.sin(v.x * 37 + k) + .18 * math.sin(v.y * 41 + v.z * 33 + k * 2))
        o = esfera(s, MAR if k % 3 else ROTO, (x, y, s * .45), (1, 1, .8), (R(0, 3), R(0, 3), R(0, 3)), seg=7, def_=de); [setattr(p, 'use_smooth', False) for p in o.data.polygons]
nuevo('col_escombro', escombro)
