"""Arma las hojas de dibujos de UN curso del modo aventura (escenario y guardianes) a partir de las láminas que hace la IA.

Uso (desde la raíz del repo):
    python3 scripts/preparar_laminas.py CURSO CARPETA [--guardianes K] [--alto g-2-3=52 ...] [--salida DIR] [--ver]
Ejemplo (2.º año, con las láminas en ~/laminas-2):
    python3 scripts/preparar_laminas.py 2 ~/laminas-2 --ver

Entrada, en CARPETA (jpg, jpeg o png; no hace falta tenerlas todas):
    esc-N        lámina de escenario, 4 columnas × 2 filas (ver README.md, «Cómo preparar las láminas de un curso»)
    g-N-1 …      un guardián por puerta, en el orden de las puertas, 3 columnas × 2 filas (6 poses)
    jefe-N       el jefe, 3 columnas × 2 filas
Salida (en --salida, por defecto public/juego):
    escenario-N.png   4×2 objetos de 56 px: árbol/obstáculo, arbusto, roca, muro, puerta cerrada, puerta abierta, farol, cartel
    villanos-N.png    6 poses × (K + 1) personajes de 72×64: filas 0…K-1 = guardianes, fila K = jefe (K por defecto 5)
Lo que falte se conserva de la hoja que ya existe (así se suman guardianes de a uno). Si no hay hoja previa, esa fila queda vacía y se avisa.

Las láminas pueden traer líneas divisorias gruesas (de 4 a unos 15 px, se mide cada una) y marco: se las borra antes de recortar, para que no se confundan con parte
del dibujo (sin esto, un dibujo que toca una línea quedaba «unido» a todas y se encogía a 16 px).
Los personajes de un curso se ven a un tamaño parecido; el alto de la pose «parado» es 46 px para los comunes y 56 px para el jefe
(--alto NOMBRE=PX lo cambia: g-2-3=52, jefe-2=60). Los objetos del escenario comparten una sola escala: la puerta mide 44 px de alto.
"""
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import preparar_villanos as pv  # fondo(), reducir() y el tamaño de celda (72×64), iguales a los de 1.º

CW, CH, POSES = pv.CW, pv.CH, pv.POSES
ORDEN = [(0, 0), (0, 1), (0, 2), (1, 0), (1, 1), (1, 2)]  # parado A, parado B, ataque, golpeado, aturdido, vencido
ALTO_COMUN, ALTO_JEFE, ALTO_PUERTA = 46, 56, 44
EXT = ('.jpg', '.jpeg', '.png')


def buscar(carpeta, nombre):
    """Busca la lámina con cualquiera de las extensiones. La de escenario también se acepta como escenario-N o escenarioN."""
    nombres = [nombre]
    if nombre.startswith('esc-'):
        n = nombre[4:]
        nombres += [f'escenario-{n}', f'escenario{n}']
    for nom in nombres:
        for e in EXT:
            ruta = os.path.join(carpeta, nom + e)
            if os.path.exists(ruta):
                return ruta
    return None


def quitar_divisores(rgb, mask, cols, rows, margen=5):
    """Borra de la máscara las líneas divisorias y el marco. Las busca cerca de donde deberían estar (reparto parejo de la lámina)
    y las reconoce porque cruzan la lámina de lado a lado, sea cual sea su color (negras, violetas…): un dibujo nunca ocupa más
    del 60 % del alto o del ancho de la lámina, y menos aún pegado a una línea. Mide el grosor real de cada línea (varía de una
    lámina a otra: de 4 a unos 15 px) y borra un poco más allá, por el borde borroso del JPG."""
    h, w = mask.shape
    ocupado = ~pv.fondo(rgb)
    for n, tam, vertical in ((cols, w, True), (rows, h, False)):
        for i in range(n + 1):
            e = round(tam * i / n)
            lo, hi = max(0, e - 40), min(tam, e + 41)
            frac = ocupado[:, lo:hi].mean(0) if vertical else ocupado[lo:hi, :].mean(1)
            j = int(np.argmax(frac))
            if frac[j] > 0.6:
                i0, i1 = j, j
                while i0 > 0 and frac[i0 - 1] > 0.3:
                    i0 -= 1
                while i1 < len(frac) - 1 and frac[i1 + 1] > 0.3:
                    i1 += 1
                a, b = max(0, lo + i0 - margen), min(tam, lo + i1 + margen + 1)
                if vertical:
                    mask[:, a:b] = False
                else:
                    mask[a:b, :] = False
    return mask


def recortes(path, cols, rows):
    """{(fila, columna): (rgb, máscara)}: el dibujo de cada celda (las chispas y restos sueltos van con su dibujo)."""
    rgb = np.array(Image.open(path).convert('RGB'))
    h, w = rgb.shape[:2]
    fondo = pv.fondo(rgb)
    if fondo.mean() < 0.3:
        print(f'  AVISO {os.path.basename(path)}: solo el {fondo.mean() * 100:.0f} % de la lámina es magenta; ¿tiene el fondo plano #FF00FF?')
    mask = quitar_divisores(rgb, ~fondo, cols, rows)
    mask = ndi.binary_opening(mask, iterations=1)  # saca el ruido del JPG
    mask = ndi.binary_erosion(mask, iterations=1)  # y el halo rosado del borde
    lab, _ = ndi.label(mask)
    por_celda = {}
    for i, sl in enumerate(ndi.find_objects(lab), start=1):
        area = int((lab[sl] == i).sum())
        cy, cx = (sl[0].start + sl[0].stop) / 2, (sl[1].start + sl[1].stop) / 2
        clave = (min(rows - 1, int(cy * rows / h)), min(cols - 1, int(cx * cols / w)))
        por_celda.setdefault(clave, []).append((area, sl, i))
    res = {}
    for clave, partes in por_celda.items():
        grande = max(a for a, _, _ in partes)
        keep = [(sl, i) for a, sl, i in partes if a > grande * 0.0015]
        y0, y1 = min(sl[0].start for sl, _ in keep), max(sl[0].stop for sl, _ in keep)
        x0, x1 = min(sl[1].start for sl, _ in keep), max(sl[1].stop for sl, _ in keep)
        m = np.isin(lab[y0:y1, x0:x1], [i for _, i in keep])
        m = ndi.binary_dilation(m, iterations=1) & ~pv.fondo(rgb[y0:y1, x0:x1])
        res[clave] = (rgb[y0:y1, x0:x1], m)
    return res


def fila_de_poses(ruta, alto):
    """Una fila de la hoja (6 poses) a partir de una lámina de personaje. Una sola escala para todas las poses."""
    d = recortes(ruta, 3, 2)
    faltan = [p for p in ORDEN if p not in d]
    if faltan:
        sys.exit(f'{os.path.basename(ruta)}: no encontré las poses {faltan} (¿hay un dibujo en cada una de las 6 celdas?)')
    k = alto / d[ORDEN[0]][1].shape[0]
    for p in ORDEN:
        h, w = d[p][1].shape
        k = min(k, (CH - 2) / h, (CW - 2) / w)  # ninguna pose se sale de la celda
    fila = Image.new('RGBA', (CW * POSES, CH), (0, 0, 0, 0))
    for col, p in enumerate(ORDEN):
        sp = pv.reducir(*d[p], k)
        bb = sp.getbbox()
        if not bb:
            continue
        sp = sp.crop(bb)
        fila.alpha_composite(sp, (col * CW + (CW - sp.width) // 2, CH - 2 - sp.height))
    return fila, k


def hoja_escenario(ruta):
    d = recortes(ruta, 4, 2)
    faltan = [(r, c) for r in range(2) for c in range(4) if (r, c) not in d]
    if faltan:
        sys.exit(f'{os.path.basename(ruta)}: no encontré los objetos de las celdas {faltan} (fila, columna)')
    k = ALTO_PUERTA / d[(1, 0)][1].shape[0]  # la puerta cerrada fija la escala de todo
    hoja = Image.new('RGBA', (224, 112), (0, 0, 0, 0))
    for (r, c), (rgb, m) in sorted(d.items()):
        sp = pv.reducir(rgb, m, k)
        bb = sp.getbbox()
        if not bb:
            continue
        sp = sp.crop(bb)
        if sp.width > 54 or sp.height > 54:  # no entra en su celda: se achica solo este objeto (no se recorta)
            sp = pv.reducir(rgb, m, k * min(54 / sp.width, 54 / sp.height))
            sp = sp.crop(sp.getbbox())
        hoja.alpha_composite(sp, (c * 56 + (56 - sp.width) // 2, r * 56 + 55 - sp.height))
    return hoja, k


def ampliar(img, fondo, z, ruta):
    f = Image.new('RGBA', img.size, fondo)
    f.alpha_composite(img)
    f.resize((img.width * z, img.height * z), Image.NEAREST).save(ruta)


def pedir(args, opcion, defecto):
    if opcion in args:
        i = args.index(opcion)
        valor = args[i + 1]
        del args[i:i + 2]
        return valor
    return defecto


def main():
    args = sys.argv[1:]
    ver = '--ver' in args
    if ver:
        args.remove('--ver')
    k_guard = int(pedir(args, '--guardianes', 5))
    salida = pedir(args, '--salida', os.path.join('public', 'juego'))
    altos = {}
    while '--alto' in args:
        nombre, _, px = pedir(args, '--alto', '').partition('=')
        altos[nombre] = int(px)
    if len(args) != 2 or not args[0].isdigit():
        sys.exit(__doc__)
    curso, carpeta = args
    os.makedirs(salida, exist_ok=True)

    # ---- escenario
    ruta = buscar(carpeta, f'esc-{curso}')
    if ruta:
        hoja, k = hoja_escenario(ruta)
        destino = os.path.join(salida, f'escenario-{curso}.png')
        hoja.save(destino, optimize=True)
        print(f'{os.path.basename(ruta)} → {destino} (escala {k:.4f})')
        if ver:
            ampliar(hoja, (40, 48, 70, 255), 5, f'/tmp/escenario-{curso}-x5.png')
    else:
        print(f'esc-{curso}: no está en {carpeta}, no se toca escenario-{curso}.png')

    # ---- guardianes: filas 0…K-1 = comunes, fila K = jefe
    destino = os.path.join(salida, f'villanos-{curso}.png')
    previa = Image.open(destino).convert('RGBA') if os.path.exists(destino) else None
    filas = k_guard + 1
    hoja = Image.new('RGBA', (CW * POSES, CH * filas), (0, 0, 0, 0))
    hubo = False
    for fila in range(filas):
        nombre = f'jefe-{curso}' if fila == k_guard else f'g-{curso}-{fila + 1}'
        ruta = buscar(carpeta, nombre)
        if ruta:
            sp, k = fila_de_poses(ruta, altos.get(nombre, ALTO_JEFE if fila == k_guard else ALTO_COMUN))
            hoja.alpha_composite(sp, (0, CH * fila))
            hubo = True
            print(f'{os.path.basename(ruta)} → fila {fila} (escala {k:.4f})')
        elif previa is not None and previa.height >= CH * (fila + 1):
            hoja.alpha_composite(previa.crop((0, CH * fila, CW * POSES, CH * (fila + 1))), (0, CH * fila))
            print(f'{nombre}: no está, se conserva la fila {fila} de la hoja actual')
        else:
            print(f'{nombre}: no está y no hay hoja previa: la fila {fila} queda vacía')
    if hubo:
        hoja.save(destino, optimize=True)
        print('listo:', destino, hoja.size, os.path.getsize(destino), 'bytes')
        if ver:
            ampliar(hoja, (30, 38, 60, 255), 3, f'/tmp/villanos-{curso}-x3.png')
    else:
        print('no había láminas de guardianes nuevas: no se tocó', destino)


if __name__ == '__main__':
    main()
