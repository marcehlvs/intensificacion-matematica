# Prompts listos para 5.º (Volcán) y 6.º (Torre helada)

Generado el 14 de diciembre de 2026 a partir de `PROMPTS_LAMINAS.md` (que tiene las reglas y la explicación). Acá ya están **todos los corchetes reemplazados**: cada bloque se copia entero y se pega en la IA de imágenes. Cada uno es una lámina.

**Cómo usarlos**

1. Copiá un bloque, pegalo en la IA de imágenes y **adjuntá la imagen de referencia** que se indica (así mantiene el estilo y el tamaño).
2. Revisá la lámina con la lista del final y guardala con el **nombre exacto** que figura en el título del bloque (`.jpg`, `.jpeg` o `.png`).
3. Si sale mal algo puntual, pedí solo eso: *«same character, same size in all six cells, flat #FF00FF background»*. Si aparece una corona, sombrero o accesorio que no pediste en un guardián común, agregá `no crown, no hat, no accessories`.
4. Mandame **un curso por vez, con todas sus láminas juntas**.


---

## 5.º año — Volcán

> **Ya hecho (14/12/2026).** Se deja como referencia: son los prompts con los que salieron las láminas de 5.º.

**8 láminas**: el escenario, 6 guardianes comunes y el jefe. Piso del curso (lo pinta el juego): *dark charcoal gray with a dark ash-brown path*. Una vez listas: `python3 scripts/preparar_laminas.py 5 CARPETA --guardianes 6 --ver`.

### esc-5 — Escenario

**Adjuntá:** `escenario3.jpg` (el escenario del pantano), para que mantenga el mismo tamaño relativo y la misma disposición.

```
Pixel art asset sheet for a top-down 2D RPG (classic Zelda style). Theme: volcano and lava fortress, dark charcoal and glowing orange palette. Flat solid magenta (#FF00FF) background. 16:9 image divided into a 4x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines), exactly one object per cell, each centered with margin, same pixel scale and same soft lighting from the top left. Row 1: (1) a tall solid obstacle for the map border: a charred dead tree with glowing embers; (2) a smaller rounded obstacle: a small thorny bush of black twigs with ember tips; (3) a boulder: an obsidian boulder with glowing cracks; (4) a low horizontal wall segment, wide, made of black basalt bricks with thin glowing red lines, a bit lighter than the ground, seamless left to right so it can be repeated. Row 2: (5) a closed arched gate with a visible lock, an obsidian arch with an iron gate and a padlock; (6) the same arched gate open with a dark interior, exactly the same size and shape as the closed one; (7) a lamp post with a warm glowing light, a brazier on a tall pole with flames; (8) a signpost, a scorched wooden sign. Clean 1-pixel dark outlines, about 24 colors per object, crisp hard pixel edges, no anti-aliasing, no ground, no floor shadows, no text, no magenta or pink inside the objects. The wall must be clearly lighter or darker than the ground, which is dark charcoal gray with a dark ash-brown path.
```

### g-5-1 — Diablillo

**Adjuntá:** `g-3-4.jpg` (el hongo) o `g-2-1.jpg` (el murciélago), como referencia de estilo y tamaño.

**Ojo:** Cuidado: el rojo no debe virar a rosa.

```
Pixel art sprite sheet of a single video-game enemy: an imp, small crimson-red devil (not pink) with little horns and a pointed tail, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen from the front in a 3/4 top-down classic 16-bit fantasy RPG style (like Zelda or Pokemon enemies), feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to 56 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean 1-pixel dark outlines, limited palette of about 24 colors, crisp hard pixel edges, no anti-aliasing, no blur, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark charcoal gray with a dark ash-brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-5-2 — Elemental de fuego

**Adjuntá:** `g-3-4.jpg` (el hongo) o `g-2-1.jpg` (el murciélago), como referencia de estilo y tamaño.

**Ojo:** Que tenga cara y contorno oscuro, o se pierde.

```
Pixel art sprite sheet of a single video-game enemy: a fire elemental, a living flame with a face, bright yellow and orange, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen from the front in a 3/4 top-down classic 16-bit fantasy RPG style (like Zelda or Pokemon enemies), feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to 56 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean 1-pixel dark outlines, limited palette of about 24 colors, crisp hard pixel edges, no anti-aliasing, no blur, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark charcoal gray with a dark ash-brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-5-3 — Salamandra de lava

**Adjuntá:** `g-3-4.jpg` (el hongo) o `g-2-1.jpg` (el murciélago), como referencia de estilo y tamaño.
```
Pixel art sprite sheet of a single video-game enemy: a lava salamander, bright orange with black patches and glowing yellow spots, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen from the front in a 3/4 top-down classic 16-bit fantasy RPG style (like Zelda or Pokemon enemies), feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to 56 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean 1-pixel dark outlines, limited palette of about 24 colors, crisp hard pixel edges, no anti-aliasing, no blur, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark charcoal gray with a dark ash-brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-5-4 — Cíclope

**Adjuntá:** `g-3-4.jpg` (el hongo) o `g-2-1.jpg` (el murciélago), como referencia de estilo y tamaño.

**Ojo:** Piel clara: el gris oscuro se pierde en el carbón.

```
Pixel art sprite sheet of a single video-game enemy: a cyclops with a big club, one large eye, light tan skin, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen from the front in a 3/4 top-down classic 16-bit fantasy RPG style (like Zelda or Pokemon enemies), feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to 56 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean 1-pixel dark outlines, limited palette of about 24 colors, crisp hard pixel edges, no anti-aliasing, no blur, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark charcoal gray with a dark ash-brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-5-5 — Gárgola

**Adjuntá:** `g-3-4.jpg` (el hongo) o `g-2-1.jpg` (el murciélago), como referencia de estilo y tamaño.

**Ojo:** Gris claro azulado, no gris oscuro: el piso es carbón.

```
Pixel art sprite sheet of a single video-game enemy: a stone gargoyle with wings, light bluish-gray stone with red eyes and a grumpy face, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen from the front in a 3/4 top-down classic 16-bit fantasy RPG style (like Zelda or Pokemon enemies), feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to 56 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean 1-pixel dark outlines, limited palette of about 24 colors, crisp hard pixel edges, no anti-aliasing, no blur, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark charcoal gray with a dark ash-brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-5-6 — Ave de fuego

**Adjuntá:** `g-3-4.jpg` (el hongo) o `g-2-1.jpg` (el murciélago), como referencia de estilo y tamaño.

**Ojo:** Sin rosa ni magenta en las plumas.

```
Pixel art sprite sheet of a single video-game enemy: a fire bird, a phoenix-like bird with burning feathers in orange, yellow and red (no pink), on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen from the front in a 3/4 top-down classic 16-bit fantasy RPG style (like Zelda or Pokemon enemies), feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to 56 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean 1-pixel dark outlines, limited palette of about 24 colors, crisp hard pixel edges, no anti-aliasing, no blur, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark charcoal gray with a dark ash-brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### jefe-5 — Dragón rojo

**Adjuntá:** `jefe-3 (la hidra) o jefe-2 (el rey minotauro)`, para que el jefe sea claramente más grande que los comunes.

```
Pixel art sprite sheet of a single video-game enemy: a red dragon, winged, huge, with glowing eyes and smoke from its nostrils, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen from the front in a 3/4 top-down classic 16-bit fantasy RPG style (like Zelda or Pokemon enemies), feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to 56 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean 1-pixel dark outlines, limited palette of about 24 colors, crisp hard pixel edges, no anti-aliasing, no blur, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark charcoal gray with a dark ash-brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Boss enemy: noticeably larger, more imposing and detailed than a regular enemy, with a distinctive feature (a crown, horns, wings or a big weapon).
```

**Nombres previstos en el juego** (se cargan al integrar el curso; decime si querés otros): Diablillo, Elemental de fuego, Salamandra de lava, Cíclope, Gárgola, Ave de fuego, Dragón rojo (jefe).


---

## 6.º año — Torre helada

**11 láminas**: el escenario, 9 guardianes comunes y el jefe. Piso del curso (lo pinta el juego): *pale blue-white snow with a light gray path*. Una vez listas: `python3 scripts/preparar_laminas.py 6 CARPETA --guardianes 9 --ver`.

### esc-6 — Escenario

**Adjuntá:** `escenario3.jpg` (el escenario del pantano), para que mantenga el mismo tamaño relativo y la misma disposición.

```
Pixel art asset sheet for a top-down 2D RPG (classic Zelda style). Theme: frozen tower and ice castle, pale blue and white palette. Flat solid magenta (#FF00FF) background. 16:9 image divided into a 4x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines), exactly one object per cell, each centered with margin, same pixel scale and same soft lighting from the top left. Row 1: (1) a tall solid obstacle for the map border: a tall snow-covered pine tree; (2) a smaller rounded obstacle: a small frosted bush; (3) a boulder: an icy boulder with snow on top; (4) a low horizontal wall segment, wide, made of pale blue ice bricks with frost, noticeably darker than the snow ground, seamless left to right so it can be repeated. Row 2: (5) a closed arched gate with a visible lock, an ice-blue stone arch with a frozen iron door and a padlock; (6) the same arched gate open with a dark interior, exactly the same size and shape as the closed one; (7) a lamp post with a warm glowing light, a lamp post with a warm lantern, icicles hanging; (8) a signpost, a wooden sign half covered in snow. Clean 1-pixel dark outlines, about 24 colors per object, crisp hard pixel edges, no anti-aliasing, no ground, no floor shadows, no text, no magenta or pink inside the objects. The wall must be clearly lighter or darker than the ground, which is pale blue-white snow with a light gray path.
```

### g-6-1 — Yeti

**Adjuntá:** `g-3-4.jpg` (el hongo) o `g-2-1.jpg` (el murciélago), como referencia de estilo y tamaño.

**Ojo:** El pelaje oscuro: un yeti blanco desaparece en la nieve.

```
Pixel art sprite sheet of a single video-game enemy: a yeti with dark blue-gray fur, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen from the front in a 3/4 top-down classic 16-bit fantasy RPG style (like Zelda or Pokemon enemies), feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to 56 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean 1-pixel dark outlines, limited palette of about 24 colors, crisp hard pixel edges, no anti-aliasing, no blur, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is pale blue-white snow with a light gray path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-6-2 — Lobo de hielo

**Adjuntá:** `g-3-4.jpg` (el hongo) o `g-2-1.jpg` (el murciélago), como referencia de estilo y tamaño.
```
Pixel art sprite sheet of a single video-game enemy: an ice wolf, steel blue, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen from the front in a 3/4 top-down classic 16-bit fantasy RPG style (like Zelda or Pokemon enemies), feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to 56 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean 1-pixel dark outlines, limited palette of about 24 colors, crisp hard pixel edges, no anti-aliasing, no blur, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is pale blue-white snow with a light gray path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-6-3 — Fantasma helado

**Adjuntá:** `g-3-4.jpg` (el hongo) o `g-2-1.jpg` (el murciélago), como referencia de estilo y tamaño.

**Ojo:** Azul profundo con contorno claro.

```
Pixel art sprite sheet of a single video-game enemy: a frozen ghost, deep blue with a bright outline, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen from the front in a 3/4 top-down classic 16-bit fantasy RPG style (like Zelda or Pokemon enemies), feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to 56 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean 1-pixel dark outlines, limited palette of about 24 colors, crisp hard pixel edges, no anti-aliasing, no blur, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is pale blue-white snow with a light gray path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-6-4 — Elemental de escarcha

**Adjuntá:** `g-3-4.jpg` (el hongo) o `g-2-1.jpg` (el murciélago), como referencia de estilo y tamaño.
```
Pixel art sprite sheet of a single video-game enemy: a frost elemental, saturated cyan with dark blue crystals, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen from the front in a 3/4 top-down classic 16-bit fantasy RPG style (like Zelda or Pokemon enemies), feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to 56 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean 1-pixel dark outlines, limited palette of about 24 colors, crisp hard pixel edges, no anti-aliasing, no blur, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is pale blue-white snow with a light gray path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-6-5 — Guerrero oso polar

**Adjuntá:** `g-3-4.jpg` (el hongo) o `g-2-1.jpg` (el murciélago), como referencia de estilo y tamaño.

**Ojo:** Armadura oscura: el oso blanco solo se pierde.

```
Pixel art sprite sheet of a single video-game enemy: a polar bear warrior with dark armor, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen from the front in a 3/4 top-down classic 16-bit fantasy RPG style (like Zelda or Pokemon enemies), feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to 56 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean 1-pixel dark outlines, limited palette of about 24 colors, crisp hard pixel edges, no anti-aliasing, no blur, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is pale blue-white snow with a light gray path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-6-6 — Búho nival

**Adjuntá:** `g-3-4.jpg` (el hongo) o `g-2-1.jpg` (el murciélago), como referencia de estilo y tamaño.

**Ojo:** Puntas y manchas oscuras para que no sea todo blanco.

```
Pixel art sprite sheet of a single video-game enemy: a giant snowy owl with dark brown wing tips and dark markings, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen from the front in a 3/4 top-down classic 16-bit fantasy RPG style (like Zelda or Pokemon enemies), feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to 56 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean 1-pixel dark outlines, limited palette of about 24 colors, crisp hard pixel edges, no anti-aliasing, no blur, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is pale blue-white snow with a light gray path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-6-7 — Mago de hielo

**Adjuntá:** `g-3-4.jpg` (el hongo) o `g-2-1.jpg` (el murciélago), como referencia de estilo y tamaño.
```
Pixel art sprite sheet of a single video-game enemy: an ice mage with a dark navy robe and a staff, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen from the front in a 3/4 top-down classic 16-bit fantasy RPG style (like Zelda or Pokemon enemies), feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to 56 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean 1-pixel dark outlines, limited palette of about 24 colors, crisp hard pixel edges, no anti-aliasing, no blur, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is pale blue-white snow with a light gray path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-6-8 — Caballero de hielo

**Adjuntá:** `g-3-4.jpg` (el hongo) o `g-2-1.jpg` (el murciélago), como referencia de estilo y tamaño.
```
Pixel art sprite sheet of a single video-game enemy: an ice knight in dark steel armor with frost, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen from the front in a 3/4 top-down classic 16-bit fantasy RPG style (like Zelda or Pokemon enemies), feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to 56 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean 1-pixel dark outlines, limited palette of about 24 colors, crisp hard pixel edges, no anti-aliasing, no blur, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is pale blue-white snow with a light gray path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-6-9 — Serpiente de escarcha

**Adjuntá:** `g-3-4.jpg` (el hongo) o `g-2-1.jpg` (el murciélago), como referencia de estilo y tamaño.
```
Pixel art sprite sheet of a single video-game enemy: a frost serpent, dark teal, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen from the front in a 3/4 top-down classic 16-bit fantasy RPG style (like Zelda or Pokemon enemies), feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to 56 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean 1-pixel dark outlines, limited palette of about 24 colors, crisp hard pixel edges, no anti-aliasing, no blur, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is pale blue-white snow with a light gray path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### jefe-6 — Rey Lich

**Adjuntá:** `jefe-3 (la hidra) o jefe-2 (el rey minotauro)`, para que el jefe sea claramente más grande que los comunes.

```
Pixel art sprite sheet of a single video-game enemy: a lich king with an ice crown and a long dark cold cape, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen from the front in a 3/4 top-down classic 16-bit fantasy RPG style (like Zelda or Pokemon enemies), feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to 56 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean 1-pixel dark outlines, limited palette of about 24 colors, crisp hard pixel edges, no anti-aliasing, no blur, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is pale blue-white snow with a light gray path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Boss enemy: noticeably larger, more imposing and detailed than a regular enemy, with a distinctive feature (a crown, horns, wings or a big weapon).
```

**Nombres previstos en el juego** (se cargan al integrar el curso; decime si querés otros): Yeti, Lobo de hielo, Fantasma helado, Elemental de escarcha, Guerrero oso polar, Búho nival, Mago de hielo, Caballero de hielo, Serpiente de escarcha, Rey Lich (jefe).


---

## Lista de revisión (para cada lámina)

- [ ] Las 6 celdas tienen **el mismo personaje**, del mismo tamaño y con los pies a la misma altura.
- [ ] Fondo magenta **plano** y líneas divisorias finas y del mismo color.
- [ ] Nada toca las líneas y no hay rosa ni magenta en el dibujo.
- [ ] «Aturdido» con **estrellas grandes**; «golpeado» no mucho más grande que las demás poses.
- [ ] **Prueba de achicado:** a tamaño de miniatura todavía se entiende qué es y en qué pose está.
- [ ] **Contraste** con el piso del curso y con los otros guardianes.
- [ ] Solo el jefe lleva corona u otro adorno de realeza.
