# Se ejecuta dentro de objetos.py, después de personajes.py. Frutas y verduras sueltas (se repiten por instancias), empaques, caja de pago,
# cajera, ujier, árbitro, boxeadores y público del ring. Origen de cada fruta en su base (z = 0).
TALLO = mat('#5a4322', .8); HOJA = mat('#3f8a3a', .6, 0, None, 0, '#6bb04a', 'p')
def f_bola(r, c, c2=None, g=None, esc=(1, 1, 1), seg=14, hoyo=.22, tallo=True):
    def de(v):
        d = math.hypot(v.x, v.y) / r; k = hoyo * max(0, 1 - d * 1.9); return Vector((v.x, v.y, v.z - (k * r if v.z > 0 else -k * r * .6)))
    esfera(r, mat(c, .42, 0, None, 0, c2, g), (0, 0, r * esc[2] * .93), esc, seg=seg, def_=de)
    if tallo: tubo([(0, 0, r * esc[2] * 1.6), (.004, 0, r * esc[2] * 2.05)], [.0035, .0025], TALLO, 5)
nuevo('f_manzana', lambda: f_bola(.043, '#c22a22', '#e0903a', 'n', (1, 1, .92)))
nuevo('f_manzanav', lambda: f_bola(.043, '#8fb83a', '#b9d05a', 'n', (1, 1, .92)))
nuevo('f_naranja', lambda: f_bola(.044, '#ee8a1c', None, None, (1, 1, .97), 14, .08, False))
nuevo('f_limon', lambda: esfera(.032, mat('#7fae2e', .45, 0, None, 0, '#c9cf3c', 'n'), (0, 0, .03), (1.25, 1, .95), seg=12))
def f_mango(): esfera(.05, mat('#e8a22a', .42, 0, None, 0, '#c8472c', 'z'), (0, 0, .042), (1.35, .92, .86), (0, .12, 0), seg=14, def_=lambda v: Vector((v.x, v.y + .012 * math.sin(v.x * 28), v.z)))
nuevo('f_mango', f_mango)
def f_banano():
    for k in range(5):
        a = (k - 2) * .27; pts = []
        for s in (0, .18, .4, .62, .82, 1):
            r = .015 + .17 * s; b = a * (1 + .25 * s); pts.append((math.cos(b) * r - .09, math.sin(b) * r, .021 + .045 * (2 * s - .85) ** 2 + .004 * (k % 2)))
        tubo(pts, [.008, .017, .021, .0205, .014, .0045], mat('#f0c62e', .5, 0, None, 0, '#9a9a2c', 'p'), 8)
    tubo([(-.105, 0, .065), (-.085, 0, .055), (-.07, 0, .045)], [.011, .015, .018], mat('#8a8230', .7), 8)
nuevo('f_banano', f_banano)
def f_pina():
    V = []; n = 11;
    esfera(.07, mat('#c98a2a', .65, 0, None, 0, '#7c8a2e', 'n'), (0, 0, .105), (1, 1, 1.5), seg=20, def_=lambda v: Vector((v.x, v.y, v.z)) * (1 + .05 * math.sin(math.atan2(v.y, v.x) * 8 + v.z * 95) * math.sin(math.atan2(v.y, v.x) * 8 - v.z * 95)))
    for j in range(3):
        for k in range(7 - j):
            a = 2 * math.pi * k / (7 - j) + j * .45; l = .1 + .02 * j; i = .95 - .34 * j; tubo([(0, 0, .2 + .006 * j), (math.cos(a) * l * .45 * i, math.sin(a) * l * .45 * i, .2 + l * .55), (math.cos(a) * l * i, math.sin(a) * l * i, .2 + l * (.72 + .18 * j))], [.013, .011, .002], mat('#4d8a3c', .6, 0, None, 0, '#8cb85a', 'p'), 5)
nuevo('f_pina', f_pina)
nuevo('f_papaya', lambda: esfera(.075, mat('#d98a2c', .5, 0, None, 0, '#6f9a3a', 'z'), (0, 0, .066), (1.75, 1, .92), seg=18, def_=lambda v: Vector((v.x, v.y * (1 - .18 * v.x / .075), v.z * (1 - .18 * v.x / .075)))))
nuevo('f_sandia', lambda: [esfera(.115, mat('#2f6b32', .45), (0, 0, .105), (1.28, 1, .98), seg=22)] + [tubo([(.147 * math.cos(t), .117 * math.sin(t) * math.cos(a), .105 + .115 * math.sin(t) * math.sin(a)) for t in [math.pi * k / 12 for k in range(13)]], [.001] + [.008 + .003 * math.sin(k * 2.3) for k in range(11)] + [.001], mat('#7fb25a', .5), 5) for a in [2 * math.pi * q / 8 for q in range(8)]])
nuevo('f_aguacate', lambda: esfera(.042, mat('#39522a', .6, 0, None, 0, '#58763a', 'n'), (0, 0, .038), (1.35, .95, .95), seg=14, def_=lambda v: Vector((v.x, v.y * (1 - .28 * max(0, v.x / .042)), v.z * (1 - .28 * max(0, v.x / .042))))))
def f_uva():
    random.seed(9)
    for k in range(19): t = k / 19; a = k * 2.4; r = .045 * (1 - t * .75); esfera(.019, mat('#5a2f78', .35, 0, None, 0, '#7f4aa0', 'n'), (math.cos(a) * r, math.sin(a) * r - .02 + t * .09, .018 + .03 * (1 - t) * (k % 3) / 2), seg=6)
    tubo([(0, -.05, .05), (0, -.08, .06)], [.004, .003], TALLO, 5)
nuevo('f_uva', f_uva)
def f_tomate(): f_bola(.042, '#cf2d20', None, None, (1.08, 1.08, .88), 14, .2, False); [tubo([(0, 0, .066), (math.cos(a) * .014, math.sin(a) * .014, .07), (math.cos(a) * .026, math.sin(a) * .026, .063)], [.004, .004, .001], HOJA, 4) for a in [2 * math.pi * k / 5 for k in range(5)]]
nuevo('f_tomate', f_tomate)
def f_zanahoria():
    tubo([(-.11, 0, .018), (-.05, 0, .022), (.03, .003, .024), (.075, .004, .024), (.088, .004, .024)], [.003, .013, .022, .025, .014], mat('#e8761f', .55, 0, None, 0, '#f09a4a', 'n'), 10)
    for k in range(5): a = -.6 + .3 * k; tubo([(.085, .004, .024), (.13, a * .06, .035 + .01 * (k % 2)), (.17, a * .11, .03)], [.004, .004, .001], HOJA, 4)
nuevo('f_zanahoria', f_zanahoria)
def f_hojas(c, c2, n, r, alto):
    random.seed(4); esfera(r * .62, mat(c2, .6), (0, 0, r * .55), (1, 1, .9), seg=12)
    for k in range(n):
        a = k * 2.4; t = k / n; R0 = r * (.55 + .5 * t); me = bpy.data.meshes.new('h'); V = []; F = []; U = 6; W = 5
        for i in range(U + 1):
            u = i / U
            for j in range(W + 1): w = (j / W - .5) * 2; an = r * (.35 + .95 * math.sin(u * 2.2)) * .62; V.append((w * an, R0 * u + .004 * math.sin(w * 9 + k), .01 + alto * math.sin(u * 1.9) * (1 - .45 * t) - .016 * w * w + .008 * math.sin(w * 11 + u * 8)))
        for i in range(U):
            for j in range(W): q = i * (W + 1) + j; F.append((q, q + 1, q + W + 2, q + W + 1))
        me.from_pydata(V, [], F); me.update(); obj(me, mat(c, .6, 0, None, 0, c2, 'n'), (0, 0, 0), (0, 0, a))
nuevo('f_lechuga', lambda: f_hojas('#5fa53c', '#a9cf6a', 11, .085, .1)); nuevo('f_repollo', lambda: f_hojas('#7a4a8c', '#a77cb8', 9, .075, .09))
def f_brocoli():
    random.seed(3); tubo([(0, 0, 0), (0, 0, .06)], [.02, .028], mat('#8db85f', .7), 10)
    for k in range(15): a = k * 2.4; r = .052 * math.sqrt(k / 15); esfera(.026, mat('#2f6b35', .85, 0, None, 0, '#4f8f48', 'n'), (math.cos(a) * r, math.sin(a) * r, .085 - r * .45), seg=8)
nuevo('f_brocoli', f_brocoli)
def f_mazorca():
    esfera(.026, mat('#e9c03a', .5), (0, 0, .027), (3.1, 1, 1), seg=16, def_=lambda v: v * (1 + .07 * math.sin(math.atan2(v.z, v.y) * 9) * math.sin(v.x * 420)))
    for s in (-1, 1): tubo([(.07, 0, .025), (.0, s * .03, .03), (-.05, s * .042, .02)], [.012, .016, .002], mat('#8fb552', .7), 6)
    tubo([(.07, 0, .026), (.1, 0, .027)], [.014, .009], mat('#8fb552', .7), 8)
nuevo('f_mazorca', f_mazorca)
def f_berenjena(): esfera(.04, mat('#3d2150', .28), (0, 0, .038), (2.0, 1, 1), seg=16, def_=lambda v: Vector((v.x, v.y * (1 - .25 * v.x / .04), v.z * (1 - .25 * v.x / .04)))); esfera(.022, HOJA, (.074, 0, .038), (.9, 1, 1), seg=10); tubo([(.085, 0, .038), (.108, 0, .046)], [.006, .005], HOJA, 6)
nuevo('f_berenjena', f_berenjena)
def f_pimenton(c):
    def d(): esfera(.042, mat(c, .3), (0, 0, .042), (1, 1, 1.12), seg=18, def_=lambda v: Vector((v.x, v.y, v.z)) * (1 + .09 * math.cos(math.atan2(v.y, v.x) * 4)) if abs(v.z) < .04 else v * .9); tubo([(0, 0, .078), (.006, 0, .1)], [.007, .005], mat('#4f8a3a', .6), 6)
    return d
nuevo('f_pimenton', f_pimenton('#d7281f')); nuevo('f_pimentona', f_pimenton('#efb81f'))
nuevo('f_cebolla', lambda: (esfera(.04, mat('#a8573a', .45, 0, None, 0, '#d09a6a', 'n'), (0, 0, .036), (1, 1, .92), seg=14), tubo([(0, 0, .066), (.002, 0, .092)], [.009, .002], mat('#c9a060', .8), 6)))
nuevo('f_papa', lambda: esfera(.042, mat('#b8935a', .9, 0, None, 0, '#8f6b3c', 'n'), (0, 0, .034), (1.3, 1, .84), seg=12, def_=lambda v: v * (1 + .08 * math.sin(v.x * 70 + v.y * 50))))
# cajón de listones, frente hacia −Y, abierto arriba
def f_cajon():
    a, b = mat('#c39a64', .85, 0, None, 0, '#a87c48', 'n'), mat('#8f6a3e', .85)
    for k in range(5): caja(.44, .056, .012, a, (0, -.13 + k * .065, 0), bis=0)
    for z in (.02, .078):
        for s in (-1, 1): caja(.44, .012, .046, a, (0, s * .162, z), bis=0); caja(.012, .31, .046, a, (s * .22, 0, z), bis=0)
    for sx in (-1, 1):
        for sy in (-1, 1): caja(.024, .024, .132, b, (sx * .206, sy * .146, 0), bis=0)
nuevo('f_cajon', f_cajon)

# ── café y despensa
def k_bolsa():
    """bolsa con fuelle, base plana, boca doblada y válvula; la UV es la vista de frente"""
    W, D, H = .085, .046, .25; sec = [(0, 1, 1), (.012, 1.02, 1.03), (.09, 1.03, 1.08), (.16, 1.0, .92), (.2, .98, .55), (.222, .98, .2), (.25, .97, .12)]; V = []; F = []; n = 24
    for h, kx, ky in sec:
        for i in range(n):
            a = 2 * math.pi * i / n; c, s = math.cos(a), math.sin(a); x = W * kx * math.copysign(abs(c) ** .32, c); y = D * ky * math.copysign(abs(s) ** .42, s)
            if abs(c) > .85: x -= math.copysign(.012 * max(0, 1 - abs(s) * 2.6) * (.4 + h / H), c)
            V.append((x, y, h))
    for j in range(len(sec) - 1):
        for i in range(n): t = (i + 1) % n; F.append((j * n + i, j * n + t, (j + 1) * n + t, (j + 1) * n + i))
    F.append(tuple(reversed(range(n)))); F.append(tuple((len(sec) - 1) * n + i for i in range(n))); me = bpy.data.meshes.new('b'); me.from_pydata(V, [], F); me.update(); l = me.uv_layers.new(name='UVMap')
    for li, lo in enumerate(me.loops): x, y, z = V[lo.vertex_index]; l.data[li].uv = (.5 + x / (2 * W * 1.04) * (1 if y < 0 else -1), z / H)
    obj(me, mat('#ffffff', .5, 0, 'BOLSA'))
nuevo('k_bolsa', k_bolsa)
def k_cajita():
    c = caja(.17, .08, .25, mat('#ffffff', .55, 0, 'BOLSA'), bis=0); l = c.data.uv_layers.new(name='UVMap')
    for li, lo in enumerate(c.data.loops): v = c.data.vertices[lo.vertex_index].co; l.data[li].uv = (.5 + v.x / .17, v.z / .25)
nuevo('k_cajita', k_cajita)
def grano(p, rz, c='#3a2012'): esfera(.009, mat(c, .45), p, (1.35, 1, .7), (0, R(-.5, .5), rz), seg=7)
def k_costal():
    c = mat('#b8986a', .95, 0, None, 0, '#96774a', 'n'); esfera(.17, c, (0, 0, .15), (1, .86, .95), seg=26, def_=lambda v: Vector((v.x, v.y, max(v.z, -.15))) * (1 + .03 * math.sin(math.atan2(v.y, v.x) * 7)) if v.z < .1 else Vector((v.x * 1.05, v.y * 1.05, .1 + (v.z - .1) * .2)))
    tubo([(math.cos(a) * .135, math.sin(a) * .118, .262 + .008 * math.sin(a * 5)) for a in [2 * math.pi * k / 24 for k in range(25)]], [.026] * 25, c, 8); torno([(0, .0), (.12, 0), (.125, -.01)], mat('#2e180e', .6), (0, 0, .262), seg=22)
    random.seed(8)
    for _ in range(46): a, r = R(0, 6.28), .115 * math.sqrt(R(0, 1)); grano((math.cos(a) * r, math.sin(a) * r * .87, .266 + .022 * (1 - r / .115)), R(0, 6))
    for _ in range(14): grano((R(-.12, .12), R(-.24, -.16), .008), R(0, 6))
nuevo('k_costal', k_costal)
def k_molino():
    h, o, l = mat('#7a2a20', .35, .2), mat('#d9b45a', .28, .85), mat('#5b3a22', .55)
    caja(.17, .17, .03, l, bis=.008); caja(.145, .145, .13, l, (0, 0, .03), bis=.008); caja(.1, .012, .06, mat('#8a5a34', .5), (0, -.075, .06), bis=.004); esfera(.012, o, (0, -.088, .09), seg=10)
    torno([(.06, 0), (.075, .02), (.08, .07), (.05, .1), (.02, .11)], h, (0, 0, .16), seg=24); tubo([(0, 0, .26), (0, 0, .3), (.02, 0, .312), (.13, 0, .312)], [.008, .008, .008, .007], o, 8); tubo([(.13, 0, .31), (.13, 0, .36)], [.012, .014], l, 10); esfera(.018, l, (.13, 0, .362), seg=10)
nuevo('k_molino', k_molino)
def k_greca():
    m = mat('#c9ced4', .22, .9); n = mat('#1c1d20', .5)
    for z0, z1, r0, r1 in [(0, .085, .062, .046), (.095, .19, .046, .064)]: torno([(0, z0), (r0, z0), (r1, z1), (0, z1)], m, seg=8)
    torno([(.048, .084), (.05, .09), (.048, .098)], m, seg=24); torno([(0, .19), (.066, .19), (.05, .205), (.012, .215), (0, .215)], m, seg=8); esfera(.013, n, (0, 0, .226), seg=10); tubo([(.06, 0, .175), (.1, 0, .17), (.108, 0, .12), (.1, 0, .09)], [.009, .011, .011, .008], n, 8); tubo([(-.05, 0, .16), (-.085, 0, .185)], [.018, .006], m, 8)
nuevo('k_greca', k_greca)
def k_pocillo(): b = mat('#f6f3ec', .3); torno([(0, .0), (.055, 0), (.07, .008), (.072, .012), (.03, .012)], b, seg=24); torno([(.02, .012), (.032, .02), (.042, .06), (.04, .06), (.03, .022), (0, .02)], b, seg=24); torno([(0, 0), (.0385, 0)], mat('#2a140b', .25), (0, 0, .052), seg=20); tubo([(.04, 0, .05), (.062, 0, .045), (.06, 0, .028), (.038, 0, .024)], [.005] * 4, b, 8)
nuevo('k_pocillo', k_pocillo)
def k_frasco():
    torno([(0, 0), (.058, 0), (.062, .006), (.062, .15), (.052, .17), (.05, .18)], mat('#3a2012', .5, 0, None, 0, '#23120a', 'n'), seg=24); torno([(.054, .178), (.058, .18), (.058, .2), (.05, .208), (0, .208)], mat('#c79a5a', .6), seg=24); torno([(.0632, .05), (.0632, .115)], mat('#f3ead6', .7), seg=24)
nuevo('k_frasco', k_frasco)

# ── caja de pago: mesón en L con banda, caja registradora, lector, datáfono y bolsas. El cliente queda hacia −Y
def caja_pago():
    g, b, n, a, v = mat('#ece9e2', .5), mat('#2b2e33', .5), mat('#17181b', .45), mat('#b9bfc6', .25, .85), mat('#8dc63f', .55)
    caja(2.5, .62, .12, n, (0, 0, 0), bis=.006); caja(2.5, .66, .72, g, (0, 0, .12), bis=.012); caja(2.56, .72, .05, b, (0, 0, .84), bis=.01); caja(2.5, .02, .1, v, (0, -.335, .6), bis=.004)
    caja(1.15, .42, .012, n, (-.62, -.03, .888), bis=.004); [caja(1.15, .02, .02, a, (-.62, -.03 + s * .22, .886), bis=.004) for s in (-1, 1)]
    for k in range(9): caja(.008, .41, .002, mat('#2f3238', .7), (-1.15 + k * .13, -.03, .9), bis=0)
    caja(.3, .38, .014, mat('#1b2430', .12), (.14, -.03, .888), bis=.004); caja(.3, .02, .012, mat('#d8452f', .3, 0, None, 1), (.14, -.03, .894), bis=0)
    caja(.36, .3, .13, n, (.62, .12, .89), bis=.014); caja(.3, .16, .03, b, (.62, .02, 1.02), (.32, 0, 0), bis=.008)
    for i in range(5):
        for j in range(3): caja(.038, .032, .012, mat(['#d9dce0', '#d9dce0', '#8dc63f'][(i + j) % 3 if i == 4 else 0], .6), (.53 + i * .046, -.02 + j * .044, 1.058 + j * .014), (.32, 0, 0), bis=.003)
    tubo([(.62, .2, 1.0), (.62, .22, 1.22)], [.014, .014], a, 8); caja(.34, .03, .23, n, (.62, .2, 1.18), (-.16, 0, 0), bis=.012); caja(.3, .006, .19, mat('#2a6f8f', .3, 0, None, 1), (.62, .182, 1.2), (-.16, 0, 0), bis=0); caja(.2, .03, .12, n, (.62, .31, 1.2), (.12, 0, 0), bis=.01)
    caja(.1, .16, .035, n, (.3, -.22, .89), (.3, 0, 0), bis=.01); caja(.07, .06, .004, mat('#8fd0b0', .3, 0, None, 1), (.3, -.18, .935), (.3, 0, 0), bis=0)
    for s in (-1, 1): tubo([(1.0 + s * .13, .1, .89), (1.0 + s * .13, .1, 1.28), (1.0 + s * .13, -.12, 1.28)], [.009] * 3, a, 6)
    for k in range(3): c = mat('#8dc63f', .7, 0, None, 0, '#79b02f', 'n'); caja(.25, .012, .3, c, (1.0, -.1 + k * .03, .93), (.06, 0, 0), bis=.004)
    caja(.28, .035, .05, mat('#8dc63f', .5), (-.3, -.03, .9), bis=.01)
    tubo([(-1.12, .28, .88), (-1.12, .28, 2.05)], [.022, .022], a, 10)
nuevo('caja_pago', caja_pago)
def frente(w0, w1, z0, z1, c, yf, n=12):
    """tela pegada al frente del cuerpo: yf(x, z) da la superficie"""
    V = []; F = []
    for j in range(n + 1):
        t = j / n; z = z0 + (z1 - z0) * t; w = w0 + (w1 - w0) * t
        for i in range(n + 1): x = w * (2 * i / n - 1); V.append((x, yf(x, z), z))
    for j in range(n):
        for i in range(n): k = j * (n + 1) + i; F.append((k, k + 1, k + n + 2, k + n + 1))
    me = bpy.data.meshes.new('t'); me.from_pydata(V, [], F); me.update(); o = obj(me, c); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .01; return o
def torso(x, z): rx = .172 + .04 * max(0, min(1, (z - 1.1) / .24)); ry = .128 + .006 * max(0, min(1, (z - 1.1) / .2)); return -ry * math.sqrt(max(.04, 1 - (x / rx) ** 2)) - .012
VER = '#8dc63f'
def x_cuerpo():
    g_cuerpo('#9c6a48', '#f4f3ee', False, '#2c3038'); d = mat(VER, .8); frente(.125, .165, 1.3, .96, d, torso); frente(.17, .2, .96, .58, d, lambda x, z: -.15 - .02 * math.cos(x * 8) - .006 * math.sin(x * 30))
    for s in (-1, 1): tubo([(s * .115, -.125, 1.3), (s * .12, -.1, 1.39), (s * .085, .01, 1.45), (s * .05, .075, 1.43)], [.011] * 4, d, 6)
    tubo([(.175 * math.cos(a), .015 + .135 * math.sin(a), .965) for a in [2 * math.pi * k / 26 for k in range(27)]], [.011] * 27, d, 6)
nuevo('x_cuerpo', x_cuerpo); nuevo('x_sup', lambda: g_sup()); nuevo('x_ant', lambda: g_ant('#9c6a48')); nuevo('x_pelo', lambda: peinado('largo', '#22150e', '#9c6a48'))
nuevo('u_cuerpo', lambda: g_cuerpo('#d3b79c', '#4b4a52', True, '#3a3a42')); nuevo('u_sup', lambda: g_sup('#4b4a52')); nuevo('u_ant', lambda: g_ant('#d3b79c', '#4b4a52')); 
def u_pelo():      # canas y sombrero de fieltro
    c = mat('#b9b5ad', .8); [esfera(.02, mat('#d3b79c', .6), (s * .081, .008, -.006), (.4, .8, 1.15), seg=10) for s in (-1, 1)]; esfera(.1, c, (0, .016, .02), (.92, 1.03, .98), (-.42, 0, 0), seg=24, def_=lambda v: v if v.z > .004 else Vector((v.x * .93, v.y * .92, v.z * .45 + .002)))
    H = mat('#3a3630', .9); torno([(.178, .064), (.182, .07), (.15, .071), (.103, .068), (.1, .1), (.097, .15), (.085, .172), (.05, .168), (0, .158)], H, (0, .012, 0), seg=32); torno([(.104, .07), (.1045, .098), (.1, .1)], mat('#14120f', .6), (0, .012, 0), seg=32); esfera(.03, H, (0, -.05, .165), (1, 1.4, .4), seg=12)
nuevo('u_pelo', u_pelo)
def w_cuerpo():
    g_cuerpo('#8a5639', '#f4f3ee', False, '#17181b')
    for k in range(-3, 4):
        if k: x0 = k * .046; frente(.009, .009, .97, 1.38, mat('#17181b', .8), lambda x, z, x0=x0: torso(x0, z) + .004, 8); [setattr(v, 'co', v.co + Vector((x0, 0, 0))) for v in ACT[-1].data.vertices]
    for s in (-1, 1): tubo([(0, -.115, 1.415), (s * .03, -.125, 1.425), (s * .04, -.12, 1.405), (0, -.117, 1.41)], [.008, .013, .011, .006], mat('#17181b', .6), 6)
nuevo('w_cuerpo', w_cuerpo); nuevo('w_sup', lambda: g_sup()); nuevo('w_ant', lambda: g_ant('#8a5639')); nuevo('w_pelo', lambda: peinado('corto', '#120c09', '#8a5639'))

# ── boxeadores (uno por bando) y público sentado. La cabeza es el retrato, que pone la página
def boxer(c, c2):
    P, S, N, B = mat('#b98a68', .6), mat(c, .7), mat('#f4f3ee', .7), mat('#1d1f24', .5)
    for s in (-1, 1):
        caja(.095, .24, .07, B, (s * .13, -.04, 0), bis=.025); torno([(.052, 0), (.058, .08), (.06, .17), (.054, .2)], B, (s * .13, .0, .04), seg=16); miembro([(s * .1, .0, .86), (s * .125, -.02, .52), (s * .13, 0, .2)], [.1, .075, .055], P); miembro([(s * .095, .0, .92), (s * .12, -.01, .68), (s * .125, -.015, .56)], [.12, .125, .118], S, 4, 16); tubo([(s * .215, -.01, .86), (s * .243, -.015, .58)], [.012, .012], N, 6)
    anillos([(0, .01, .86, .19, .14), (0, .01, .95, .19, .14), (0, .01, 1.02, .185, .135)], S, 26); anillos([(0, .01, 1.0, .192, .142), (0, .01, 1.05, .192, .142)], N, 26)
    anillos([(0, .01, 1.02, .18, .13), (0, .005, 1.16, .185, .13), (0, 0, 1.3, .215, .14), (0, .01, 1.38, .19, .11), (0, .015, 1.43, .1, .08), (0, .015, 1.5, .06, .058)], mat(c2, .75), 26); anillos([(0, .015, 1.42, .062, .06), (0, .01, 1.54, .056, .056)], P, 16)
for i, (c, c2) in enumerate((('#0c9c8f', '#0b7d73'), ('#c8452f', '#a3352a'))):
    nuevo(f'b{i}_cuerpo', lambda c=c, c2=c2: boxer(c, c2)); nuevo(f'b{i}_sup', lambda: (miembro([(0, 0, .03), (.005, 0, -.12), (0, 0, -.28)], [.066, .058, .047], mat('#b98a68', .6), 5, 14), esfera(.066, mat('#b98a68', .6), (0, 0, .02), seg=14)))
    def ant(c=c):
        G = mat(c, .3); miembro([(0, 0, 0), (0, 0, -.14), (0, 0, -.2)], [.048, .044, .04], mat('#b98a68', .6), 4, 12); torno([(.048, 0), (.054, .03), (.05, .07)], mat('#f4f3ee', .7), (0, 0, -.26), seg=16); esfera(.088, G, (0, -.012, -.33), (.95, 1.08, 1.05), seg=20); esfera(.04, G, (.066, -.03, -.3), (.8, 1.1, 1.4), (0, -.3, 0), seg=14)
    nuevo(f'b{i}_ant', ant)
def s_publico():
    c = mat('#ffffff', .85); anillos([(0, .04, .42, .165, .13), (0, .04, .5, .175, .135), (0, .035, .62, .155, .12), (0, .025, .74, .165, .118), (0, .02, .86, .185, .124), (0, .02, .95, .19, .116), (0, .025, 1.0, .165, .095), (0, .03, 1.04, .1, .075)], c, 10)
    for s in (-1, 1): miembro([(s * .175, .03, .97), (s * .23, .0, .82), (s * .2, -.16, .66), (s * .13, -.3, .56)], [.062, .055, .046, .036], c, 2, 6)
nuevo('s_publico', s_publico)
def s_piernas():
    c = mat('#2c3038', .85)
    for s in (-1, 1): miembro([(s * .09, .02, .46), (s * .105, -.22, .5), (s * .11, -.4, .46), (s * .11, -.42, .24), (s * .11, -.4, .06)], [.095, .085, .064, .052, .042], c, 1, 6); caja(.085, .22, .06, mat('#15161a', .5), (s * .11, -.46, 0), bis=0)
nuevo('s_piernas', s_piernas)
def s_piel():
    p = mat('#ffffff', .6); anillos([(0, .03, 1.0, .062, .056), (0, .024, 1.06, .056, .054), (0, .02, 1.13, .056, .056)], p, 12)
    for s in (-1, 1): esfera(.038, p, (s * .12, -.31, .555), (.9, 1.3, .7), seg=8)
nuevo('s_piel', s_piel)
def s_vip():
    r, o = mat('#7d1f2c', .75, 0, None, 0, '#651623', 'n'), mat('#d9b45a', .3, .8); caja(.56, .54, .12, r, (0, .02, .32), bis=.03); s = caja(.56, .1, .66, r, (0, .29, .4), (-.12, 0, 0), bis=.035); [caja(.07, .5, .2, r, (k * .3, .02, .38), bis=.028) for k in (-1, 1)]; [tubo([(k * .24, j, 0), (k * .24, j, .33)], [.018, .024], o, 8) for k in (-1, 1) for j in (-.2, .24)]
nuevo('s_vip', s_vip)
