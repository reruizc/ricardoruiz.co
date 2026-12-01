# Se ejecuta dentro de objetos.py, después de figuras.py. El guía de la entrada y el glotón de la sala 2, por piezas para poder moverlos.
# Brazos: origen en la articulación y cuelgan hacia −Z; la página los orienta con dos huesos.

# ── el guía
G_PIEL = '#b07a55'
def g_cuerpo(piel=G_PIEL, chal='#0c7f75', corbata=True, inf='#23272e'):
    P, S, V, I = mat(piel, .6), mat('#f4f3ee', .8), mat(chal, .75), mat(inf, .8)
    for s in (-1, 1):
        caja(.09, .25, .08, mat('#141519', .45), (s * .095, -.035, 0), bis=.028); miembro([(s * .088, .015, .9), (s * .1, 0, .5), (s * .096, .015, .05)], [.105, .078, .062], I)
    anillos([(0, .015, .82, .155, .12), (0, .015, .93, .17, .122), (0, .015, 1.0, .165, .12)], I, 24)
    anillos([(0, .015, .93, .17, .126), (0, .01, 1.08, .165, .122), (0, .005, 1.22, .19, .132), (0, .01, 1.34, .205, .122), (0, .015, 1.41, .17, .096), (0, .02, 1.445, .08, .074)], V, 26)
    anillos([(0, .02, 1.405, .07, .066), (0, .018, 1.46, .066, .064), (0, .016, 1.475, .06, .06)], S, 18); me = bpy.data.meshes.new('v'); me.from_pydata([(-.062, -.072, 1.435), (.062, -.072, 1.435), (0, -.138, 1.2), (0, -.112, 1.36)], [], [(0, 2, 3), (3, 2, 1)]); me.update(); obj(me, S, suave=False)
    if corbata: caja(.03, .012, .2, mat('#15323a', .6), (0, -.135, 1.17), (.09, 0, 0), bis=.004); caja(.045, .02, .04, mat('#15323a', .6), (0, -.118, 1.375), bis=.008)
    for k in range(3): esfera(.011, mat('#e9c46a', .3, .8), (.028, -.142 + .006 * k, 1.12 - k * .075), (1, .5, 1), seg=8)
    anillos([(0, .02, 1.42, .054, .054), (0, .012, 1.53, .052, .055)], P, 16)
nuevo('g_cuerpo', g_cuerpo); nuevo('k_cuerpo', lambda: g_cuerpo('#7c4c33', '#8c2f4a', False, '#2f3550'))
def g_sup(c='#f4f3ee'): miembro([(0, 0, .03), (.005, 0, -.12), (0, 0, -.28)], [.059, .055, .049], mat(c, .8), 5, 14); esfera(.061, mat(c, .8), (0, 0, .012), (1, 1, .9), seg=16); esfera(.049, mat(c, .8), (0, 0, -.28), seg=12)
nuevo('g_sup', g_sup); nuevo('k_sup', lambda: g_sup('#8c2f4a'))
def g_ant(piel=G_PIEL, c='#f4f3ee'):
    P = mat(piel, .6); miembro([(0, 0, 0), (0, 0, -.13), (0, 0, -.2)], [.05, .045, .046], mat(c, .8), 4, 14); miembro([(0, 0, -.19), (0, 0, -.245)], [.034, .03], P, 3, 12); esfera(.045, P, (0, 0, -.285), (.95, .5, 1.1), seg=14)
    for i, (x, l) in enumerate([(-.028, .075), (-.009, .088), (.011, .084), (.029, .066)]): miembro([(x, 0, -.31), (x * 1.18, -.006, -.31 - l * .6), (x * 1.24, -.014, -.31 - l)], [.0125, .0115, .009], P, 3, 8)
    miembro([(.036, -.004, -.262), (.06, -.014, -.29), (.066, -.018, -.325)], [.014, .0125, .01], P, 3, 8)
nuevo('g_ant', g_ant); nuevo('k_ant', lambda: g_ant('#7c4c33', '#8c2f4a'))
def g_cara():
    e = .0655; me = bpy.data.meshes.new('h'); V = []; F = []; U = 30; N = 22
    for j in range(N + 1):
        v = math.pi * j / N
        for i in range(U):
            a = 2 * math.pi * i / U; x, y, z = math.sin(v) * math.cos(a), math.sin(v) * math.sin(a), math.cos(v)
            q = Vector((x * 1.22 * e * (1 - .2 * max(0, -z) ** 1.5), y * 1.45 * e * (1 - .1 * max(0, -z)), z * (1.62 if z > 0 else 1.85) * e))
            if y < 0: q.y -= .02 * max(0, 1 - abs(x) * 4.2) * max(0, 1 - abs(z + .14) * 4.2)
            V.append(tuple(q))
    for j in range(N):
        for i in range(U): t = (i + 1) % U; F.append((j * U + i, (j + 1) * U + i, (j + 1) * U + t, j * U + t))
    me.from_pydata(V, [], F); me.update(); l = me.uv_layers.new(name='UVMap'); zo = .06 * e
    for li, lo in enumerate(me.loops): x, y, z = V[lo.vertex_index]; l.data[li].uv = (.5 + x / (3.0 * e), .53 + (z - zo) / (3.0 * e * 168 / 128))
    obj(me, mat('#ffffff', .7, 0, 'CARA'))
nuevo('g_cara', g_cara)
def g_pelo():
    c = mat('#2a1c14', .75); esfera(.1, c, (0, .014, .03), (.9, 1.02, 1.02), (-.42, 0, 0), seg=26, def_=lambda v: v if v.z > .006 else Vector((v.x * .92, v.y * .92, v.z * .4 + .002))); [esfera(.02, mat(G_PIEL, .6), (s * .081, .008, -.006), (.4, .8, 1.15), seg=10) for s in (-1, 1)]
    for k, a in enumerate([-.9, -.45, 0, .45, .9]): esfera(.036, c, (math.sin(a) * .058, -.052 + abs(a) * .012, .083 - abs(a) * .012), (1.1, .8, .62), seg=12)
nuevo('g_pelo', g_pelo)
def k_pelo():
    c = mat('#17100d', .7); esfera(.102, c, (0, .014, .032), (.92, 1.04, 1.04), (-.4, 0, 0), seg=26, def_=lambda v: v if v.z > .004 else Vector((v.x * .94, v.y * .92, v.z * .4 + .002))); [esfera(.02, mat('#7c4c33', .6), (s * .081, .008, -.006), (.4, .8, 1.15), seg=10) for s in (-1, 1)]
    anillos([(0, .05, -.17, .06, .03), (0, .058, -.13, .088, .042), (0, .058, -.05, .098, .056), (0, .05, .04, .098, .07)], c, 22); esfera(.062, c, (0, .06, .128), (1.1, 1, .85), seg=18)
    for s in (-1, 1): miembro([(s * .03, -.07, .088), (s * .075, -.048, .05), (s * .09, -.012, -.02)], [.022, .02, .012], c, 4, 10); tubo([(s * (.0325 + .024 * math.cos(a)), -.1 + .012 * math.cos(a) ** 2, .004 + .021 * math.sin(a)) for a in [2 * math.pi * k / 18 for k in range(19)]], [.0032] * 19, mat('#e0b24a', .3, .8), 6); tubo([(s * .0565, -.088, .008), (s * .082, -.01, .006)], [.003, .003], mat('#e0b24a', .3, .8), 6); esfera(.012, mat('#e0b24a', .3, .8), (s * .085, .006, -.036), (1, 1, 1.2), seg=10)
    tubo([(-.0085, -.1, .008), (.0085, -.1, .008)], [.003, .003], mat('#e0b24a', .3, .8), 6)
nuevo('k_pelo', k_pelo)

# ── los vecinos de la sala 5: cuerpo sin cabeza (la cara va aparte, dibujada) y peinado. Tonos de piel y ropa sin relación con el ingreso
def peinado(tipo, pelo, piel, col=None):
    c = mat(pelo, .75); P = mat(piel, .6); [esfera(.02, P, (s * .081, .008, -.006), (.4, .8, 1.15), seg=10) for s in (-1, 1)]
    esfera(.1, c, (0, .014, .03), (.91, 1.03, 1.02), (-.42, 0, 0), seg=26, def_=lambda v: v if v.z > .005 else Vector((v.x * .92, v.y * .92, v.z * .4 + .002)))
    if tipo in ('mono', 'largo'):
        for s in (-1, 1): miembro([(s * .03, -.07, .088), (s * .075, -.048, .05), (s * .09, -.012, -.02)], [.022, .02, .012], c, 4, 10); esfera(.011, mat('#e0b24a', .3, .8), (s * .085, .006, -.036), (1, 1, 1.2), seg=10)
    if tipo == 'mono': esfera(.058, c, (0, .05, .13), (1.1, 1, .85), seg=18)
    if tipo == 'largo': anillos([(0, .05, -.19, .062, .03), (0, .058, -.14, .09, .042), (0, .058, -.05, .1, .056), (0, .05, .04, .098, .07)], c, 22)
    if tipo == 'gorra': G = mat(col, .6); esfera(.106, G, (0, .012, .052), (.95, 1.04, .82), (-.12, 0, 0), seg=24, def_=lambda v: v if v.z > 0 else Vector((v.x, v.y, v.z * .3))); esfera(.09, G, (0, -.075, .058), (.85, .85, .12), (.12, 0, 0), seg=18); esfera(.02, mat('#e6b64c', .3, .8), (0, -.093, .095), (1, .4, 1), seg=10)
    if tipo == 'casco': G = mat(col, .25); esfera(.135, G, (0, .012, .035), (.95, 1.04, .98), seg=26, def_=lambda v: v if v.z > -.02 or v.y > -.02 else Vector((v.x, v.y, max(v.z, -.02)))); tubo([(.118 * math.cos(a), .012 - .13 * math.sin(a), .03) for a in [math.pi * k / 16 for k in range(17)]], [.011] * 17, mat('#1b1c20', .5), 8)
    if tipo == 'gafas':
        for s in (-1, 1): tubo([(s * (.0325 + .023 * math.cos(a)), -.1 + .012 * math.cos(a) ** 2, .004 + .018 * math.sin(a)) for a in [2 * math.pi * k / 18 for k in range(19)]], [.003] * 19, mat('#17181b', .4), 6); tubo([(s * .0555, -.088, .008), (s * .082, -.01, .006)], [.003, .003], mat('#17181b', .4), 6)
        tubo([(-.0085, -.1, .008), (.0085, -.1, .008)], [.003, .003], mat('#17181b', .4), 6)
VEC = [(dict(sup='#c8553d', inf='#3d4a63', zap='#e8e8e8', piel='#c08a64', pelo='#1c120d', delantal='#f0ede6', ancho=1.05), 'mono', '#1c120d', None),
       (dict(sup='#2b3a63', inf='#1c2233', zap='#141519', piel='#8a5639', pelo='#17100c', ancho=1.06), 'gorra', '#17100c', '#1c2745'),
       (dict(sup='#7b5a94', inf='#565c68', zap='#33302d', piel='#dfb090', pelo='#d6d4cf', falda=True, baston=True, brazo=1), 'mono', '#d9d7d2', None),
       (dict(sup='#e2a01f', inf='#2d3038', zap='#1c1c1e', piel='#6b432d', pelo='#120c09'), 'casco', '#120c09', '#e2571f'),
       (dict(sup='#2f9a8f', inf='#2f9a8f', zap='#f0f0f0', piel='#a06c48', pelo='#3a2417', bolso='#8d5a35'), 'largo', '#3a2417', None),
       (dict(sup='#d7dde6', inf='#34507a', zap='#4a3a2c', piel='#75492f', pelo='#15100d'), 'gafas', '#15100d', None)]
for i, (d, t_, c_, k_) in enumerate(VEC): nuevo(f'v{i}_cuerpo', lambda d=d: persona(cab=False, **d)); nuevo(f'v{i}_pelo', lambda d=d, t_=t_, c_=c_, k_=k_: peinado(t_, c_, d['piel'], k_))
nuevo('q_cuerpo', lambda: g_cuerpo('#cf9a74', '#b5533c', False, '#4a3b57')); nuevo('q_sup', lambda: g_sup('#b5533c')); nuevo('q_ant', lambda: g_ant('#cf9a74', '#b5533c')); nuevo('q_pelo', lambda: peinado('mono', '#8f8a86', '#cf9a74'))

# ── el comodín de la taquilla: traje a dos colores, cuello de picos y gorro con cascabeles
MOR, VDE, ORO_ = '#5a2a8c', '#1f8a5b', '#e6b64c'
def j_cuerpo():
    M, V, O_, N = mat(MOR, .7), mat(VDE, .7), mat(ORO_, .3, .8), mat('#1a1622', .5)
    for s, A, B in ((-1, M, V), (1, V, M)):
        caja(.09, .25, .08, N, (s * .095, -.035, 0), bis=.028); miembro([(s * .088, .015, .9), (s * .1, 0, .5), (s * .096, .015, .05)], [.105, .085, .066], B)
        an = anillos([(0, .015, .86, .17, .124), (0, .015, .95, .172, .126), (0, .01, 1.08, .166, .122), (0, .005, 1.22, .19, .132), (0, .01, 1.34, .205, .122), (0, .015, 1.41, .17, .096), (0, .02, 1.45, .08, .074)], A, 28)
        for v in an.data.vertices: v.co.x = s * max(0, s * v.co.x)
    for k in range(4): esfera(.021, O_, (0, -.128 - .006 * (k == 2), 1.36 - k * .12), (1, .7, 1), seg=10)
    for k in range(9):      # cuello de picos
        a = 2 * math.pi * k / 9 - math.pi / 2; c, s = math.cos(a), math.sin(a); me = bpy.data.meshes.new('p'); w = .36
        me.from_pydata([(.07 * math.cos(a - w), .02 + .066 * math.sin(a - w), 1.45), (.07 * math.cos(a + w), .02 + .066 * math.sin(a + w), 1.45), (.185 * c, .02 + .165 * s, 1.385), (.12 * c, .02 + .11 * s, 1.462)], [], [(0, 2, 3), (3, 2, 1), (0, 3, 1)]); me.update(); o = obj(me, M if k % 2 else mat(ORO_, .6), suave=False); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .006; esfera(.017, O_, (.19 * c, .02 + .17 * s, 1.378), seg=10)
    anillos([(0, .02, 1.42, .054, .054), (0, .012, 1.53, .052, .055)], mat('#f2efe8', .6), 16)
nuevo('j_cuerpo', j_cuerpo); nuevo('j_sup', lambda: g_sup(MOR)); nuevo('j_ant', lambda: g_ant('#f4f2ec', VDE))
def j_pelo():
    O_ = mat(ORO_, .3, .8); [esfera(.02, mat('#f2efe8', .6), (s * .081, .008, -.006), (.4, .8, 1.15), seg=10) for s in (-1, 1)]
    esfera(.1, mat(MOR, .7), (0, .016, .05), (.95, 1.05, .9), (-.28, 0, 0), seg=26, def_=lambda v: v if v.z > .0 else Vector((v.x, v.y, v.z * .25))); tubo([(.094 * math.cos(a), .012 + .1 * math.sin(a), .062 + .012 * math.sin(a)) for a in [2 * math.pi * k / 24 for k in range(25)]], [.014] * 25, O_, 8)
    for pts, c in (([(-.05, .01, .11), (-.12, 0, .2), (-.22, -.02, .19), (-.25, -.03, .1)], VDE), ([(.05, .01, .11), (.12, 0, .2), (.22, -.02, .19), (.25, -.03, .1)], MOR), ([(0, .03, .12), (0, .07, .24), (0, .16, .26), (0, .22, .18)], VDE)): miembro(pts, [.066, .052, .034, .016], mat(c, .7), 6, 14); esfera(.026, O_, pts[-1], seg=14)
nuevo('j_pelo', j_pelo)

# ── el glotón: sentado, frente hacia −Y
PI_, SOM = '#b3a07c', '#8a7253'; GP = mat(PI_, .62, 0, None, 0, SOM, 'n'); GO = mat('#c98f7c', .6); UNA = mat('#e3d8b4', .5); TELA = mat('#3d3444', .9); BOCA = mat('#4a0f14', .5); DIE = mat('#efe6c4', .35)
def alf(o, n=1):
    s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = n; return o
# Don Déficit (glo_) vive en deficit.py
