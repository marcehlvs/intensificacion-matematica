"""Genera las 9 imágenes (e0 a e8) de las tres versiones del chico de camisa a cuadros (Alan).

Uso (desde la raíz del repo):  python3 scripts/colorear_camisa.py   (agregar --zonas para revisar las máscaras)
Entrada:  docs/avatar-fuentes/camisa-{sin,anteojos,gorra}.jpg  (blanco y negro, 2400 × 1792)
Salida:   public/avatar/camisa-{sin,anteojos,gorra}/e0.jpg … e8.jpg  (840 × 627)

Las tres comparten cuerpo y fondo; cambia la cabeza. Las zonas son polígonos medidos a 1200 × 896.
Antes de colorear (también en e0) se arreglan dos cosas del original: la mancha gris junto al ojo derecho
de la imagen (versión sin accesorios) y la estrella tapada por la camisa, que se reemplaza por la brújula
con anillo de las chicas.
Etapas sin accesorios: 1 pelo · 2 rostro · 3 camisa · 4 insignia · 5 a 8 fondo en cuartos.
Con accesorio: 1 pelo · 2 rostro · 3 gorra o anteojos · 4 camisa · 5 insignia · 6 a 8 fondo en tercios.
"""
import os
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from colorear_sin_accesorios import W, H, OUT, poly_mask, badge

def pts(text): return [tuple(map(int, p.split(','))) for p in text.split()]

# Cuerpo (igual en las tres)
SHIRT = [
    pts('494,452 462,462 445,478 430,515 390,535 330,562 270,589 250,603 232,628 214,672 200,720 190,770 168,896 '
        '545,896 542,800 543,730 538,672 524,640 508,606 492,575 484,545 486,500'),
    pts('674,470 694,480 712,502 724,522 748,538 800,562 850,587 876,610 890,635 903,672 913,722 922,760 942,896 '
        '719,896 714,820 712,760 709,712 712,668 716,646 704,612 694,578 684,545 670,505'),
]
TSHIRT = [pts('488,556 505,578 535,592 575,599 620,599 655,590 686,566 698,590 716,646 712,668 709,712 712,760 714,820 719,896 542,896 542,800 543,730 538,672 524,640 508,606 492,575')]
NECK = pts('492,420 520,450 600,480 665,470 668,505 684,545 694,566 678,578 655,590 620,599 575,599 535,592 505,578 488,556 486,500 494,455')
FACE = pts('505,225 522,198 560,188 612,208 652,192 672,228 698,258 712,296 712,345 706,368 698,400 682,442 655,472 628,487 602,486 '
           '574,477 540,456 512,432 497,420 484,398 478,372 464,362 452,340 444,305 447,283 462,279 478,290 487,300 490,262')
# Pelo de las versiones sin accesorios y con anteojos
HAIR = [
    pts('398,236 424,223 428,205 432,186 447,170 425,155 450,150 476,122 478,96 494,82 504,94 528,68 568,47 590,47 612,41 645,46 '
        '682,56 708,76 742,100 768,95 784,75 787,84 774,122 757,138 790,147 822,151 818,166 798,184 818,196 842,204 826,216 '
        '804,232 838,230 822,244 796,256 812,255 790,266 768,264 784,285 786,302 770,296 752,285 757,300 750,322 736,312 722,324 '
        '712,345 710,300 700,282 690,255 668,226 662,255 640,270 612,276 636,255 646,232 645,205 640,190 628,198 610,211 '
        '578,196 545,190 520,202 508,228 495,258 488,285 486,305 472,288 456,281 446,300 436,318 428,296 428,275 410,260 436,253 405,243'),
    pts('466,362 478,372 484,398 497,420 502,432 488,425 476,408 462,397 448,391 464,382'),
    pts('704,345 714,342 724,365 713,361 710,378 722,372 705,392 716,396 698,408 696,398 705,372'),
]
CAP = [
    pts('576,57 592,51 608,59 652,70 690,92 718,122 736,160 741,196 746,233 726,224 692,207 688,180 686,168 674,140 650,121 '
        '620,113 592,119 570,138 557,163 556,184 556,200 522,209 482,227 458,243 444,250 444,215 447,165 458,128 482,100 515,76 548,63'),
    pts('555,165 688,170 691,206 556,201'),
    pts('446,268 432,285 418,305 407,328 408,348 420,358 440,361 458,360 450,338 446,312 450,292 460,278'),
]
CAP_HAIR = [
    pts('570,138 592,119 620,113 650,121 674,140 686,168 557,165'),
    pts('446,250 482,228 522,210 556,201 600,198 691,206 726,224 746,233 778,220 766,244 796,252 770,266 776,296 754,288 772,322 '
        '742,319 737,347 722,338 714,355 710,300 696,288 668,262 660,278 636,290 628,272 604,290 590,274 560,288 540,274 '
        '520,292 504,318 496,300 486,330 474,308 464,296 450,298 440,300 452,276 424,282 436,262 410,251'),
    HAIR[1], HAIR[2],
]
GLASSES_OUT = [pts('500,289 545,284 602,300 597,330 580,353 555,359 519,356 504,335 490,303'),
               pts('621,301 657,289 730,290 724,312 716,340 697,356 660,360 636,352 626,332'),
               pts('592,296 632,296 632,312 612,309 594,314'), pts('446,274 494,289 494,306 444,282')]
LENSES = [pts('509,297 545,292 592,305 590,326 577,345 555,353 525,350 514,340 507,310'),
          pts('630,306 657,295 712,296 711,335 697,349 660,353 642,347 632,332')]
SMUDGE = pts('694,297 713,290 715,332 708,352 700,347 697,325 693,312')
STAR = pts('676,681 689,704 706,700 706,722 712,731 706,738 706,760 692,758 679,782 667,758 640,764 650,741 632,731 650,720 640,699 664,704')

PANEL = (24, 19, 1175, 855)
BADGE = (655, 729)
HAIR_DARK, HAIR_LIGHT = (38, 20, 8), (176, 122, 66)
SKIN, SHIRT_C, TSHIRT_C, BG = (233, 183, 146), (86, 164, 106), (240, 231, 210), (242, 178, 72)
CAP_C, FRAME_C = (66, 112, 192), (150, 34, 40)

def rgb(c): return np.array(c) / 255

# Los polígonos se pasan apenas del contorno: se saca el papel blanco que queda entre el borde y la tinta.
def trim(mask, lum, steps=12):
    out = ~mask
    light = mask & (lum > .82)
    for _ in range(steps):
        out |= ndi.binary_dilation(out) & light
    return mask & ~out

def build(version, show_zones=False):
    base = Image.open(f'docs/avatar-fuentes/camisa-{version}.jpg').convert('RGB').resize((W, H), Image.LANCZOS)
    img = np.array(base).astype(float) / 255
    # Arreglos del original (valen desde e0): solo se aclaran los grises, la tinta queda.
    if version == 'sin':
        img[poly_mask([SMUDGE]) & (img.mean(2) > .55)] = .99
    star = ndi.binary_dilation(poly_mask([STAR]), iterations=5)
    star[:, 708:] = False  # no tocar la línea de la camisa
    img[star] = .99
    lum = img.mean(2)

    cap = poly_mask(CAP) if version == 'gorra' else np.zeros((H, W), bool)
    hair_poly = poly_mask(CAP_HAIR if version == 'gorra' else HAIR) & ~cap
    if version == 'gorra':
        # La gorra del original es gris: lo blanco que cae adentro del polígono es pelo o papel, no gorra.
        light = cap & (lum > .82)
        cap &= ~light
        hair_poly |= light & ndi.binary_dilation(poly_mask(CAP_HAIR), iterations=6)
    face_poly = poly_mask([FACE, NECK])
    hair = trim(hair_poly | (face_poly & hair_poly), lum) | (hair_poly & face_poly)
    tshirt = poly_mask(TSHIRT); shirt = trim(poly_mask(SHIRT) | tshirt, lum) & poly_mask(SHIRT); tshirt &= ~shirt
    neck = poly_mask([NECK]) & ~shirt & ~tshirt
    face = (poly_mask([FACE]) | neck) & ~hair & ~cap & ~shirt
    figure = ndi.binary_dilation(face | hair | cap | shirt | tshirt, iterations=1)
    if version == 'anteojos':
        lens = poly_mask(LENSES)
        frame = poly_mask(GLASSES_OUT) & ~lens & (lum < .45)
        figure |= frame
    x0, y0, x1, y1 = PANEL
    bgm = np.zeros((H, W), bool); bgm[y0:y1, x0:x1] = True; bgm &= ~figure
    cols = np.arange(W)[None, :].repeat(H, 0)

    if show_zones:
        o = img.copy()
        for m, c in ((face, (1, .4, .4)), (hair, (.4, .4, 1)), (cap, (.2, .8, .2)), (shirt, (1, .8, 0)), (tshirt, (0, .8, .9))):
            o[m] = o[m] * .55 + np.array(c) * .45
        if version == 'anteojos': o[frame] = (1, 0, 1)
        return Image.fromarray((o * 255).astype(np.uint8))

    plain = version == 'sin'
    shirt_at, badge_at = (3, 4) if plain else (4, 5)

    def stage(k):
        o = img.copy()
        def mult(m, col): o[m] = o[m] * rgb(col)
        if k >= 1:
            # Las luces del pelo quedan más claras que el medio tono, para que no se vea plano.
            d, l = rgb(HAIR_DARK), rgb(HAIR_LIGHT)
            o[hair] = d + (l - d) * lum[hair][:, None] ** 1.2
        if k >= 2: mult(face, SKIN)
        if not plain and k >= 3:
            if version == 'gorra':
                o[cap] = np.clip(rgb(CAP_C) * (lum[cap][:, None] * 2.1), 0, 1)
            else:
                mult(lens, (240, 248, 252))
                o[frame] = np.clip(rgb(FRAME_C) * (0.65 + lum[frame][:, None] * 1.4), 0, 1)
        if k >= shirt_at:
            mult(shirt, SHIRT_C); mult(tshirt, TSHIRT_C)
        if k > badge_at:
            f = (k - badge_at) / (8 - badge_at)
            mult(bgm & (cols < x0 + f * (x1 - x0)), BG)
        pil = Image.fromarray((np.clip(o, 0, 1) * 255).astype(np.uint8))
        art, m = badge('color' if k >= badge_at else 'bn')
        at = (BADGE[0] - 42, BADGE[1] - 42)
        if k < badge_at:  # en blanco y negro se funde con lo que hay debajo
            under = np.array(pil.crop((at[0], at[1], at[0] + 84, at[1] + 84))) / 255
            art = Image.fromarray((under * np.array(art)).astype(np.uint8))
        pil.paste(art, at, m)
        return pil.resize(OUT, Image.LANCZOS)

    d = f'public/avatar/camisa-{version}'; os.makedirs(d, exist_ok=True)
    for k in range(9): stage(k).save(f'{d}/e{k}.jpg', quality=86)
    print('listo en', d)

if __name__ == '__main__':
    for v in ('sin', 'anteojos', 'gorra'):
        if '--zonas' in sys.argv: build(v, True).save(f'/tmp/zonas-camisa-{v}.png')
        else: build(v)
