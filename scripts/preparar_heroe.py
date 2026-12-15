"""Arma public/juego/heroe.png a partir de las dos láminas del héroe (fondo magenta).

Uso: python3 scripts/preparar_heroe.py LAMINA_3x3 LAMINA_CAMINATA_4x2
  LAMINA_3x3        filas: frente, espalda, costado (mira a la izquierda) · columnas: parado, paso A, paso B
  LAMINA_CAMINATA   8 cuadros de caminata mirando a la DERECHA (se espejan, porque la hoja guarda la izquierda)
Salida: 9 columnas × 3 filas de 48×48. Columna 0 = parado; frente y espalda usan 1-2; el costado, 1-8.
"""
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import preparar_laminas as pl

C, ALTO, COLS = 48, 44, 9


def reducir(rgb, mask, k):
    """Achica por mayoría de color (no promedia): conserva los bordes nítidos. El dorado y el blanco pesan más
    para que el cinturón, las botas y los ojos no se pierdan. Saca antes el borde teñido de magenta."""
    r, g, b = (rgb[..., i].astype(int) for i in range(3))
    halo = (r - g > 40) & (b - g > 40)
    mask = ndi.binary_erosion(mask, iterations=2) | (mask & ~halo)
    mask &= ~halo
    pal = Image.fromarray(rgb[mask].reshape(1, -1, 3)).quantize(colors=20, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    colores = np.array(pal.getpalette()[:60], dtype=np.uint8).reshape(-1, 3)
    idx = np.zeros(mask.shape, dtype=int)
    idx[mask] = np.array(pal)[0]
    h, w = mask.shape
    nw, nh = max(1, round(w * k)), max(1, round(h * k))
    cobertura = np.array(Image.fromarray((mask * 255).astype(np.uint8)).resize((nw, nh), Image.BOX))
    votos = []
    for i, c in enumerate(colores.astype(int)):
        peso = 2.2 if (c[0] > 170 and c[1] > 110 and c[2] < 130) or c.min() > 200 else 1.0
        plano = (((idx == i) & mask) * 255).astype(np.uint8)
        votos.append(np.array(Image.fromarray(plano).resize((nw, nh), Image.BOX), dtype=float) * peso)
    out = colores[np.argmax(np.stack(votos), 0)]
    out = (255 * (out / 255.0) ** 0.78).astype(np.uint8)  # aclara los oscuros: el traje se veía opaco
    return Image.fromarray(np.dstack([out, np.where(cobertura > 120, 255, 0).astype(np.uint8)]), 'RGBA')


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    base, paso = pl.recortes(sys.argv[1], 3, 3), pl.recortes(sys.argv[2], 4, 2)
    hoja = Image.new('RGBA', (C * COLS, C * 3), (0, 0, 0, 0))

    def poner(d, col, fila, espejo=False):
        k = ALTO / base[(fila, 0)][1].shape[0]
        sp = reducir(*d, k)
        sp = sp.crop(sp.getbbox())
        if espejo:
            sp = sp.transpose(Image.FLIP_LEFT_RIGHT)
        if sp.width > C:
            sys.exit(f'un cuadro mide {sp.width} px de ancho y no entra en la celda')
        hoja.alpha_composite(sp, (col * C + (C - sp.width) // 2, fila * C + C - 1 - sp.height))

    for fila in (0, 1):
        for col in range(3):
            poner(base[(fila, col)], col, fila)
    poner(base[(2, 0)], 0, 2)
    # el costado usa la escala de su pose parada; la lámina de caminata tiene otro tamaño, así que se mide aparte
    alto_paso = max(m.shape[0] for _, m in paso.values())
    for i, clave in enumerate(sorted(paso)):
        rgb, m = paso[clave]
        sp = reducir(rgb, m, ALTO / alto_paso)
        sp = sp.crop(sp.getbbox()).transpose(Image.FLIP_LEFT_RIGHT)
        hoja.alpha_composite(sp, ((i + 1) * C + (C - sp.width) // 2, 2 * C + C - 1 - sp.height))
    destino = os.path.join('public', 'juego', 'heroe.png')
    hoja.save(destino, optimize=True)
    print('listo:', destino, hoja.size)


if __name__ == '__main__':
    main()
