"""Genera las 9 imágenes (e0 a e8) de las versiones «sin accesorios» de las dos chicas.

Uso (desde la raíz del repo):  python3 scripts/colorear_sin_accesorios.py
Entrada:  docs/avatar-fuentes/sinAccesorios{Ondulado,Rulos}.jpg  (blanco y negro, 2400 × 1792)
Salida:   public/avatar/{ondulado,rulos}-sin/e0.jpg … e8.jpg      (840 × 627)

Cómo funciona: se trabaja a 1200 × 896. Las zonas se encuentran con «semillas» (puntos dentro de cada zona):
rostro, cuello y remera se rellenan hasta las líneas del dibujo; el pelo es un polígono aproximado con la
tinta de adentro; el fondo es el marco menos la figura. Rostro y remera se pintan con «multiplicar» (las
líneas siguen negras); el pelo, con un mapa de grises a marrones. La insignia (brújula con anillo) se copia de
public/avatar/ondulado-gorra, porque las ilustraciones nuevas no la traen.
Etapas: 1 pelo · 2 rostro · 3 remera · 4 insignia · 5 a 8 fondo (un cuarto, mitad, tres cuartos, completo).
Las coordenadas están en el espacio de 1200 × 896; si se cambia la ilustración, hay que volver a medirlas.
"""
import os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

W, H = 1200, 896
OUT = (840, 627)
S = 1.3333  # de la grilla de medición (900 de ancho) al espacio de 1200

def sc(pts): return [(x * S, y * S) for x, y in pts]

CHARS = {
    'ondulado': dict(
        src='docs/avatar-fuentes/sinAccesoriosOndulado.jpg',
        face=[(400, 350), (520, 350), (460, 300), (453, 233)], neck=[(440, 520)],
        shirt=[(440, 747), (200, 760), (740, 760)],
        hair=[sc([(245, 75), (300, 32), (380, 25), (445, 55), (472, 110), (500, 200), (520, 300), (548, 405), (530, 440),
                  (200, 440), (165, 410), (160, 385), (185, 260), (215, 150)]),
              sc([(195, 430), (280, 430), (280, 500), (195, 500)]), sc([(415, 430), (500, 430), (500, 500), (415, 500)])],
        panel=(40, 47, 1157, 827), badge=(528, 705),
        hair_dark=(40, 22, 14), hair_light=(150, 88, 55), skin=(238, 192, 154), shirt_c=(74, 154, 224), bg=(146, 130, 228)),
    'rulos': dict(
        src='docs/avatar-fuentes/sinAccesoriosRulos.jpg',
        face=[(533, 351), (620, 351), (573, 237)], neck=[(573, 490), (573, 520), (573, 540), (560, 530), (590, 530)],
        shirt=[(600, 704), (360, 664), (853, 664)],
        hair=[sc([(300, 60), (345, 32), (430, 28), (520, 40), (580, 90), (605, 170), (595, 235), (560, 300), (540, 335),
                  (480, 350), (330, 345), (270, 320), (210, 275), (200, 250), (235, 195), (270, 120)])],
        panel=(64, 73, 1131, 764), badge=(667, 710),
        hair_dark=(30, 16, 10), hair_light=(112, 66, 42), skin=(216, 164, 120), shirt_c=(236, 100, 78), bg=(60, 190, 176)),
}

def region(gray, seeds, T=125, seal=2):
    ink = ndi.binary_dilation(gray < T, iterations=seal)
    lab, _ = ndi.label(~ink)
    ids = [lab[y, x] for x, y in seeds if lab[y, x] > 0]
    m = ndi.binary_dilation(np.isin(lab, ids), iterations=seal + 1)
    return ndi.binary_fill_holes(m)

def poly_mask(polys):
    im = Image.new('L', (W, H), 0)
    for p in polys: ImageDraw.Draw(im).polygon(p, fill=255)
    return np.array(im) > 0

def badge(kind):
    ref = Image.open(f"public/avatar/ondulado-gorra/e{0 if kind == 'bn' else 5}.jpg").convert('RGB')
    cx, cy, r = 411.5, 496, 30.5
    crop = ref.crop((int(cx - r), int(cy - r), int(cx + r) + 1, int(cy + r) + 1)).resize((84, 84), Image.LANCZOS)
    m = Image.new('L', (84, 84), 0); ImageDraw.Draw(m).ellipse((1, 1, 82, 82), fill=255)
    return crop, m

def build(name, c):
    base = Image.open(c['src']).convert('RGB').resize((W, H), Image.LANCZOS)
    img = np.array(base).astype(float) / 255
    gray = np.array(base.convert('L'))
    lum = gray / 255
    face = region(gray, c['face']); neck = region(gray, c['neck']); shirt = region(gray, c['shirt'])
    poly = poly_mask(c['hair'])
    hair = ndi.binary_fill_holes(ndi.binary_closing((gray < 170) & poly, iterations=5)) & poly & ~face & ~neck
    figure = ndi.binary_dilation(face | neck | shirt | hair, iterations=3)
    x0, y0, x1, y1 = c['panel']
    bgm = np.zeros((H, W), bool); bgm[y0:y1, x0:x1] = True; bgm &= ~figure
    cols = np.arange(W)[None, :].repeat(H, 0)

    def stage(k):
        o = img.copy()
        def mult(m, col): o[m] = o[m] * (np.array(col) / 255)
        if k >= 1:
            d, l = np.array(c['hair_dark']) / 255, np.array(c['hair_light']) / 255
            o[hair] = d + (l - d) * lum[hair][:, None]
        if k >= 2: mult(face | neck, c['skin'])
        if k >= 3: mult(shirt & ~hair, c['shirt_c'])
        if k >= 5:
            f = {5: .25, 6: .5, 7: .75, 8: 1}[k]
            mult(bgm & (cols < x0 + f * (x1 - x0)), c['bg'])
        pil = Image.fromarray((np.clip(o, 0, 1) * 255).astype(np.uint8))
        bw, m = badge('color' if k >= 4 else 'bn')
        bx, by = int(c['badge'][0] - 42), int(c['badge'][1] - 42)
        if k >= 4: pil.paste(bw, (bx, by), m)
        else:
            reg = pil.crop((bx, by, bx + 84, by + 84)); mixed = Image.fromarray((np.array(reg) / 255 * np.array(bw) ).astype(np.uint8))
            pil.paste(mixed, (bx, by), m)
        return pil.resize(OUT, Image.LANCZOS)

    d = f'public/avatar/{name}-sin'; os.makedirs(d, exist_ok=True)
    for k in range(9): stage(k).save(f'{d}/e{k}.jpg', quality=86)
    print(name, 'listo en', d)

if __name__ == '__main__':
    for n, c in CHARS.items(): build(n, c)
