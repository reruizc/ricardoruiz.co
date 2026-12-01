# Se ejecuta dentro de objetos.py. La vaca de la sala 3 (a media escala: la página la pone al doble). Largo en x, cabeza hacia +x, costado hacia −Y.
# El tronco va partido: en medio cabe un tanque de vidrio que arma la página.
VB = mat('#f3f0e8', .7, 0, None, 0, '#1d1a19', 'v'); VR = mat('#e8a49c', .55, 0, None, 0, '#d98a86', 'n'); VN = mat('#1d1a19', .45); VO = mat('#d9ab45', .3, .9); VU = mat('#cfc4a4', .5, 0, None, 0, '#4d4434', 'p')
def vaca_cuerpo():
    def mitad(s):
        x = lambda v: s * v; k = 1 if s > 0 else 1.04
        miembro([(x(.43), 0, .98), (x(.55), 0, .98), (x(.7), 0, 1.0), (x(.84), 0, 1.03), (x(.9), 0, 1.04)], [.43 * k, .45 * k, .41 * k, .27, .02], VB, 6, 34)
        for y in (-.22, .22): miembro([(x(.6), y, .86), (x(.62), y * 1.05, .55), (x(.6), y * 1.05, .32), (x(.6), y * 1.05, .06)], [.2, .125, .09, .095], VB, 5, 18); esfera(.1, VB, (x(.605), y * 1.05, .34), (1, 1, .9), seg=14)
        if s > 0: miembro([(.64, 0, 1.08), (.84, 0, 1.28), (1.0, 0, 1.44)], [.33, .26, .2], VB, 6, 24)
    for s in (-1, 1):
        carne(lambda: mitad(s), .02, VB, 5200, None, suaviza=6)
        for y in (-.22, .22): torno([(0, 0), (.1, 0), (.104, .03), (.092, .11), (0, .11)], VN, (s * .6, y * 1.05, 0), seg=20)
    tubo([(.93 + .1 * math.cos(a), .232 * math.sin(a), 1.33 + .2 * math.cos(a) * -.55) for a in [2 * math.pi * k / 30 for k in range(31)]], [.026] * 31, mat('#a8322c', .6), 8)
    torno([(.02, .0), (.085, .0), (.078, .03), (.055, .09), (.02, .12), (0, .12)], VO, (1.08, 0, 1.1), seg=24); esfera(.022, VO, (1.08, 0, 1.1), seg=10)
    esfera(.2, VR, (-.56, 0, .56), (1.05, .95, .75), seg=24)      # ubre
    for px, y in ((-.64, -.09), (-.48, -.09), (-.64, .09), (-.48, .09)): miembro([(px, y, .46), (px, y, .4), (px, y, .36)], [.034, .028, .022], VR, 3, 10)
nuevo('vaca_cuerpo', vaca_cuerpo)
def vaca_cola(): miembro([(0, 0, 0), (-.1, 0, .0), (-.17, 0, -.18), (-.18, 0, -.45)], [.04, .034, .026, .022], VB, 5, 10); esfera(.06, VN, (-.18, 0, -.52), (1, 1, 1.7), seg=12)
nuevo('vaca_cola', vaca_cola)
def vaca_cabeza():      # origen en la nuca
    miembro([(-.08, 0, .02), (.06, 0, .06), (.2, 0, .02), (.34, 0, -.06)], [.17, .2, .175, .14], VB, 6, 26); esfera(.2, VB, (.04, 0, .06), (.95, .98, .95), seg=22)
    esfera(.165, VR, (.39, 0, -.1), (.8, 1.06, .82), seg=24); miembro([(.2, 0, -.14), (.34, 0, -.2), (.45, 0, -.2)], [.1, .105, .07], VR, 4, 18); tubo([(.5, -.07, -.165), (.525, 0, -.18), (.5, .07, -.165)], [.008, .009, .008], mat('#8c4a48', .6), 8)
    for s in (-1, 1):
        esfera(.03, mat('#6b3634', .6), (.5, s * .062, -.07), (.5, .9, 1), seg=12); esfera(.062, mat('#fdfcf8', .2), (.17, s * .128, .125), (.9, .7, 1.1), seg=20); esfera(.032, mat('#15110f', .12), (.2, s * .162, .12), (.9, .6, 1.1), seg=14); esfera(.01, mat('#ffffff', .1), (.212, s * .175, .138), seg=8); esfera(.067, VB, (.16, s * .128, .165), (1, .85, .6), (0, .2, 0), seg=16)
        for k in range(4): tubo([(.2 + k * .012 - .03, s * .17, .165), (.22 + k * .018 - .03, s * .2, .19)], [.006, .002], VN, 5)
        esfera(.1, VB, (.0, s * .27, .06), (.6, 1.35, .5), (s * -.35, 0, 0), seg=18); esfera(.07, VR, (.03, s * .27, .055), (.4, 1.2, .45), (s * -.35, 0, 0), seg=14)
        miembro([(.0, s * .11, .2), (-.01, s * .2, .27), (.0, s * .23, .37)], [.042, .035, .008], VU, 5, 12)
    for k in range(5): esfera(.05, VN, (.05 + .02 * (k % 2), -.07 + .035 * k, .25 - .012 * abs(k - 2)), (1, .9, .8), seg=12)
    tubo([(.3, .1, -.2), (.4, .16, -.23), (.52, .19, -.2)], [.008, .006, .004], mat('#4f9a3a', .7), 6); [esfera(.028, mat('#f2d23c', .6), (.53 + .03 * math.cos(a), .19 + .03 * math.sin(a), -.2), (1, 1, .4), seg=10) for a in [2 * math.pi * j / 5 for j in range(5)]]      # flor
nuevo('vaca_cabeza', vaca_cabeza)
