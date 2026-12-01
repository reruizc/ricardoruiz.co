# Se ejecuta dentro de objetos.py. Los anfitriones de la sala 10, con más detalle que el resto: rr_ (Ricardo: camisa blanca y corbata negra; su foto es la cara)
# y cz_ (Cauce: saco turquesa; cara dibujada). Frente hacia −Y. Los brazos y el pelo siguen las medidas de g_cuerpo para que la página los mueva igual.
PR_, PC_ = '#e3ae96', '#b98563'
def tira(P, m, gro=.007):      # cinta de cuadros entre dos bordes: P = [(xi, xd, y, z)…]
    V = []; F = []
    for xi, xd, y, z in P: V += [(xi, y, z), (xd, y, z)]
    for i in range(len(P) - 1): F.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    me = bpy.data.meshes.new('t'); me.from_pydata(V, [], F); me.update(); o = obj(me, m, suave=False); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = gro; s.offset = 1; return o
def tri(V, F, m, gro=.006):
    me = bpy.data.meshes.new('t'); me.from_pydata(V, [], F); me.update(); o = obj(me, m, suave=False); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = gro; s.offset = 1; return o
FY = [(1.44, -.07), (1.4, -.104), (1.34, -.122), (1.26, -.127), (1.18, -.124), (1.1, -.112), (1.03, -.112)]      # frente del torso: (z, y)
def fy(z):
    for (a, ya), (b, yb) in zip(FY, FY[1:]):
        if a >= z >= b: return ya + (yb - ya) * (a - z) / (a - b)
    return FY[-1][1]
def piernas(pant, zap, suela='#0d0d0f', tacon=0):
    P, Z = mat(pant, .8), mat(zap, .35)
    for s in (-1, 1):
        miembro([(s * .09, .015, .93), (s * .1, .0, .7), (s * .099, -.004, .5), (s * .096, .02, .28), (s * .096, .015, .075)], [.108, .095, .078, .066, .06], P, 5, 18); torno([(.058, 0), (.064, .012), (.062, .03)], P, (s * .096, .015, .06), seg=18)
        esfera(.055, Z, (s * .098, -.085, .05), (.95, 1.75, .8), seg=18); esfera(.052, Z, (s * .097, .03, .055), (.95, 1.1, .95), seg=14); caja(.105, .285, .018, mat(suela, .6), (s * .098, -.06, 0), bis=.008)
        if tacon: caja(.07, .07, tacon, mat(suela, .6), (s * .097, .045, 0), bis=.006)
    anillos([(0, .015, .84, .158, .122), (0, .015, .93, .172, .126), (0, .015, 1.0, .168, .122)], P, 30)
def cinturon(c='#141416', heb='#c9a14a'):
    anillos([(0, .015, .99, .171, .125), (0, .015, 1.03, .171, .125)], mat(c, .45), 30); caja(.05, .012, .036, mat(heb, .3, .9), (0, -.118, .992), bis=.004)
def cuello_piel(piel): anillos([(0, .02, 1.42, .055, .055), (0, .014, 1.48, .052, .054), (0, .012, 1.54, .053, .056)], mat(piel, .6), 18)
def rr_cuerpo():
    B, N = mat('#f6f5f1', .75), mat('#141416', .55); piernas('#1b1c20', '#101012'); cinturon(); cuello_piel(PR_)
    anillos([(0, .015, 1.02, .169, .123), (0, .012, 1.09, .166, .121), (0, .006, 1.2, .186, .131), (0, .008, 1.3, .204, .129), (0, .012, 1.37, .2, .116), (0, .016, 1.42, .166, .096), (0, .02, 1.452, .086, .075)], B, 36)
    for s in (-1, 1):
        esfera(.064, B, (s * .2, .012, 1.358), (1, 1, .95), seg=16)
        tri([(s * .012, -.072, 1.47), (s * .075, -.045, 1.482), (s * .068, -.098, 1.405), (s * .02, -.094, 1.425)], [(0, 1, 2, 3)] if s > 0 else [(3, 2, 1, 0)], B, .009)      # puntas del cuello
        tubo([(s * .19, -.06, 1.25), (s * .15, -.118, 1.245)], [.0025, .0025], mat('#d9d6cf', .8), 5)
    anillos([(0, .018, 1.428, .064, .064), (0, .016, 1.482, .06, .061)], B, 22)
    tira([(-.016, .016, fy(z) - .003, z) for z in (1.4, 1.3, 1.2, 1.1, 1.03)], mat('#ecebe6', .75), .004)      # pechera
    for z in (1.29, 1.19, 1.09): esfera(.0065, mat('#cfccc4', .5), (.024, fy(z) - .006, z), (1, .5, 1), seg=8)
    caja(.062, .004, .07, mat('#eeede8', .75), (.105, -.127, 1.2), (.06, 0, 0), bis=.002)      # bolsillo
    caja(.04, .03, .042, N, (0, -.103, 1.4), (.25, 0, 0), bis=.01)      # nudo
    tira([(-.017, .017, fy(1.4) - .012, 1.4), (-.026, .026, fy(1.3) - .011, 1.3), (-.031, .031, fy(1.2) - .011, 1.2), (-.034, .034, fy(1.1) - .011, 1.1), (-.03, .03, fy(1.06) - .011, 1.06), (-.002, .002, fy(1.03) - .011, 1.015)], N, .006)
nuevo('rr_cuerpo', rr_cuerpo); nuevo('rr_sup', lambda: g_sup('#f6f5f1'))
def rr_ant(): g_ant(PR_, '#f6f5f1'); torno([(.036, -.01), (.04, -.004), (.04, .004), (.036, .01)], mat('#17181c', .4), (0, 0, -.222), seg=16); esfera(.019, mat('#d9dde2', .2, .9), (0, -.034, -.222), (1, .35, 1), seg=12)
nuevo('rr_ant', rr_ant)
def orejas(piel): [esfera(.021, mat(piel, .6), (s * .081, .008, -.006), (.4, .8, 1.15), seg=10) for s in (-1, 1)]
def rr_pelo():
    c = mat('#1e1714', .78, 0, None, 0, '#3a2c25', 'n'); orejas(PR_)
    esfera(.101, c, (0, .016, .032), (.92, 1.04, 1.02), (-.4, 0, 0), seg=28, def_=lambda v: v if v.z > .006 else Vector((v.x * .93, v.y * .92, v.z * .42 + .002)))
    for k in range(9):      # copete peinado hacia un lado
        a = -1.0 + 2.0 * k / 8; esfera(.034, c, (math.sin(a) * .062 + .006, -.058 + abs(a) * .016, .092 - abs(a) * .018), (1.25, .8, .62), (.25, .2, a * .5 + .3), seg=12)
    for k in range(6): a = -.8 + 1.6 * k / 5; esfera(.03, c, (math.sin(a) * .05 + .012, -.02, .118 - abs(a) * .012), (1.3, 1.1, .5), (0, .15, .35), seg=10)
    for s in (-1, 1): esfera(.022, c, (s * .084, -.012, .03), (.35, .7, 1.5), seg=10)      # patillas
nuevo('rr_pelo', rr_pelo)

def cz_cuerpo():
    T, T2, B, N = mat('#0d8c80', .7), mat('#0a6f66', .7), mat('#f6f5f1', .75), mat('#1c1e24', .8); piernas('#23262d', '#17181c', tacon=.03); cuello_piel(PC_)
    anillos([(0, .015, .9, .178, .132), (0, .015, .96, .176, .13), (0, .012, 1.03, .158, .118), (0, .01, 1.1, .152, .114), (0, .004, 1.2, .176, .13), (0, .006, 1.3, .194, .128), (0, .012, 1.37, .192, .114), (0, .016, 1.42, .16, .094), (0, .02, 1.452, .086, .075)], T, 36)      # saco entallado, con faldón
    for s in (-1, 1):
        esfera(.063, T, (s * .192, .012, 1.358), (1.05, 1, .95), seg=16); esfera(.062, T, (s * .075, -.062, 1.265), (1.05, .9, .95), seg=14)
        tri([(s * .004, -.118, 1.12), (s * .07, -.098, 1.44), (s * .112, -.112, 1.3), (s * .05, -.128, 1.2)], [(0, 3, 2, 1)] if s > 0 else [(1, 2, 3, 0)], T2, .009)      # solapas
        caja(.07, .005, .012, T2, (s * .105, -.13, 1.0), bis=.002)
    tri([(-.058, -.086, 1.44), (.058, -.086, 1.44), (0, -.124, 1.14)], [(0, 2, 1)], B, .004); tubo([(-.05, -.09, 1.43), (0, -.112, 1.36), (.05, -.09, 1.43)], [.004, .004, .004], mat('#e0b24a', .3, .85), 6); esfera(.013, mat('#1ffce3', .2, .3), (0, -.118, 1.352), (1, .6, 1.3), seg=10)      # blusa, cadena y dije
    for z in (1.09, 1.0): esfera(.011, mat('#e0b24a', .3, .85), (0, fy(max(z, 1.03)) - .012, z), (1, .5, 1), seg=10)
    tubo([(.07, -.1, 1.325), (.1, -.105, 1.325)], [.003, .003], mat('#1ffce3', .3), 5)      # prendedor
nuevo('cz_cuerpo', cz_cuerpo); nuevo('cz_sup', lambda: g_sup('#0d8c80'))
def cz_ant(): g_ant(PC_, '#0d8c80'); torno([(.034, -.006), (.037, 0), (.034, .006)], mat('#e0b24a', .3, .85), (0, 0, -.225), seg=16)
nuevo('cz_ant', cz_ant)
def cz_pelo():
    c = mat('#2a1a12', .7, 0, None, 0, '#4a3020', 'n'); orejas(PC_); O_ = mat('#e0b24a', .3, .85)
    esfera(.103, c, (0, .016, .034), (.93, 1.05, 1.03), (-.4, 0, 0), seg=28, def_=lambda v: v if v.z > .004 else Vector((v.x * .94, v.y * .92, v.z * .42 + .002)))
    anillos([(0, .05, -.3, .075, .03), (0, .06, -.22, .1, .044), (0, .062, -.12, .108, .056), (0, .06, -.03, .104, .064), (0, .05, .05, .1, .072)], c, 26)      # melena a la espalda
    for s in (-1, 1):
        miembro([(s * .02, -.078, .095), (s * .07, -.062, .06), (s * .094, -.03, -.02), (s * .1, -.045, -.14), (s * .092, -.07, -.27), (s * .1, -.075, -.36)], [.024, .026, .026, .03, .026, .01], c, 5, 12)      # mechones que caen al frente
        miembro([(s * .1, .02, -.02), (s * .118, .02, -.16), (s * .112, .03, -.3)], [.03, .034, .014], c, 4, 10); esfera(.013, O_, (s * .086, .004, -.04), (1, 1, 1.3), seg=10); tubo([(s * .086, .004, -.05), (s * .086, .004, -.075)], [.003, .003], O_, 5); esfera(.011, mat('#1ffce3', .2, .3), (s * .086, .004, -.083), seg=10)
    for k in range(7): a = -.9 + 1.8 * k / 6; esfera(.032, c, (math.sin(a) * .06, -.062 + abs(a) * .014, .09 - abs(a) * .016), (1.2, .8, .6), (.2, 0, -a * .5), seg=12)
    tubo([(.1 * math.cos(a), .012 - .104 * math.sin(a), .07 + .02 * math.sin(a)) for a in [math.pi * k / 14 for k in range(15)]], [.009] * 15, mat('#1ffce3', .4), 8)      # balaca
nuevo('cz_pelo', cz_pelo)
