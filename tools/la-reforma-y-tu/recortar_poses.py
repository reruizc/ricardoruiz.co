"""Recorta las hojas de poses de María Lucía (dibujadas con ChatGPT a partir de la ilustración base)
en una imagen por pose, con fondo transparente y todas a la MISMA escala.

Cada hoja es una cuadrícula de 4 x 2 sobre fondo blanco. Para cada celda:
  1. se quita el fondo blanco por inundación desde los bordes (el blanco de la camisa no se toca,
     porque no está conectado con el borde);
  2. se recorta a la caja de la figura;
  3. se pega en un lienzo fijo con los pies abajo y la figura centrada, sin escalar,
     para que al cambiar de pose el personaje no cambie de tamaño.

Uso: python3.14 tools/la-reforma-y-tu/recortar_poses.py hoja.png nombre1,nombre2,...,nombre8 [escala]
(escala: ChatGPT no dibuja cada hoja al mismo tamaño; se iguala midiendo la altura de la figura de pie.)
Salida: imagenes/ley-rescate/malu/poses/<nombre>.webp
"""
import sys, os
from PIL import Image, ImageFilter, ImageDraw
import numpy as np
from collections import deque

RAIZ = os.path.join(os.path.dirname(__file__), '..', '..')
SALIDA = os.path.join(RAIZ, 'imagenes', 'ley-rescate', 'malu', 'poses')
LIENZO = (440, 520)          # ancho x alto de cada pose recortada (en píxeles de la hoja)
UMBRAL = 236                 # qué tan claro tiene que ser un píxel para contar como fondo
# Retoques sobre la pose ya recortada: la camiseta de la Selección salió con un logo parecido a una marca real.
PARCHES = {'estadio': [((256, 286, 274, 304), (254, 229, 33, 255))]}


def quita_fondo(img):
    a = np.asarray(img.convert('RGB')).astype(np.int16)
    h, w, _ = a.shape
    claro = (a.min(axis=2) >= UMBRAL) & ((a.max(axis=2) - a.min(axis=2)) < 18)
    fondo = np.zeros((h, w), bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if claro[y, x] and not fondo[y, x]: fondo[y, x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if claro[y, x] and not fondo[y, x]: fondo[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and claro[ny, nx] and not fondo[ny, nx]:
                fondo[ny, nx] = True; q.append((ny, nx))
    alfa = Image.fromarray(np.where(fondo, 0, 255).astype(np.uint8))
    alfa = alfa.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))   # borde suave, sin halo blanco
    out = img.convert('RGBA'); out.putalpha(alfa)
    return out


def corte_filas(img):
    """Dónde partir la hoja en dos filas: el centro del hueco blanco más largo cerca de la mitad
    (los pies de la fila de arriba pueden bajar de la mitad exacta)."""
    W, H = img.size
    a = np.asarray(img.convert('L'))
    vacia = (a < 225).sum(axis=1) <= 3
    mejor, ini = (0, H // 2), None
    for y in range(int(H * .35), int(H * .65)):
        if vacia[y] and ini is None: ini = y
        if (not vacia[y] or y == int(H * .65) - 1) and ini is not None:
            if y - ini > mejor[0]: mejor = (y - ini, (ini + y) // 2)
            ini = None
    return mejor[1]


def columnas(img, fila):
    """Las 4 figuras de una fila, separadas por los huecos blancos (no por celdas fijas:
    un carro o una capa pueden pasarse del cuarto de la hoja)."""
    W, H = img.size
    y0, y1 = (0, CORTE) if fila == 0 else (CORTE, H)
    a = np.asarray(img.crop((0, y0, W, y1)).convert('L'))
    ocupada = (a < 225).sum(axis=0) > 3
    tramos, ini = [], None
    for x, o in enumerate(ocupada):
        if o and ini is None: ini = x
        if not o and ini is not None:
            tramos.append([ini, x]); ini = None
    if ini is not None: tramos.append([ini, W])
    # junta tramos separados por huecos chicos (un dedo, una rueda) hasta que queden 4
    while len(tramos) > 4:
        k = min(range(len(tramos) - 1), key=lambda j: tramos[j + 1][0] - tramos[j][1])
        tramos[k] = [tramos[k][0], tramos[k + 1][1]]; del tramos[k + 1]
    if len(tramos) < 4:
        raise SystemExit(f'fila {fila}: encontré {len(tramos)} figuras, esperaba 4')
    return tramos


def main(hoja, nombres, escala=1.0):
    os.makedirs(SALIDA, exist_ok=True)
    global CORTE
    img = Image.open(hoja).convert('RGB')
    W, H = img.size
    CORTE = corte_filas(img)
    for i, nombre in enumerate(nombres):
        if not nombre or nombre == '-':
            continue
        c, f = i % 4, i // 4
        x0, x1 = columnas(img, f)[c]
        celda = img.crop((max(0, x0 - 8), 0 if f == 0 else CORTE, min(W, x1 + 8), CORTE if f == 0 else H))
        rgba = quita_fondo(celda)
        caja = rgba.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
        fig = rgba.crop(caja)
        if escala != 1.0:
            fig = fig.resize((round(fig.width * escala), round(fig.height * escala)), Image.LANCZOS)
        lienzo = Image.new('RGBA', LIENZO, (0, 0, 0, 0))
        x = (LIENZO[0] - fig.width) // 2
        y = LIENZO[1] - fig.height - 6
        lienzo.alpha_composite(fig, (max(0, x), max(0, y)))
        for caja_p, color in PARCHES.get(nombre, []):
            ImageDraw.Draw(lienzo).ellipse(caja_p, fill=color)
        ruta = os.path.join(SALIDA, nombre + '.webp')
        lienzo.save(ruta, 'WEBP', quality=88, method=6)
        print(f'{nombre:14s} {fig.width}x{fig.height}  {os.path.getsize(ruta) // 1024} KB')


def una(ruta, nombre, alto=472):
    """Una imagen con una sola figura (la ilustración base): se lleva a la altura de las hojas."""
    img = Image.open(ruta).convert('RGB')
    r = quita_fondo(img)
    fig = r.crop(r.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
    fig = fig.resize((round(fig.width * alto / fig.height), alto), Image.LANCZOS)
    lienzo = Image.new('RGBA', LIENZO, (0, 0, 0, 0))
    lienzo.alpha_composite(fig, ((LIENZO[0] - fig.width) // 2, LIENZO[1] - fig.height - 6))
    lienzo.save(os.path.join(SALIDA, nombre + '.webp'), 'WEBP', quality=88, method=6)
    print(f'{nombre:14s} {fig.width}x{fig.height}')


if __name__ == '__main__':
    if sys.argv[1] == '--una':
        una(sys.argv[2], sys.argv[3]); sys.exit()
    main(sys.argv[1], sys.argv[2].split(','), float(sys.argv[3]) if len(sys.argv) > 3 else 1.0)
