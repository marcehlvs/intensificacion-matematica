"""Arma public/juego/villanos.png, la hoja de dibujos de los guardianes del modo aventura.

Uso (desde la raíz del repo):  python3 scripts/preparar_villanos.py CARPETA_CON_LAS_LAMINAS [--ver]
Entrada:  las láminas con fondo magenta que hizo la IA (se leen por nombre):
          viscoso1.jpg · hechicero1.jpg · golemv1.jpg · villano1.jpeg · hombreLobo.jpg · mummy.jpg
          No hace falta tenerlas todas: las filas cuya lámina no está en la carpeta se conservan
          de la hoja que ya existe (así se puede sumar un villano sin volver a procesar los otros).
Salida:   public/juego/villanos.png  (6 columnas × 6 filas de celdas de 72 × 64, fondo transparente)
          con --ver también escribe /tmp/villanos-x4.png (la hoja ampliada, para revisarla a ojo)

Filas: 0 viscoso · 1 hechicero · 2 golem · 3 jefe (el Examen 1) · 4 hombre lobo · 5 momia.
Columnas (poses): 0 parado · 1 parado (otro cuadro) · 2 ataque · 3 golpeado · 4 aturdido · 5 vencido.
El tamaño de cada personaje es único para todas sus poses (se mide con la pose «parado»), así no «respira» al cambiar de cuadro.
"""
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

CW, CH = 72, 64           # celda de la hoja final
POSES = 6
# archivo, columnas, filas, poses como (fila, columna) en la lámina, alto objetivo de la pose «parado», nombre
VILLANOS = [
    ('viscoso1.jpg',   3, 2, [(0, 0), (0, 1), (0, 2), (1, 0), (1, 1), (1, 2)], 36),
    ('hechicero1.jpg', 3, 2, [(0, 0), (0, 1), (0, 2), (1, 0), (1, 1), (1, 2)], 42),
    ('golemv1.jpg',    3, 2, [(0, 0), (0, 1), (0, 2), (1, 0), (1, 1), (1, 2)], 50),
    ('villano1.jpeg',  3, 3, [(0, 0), (0, 1), (0, 2), (2, 0), (2, 1), (2, 2)], 56),
    ('hombreLobo.jpg', 3, 2, [(0, 0), (0, 1), (0, 2), (1, 0), (1, 1), (1, 2)], 52),
    ('mummy.jpg',      3, 2, [(0, 0), (0, 1), (0, 2), (1, 0), (1, 1), (1, 2)], 50),
]


def fondo(rgb):
    """True donde hay magenta de fondo (el sprite no usa magentas puros: los violetas tienen poco rojo)."""
    r, g, b = (rgb[..., k].astype(int) for k in range(3))
    return (r > 170) & (b > 150) & (g < 120) & (np.abs(r - b) < 90)


def poses(path, cols, rows):
    """Recorta cada dibujo de la lámina (los restos sueltos, como chispas o piedritas, van con el dibujo de su celda)."""
    rgb = np.array(Image.open(path).convert('RGB'))
    h, w = rgb.shape[:2]
    mask = ~fondo(rgb)
    mask = ndi.binary_opening(mask, iterations=1)             # saca el ruido del JPG
    mask = ndi.binary_erosion(mask, iterations=1)             # y el halo rosado del borde
    lab, n = ndi.label(mask)
    out = {}
    for i, sl in enumerate(ndi.find_objects(lab), start=1):
        area = int((lab[sl] == i).sum())
        cy, cx = (sl[0].start + sl[0].stop) / 2, (sl[1].start + sl[1].stop) / 2
        key = (min(rows - 1, int(cy * rows / h)), min(cols - 1, int(cx * cols / w)))
        out.setdefault(key, []).append((area, sl, i))
    res = {}
    for key, parts in out.items():
        big = max(a for a, _, _ in parts)
        keep = [(sl, i) for a, sl, i in parts if a > big * 0.0015]
        y0 = min(sl[0].start for sl, _ in keep); y1 = max(sl[0].stop for sl, _ in keep)
        x0 = min(sl[1].start for sl, _ in keep); x1 = max(sl[1].stop for sl, _ in keep)
        keepmask = np.isin(lab[y0:y1, x0:x1], [i for _, i in keep])
        keepmask = ndi.binary_dilation(keepmask, iterations=1) & ~fondo(rgb[y0:y1, x0:x1])
        res[key] = (rgb[y0:y1, x0:x1], keepmask)
    return res


def reducir(rgb, mask, k):
    """Achica con promedio ponderado por la máscara (sin mezclar con el fondo), alfa duro y paleta corta."""
    h, w = mask.shape
    nw, nh = max(1, round(w * k)), max(1, round(h * k))
    m = Image.fromarray((mask * 255).astype(np.uint8)).resize((nw, nh), Image.BOX)
    a = np.array(m).astype(float) / 255
    chans = []
    for c in range(3):
        plano = Image.fromarray((rgb[..., c] * mask).astype(np.uint8)).resize((nw, nh), Image.BOX)
        chans.append(np.array(plano).astype(float) / np.maximum(a, 1e-6))
    col = np.clip(np.stack(chans, -1), 0, 255).astype(np.uint8)
    alfa = a > 0.5
    pal = Image.fromarray(col).quantize(colors=28, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
    arr = np.dstack([np.array(pal), (alfa * 255).astype(np.uint8)])
    return Image.fromarray(arr, 'RGBA')


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else '.'
    destino = os.path.join('public', 'juego', 'villanos.png')
    hoja = Image.new('RGBA', (CW * POSES, CH * len(VILLANOS)), (0, 0, 0, 0))
    previa = Image.open(destino).convert('RGBA') if os.path.exists(destino) else None
    for fila, (archivo, cols, rows, orden, alto) in enumerate(VILLANOS):
        ruta = os.path.join(src, archivo)
        if not os.path.exists(ruta):
            # sin lámina nueva: se conserva la fila de la hoja anterior
            if previa is None or previa.height < CH * (fila + 1): sys.exit(f'{archivo}: no está en {src} y la hoja actual no tiene esa fila')
            hoja.paste(previa.crop((0, CH * fila, CW * POSES, CH * (fila + 1))), (0, CH * fila))
            print(f'{archivo}: no está, se conserva la fila {fila} de la hoja actual')
            continue
        d = poses(ruta, cols, rows)
        faltan = [p for p in orden if p not in d]
        if faltan: sys.exit(f'{archivo}: no encontré las poses {faltan}')
        # una sola escala por personaje: la pose «parado» mide `alto`, y ninguna pose se sale de la celda
        k = alto / d[orden[0]][1].shape[0]
        for p in orden:
            h, w = d[p][1].shape
            k = min(k, (CH - 2) / h, (CW - 2) / w)
        for col, p in enumerate(orden):
            sp = reducir(*d[p], k)
            bb = sp.getbbox()
            if not bb: continue
            sp = sp.crop(bb)
            x = col * CW + (CW - sp.width) // 2
            y = fila * CH + CH - 2 - sp.height
            hoja.alpha_composite(sp, (x, y))
        print(f'{archivo}: escala {k:.4f}')
    hoja.save(destino, optimize=True)
    print('listo:', destino, hoja.size, os.path.getsize(destino), 'bytes')
    if '--ver' in sys.argv:
        fondo_v = Image.new('RGBA', hoja.size, (134, 192, 108, 255)); fondo_v.alpha_composite(hoja)
        fondo_v.resize((hoja.width * 4, hoja.height * 4), Image.NEAREST).save('/tmp/villanos-x4.png')


if __name__ == '__main__':
    main()
