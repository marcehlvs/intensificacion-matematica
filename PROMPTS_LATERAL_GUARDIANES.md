# Prompts de guardianes y jefes para el modo lateral (1.º, 2.º, 3.º y 5.º)

Generado el 15 de diciembre de 2026. **Completa a `PROMPTS_LATERAL.md`**, que ya trae la lámina de salto y los cuatro escenarios laterales. Acá están los **guardianes y jefes completos, con todos los corchetes reemplazados y los tres cambios al estilo ya aplicados**: cada bloque se copia entero y se pega en la IA de imágenes. Cada bloque es una lámina.

**Por qué este archivo:** `PROMPTS_LATERAL.md` pedía tomar los prompts de `PROMPTS_LAMINAS*.md` y hacer tres reemplazos a mano. Eso solo funciona con los de 5.º (están completos en `PROMPTS_LAMINAS_5_Y_6.md`). Los de 1.º y 2.º nunca se escribieron por personaje (esos cursos se hicieron antes) y el bloque de 3.º está cortado en renglones, así que el buscar-y-reemplazar no encuentra el texto. Acá quedan los 26 prompts listos.

**Cómo usarlos**

1. Copiá un bloque, pegalo en la IA de imágenes y **adjuntá la referencia** que se indica.
2. En 1.º y 2.º el personaje ya existe en pixel art: **adjuntá su lámina original** y el prompt pide «el mismo personaje, redibujado en estilo ilustrado, de perfil mirando a la derecha». Así no cambia el diseño que ya conocen los alumnos.
3. Revisá con la lista del final y guardá con el nombre exacto del título (`g-N-K.jpg`, `jefe-N.jpg`).
4. Mandame **un curso por vez, con todas sus láminas** (escenario de `PROMPTS_LATERAL.md` + guardianes + jefe). Después: `node scripts/preparar_hd.mjs --curso N --esc esc-N.jpg --villanos g-N-1.jpg,...,jefe-N.jpg`.

**Orden sugerido:** 5.º (volcán) primero, porque ya tiene guardianes y jefe de buena calidad para tomar de referencia; después 3.º, 2.º y 1.º. La lámina de salto del héroe, antes que todo.

**Cuántas láminas por curso:** 1.º: 7 (escenario + 5 guardianes + jefe) · 2.º: 7 · 3.º: 8 · 5.º: 8 · más la de salto (sirve a todos).

---

## 1.º año — Bosque

Piso: *fresh green grass with a sandy path*. Los guardianes son los de siempre; la lámina original de cada uno va de referencia. Si algún guardián se confunde con el pasto verde, pedí un tono más oscuro o más saturado.

### g-1-1 — Viscoso

**Adjuntá:** `viscoso1` (la lámina original del viscoso)

```
High-quality 2D illustrated sprite sheet of a single video-game enemy: the same slime monster as the attached reference sheet, redrawn in this new illustrated style, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen in side profile facing RIGHT, in a polished 2D illustrated platformer style, feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to about 70 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean thin dark outlines, soft shading, rich colors, smooth edges, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is fresh green grass with a sandy path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-1-2 — Hechicero

**Adjuntá:** `hechicero1` (con el cristal dorado)

```
High-quality 2D illustrated sprite sheet of a single video-game enemy: the same sorcerer as the attached reference sheet, with his golden crystal, redrawn in this new illustrated style, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen in side profile facing RIGHT, in a polished 2D illustrated platformer style, feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to about 70 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean thin dark outlines, soft shading, rich colors, smooth edges, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is fresh green grass with a sandy path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-1-3 — Golem

**Adjuntá:** `golemv1`

```
High-quality 2D illustrated sprite sheet of a single video-game enemy: the same golem as the attached reference sheet, redrawn in this new illustrated style, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen in side profile facing RIGHT, in a polished 2D illustrated platformer style, feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to about 70 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean thin dark outlines, soft shading, rich colors, smooth edges, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is fresh green grass with a sandy path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-1-4 — Hombre lobo

**Adjuntá:** `hombreLobo.jpg`

```
High-quality 2D illustrated sprite sheet of a single video-game enemy: the same werewolf as the attached reference sheet, redrawn in this new illustrated style, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen in side profile facing RIGHT, in a polished 2D illustrated platformer style, feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to about 70 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean thin dark outlines, soft shading, rich colors, smooth edges, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is fresh green grass with a sandy path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-1-5 — Momia

**Adjuntá:** `mummy.jpg`

```
High-quality 2D illustrated sprite sheet of a single video-game enemy: the same mummy as the attached reference sheet, redrawn in this new illustrated style, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen in side profile facing RIGHT, in a polished 2D illustrated platformer style, feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to about 70 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean thin dark outlines, soft shading, rich colors, smooth edges, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is fresh green grass with a sandy path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### jefe-1 — Caballero Oscuro

**Adjuntá:** `villano1` (el Caballero Oscuro original)

```
High-quality 2D illustrated sprite sheet of a single video-game enemy: the same dark knight as the attached reference sheet, in black armor with a closed helmet, redrawn in this new illustrated style, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen in side profile facing RIGHT, in a polished 2D illustrated platformer style, feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to about 70 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean thin dark outlines, soft shading, rich colors, smooth edges, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is fresh green grass with a sandy path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Boss enemy: noticeably larger, more imposing and detailed than a regular enemy, with a distinctive feature (a crown, horns, wings or a big weapon).
```

**Orden en el juego:** Viscoso, Hechicero, Golem, Hombre lobo, Momia; el Caballero Oscuro es el jefe.

---

## 2.º año — Cueva de cristales

Piso: *dark blue-gray rock with a brown path*. Referencia: la lámina original de cada personaje (`g-2-1.jpg`, …, `jefe-2.jpg`).

### g-2-1 — Murciélago

**Adjuntá:** `g-2-1.jpg`

```
High-quality 2D illustrated sprite sheet of a single video-game enemy: the same bat as the attached reference sheet, redrawn in this new illustrated style, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen in side profile facing RIGHT, in a polished 2D illustrated platformer style, feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to about 70 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean thin dark outlines, soft shading, rich colors, smooth edges, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark blue-gray rock with a brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-2-2 — Araña

**Adjuntá:** `g-2-2.jpg`

```
High-quality 2D illustrated sprite sheet of a single video-game enemy: the same spider as the attached reference sheet, redrawn in this new illustrated style, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen in side profile facing RIGHT, in a polished 2D illustrated platformer style, feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to about 70 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean thin dark outlines, soft shading, rich colors, smooth edges, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark blue-gray rock with a brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-2-3 — Esqueleto minero

**Adjuntá:** `g-2-3.jpg`

```
High-quality 2D illustrated sprite sheet of a single video-game enemy: the same miner skeleton as the attached reference sheet, redrawn in this new illustrated style, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen in side profile facing RIGHT, in a polished 2D illustrated platformer style, feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to about 70 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean thin dark outlines, soft shading, rich colors, smooth edges, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark blue-gray rock with a brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-2-4 — Escorpión de cristal

**Adjuntá:** `g-2-4.jpg`

```
High-quality 2D illustrated sprite sheet of a single video-game enemy: the same crystal scorpion as the attached reference sheet, redrawn in this new illustrated style, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen in side profile facing RIGHT, in a polished 2D illustrated platformer style, feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to about 70 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean thin dark outlines, soft shading, rich colors, smooth edges, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark blue-gray rock with a brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-2-5 — Trol

**Adjuntá:** `g-2-5.jpg`

```
High-quality 2D illustrated sprite sheet of a single video-game enemy: the same troll as the attached reference sheet, redrawn in this new illustrated style, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen in side profile facing RIGHT, in a polished 2D illustrated platformer style, feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to about 70 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean thin dark outlines, soft shading, rich colors, smooth edges, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark blue-gray rock with a brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### jefe-2 — Rey Minotauro

**Adjuntá:** `jefe-2.jpg`

```
High-quality 2D illustrated sprite sheet of a single video-game enemy: the same minotaur king as the attached reference sheet, with his crown, redrawn in this new illustrated style, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen in side profile facing RIGHT, in a polished 2D illustrated platformer style, feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to about 70 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean thin dark outlines, soft shading, rich colors, smooth edges, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark blue-gray rock with a brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Boss enemy: noticeably larger, more imposing and detailed than a regular enemy, with a distinctive feature (a crown, horns, wings or a big weapon).
```

**Orden en el juego:** Murciélago, Araña, Esqueleto minero, Escorpión de cristal, Trol; el Rey Minotauro es el jefe.

---

## 3.º año — Pantano encantado

Piso: *dark olive swamp with a muddy brown path*. Referencia: la lámina original de cada personaje, o la del Hongo de 3.º como estilo general.

### g-3-1 — Rana venenosa

**Adjuntá:** `g-3-1.jpg`

**Ojo:** la rana ya salió con corona una vez: se agregó «no crown» al final

```
High-quality 2D illustrated sprite sheet of a single video-game enemy: a poison dart frog, bright orange and blue colors, round and big-eyed, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen in side profile facing RIGHT, in a polished 2D illustrated platformer style, feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to about 70 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean thin dark outlines, soft shading, rich colors, smooth edges, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark olive swamp with a muddy brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories, no crown, no hat.
```

### g-3-2 — Cocodrilo

**Adjuntá:** `g-3-2.jpg`

**Ojo:** el verde puro se pierde en el pantano: aclarar el vientre y los ojos

```
High-quality 2D illustrated sprite sheet of a single video-game enemy: a crocodile standing on two legs, olive green with a pale yellow belly, sharp white teeth, bright yellow eyes, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen in side profile facing RIGHT, in a polished 2D illustrated platformer style, feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to about 70 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean thin dark outlines, soft shading, rich colors, smooth edges, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark olive swamp with a muddy brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-3-3 — Bruja del pantano

**Adjuntá:** `g-3-3.jpg`

```
High-quality 2D illustrated sprite sheet of a single video-game enemy: a swamp witch with a pointed purple hat and a bubbling staff, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen in side profile facing RIGHT, in a polished 2D illustrated platformer style, feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to about 70 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean thin dark outlines, soft shading, rich colors, smooth edges, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark olive swamp with a muddy brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-3-4 — Hongo gigante

**Adjuntá:** `g-3-4.jpg`

```
High-quality 2D illustrated sprite sheet of a single video-game enemy: a giant mushroom monster, red cap with white spots, stubby arms, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen in side profile facing RIGHT, in a polished 2D illustrated platformer style, feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to about 70 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean thin dark outlines, soft shading, rich colors, smooth edges, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark olive swamp with a muddy brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-3-5 — Planta carnívora

**Adjuntá:** `g-3-5.jpg`

**Ojo:** sin rosa

```
High-quality 2D illustrated sprite sheet of a single video-game enemy: a carnivorous plant, big venus flytrap head in red and yellow-green on a thick stem (no pink), on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen in side profile facing RIGHT, in a polished 2D illustrated platformer style, feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to about 70 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean thin dark outlines, soft shading, rich colors, smooth edges, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark olive swamp with a muddy brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-3-6 — Hombre de barro

**Adjuntá:** `g-3-6.jpg`

```
High-quality 2D illustrated sprite sheet of a single video-game enemy: a mud man, a lumbering figure made of reddish-brown swamp mud and reeds, with glowing eyes, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen in side profile facing RIGHT, in a polished 2D illustrated platformer style, feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to about 70 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean thin dark outlines, soft shading, rich colors, smooth edges, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark olive swamp with a muddy brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### jefe-3 — Hidra

**Adjuntá:** `jefe-3.jpg`

```
High-quality 2D illustrated sprite sheet of a single video-game enemy: a three-headed hydra, teal blue with a pale belly, each head with glowing yellow eyes, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen in side profile facing RIGHT, in a polished 2D illustrated platformer style, feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to about 70 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean thin dark outlines, soft shading, rich colors, smooth edges, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark olive swamp with a muddy brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Boss enemy: noticeably larger, more imposing and detailed than a regular enemy, with a distinctive feature (a crown, horns, wings or a big weapon).
```

**Orden en el juego:** Rana venenosa, Cocodrilo, Bruja del pantano, Hongo gigante, Planta carnívora, Hombre de barro; la Hidra es el jefe.

---

## 5.º año — Volcán

Piso: *dark charcoal ash with a dark ash-brown path*. Son **los mismos prompts con los que salieron los guardianes de 5.º**, con los tres cambios aplicados. Referencia de estilo: la lámina original de cada personaje (`g-5-K.jpg`, `jefe-5.jpg`).

### g-5-1 — Diablillo

**Adjuntá:** `g-5-1.jpg` (la lámina original de este personaje)

**Ojo:** Cuidado: el rojo no debe virar a rosa.

```
High-quality 2D illustrated sprite sheet of a single video-game enemy: an imp, small crimson-red devil (not pink) with little horns and a pointed tail, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen in side profile facing RIGHT, in a polished 2D illustrated platformer style, feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to about 70 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean thin dark outlines, soft shading, rich colors, smooth edges, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark charcoal ash with a dark ash-brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-5-2 — Elemental de fuego

**Adjuntá:** `g-5-2.jpg` (la lámina original de este personaje)

**Ojo:** Que tenga cara y contorno oscuro, o se pierde.

```
High-quality 2D illustrated sprite sheet of a single video-game enemy: a fire elemental, a living flame with a face, bright yellow and orange, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen in side profile facing RIGHT, in a polished 2D illustrated platformer style, feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to about 70 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean thin dark outlines, soft shading, rich colors, smooth edges, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark charcoal ash with a dark ash-brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-5-3 — Salamandra de lava

**Adjuntá:** `g-5-3.jpg` (la lámina original de este personaje)

```
High-quality 2D illustrated sprite sheet of a single video-game enemy: a lava salamander, bright orange with black patches and glowing yellow spots, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen in side profile facing RIGHT, in a polished 2D illustrated platformer style, feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to about 70 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean thin dark outlines, soft shading, rich colors, smooth edges, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark charcoal ash with a dark ash-brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-5-4 — Cíclope

**Adjuntá:** `g-5-4.jpg` (la lámina original de este personaje)

**Ojo:** Piel clara: el gris oscuro se pierde en el carbón.

```
High-quality 2D illustrated sprite sheet of a single video-game enemy: a cyclops with a big club, one large eye, light tan skin, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen in side profile facing RIGHT, in a polished 2D illustrated platformer style, feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to about 70 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean thin dark outlines, soft shading, rich colors, smooth edges, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark charcoal ash with a dark ash-brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-5-5 — Gárgola

**Adjuntá:** `g-5-5.jpg` (la lámina original de este personaje)

**Ojo:** Gris claro azulado, no gris oscuro: el piso es carbón.

```
High-quality 2D illustrated sprite sheet of a single video-game enemy: a stone gargoyle with wings, light bluish-gray stone with red eyes and a grumpy face, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen in side profile facing RIGHT, in a polished 2D illustrated platformer style, feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to about 70 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean thin dark outlines, soft shading, rich colors, smooth edges, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark charcoal ash with a dark ash-brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### g-5-6 — Ave de fuego

**Adjuntá:** `g-5-6.jpg` (la lámina original de este personaje)

**Ojo:** Sin rosa ni magenta en las plumas.

```
High-quality 2D illustrated sprite sheet of a single video-game enemy: a fire bird, a phoenix-like bird with burning feathers in orange, yellow and red (no pink), on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen in side profile facing RIGHT, in a polished 2D illustrated platformer style, feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to about 70 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean thin dark outlines, soft shading, rich colors, smooth edges, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark charcoal ash with a dark ash-brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Regular enemy, medium-small size, NOT a boss: no crown, no royal accessories.
```

### jefe-5 — Dragón rojo

**Adjuntá:** `jefe-5.jpg` (la lámina original de este personaje)

```
High-quality 2D illustrated sprite sheet of a single video-game enemy: a red dragon, winged, huge, with glowing eyes and smoke from its nostrils, on a flat solid magenta (#FF00FF) background. 16:9 image divided into a 3x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). The same character, same design, same colors and same size in every cell, seen in side profile facing RIGHT, in a polished 2D illustrated platformer style, feet on the same baseline in each cell. Chibi proportions: big head, chunky simple shapes, thick limbs, very few small details, a large readable silhouette that still reads clearly when shrunk to about 70 pixels tall (for animals: simple chunky shapes and big eyes). Cell 1: idle pose A. Cell 2: idle pose B (a small breathing or bobbing change). Cell 3: attack pose (lunging forward, aggressive, with a small effect). Cell 4: hit pose (recoiling in pain, similar overall size to the idle pose). Cell 5: stunned pose (dizzy, hunched, swaying) with three large, clearly visible yellow stars above the head. Cell 6: defeated pose (lying on the ground, lower and wider). Clean thin dark outlines, soft shading, rich colors, smooth edges, no floor shadow, no text. The character's colors must contrast with the ground of this level, which is dark charcoal ash with a dark ash-brown path. The character must not contain any magenta or pink. Keep the whole character inside its cell with a generous margin, never touching the divider lines. Boss enemy: noticeably larger, more imposing and detailed than a regular enemy, with a distinctive feature (a crown, horns, wings or a big weapon).
```

**Orden en el juego:** Diablillo, Elemental de fuego, Salamandra de lava, Cíclope, Gárgola, Ave de fuego; el Dragón rojo es el jefe.

---

## Lista de revisión (para cada lámina)

- [ ] Las 6 celdas tienen **el mismo personaje**, del mismo tamaño y con los pies a la misma altura.
- [ ] **Todos miran a la derecha** (el juego los espeja para que miren al héroe).
- [ ] Fondo magenta **plano** y líneas divisorias finas y del mismo color; nada las toca.
- [ ] Sin rosa ni magenta dentro del dibujo (cuidado con rojos que viran a rosa).
- [ ] «Aturdido» con **estrellas grandes**; «golpeado» no mucho más grande que las demás poses.
- [ ] Estilo ilustrado con contorno fino y sombreado suave (**no pixel art**).
- [ ] **Prueba de achicado:** a unos 70 px de alto todavía se entiende qué es y en qué pose está.
- [ ] **Contraste** con el piso del curso y con los otros guardianes.
- [ ] Solo el jefe lleva corona u otro adorno de realeza.
