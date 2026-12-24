#!/usr/bin/env python3
"""aclarar.py — pasa una página oscura del sitio a la identidad clara (dic-2026).

Uso:  python3 tools/rediseno-claro/aclarar.py dia|invertir|c360 archivo [...]
      python3 tools/rediseno-claro/aclarar.py css origen.css [destino.css]

Parte SIEMPRE de la versión de git (`git show REF:archivo`, REF = variable
BASE o HEAD) para poder repetirse mientras se ajusta. Una página ya publicada
con la marca `tema-claro` no se vuelve a convertir.

  dia       La página ya trae `body.day-mode` hecho a mano: se deja fijo y se
            retocan sus colores a la paleta nueva.
  invertir  La página no tiene modo claro: se invierten los neutros (fondos
            casi negros, textos casi blancos) y se respetan los colores de dato.
  c360      Candidato 360 (.css, .html o .js): su paleta de papel verde pasa a
            la del sitio; los colores con significado no se tocan.
  css       Una hoja compartida oscura. Con destino, la original no se toca:
            así nació `legislativo-claro.css` de `legislativo-base.css`, que
            siguen usando las páginas todavía oscuras (Mi Congreso, Ley de
            Rescate…). Si cambia la base, hay que volver a generar la clara.
"""
import colorsys, os, pathlib, re, subprocess, sys

RAIZ = pathlib.Path(__file__).resolve().parents[2]
BASE = os.environ.get('BASE', 'HEAD')
MARCA = '<!-- tema-claro v1 -->'
V_CLARO, V_BARRA_CSS, V_BARRA_JS = '1', '11', '5'
V_C360 = '20261223'
# hojas compartidas: la página convertida deja la oscura y enlaza la clara
HOJAS_CLARAS = {'legislativo-base.css': 'legislativo-claro.css?v=1'}
# hojas y scripts convertidos en su sitio: se les sube la versión
V_SUBIR = {'ponal-graficos.css': '20261224', 'ponal-graficos.js': '20261224', 'ponal-base.js': '20261224'}

PAPEL, TARJ, TINTA, SUAVE = (252, 232, 222), (255, 250, 247), (13, 16, 23), (90, 85, 88)
AZUL = (27, 63, 208)

# ── utilidades de color ────────────────────────────────────────────────
def hexa(c): return '#%02x%02x%02x' % tuple(int(round(x)) for x in c[:3])
def lerp(a, b, t): return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))
def lum(c):
    f = lambda v: (v / 255 / 12.92) if v / 255 <= .03928 else ((v / 255 + .055) / 1.055) ** 2.4
    return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2])
def contraste(a, b):
    la, lb = lum(a), lum(b)
    return (max(la, lb) + .05) / (min(la, lb) + .05)
def hls(c): return colorsys.rgb_to_hls(c[0] / 255, c[1] / 255, c[2] / 255)
def neutro(c):
    h, l, s = hls(c)
    return s < .2 or l < .15 or l > .93
def invertir_neutro(c):
    """Escalera oscura → escalera clara: fondo de página → papel, paneles →
    tarjeta, grises → gris inverso, textos claros → tinta."""
    l = hls(c)[1]
    if l <= .055: return PAPEL
    if l <= .12: return TARJ
    if l <= .30: return lerp(TARJ, (241, 220, 207), (l - .12) / .18)
    if l < .70:
        v = 255 * (1 - l)
        return (v, v * .97, v * .97)
    if l <= .93: return lerp((122, 116, 118), (60, 58, 62), (l - .70) / .23)
    return TINTA
def oscurecer(c, meta=3.4):
    """Un acento claro usado como texto se oscurece hasta leerse sobre papel."""
    h, l, s = hls(c)
    while contraste(c, PAPEL) < meta and l > .02:
        l -= .02
        c = tuple(v * 255 for v in colorsys.hls_to_rgb(h, l, s))
    return c

HEX = r'(?<![&\w])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])'
RGB = r'rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*(\d*\.?\d+)\s*)?\)'
COLOR = re.compile('(%s)|(%s)' % (HEX, RGB))

def leer(tok):
    """→ (r,g,b), alfa|None"""
    if tok.startswith('#'):
        h = tok[1:]
        if len(h) in (3, 4): h = ''.join(ch * 2 for ch in h)
        c = tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
        return c, (int(h[6:8], 16) / 255 if len(h) == 8 else None)
    m = re.match(RGB, tok)
    return tuple(int(m.group(i)) for i in (1, 2, 3)), (float(m.group(4)) if m.group(4) else None)

def escribir(c, a):
    if a is None or a >= .999: return hexa(c)
    return 'rgba(%d,%d,%d,%s)' % (round(c[0]), round(c[1]), round(c[2]), ('%.3f' % a).rstrip('0').rstrip('.'))

# ── contexto: propiedad y bloque ───────────────────────────────────────
PROP = re.compile(r'([\w-]+)\s*:\s*[^;{}"\'`<>=]*$')
def propiedad(t, i):
    m = PROP.search(t[max(0, i - 140):i])
    return m.group(1).lower() if m else ''

def bloque(t, i, j):
    """Texto de la regla CSS o del style="…" que contiene la posición."""
    s = t.rfind('style=', max(0, i - 600), i)
    if s != -1:
        q = t[s + 6:s + 8]
        q = q if q in ('\\"', "\\'") else q[:1]
        if q and q[-1] in '"\'' and t.find(q, s + 6 + len(q), i) == -1:      # seguimos dentro del atributo
            fin = t.find(q, j, j + 600)
            return t[s:fin if fin != -1 else j + 600]
    a = max(t.rfind('{', max(0, i - 600), i), t.rfind('style=', max(0, i - 600), i),
            t.rfind('cssText', max(0, i - 600), i), max(0, i - 600))
    corte = [k for k in (t.find('}', j, j + 600),) if k != -1]
    b = min(corte) if corte else j + 600
    return t[a:b]

FONDO = re.compile(r'background(?:-color)?\s*:\s*([^;}]*)')
ACENTOS = r'var\(--(?:blue|blue-light|accent|green|orange|red|purple|izq|der|cep|abe|ok|danger|ox|rojo|azul)\)'
def fondo_de_color(bl):
    """¿El bloque pinta un fondo con color propio (botón azul, píldora de partido)?"""
    for m in FONDO.finditer(bl):
        v = m.group(1)
        if re.search(ACENTOS, v) and 'rgba(var' not in v: return True
        if '${' in v or "'+" in v or '"+' in v or "' +" in v: return True
        for mc in COLOR.finditer(v):
            c, a = leer(mc.group(0))
            if (a is None or a >= .6) and not neutro(c) and hls(c)[1] < .72: return True
    return False

TOKENS_TEXTO = {'--green', '--blue-light', '--blue2', '--yellow', '--gold', '--purple', '--orange',
                '--red', '--amber', '--warn', '--ok', '--accent', '--vel', '--veleta'}
SOMBRA = re.compile(r'shadow|filter')

DIA_JS = re.compile(r"day-mode|isDay|\bday\s*\?|dayMode")
def protegido(t, i):
    """Lo que ya está escrito para el modo día (reglas `body.day-mode …` y las
    líneas de JS que preguntan por él) son colores claros hechos a mano: no se invierten."""
    a = t.rfind('\n', 0, i) + 1; b = t.find('\n', i); b = len(t) if b == -1 else b
    if b - a < 4000 and DIA_JS.search(t[a:b]): return True
    k = t.rfind('{', max(0, i - 3000), i)
    if k == -1: return False
    s = max(t.rfind('}', max(0, k - 400), k), t.rfind('{', max(0, k - 400), k), t.rfind(';', max(0, k - 400), k), k - 400)
    return 'day-mode' in t[s:k]

def invertir(t):
    out, pos = [], 0
    for m in COLOR.finditer(t):
        tok = m.group(0); i, j = m.span()
        if protegido(t, i): continue
        c, a = leer(tok)
        prop = propiedad(t, i)
        antes = t[i - 1] if i else ''
        nuevo = None
        en_sombra = bool(SOMBRA.search(prop)) or 'shadow(' in t[max(0, i - 40):i]
        if en_sombra:
            if neutro(c) and hls(c)[1] < .3:
                nuevo = escribir(c, (a if a is not None else 1) * .3)
        elif neutro(c):
            claro = hls(c)[1] > .7
            if prop in ('color', '-webkit-text-fill-color', 'caret-color') and claro and fondo_de_color(bloque(t, i, j)):
                nuevo = None                                   # texto blanco sobre un fondo de color: se queda
            elif claro and a is not None and a < 1:
                tok_linea = prop.startswith('--') and re.search(r'line|border|rule', prop)
                tok_fondo = prop.startswith('--') and re.search(r'bar|hover|surface|card|bg|panel|soft|tint', prop)
                if prop in ('color', 'fill') or (prop.startswith('--') and not tok_linea and not tok_fondo):
                    nuevo = escribir(TINTA, min(1, a * 1.35 + .12))   # texto tenue: en claro necesita más cuerpo
                elif prop.startswith('background') and a <= .06 or (tok_fondo and a <= .06 and not re.search(r'bar|hover', prop)):
                    nuevo = escribir(TARJ, .7)                  # superficies sutiles → tarjeta
                elif prop.startswith('border') or prop == 'outline' or tok_linea:
                    nuevo = escribir((150, 84, 56), min(.5, a * 1.8))
                else:
                    nuevo = escribir(TINTA, a)
            else:
                nuevo = escribir(invertir_neutro(c), a)
        else:
            es_token = prop in TOKENS_TEXTO
            if (prop in ('color', '-webkit-text-fill-color') and antes not in '\'"`' or es_token) \
               and contraste(c, PAPEL) < 3.2 and (a is None or a >= .85):
                if es_token or not fondo_de_color(bloque(t, i, j)):
                    nuevo = escribir(oscurecer(c), a)
        out.append(t[pos:i]); out.append(nuevo if nuevo is not None else tok); pos = j
    out.append(t[pos:])
    t = ''.join(out)
    # color:var(--white) sobre un fondo de color → blanco de verdad (el token ahora es tinta)
    def blanco(m):
        if protegido(t, m.start()): return m.group(0)
        return m.group(1) + '#fff' if fondo_de_color(bloque(t, m.start(), m.end())) else m.group(0)
    t = re.sub(r'((?<![\w-])color\s*:\s*)var\(--(?:white|ink)\)', blanco, t)
    t = re.sub(r'((?:color|background(?:-color)?)\s*:\s*)white\b', lambda m: m.group(0) if protegido(t, m.start()) else m.group(1) + ('#fff' if fondo_de_color(bloque(t, m.start(), m.end())) and m.group(1).startswith('color') else hexa(TINTA) if m.group(1).startswith('color') else hexa(TARJ)), t)
    t = re.sub(r'dark_(all|nolabels|only_labels)', r'light_\1', t)
    t = re.sub(r'color-scheme\s*:\s*dark', 'color-scheme:light', t)
    return t

# ── paleta: literales que cambian en todas ─────────────────────────────
def paleta(t, dia=False):
    # '#0c1e4a' era el «mínimo» de la escala de votos del mapa (azul marino para fondo oscuro): en claro va pálido
    pares = [(r'#0c1e4a\b', '#c3cef3'), (r'#0047ff\b', '#1b3fd0'), (r'#0035cc\b', '#1632a8'), (r'#3d6fff\b', '#1b3fd0'), (r'#7ab3ff\b', '#1632a8'),
             (r'rgba\(\s*0\s*,\s*71\s*,\s*255\s*,', 'rgba(27,63,208,'), (r'rgba\(\s*61\s*,\s*111\s*,\s*255\s*,', 'rgba(27,63,208,')]
    if dia:
        pares += [(r'#e6ded3\b', '#fce8de'), (r'#1a1a2e\b', '#0d1017'), (r'#0d1120\b', '#0d1017'),
                  (r'#f7f8fc\b', '#fffaf7'), (r'#f0f2f8\b', '#fffaf7'),
                  (r'rgba\(\s*240\s*,\s*235\s*,\s*228\s*,', 'rgba(252,232,222,'), (r'rgba\(\s*230\s*,\s*222\s*,\s*211\s*,', 'rgba(252,232,222,')]
    for a, b in pares: t = re.sub(a, b, t, flags=re.I)
    return t

def modo_dia(t):
    t = paleta(t, dia=True)
    # toggles propios: que nunca vuelvan a la noche
    t = t.replace("stored = localStorage.getItem('rr-theme')", "stored = 'day'")
    # en julio de 2026 varias páginas recibieron un script que les quitaba el modo día: se va
    t = re.sub(r'<script>/\*[^*]*(?:modo d[ií]a retirado|siempre oscuro)[^*]*\*/.*?</script>\s*', '', t, flags=re.S)
    return t

def enlazar(t, dia):
    cab = t.find('</head>')
    if 'barra-rr.css' in t:
        t = re.sub(r'(<link rel="stylesheet" href="barra-rr\.css\?v=\d+">)', r'\1\n<link rel="stylesheet" href="claro-rr.css?v=%s">' % V_CLARO, t, count=1)
    else:
        extra = ''
        if re.search(r'class="electoral-nav', t):
            extra = '<link rel="stylesheet" href="barra-rr.css?v=%s">\n' % V_BARRA_CSS
            k = t.rfind('</body>')
            t = t[:k] + '<script src="barra-rr.js?v=%s" defer></script>\n' % V_BARRA_JS + t[k:]
        t = t[:cab] + extra + '<link rel="stylesheet" href="claro-rr.css?v=%s">\n' % V_CLARO + t[cab:]
    t = re.sub(r'barra-rr\.js\?v=\d+', 'barra-rr.js?v=' + V_BARRA_JS, t)
    # body: clase fija (la primera etiqueta real, después del primer </head>)
    cab = t.find('</head>')
    m = re.compile(r'<body([^>]*)>').search(t, cab)
    clases = 'rr-claro day-mode' if dia else 'rr-claro'
    attrs = m.group(1)
    if 'class="' in attrs: attrs = attrs.replace('class="', 'class="%s ' % clases, 1)
    else: attrs = ' class="%s"' % clases + attrs
    t = t[:m.start()] + '<body%s>' % attrs + MARCA + t[m.end():]
    return t

# ── Candidato 360: su paleta de papel verde → la del sitio ──────────────
MAIZ = (241, 198, 85)
C360 = {  # familias de color del producto (candidato-360.md §10.1) → identidad nueva
    'tinta':  ([(16, 34, 56), (23, 37, 28), (16, 34, 28), (16, 43, 70), (23, 63, 44), (11, 32, 53), (10, 28, 47), (10, 26, 43), (6, 14, 28)], TINTA),
    'acento': ([(20, 124, 112), (26, 112, 73), (31, 122, 96), (239, 112, 93), (238, 116, 94)], AZUL),
    'suave':  ([(185, 222, 210), (203, 233, 213), (168, 219, 201)], MAIZ),
    'papel':  ([(246, 241, 232), (244, 240, 232)], PAPEL),
    'crema':  ([(255, 253, 248), (255, 253, 247), (250, 248, 242)], TARJ),
    'gris':   ([(99, 112, 128), (102, 112, 104), (107, 114, 128)], SUAVE),
}
C360_DE = {c: (fam, dst) for fam, (orig, dst) in C360.items() for c in orig}

def c360(t, css=True):
    def cambia(m):
        tok = m.group(0); c, a = leer(tok)
        if c in C360_DE:
            fam, dst = C360_DE[c]
            if fam == 'suave':
                return hexa((249, 229, 176)) if a is None else escribir(MAIZ, a * .8)
            return escribir(dst, a)
        if not css: return tok
        h, l, s = hls(c)
        # grises verdosos claros del producto (bordes y fondos suaves) → tibios, de la familia del papel
        if l > .78 and s < .5 and c[1] >= c[0] and c[1] >= c[2] - 4 and c != (255, 255, 255) and max(c) - min(c) > 2:
            return escribir(lerp((226, 190, 176), (252, 240, 233), min(1, (l - .78) / .2)), a)
        return tok
    t = COLOR.sub(cambia, t)
    if css:
        t = re.sub(r"--sans\s*:\s*Manrope[^;}]*", '--sans:elza,"Helvetica Neue",Helvetica,Arial,sans-serif', t)
        t = re.sub(r"--display\s*:\s*(?:Manrope|Syne)[^;}]*", '--display:elza,"Helvetica Neue",Helvetica,Arial,sans-serif', t)
        t = re.sub(r"--mono\s*:\s*'DM Mono'[^;}]*", '--mono:elza,"Helvetica Neue",Helvetica,Arial,sans-serif', t)
        t = re.sub(r"--line\s*:\s*rgba\(13,16,23,0?\.14\)", '--line:#ecccc0', t)
        # la sombra sólida desplazada era de la identidad vieja
        t = re.sub(r'box-shadow\s*:\s*\d+px \d+px 0 [^;}]+', 'box-shadow:none', t)
    return t

def convertir_c360(archivo):
    orig = subprocess.run(['git', 'show', '%s:%s' % (BASE, archivo)], cwd=RAIZ, capture_output=True, text=True, check=True).stdout
    if 'tema-claro' in orig:
        print('  ya convertida en git, se deja:', archivo); return
    t = c360(orig, css=not archivo.endswith('.js'))
    if archivo.endswith('.css'):
        t = '/* tema-claro v1 · paleta del sitio (dic-2026): la conversión la hizo tools/rediseno-claro/aclarar.py */\n' + t
        piel = pathlib.Path(__file__).with_name('c360-piel.css')
        if archivo == 'candidato-360.css' and piel.exists(): t += '\n' + piel.read_text()
    elif archivo.endswith('.html'):
        t = re.sub(r'(<body[^>]*>)', r'\1' + MARCA, t, count=1)
        t = re.sub(r'candidato-360\.css\?v=[\w-]+', 'candidato-360.css?v=' + V_C360, t)
        t = re.sub(r'candidato-360-candi\.css\?v=[\w-]+', 'candidato-360-candi.css?v=' + V_C360, t)
        t = re.sub(r'barra-rr\.js\?v=\d+', 'barra-rr.js?v=' + V_BARRA_JS, t)
        if archivo == 'candidato-360-brief.html' and 'barra-rr.css' not in t:
            # el brief tiene su propia barra (exportar a PDF): recibe la piel clara, sin las secciones del sitio
            t = t.replace('</head>', '<link rel="stylesheet" href="barra-rr.css?v=%s">\n</head>' % V_BARRA_CSS, 1)
            t = t.replace('<b>Ricardo.Ruiz</b>', '<b>Ricardo<span>.</span>Ruiz</b>', 1)
    else:
        t = '/* tema-claro v1 */\n' + t
    (RAIZ / archivo).write_text(t)
    print('  %-40s c360  (%d → %d bytes)' % (archivo, len(orig), len(t)))

def convertir_css(origen, destino=None):
    orig = subprocess.run(['git', 'show', '%s:%s' % (BASE, origen)], cwd=RAIZ, capture_output=True, text=True, check=True).stdout
    if 'tema-claro' in orig:
        print('  ya convertida en git, se deja:', origen); return
    nota = '/* tema-claro v1 · %s. La conversión la hizo tools/rediseno-claro/aclarar.py */\n' % (
        'GENERADA desde %s: no editar a mano, volver a generar' % origen if destino else 'paleta del sitio (dic-2026)')
    t = nota + paleta(invertir(orig))
    piel = pathlib.Path(__file__).with_name((destino or origen).replace('-claro', '').replace('.css', '-piel.css'))
    if piel.exists(): t += piel.read_text()
    (RAIZ / (destino or origen)).write_text(t)
    print('  %-34s css → %s  (%d → %d bytes)' % (origen, destino or origen, len(orig), len(t)))

def convertir(modo, archivo):
    if modo == 'c360': return convertir_c360(archivo)
    orig = subprocess.run(['git', 'show', '%s:%s' % (BASE, archivo)], cwd=RAIZ, capture_output=True, text=True, check=True).stdout
    if 'tema-claro' in orig:
        print('  ya convertida en git, se deja:', archivo); return
    t = modo_dia(invertir(orig)) if modo == 'dia' else paleta(invertir(orig))
    t = enlazar(t, modo == 'dia')
    for vieja, nueva in HOJAS_CLARAS.items():
        t = re.sub(re.escape(vieja) + r'(\?v=[\w-]+)?', nueva, t)
    for f, v in V_SUBIR.items():
        t = re.sub(re.escape(f) + r'\?v=[\w-]+', '%s?v=%s' % (f, v), t)
    (RAIZ / archivo).write_text(t)
    print('  %-34s %s  (%d → %d bytes)' % (archivo, modo, len(orig), len(t)))

if __name__ == '__main__':
    if len(sys.argv) >= 3 and sys.argv[1] == 'css':
        convertir_css(*sys.argv[2:4]); sys.exit()
    if len(sys.argv) < 3 or sys.argv[1] not in ('dia', 'invertir', 'c360'):
        sys.exit(__doc__)
    for f in sys.argv[2:]: convertir(sys.argv[1], f)
