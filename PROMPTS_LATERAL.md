# Prompts para llevar el modo lateral a más cursos (y la lámina de salto)

Generado el 15 de diciembre de 2026. Complementa a `PROMPTS_LAMINAS.md` y `PROMPTS_LAMINAS_5_Y_6.md`. Hoy solo 6.º es lateral; 1.º, 2.º, 3.º y 5.º siguen con el mapa visto desde arriba y no se tocan hasta tener las láminas.

## Qué cambia respecto del mapa de arriba

- **Estilo de dibujo:** 6.º usa dibujo ilustrado en alta definición (`escala: 3`, `scripts/preparar_hd.mjs`), no pixel art. Los prompts de abajo piden ese estilo.
- **Guardianes de costado:** en lateral se paran frente a la puerta y **miran al héroe**. Las láminas se dibujan **mirando a la derecha** (el juego las espeja). Por eso los prompts de guardianes de `PROMPTS_LAMINAS*.md` hay que adaptarlos con las reglas de la sección «Guardianes».
- **Lo que hay que programar cuando lleguen las láminas** (lo hago yo): `capas()` en `src/juego/lateral.js` hoy dibuja solo nieve (cielo, montañas con la torre, pinos, terreno con senda de lajas). Para otro curso hay que pasarle al curso su paleta y sus formas por `cursos.js` (por ejemplo, volcán: cielo rojizo, conos volcánicos y ríos de lava lejos, ceniza y roca en el piso). Es trabajo de código aparte, del mismo tamaño que el de 6.º. Después se enciende con `estilo: 'lateral'` y `escala: 3` en la entrada del curso.

## Orden sugerido

1. La lámina de salto (sirve a todos los cursos porque el héroe es el mismo).
2. Un curso entero por vez, **con todas sus láminas juntas**: escenario + guardianes + jefe. Sugiero 5.º (volcán) primero, porque ya tiene guardianes y jefe de buena calidad para tomar de referencia.

---

## Lámina de salto del héroe (4 cuadros de perfil)

**Adjuntá:** la lámina de caminata del héroe de perfil (la misma que se pasó a `preparar_hd.mjs --heroe`), para que sea **el mismo personaje, el mismo traje y el mismo tamaño**.

**Cómo se usa:** va a `public/juego/` como `heroe-salto.png` (celdas de 144×144 en alta definición, 4 columnas × 1 fila). Con eso el salto deja de reutilizar un cuadro de la caminata: agachado antes de despegar, subiendo, bajando y aterrizando. Hoy el salto ya tiene estirón, aplastón e inclinación por código; con la lámina se cambia el dibujo según la fase.

```
High-quality 2D game character sprite sheet of the same hero as the reference image: a young hero with messy black hair, a black mask over the eyes, a dark blue-black bodysuit with gold belt and boots. Flat solid magenta (#FF00FF) background. 16:9 image divided into a 4x1 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines). Exactly the same character, same design, same colors and same size as the reference in every cell, seen in side profile facing LEFT, feet on the same baseline in the first and last cells. Clean illustrated style with soft shading and thin dark outlines, identical to the reference sheet. Cell 1: crouching just before the jump (knees bent, body low, arms back). Cell 2: rising (legs tucked up, one arm up, body stretched). Cell 3: falling (legs extending down, arms slightly up, hair lifted). Cell 4: landing (knees bent, body compressed, arms out for balance). No cape, no sword, no weapons, no accessories, no ground, no floor shadow, no text, no motion lines. The whole character stays inside its cell with a generous margin, never touching the divider lines. No magenta or pink inside the character.
```

---

## Escenarios laterales (uno por curso)

**Adjuntá:** `esc-6.jpg` (el escenario de la torre helada), para que mantenga el mismo tamaño relativo y la misma disposición de las 8 celdas. Cada lámina es de 4 columnas × 2 filas, con el mismo orden de siempre: 1 árbol alto, 2 arbusto, 3 roca, 4 muro, 5 puerta cerrada, 6 puerta abierta, 7 farol, 8 cartel. Una vez listas: `node scripts/preparar_hd.mjs --curso N --esc ARCHIVO`.

Diferencia con el mapa de arriba: el **muro** se ve **de frente y a altura completa** (es el muro donde va la puerta) y los objetos se ven **de costado**, no desde arriba.

### esc-5 — Volcán

```
High-quality 2D illustrated asset sheet for a side-scrolling platform game. Theme: volcano and lava fortress, dark charcoal and glowing orange palette. Flat solid magenta (#FF00FF) background. 16:9 image divided into a 4x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines), exactly one object per cell, each centered with margin, same scale and same soft lighting from the top left, all seen from the side or front (never from above). Row 1: (1) a tall charred dead tree with glowing embers; (2) a small thorny bush of black twigs with ember tips; (3) an obsidian boulder with glowing cracks; (4) a tall wall segment seen from the front, black basalt bricks with thin glowing red lines, seamless left to right and top to bottom so it can be repeated. Row 2: (5) a closed arched gate with a visible lock, an obsidian arch with an iron gate and a padlock, seen from the front; (6) the same arched gate open with a dark interior, exactly the same size and shape as the closed one; (7) a brazier on a tall pole with flames; (8) a scorched wooden signpost. Clean illustrated style with soft shading and thin dark outlines, no pixel art, no ground, no floor shadows, no text, no magenta or pink inside the objects. The wall must be clearly lighter or darker than the ground, which is dark charcoal ash with a dark ash-brown path.
```

### esc-1 — Bosque

```
High-quality 2D illustrated asset sheet for a side-scrolling platform game. Theme: sunny enchanted forest, fresh greens and warm browns. Flat solid magenta (#FF00FF) background. 16:9 image divided into a 4x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines), exactly one object per cell, each centered with margin, same scale and same soft lighting from the top left, all seen from the side or front (never from above). Row 1: (1) a tall leafy oak tree; (2) a small round green bush with a few red berries; (3) a mossy gray boulder; (4) a tall wall segment seen from the front, made of old mossy stone bricks with ivy, seamless left to right and top to bottom so it can be repeated. Row 2: (5) a closed arched wooden gate set in a stone arch, with a visible padlock, seen from the front; (6) the same arched gate open with a dark interior, exactly the same size and shape as the closed one; (7) a lantern hanging from a wooden post, warm glowing light; (8) a wooden signpost. Clean illustrated style with soft shading and thin dark outlines, no pixel art, no ground, no floor shadows, no text, no magenta or pink inside the objects. The wall must be clearly lighter or darker than the ground, which is green grass with a sandy path.
```

### esc-2 — Cueva de cristales

```
High-quality 2D illustrated asset sheet for a side-scrolling platform game. Theme: crystal cave, dark blue-gray rock with glowing blue and violet crystals. Flat solid magenta (#FF00FF) background. 16:9 image divided into a 4x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines), exactly one object per cell, each centered with margin, same scale and same soft lighting from the top left, all seen from the side or front (never from above). Row 1: (1) a tall stalagmite cluster with glowing crystals; (2) a small cluster of little crystals; (3) a dark rock boulder with a crystal vein; (4) a tall wall segment seen from the front, dark blue-gray rock bricks with small crystals, seamless left to right and top to bottom so it can be repeated. Row 2: (5) a closed arched gate with a visible lock, a rock arch with a heavy wooden door and a padlock, seen from the front; (6) the same arched gate open with a dark interior, exactly the same size and shape as the closed one; (7) a lantern on an iron post with a warm light; (8) a wooden mining signpost. Clean illustrated style with soft shading and thin dark outlines, no pixel art, no ground, no floor shadows, no text, no magenta or pink inside the objects. The wall must be clearly lighter or darker than the ground, which is blue-gray rock with a brown path.
```

### esc-3 — Pantano encantado

```
High-quality 2D illustrated asset sheet for a side-scrolling platform game. Theme: enchanted swamp, dark olive greens, muddy browns and a few glowing yellow-green lights. Flat solid magenta (#FF00FF) background. 16:9 image divided into a 4x2 grid of equal cells with thin dark divider lines (the same dark color and thickness on all lines), exactly one object per cell, each centered with margin, same scale and same soft lighting from the top left, all seen from the side or front (never from above). Row 1: (1) a tall twisted swamp tree with hanging moss; (2) a small bush of reeds and cattails; (3) a mossy boulder half sunk in mud; (4) a tall wall segment seen from the front, dark wet stone bricks covered in moss and vines, seamless left to right and top to bottom so it can be repeated. Row 2: (5) a closed arched gate with a visible lock, a mossy stone arch with a rotten wooden door and a padlock, seen from the front; (6) the same arched gate open with a dark interior, exactly the same size and shape as the closed one; (7) a lantern hanging from a crooked post with a glowing yellow-green light; (8) a crooked wooden signpost. Clean illustrated style with soft shading and thin dark outlines, no pixel art, no ground, no floor shadows, no text, no magenta or pink inside the objects. The wall must be clearly lighter or darker than the ground, which is dark olive swamp with a muddy brown path.
```

---

## Guardianes y jefe (para cada curso lateral)

Se usan **los mismos prompts** de `PROMPTS_LAMINAS.md` (1.º, 2.º, 3.º) y `PROMPTS_LAMINAS_5_Y_6.md` (5.º) con **tres cambios**. Hacer los cambios en el bloque antes de pegarlo:

1. Cambiar `Pixel art sprite sheet of a single video-game enemy` por `High-quality 2D illustrated sprite sheet of a single video-game enemy`.
2. Cambiar `seen from the front in a 3/4 top-down classic 16-bit fantasy RPG style (like Zelda or Pokemon enemies)` por `seen in side profile facing RIGHT, in a polished 2D illustrated platformer style`.
3. Cambiar `Clean 1-pixel dark outlines, limited palette of about 24 colors, crisp hard pixel edges, no anti-aliasing, no blur` por `Clean thin dark outlines, soft shading, rich colors, smooth edges`. Y cambiar `that still reads clearly when shrunk to 56 pixels tall` por `that still reads clearly when shrunk to about 70 pixels tall`.

El resto (6 cuadros: parado A, parado B, ataque, golpeado, aturdido con tres estrellas, vencido; fondo magenta plano; nada toca las líneas; sin corona en los comunes) queda igual. Una vez listas: `node scripts/preparar_hd.mjs --curso N --villanos g1,g2,...,jefe`.

**Lista de revisión de cada lámina** (la misma de siempre): fondo magenta plano y líneas divisorias finas del mismo color; nada toca las líneas ni hay rosa o magenta en el dibujo; mismo personaje y tamaño en las seis celdas; todos miran a la derecha; los guardianes comunes no tienen corona ni accesorios reales.

---

## Cuando estén las láminas

Mandame **un curso por vez, con todas sus láminas juntas**. Con eso hago: preparar las hojas, generalizar `capas()` con la paleta del curso, encender `estilo: 'lateral'` en `cursos.js`, sumar pruebas y probar el recorrido completo en el navegador. La lámina de salto se integra aparte (una vez que esté) y se puede hacer sin esperar a ningún curso.
