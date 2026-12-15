# Prompts para generar las láminas del modo aventura

Última actualización: 14 de diciembre de 2026 (prompts completos de 5.º y 6.º). Complementa a `JUEGO.md` (sección «Cómo sumar un curso») y reemplaza a los prompts del
documento «Modo aventura: plan de la próxima consulta». Se ajustó con lo que salió bien y mal al hacer **2.º año** (Cueva de cristales).
Los prompts van en inglés porque la IA suele responder mejor; se pegan tal cual, reemplazando lo que está entre `[corchetes]`.

## 1. Qué hay que pedir por curso

| Curso | Escenario | Guardianes comunes | Jefe | Láminas | Comando |
|---|---|---|---|---|---|
| 1.º | hecho (bosque) | 5, hechos | hecho | 0 | — |
| 2.º | hecho (cueva de cristales) | 5, hechos | hecho | 0 | — |
| 3.º | hecho (pantano) | 6, hechos | hecho | 0 | — |
| 5.º (A y B comparten) | hecho (volcán) | 6, hechos | hecho | 0 | — |
| 6.º (reservado) | 1 (torre helada) | 9 | 1 | 11 | `--guardianes 9` |

Los guardianes comunes son tantos como puertas de práctica del cuatrimestre más largo (así no se repite ninguno). El héroe y los objetos
(casco, escudo, hacha, capa, espada de fuego) se comparten entre cursos: 0 láminas. Hoja de héroe por avatar (Leo, Sofía, Ada, Alan):
opcional, 4 láminas, aparte de los cursos.

## 2. Reglas que valen para todas las láminas

- Imagen 16:9 (2576 × 1449) con **fondo magenta plano** `#FF00FF`.
- Cuadrícula con **líneas finas oscuras, todas del mismo color**: 3 columnas × 2 filas para cada personaje y 4 × 2 para el escenario.
  (Las líneas pueden medir de 4 a unos 15 px y salir violetas en vez de oscuras (la araña de 2.º, el diablillo de 5.º); el script ya las detecta sea cual sea su color, pero
  conviene pedirlas siempre iguales.)
- Cada dibujo queda **dentro de su celda, sin tocar las líneas**, y **sin magenta ni rosa** (el script usa ese color para recortar).
- Pixel art con borde oscuro de 1 píxel, unos 24 colores, bordes duros, sin suavizado, sin sombra en el piso, sin texto.
- **El suelo no se dibuja**: lo pinta el juego por código, con la paleta de cada curso (`SUELO_…` en `src/juego/cursos.js`).
- Si la IA devuelve el fondo con degradé, el personaje distinto entre celdas o poses repetidas, pedir solo eso de nuevo:
  *«same character, same size in all six cells, flat #FF00FF background»*.

## 3. Lo que aprendimos en 2.º (y por qué cambian los prompts)

1. **Tiene que leerse a 56 píxeles de alto.** En el juego el personaje mide unos 46 px (el jefe, 56). Funciona lo que tiene **silueta
   clara y pocos detalles chicos**. Un primer jefe de prueba, realista y lleno de remaches, se veía ruidoso; con el rey minotauro,
   el esqueleto y el trol se lee bien. Pedir proporciones *chibi* (cabeza grande, formas gruesas) ayuda siempre; en animales
   (araña, escorpión, murciélago) alcanza con «formas simples y gruesas».
2. **Contraste con el piso.** El piso de cada curso es oscuro o claro según el tema: un personaje del mismo tono que el piso desaparece.
   La araña de 2.º es casi del color del piso de la cueva y se rescata solo por los ojos azules. Por eso cada prompt trae el color del
   piso del curso y se pide un tono **distinto** (ver el contraste de cada personaje, abajo).
3. **Las poses «aturdido» necesitan estrellas grandes.** Al achicar, las chispas finas se pierden: pedir tres estrellas amarillas grandes.
4. **Un solo personaje por lámina, siempre en la misma escala.** El script achica las 6 poses con un único factor, así que la más grande
   manda: si una pose «golpeado» abre mucho los brazos, todo el personaje queda más chico. Pedir poses de tamaño parecido.
5. **Un jefe se distingue por su tamaño y su arma, no solo por la corona.** En 3.º el primer guardián (la rana) salió con corona y
   parece un jefe; en los comunes hay que pedir explícitamente `no crown`. La corona se reserva para el jefe.
6. **Nombres y género.** Los nombres se dicen con artículo («el Murciélago», «la Araña»): al cargar un guardián femenino se marca
   `f: true` en `cursos.js`.

## 4. Bloques fijos

### 4.1 Guardianes y jefes (una lámina por personaje)

```
Pixel art sprite sheet of a single video-game enemy: [PERSONAJE], on a flat
solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of
equal cells with thin dark divider lines (the same dark color and thickness on
all lines). The same character, same design, same colors and same size in
every cell, seen from the front in a 3/4 top-down classic 16-bit fantasy RPG
style (like Zelda or Pokemon enemies), feet on the same baseline in each
cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very
few small details, a large readable silhouette that still reads clearly when
shrunk to 56 pixels tall (for animals: simple chunky shapes and big eyes).
Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing
change). Cell 3: attack pose (lunging forward, aggressive, with a small
effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle
pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large,
clearly visible yellow stars above the head. Cell 6: defeated pose (lying on
the ground, lower and wider). Clean 1-pixel dark outlines, limited palette of
about 24 colors, crisp hard pixel edges, no anti-aliasing, no blur, no floor
shadow, no text. The character's colors must contrast with the ground of this
level, which is [COLOR DEL PISO]. The character must not contain any magenta or
pink. Keep the whole character inside its cell with a generous margin, never
touching the divider lines. [TAMAÑO]
```

- Para los comunes, en `[TAMAÑO]` poné: `Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.` (la rana de 3.º salió con corona la primera vez)
- Para el jefe: `Boss enemy: noticeably larger, more imposing and detailed than a regular enemy, with a distinctive feature (a crown, horns, wings or a big weapon).`
- Para que mantengan el estilo, **adjuntá la hoja de un guardián que ya salió bien** (por ejemplo, la del Murciélago de 2.º).

### 4.2 Escenario (una lámina por curso)

```
Pixel art asset sheet for a top-down 2D RPG (classic Zelda style). Theme:
[TEMA]. Flat solid magenta (#FF00FF) background. 16:9 image divided into a
4x2 grid of equal cells with thin dark divider lines (the same dark color and
thickness on all lines), exactly one object per cell, each centered with
margin, same pixel scale and same soft lighting from the top left. Row 1: (1) a
tall solid obstacle for the map border: [OBSTACULO]; (2) a smaller rounded
obstacle: [ARBUSTO]; (3) a boulder: [ROCA]; (4) a low horizontal wall segment,
wide, made of [MURO], seamless left to right so it can be repeated. Row 2: (5)
a closed arched gate with a visible lock, [PUERTA]; (6) the same arched gate
open with a dark interior, exactly the same size and shape as the closed one;
(7) a lamp post with a warm glowing light, [FAROL]; (8) a signpost, [CARTEL].
Clean 1-pixel dark outlines, about 24 colors per object, crisp hard pixel
edges, no anti-aliasing, no ground, no floor shadows, no text, no magenta or
pink inside the objects. The wall must be clearly lighter or darker than the
ground, which is [COLOR DEL PISO].
```

Adjuntá la lámina de escenario de 2.º (`objects_cave.jpg`, o la de 1.º) para que mantenga el mismo tamaño relativo. El muro es lo que
más se confunde con el piso (en la cueva quedó de un azul parecido): pedir contraste.

## 5. Prompts por curso

El **color del piso** es el que va a pintar el juego. Para 3.º y 5.º está propuesto acá; se confirma al agregar el curso en `cursos.js`.

### 3.º año: Pantano encantado (HECHO el 14/12/2026; se deja como referencia)

Piso: verde oliva oscuro, senda de barro marrón. La rana salió primero con corona y se regeneró sin ella (14/12/2026); para reemplazar un solo personaje alcanza con mandar su lámina: `scripts/preparar_laminas.py 3 CARPETA --guardianes 6` conserva las otras filas.

**Escenario** (bloque 4.2):

```
[TEMA] = enchanted swamp, murky green and teal palette with warm accents
[OBSTACULO] = a gnarled swamp tree with hanging moss
[ARBUSTO] = a thick cluster of reeds with purple flowers
[ROCA] = a mossy boulder
[MURO] = old mossy stone bricks with vines, light gray stone so it stands out from the ground
[PUERTA] = a stone arch with a wooden door wrapped in vines and a padlock
[FAROL] = a crooked post with a lantern glowing green-yellow
[CARTEL] = a weathered crooked wooden sign
[COLOR DEL PISO] = dark teal green with a muddy brown path
```

**Guardianes** (bloque 4.1, `[COLOR DEL PISO]` = dark teal green and muddy brown; el contraste va en cada uno):

1. `g-3-1`: a poison dart frog, bright orange and blue colors, round and big-eyed
2. `g-3-2`: a crocodile standing on two legs, olive green with a pale yellow belly, sharp white teeth, bright yellow eyes *(el verde puro se pierde: aclarar el vientre y los ojos)*
3. `g-3-3`: a swamp witch with a pointed purple hat and a bubbling staff
4. `g-3-4`: a giant mushroom monster, red cap with white spots, stubby arms
5. `g-3-5`: a carnivorous plant, big venus flytrap head in red and yellow-green on a thick stem *(sin rosa)*
6. `g-3-6`: a mud man, a lumbering figure made of reddish-brown swamp mud and reeds, with glowing eyes
7. `jefe-3`: a three-headed hydra, teal blue with a pale belly, each head with glowing yellow eyes

### 5.º año: Volcán (HECHO el 14/12/2026; se deja como referencia)

El piso final que usa el juego es una ceniza gris violácea más clara que el basalto y las rejas: los objetos de este escenario son casi negros y sobre un piso carbón se perdían.

**Escenario**:

```
[TEMA] = volcano and lava fortress, dark charcoal and glowing orange palette
[OBSTACULO] = a charred dead tree with glowing embers
[ARBUSTO] = a small thorny bush of black twigs with ember tips
[ROCA] = an obsidian boulder with glowing cracks
[MURO] = black basalt bricks with thin glowing red lines, a bit lighter than the ground
[PUERTA] = an obsidian arch with an iron gate and a padlock
[FAROL] = a brazier on a tall pole with flames
[CARTEL] = a scorched wooden sign
[COLOR DEL PISO] = dark charcoal gray with a dark ash-brown path
```

**Guardianes** (`[COLOR DEL PISO]` = dark charcoal gray and ash brown):

1. `g-5-1`: an imp, small crimson-red devil (not pink) with little horns and a pointed tail
2. `g-5-2`: a fire elemental, a living flame with a face, bright yellow and orange
3. `g-5-3`: a lava salamander, bright orange with black patches and glowing yellow spots
4. `g-5-4`: a cyclops with a big club, one large eye, light tan skin
5. `g-5-5`: a stone gargoyle with wings, light bluish-gray stone with red eyes and a grumpy face *(el gris oscuro se pierde en el carbón)*
6. `g-5-6`: a fire bird, a phoenix-like bird with burning feathers in orange, yellow and red (no pink)
7. `jefe-5`: a red dragon, winged, huge, with glowing eyes and smoke from its nostrils

### 6.º año: Torre helada (reservado hasta definir el contenido)

**Escenario**: `[TEMA]` = frozen tower and ice castle, pale blue and white palette; `[OBSTACULO]` = a tall snow-covered pine tree;
`[ARBUSTO]` = a small frosted bush; `[ROCA]` = an icy boulder with snow on top; `[MURO]` = pale blue ice bricks with frost, darker than
the ground; `[PUERTA]` = an ice-blue stone arch with a frozen iron door and a padlock; `[FAROL]` = a lamp post with a warm lantern,
icicles hanging; `[CARTEL]` = a wooden sign half covered in snow; `[COLOR DEL PISO]` = pale blue-white snow with a light gray path.

**Guardianes** (`[COLOR DEL PISO]` = pale blue-white snow; acá el riesgo es al revés: los blancos desaparecen, pedir **tonos medios u
oscuros**): 1. a yeti with dark blue-gray fur · 2. an ice wolf, steel blue · 3. a frozen ghost, deep blue with a bright outline ·
4. a frost elemental, saturated cyan with dark blue crystals · 5. a polar bear warrior with dark armor · 6. a giant snowy owl with
dark brown wing tips · 7. an ice mage with a dark navy robe and a staff · 8. an ice knight in dark steel armor with frost ·
9. a frost serpent, dark teal · Jefe: a lich king with an ice crown and a long dark cold cape.

**Prompts de 5.º y 6.º ya completos** (con todos los corchetes reemplazados, uno por lámina, listos para copiar): `PROMPTS_LAMINAS_5_Y_6.md`.

## 6. Antes de mandar las láminas: lista de revisión

- [ ] Las 6 celdas tienen **el mismo personaje**, del mismo tamaño y con los pies a la misma altura.
- [ ] Fondo magenta **plano** (sin degradé) y líneas divisorias finas, del mismo color y grosor.
- [ ] Nada toca las líneas y no hay rosa ni magenta en el dibujo.
- [ ] La pose «aturdido» tiene **estrellas grandes**; la «golpeado» no es mucho más grande que las demás.
- [ ] **Prueba de achicado:** mirá la lámina con los ojos entrecerrados o a tamaño de miniatura: ¿se distingue qué es y en qué pose está?
- [ ] **Contraste:** ¿se distingue del color del piso del curso? ¿Y de los demás guardianes del mismo curso?
- [ ] Archivos con el nombre exacto: `esc-N`, `g-N-1` … (en el orden de las puertas) y `jefe-N`, en `.jpg`, `.jpeg` o `.png`.
- [ ] Se mandan **juntas, un curso por vez**.

Después: `python3 scripts/preparar_laminas.py N CARPETA --guardianes K --ver` (K = guardianes comunes del curso).
