# Modo aventura (juego de la intensificación)

Estado: **prototipo, oculto** (sin mosaico para los alumnos). Solo para 1.º año. Se entra por la dirección `#/intensificacion/1/A/1/juego` (primer cuatrimestre) y `.../2/juego` (segundo).

Última actualización: 9 de diciembre de 2026.

## Idea

Convertir la práctica y el Examen 1 de cada cuatrimestre en un recorrido de juego 2D, vista desde arriba (estilo Zelda clásico). No se vuelve a cargar ningún ejercicio: el juego usa los mismos datos (`src/intensificacion/data`) y el mismo motor de corrección (`engine/Activity.jsx`, `engine/check.js`). Es solo práctica; no reemplaza al examen escrito.

## Cómo se juega hoy

- Un camino vertical con una puerta por ejercicio de la práctica y, al final, una puerta del jefe (Examen 1) y un cofre en la meta.
- El personaje camina con flechas o WASD (en el celular, botones en pantalla).
- Frente a la puerta que toca aparece «¡Abrir!»; con Enter (o el botón A) se abre el ejercicio real.
- **La puerta se abre cuando todos los ítems del ejercicio están comprobados bien** (botón «Comprobar» de cada ítem).
- Se avanza de a una puerta. Una puerta bloqueada avisa qué ejercicio falta.
- El avance se lee de lo que ya guarda la app en el navegador: el juego no escribe nada propio en Firebase.
- Debajo del mapa hay una lista de desafíos (alternativa sin teclado ni botones).

## Decisiones tomadas

- **Se abre la actividad completa, no un ejercicio suelto.** Con un ejercicio solo, la etapa del avatar subiría antes de tiempo y esa etapa no baja nunca.
- **Estilo Zelda y no Mario:** sin saltos ni física; solo baldosas y choques. Es lo más simple y se lleva bien con pixel art.
- **Arte propio en pixel art.** Héroe, árboles, muro, puertas, faroles, cofre y humo son dibujos propios generados con IA (Nano Banana 3), reducidos al tamaño del juego y guardados en `public/juego/` (`heroe.png`, `escenario.png`, `objetos.png`). El suelo se dibuja por código. Baldosas de 32 px, mostradas sin suavizar.
- **El héroe empieza en gris y gana color** con cada puerta superada, igual que los avatares de la app.
- **El error no resta vida ni bloquea; el resultado es un puntaje sobre 100, como un examen.** Se calcula con los resultados de la primera comprobación de cada ítem (la app ya los guarda) y con la misma cuenta de los exámenes (`scoreOf`: todos los ejercicios valen lo mismo). Ejemplo: 9 de 10 ítems bien a la primera = 90/100. La puerta igual se abre recién cuando todo está bien.
- **Aprobado o no:** se muestra al final de cada cuatrimestre. Mínimo para aprobar: **70/100** (como la nota 7 de la escuela; confirmado). Es un resultado del juego, aparte de la nota oficial. Para mejorarlo se repite la práctica con el «Reiniciar» que ya existe.
- **Sin mosaico visible** hasta que esté pulido (regla del proyecto: nada nuevo se muestra a los alumnos sin abrirlo a propósito).

## Registro de avances

| Fecha | Qué se hizo |
|---|---|
| 9/12/2026 | Primer prototipo: mapa en zigzag con paradas. No convenció (parecía tablero, no juego). |
| 9/12/2026 | Segunda versión estilo Zelda: camino con puertas, personaje que camina, ejercicios reales al abrir cada puerta. |
| 9/12/2026 | Corrección: la puerta pedía todos los ítems pero no lo decía. Ahora el mapa muestra «N de M ítems comprobados bien». |
| 9/12/2026 | Pixel art, personaje con cuatro direcciones y pasos, cámara suave, botón de acción con globo «¡Abrir!», animación de puerta. Se entrega con `instalar-modo-aventura.mjs`. |
| 9/12/2026 | Primer arte propio integrado: héroe (cuatro direcciones y pasos), escenario, puertas de piedra con candado, cofre y humo al abrir. Las hojas se procesan (fondo verde o magenta a transparente, reducción al tamaño del juego, paleta unificada). |
| 9/12/2026 | Se acordó el criterio de puntaje (sobre 100, sin castigo) y el duelo como próxima mecánica. |
| 9/12/2026 | Primeras pruebas de arte con IA (Nano Banana 3). Sirven como referencia de estilo, no para usar: llevaban personajes y marcas de otra empresa y no eran hojas de sprites utilizables. Se repite con personajes propios. |

## Próximos pasos (propuesta)

1. **Interfaz:** que se note cuándo se abre una puerta (destello y aviso «¡Puerta abierta!»), probar un mapa más chico, y mostrar los botones táctiles solo en pantallas táctiles. Ordenar mejor la pantalla (lista de desafíos más compacta).
2. **Duelos:** cada puerta la cuida un guardián. Cada ítem del ejercicio es un golpe: se responde y se comprueba; si está bien, el guardián pierde vida; si no, se queda igual y se muestra la pista. Sin castigo: lo que cuenta el error es el puntaje sobre 100 (ver Decisiones). El jefe final es el examen, con más vida.
3. **Más mecánicas:** un sabio que da pistas (ya existen los pasos de resolución en los datos), cofres de repaso, objetos para el avatar.
4. **Arte restante** (solo personajes y escenarios propios): ya están el primer héroe, el escenario, los objetos y la hoja del guardián (procesada, sin conectar todavía). Falta una hoja de héroe por cada avatar (que el juego use el que eligió el alumno) y los guardianes de cada tramo. Pautas: grilla fija de 3 columnas × 3 filas (frente, espalda y costado; parado y dos pasos), celdas iguales, fondo verde liso para recortar, paleta chica. Héroes: hojas de sprites de Leo, Sofía, Ada y Alan (parado y caminando en cuatro direcciones), generadas a partir de sus ilustraciones. Revisar que se vean iguales en todos los cuadros y que no copien a un artista ni a una saga.
5. Si convence: otros cursos (2.º, 3.º, 5.º, 6.º) y abrirlo a los alumnos.

## Archivos

- `src/juego/Juego.jsx`: pantalla del juego, movimiento y apertura de ejercicios.
- `src/juego/mapa.js`: lógica pura (nivel, puertas, avance por ejercicio).
- `src/juego/sprites.js`: dibujo (suelo, escenario, puertas, personaje, globo) y carga de los dibujos.
- `public/juego/*.png`: hojas de dibujos (héroe 3×3 de 40 px, escenario 4×2 de 56 px, objetos 4×2 de 40 px).
- `src/juego/aventura.css`: estilos.
- `tests/juego.test.js`: pruebas de la lógica.
- Ruta: `src/intensificacion/Intensificacion.jsx` (solo la línea `slug === 'juego'`).
