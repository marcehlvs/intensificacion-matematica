# Modo aventura (juego de la intensificación)

Estado: **prototipo, oculto** (sin mosaico para los alumnos y cargado con `lazy` para no sumar peso al resto de la app). Oculto no es bloqueado: quien tenga acceso a 1.º año y escriba la dirección puede entrar. Solo para 1.º año. Se entra por la dirección `#/intensificacion/1/A/1/juego` (primer cuatrimestre) y `.../2/juego` (segundo).

Última actualización: 10 de diciembre de 2026, 08:38 (hora de Argentina).

Repositorio: https://github.com/marcehlvs/intensificacion-matematica

## Idea

Convertir la práctica y el Examen 1 de cada cuatrimestre en un recorrido de juego 2D, vista desde arriba (estilo Zelda clásico). No se vuelve a cargar ningún ejercicio: el juego usa los mismos datos (`src/intensificacion/data`) y el mismo motor de corrección (`engine/Activity.jsx`, `engine/check.js`). Es solo práctica; no reemplaza al examen escrito.

## Cómo se juega hoy

- Un camino vertical compacto (`SEG = 4` filas por tramo) con una puerta por ejercicio de la práctica y, al final, una puerta del jefe (Examen 1) y un cofre en la meta.
- El personaje camina con flechas o WASD; los botones en pantalla (`.dpad-wrap`) se muestran **solo en pantallas táctiles** (`pointer: coarse`).
- Frente a la puerta que toca aparece «¡Abrir!»; con Enter, Espacio, `E` o el botón `A` se abre la actividad real posicionada en ese ejercicio.
- **La puerta se abre cuando todos los ítems del ejercicio están comprobados bien** (botón «Comprobar» de cada ítem). Al volver al mapa, la puerta recién superada se desliza con un **destello dorado de chispas** y el aviso **«¡Puerta N abierta!»**.
- En pantallas de 900 px o más, los desafíos van **a la derecha del mapa**, que se agranda hasta 576 px según el alto de la ventana. En pantallas angostas quedan debajo, plegados.
- En el celular se ocultan las instrucciones y la pantalla se acomoda para que se vean el mapa y los botones.
- Si el Examen 1 está corregido pero el alumno no pidió ver su puntaje, **no se muestra resultado final**: el juego lo invita a verlo primero.
- Arriba del mapa una barra muestra cuántas puertas están abiertas, el puntaje de práctica al **1.er intento** (`X / 100`) y, si ya se entregó, el del Examen 1.
- Al abrir todas las puertas y llegar al cofre se muestra la tarjeta de **resultado del cuatrimestre en el juego** (`X / 100`, aprobado desde **70/100**).
- El avance se lee de lo que ya guarda la app en el navegador (`localStorage`, incluido `state.first`): el juego no escribe nada propio en Firebase.
- El bloque plegable **«Desafíos del recorrido»** es la alternativa accesible sin teclado ni cruceta.

## Decisiones tomadas

- **Se abre la actividad completa, no un ejercicio suelto.** Con un ejercicio solo, la etapa del avatar subiría antes de tiempo y esa etapa no baja nunca.
- **Estilo Zelda y no Mario:** sin saltos ni física; solo baldosas y choques. Es lo más simple y se lleva bien con pixel art.
- **Arte propio en pixel art.** Héroe, árboles, muro, puertas, faroles, cofre y humo son dibujos propios generados con IA (Nano Banana 3), reducidos al tamaño del juego y guardados en `public/juego/` (`heroe.png`, `escenario.png`, `objetos.png`). El suelo se dibuja por código. Baldosas de 32 px, mostradas sin suavizar.
- **El héroe empieza en gris y gana color** con cada puerta superada, igual que los avatares de la app.
- **El error no resta vida ni bloquea; el resultado es un puntaje sobre 100, como un examen.** Se calcula con los resultados de la primera comprobación de cada ítem (`state.first`, que `Activity.jsx` ya guarda) y con la misma cuenta de los exámenes (`scoreOf`: todos los ejercicios valen lo mismo). Ejemplo: 9 de 10 ítems bien a la primera = 90/100. La puerta igual se abre recién cuando todo está bien.
- **Aprobado o no en el juego (mínimo fijado en 70/100):** se muestra al completar todas las puertas del cuatrimestre (promediando práctica a la primera y Examen 1, cuando el puntaje del examen ya se vio). `70/100` equivale al 7 de la escuela. Es un resultado del juego, aparte de la nota oficial; para mejorarlo se repite la práctica con «Empezar de nuevo».
- **Sin mosaico visible** hasta que esté pulido (regla del proyecto: nada nuevo se muestra a los alumnos sin abrirlo a propósito).

## Registro de avances

| Fecha | Qué se hizo |
|---|---|
| 9/12/2026 | Primer prototipo: mapa en zigzag con paradas. No convenció (parecía tablero, no juego). |
| 9/12/2026 | Segunda versión estilo Zelda: camino con puertas, personaje que camina, ejercicios reales al abrir cada puerta. |
| 9/12/2026 | Corrección: la puerta pedía todos los ítems pero no lo decía. Ahora el mapa muestra «N de M ítems comprobados bien». |
| 9/12/2026 | Pixel art, personaje con cuatro direcciones y pasos, cámara suave, botón de acción con globo «¡Abrir!», animación de puerta. |
| 9/12/2026 | Se acordó el criterio de puntaje (sobre 100, sin castigo) y el duelo como próxima mecánica. |
| 9/12/2026 | Primer arte propio integrado en `public/juego/*.png` (héroe en gris que gana color, escenario, puertas, cofre y humo). |
| 9/12/2026 | **Tanda 1 integrada:** se ocultó el mosaico en `Intensificacion.jsx`, se pasó `Juego` a carga diferida (`lazy`), se acortó el mapa (`SEG = 4`), se ocultaron los botones táctiles en escritorio (`pointer: coarse`), se sumaron el destello dorado de chispas y el aviso «¡Puerta abierta!», la lista plegable de desafíos y el puntaje sobre 100 (`puntajeJuego`, mínimo `70/100`) con tarjeta final al abrir el cofre. |
| 10/12/2026 08:14 | **Arreglo (commit «Arreglar modo aventura»):** la app no compilaba (`sprites.js` viejo y sin `public/juego/`), faltaba importar `Suspense`, el puntaje de práctica fallaba y el del Examen 1 usaba la cantidad de ítems bien en lugar del puntaje sobre 100. Se quitaron `instalar-modo-aventura.mjs`, `aplicar-tanda1.mjs` y `JUEGO1.md`. |
| 10/12/2026 08:38 | Desafíos a la derecha y mapa más grande en la computadora; botones visibles en el celular y botón A redondo; el destello dorado vuelve a verse con los dibujos nuevos; el resultado final espera a que se vea el puntaje del examen. |

## Próximos pasos

1. **Tanda 2 — Duelos:** cada puerta la cuida un guardián. Cada ítem del ejercicio es un golpe: se responde y se comprueba; si está bien, el guardián pierde vida; si no, se queda igual y se muestra la pista. Sin castigo: lo que cuenta el error es el puntaje sobre 100 (ver Decisiones). El jefe final es el examen, con más vida.
2. **Más mecánicas:** un sabio que da pistas (ya existen los pasos de resolución en los datos), cofres de repaso, objetos para el avatar.
3. **Arte restante:** hojas de sprites de Leo, Sofía, Ada y Alan (parado y caminando en cuatro direcciones) y guardianes por tramo en grilla 3×3.
4. Si convence: otros cursos (2.º, 3.º, 5.º, 6.º) y abrirlo a los alumnos.

## Archivos

- `src/juego/Juego.jsx`: pantalla del juego, movimiento, celebración de puertas, puntaje y apertura de ejercicios.
- `src/juego/mapa.js`: lógica pura (nivel compacto, puertas, detección de puertas recién abiertas, avance por ejercicio y puntaje sobre 100 con mínimo 70).
- `src/juego/sprites.js`: dibujo (suelo por código, sprites PNG propios, héroe en gris a color, puertas con destello de chispas, cofre y globo).
- `public/juego/*.png`: hojas de dibujos (héroe 3×3 de 40 px, escenario 4×2 de 56 px, objetos 4×2 de 40 px).
- `src/juego/aventura.css`: estilos (HUD, controles táctiles con `pointer: coarse`, tarjeta final y desafíos plegables).
- `tests/juego.test.js`: pruebas de la lógica, del puntaje y de que el mosaico permanezca oculto.
- Ruta: `src/intensificacion/Intensificacion.jsx` (`slug === 'juego'`, cargado con `lazy`).
