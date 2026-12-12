# Modo aventura (juego de la intensificación)

Estado: **prototipo, oculto** (sin mosaico para los alumnos y cargado con `lazy` para no sumar peso al resto de la app). Oculto no es bloqueado: quien tenga acceso a 1.º año y escriba la dirección puede entrar. Solo para 1.º año. Se entra por la dirección `#/intensificacion/1/A/1/juego` (primer cuatrimestre) y `.../2/juego` (segundo).

Última actualización: 11 de diciembre de 2026, 22:30 (hora de Argentina).

Repositorio: https://github.com/marcehlvs/intensificacion-matematica

## Idea

Convertir la práctica y el Examen 1 de cada cuatrimestre en un recorrido de juego 2D, vista desde arriba (estilo Zelda clásico). No se vuelve a cargar ningún ejercicio: el juego usa los mismos datos (`src/intensificacion/data`) y el mismo motor de corrección (`engine/Activity.jsx`, `engine/check.js`). Es solo práctica; no reemplaza al examen escrito.

## Cómo se juega hoy

- Un camino vertical compacto (`SEG = 4` filas por tramo) con una puerta por ejercicio de la práctica y, al final, una puerta del jefe (Examen 1) y un cofre en la meta.
- El personaje camina con flechas o WASD; los botones en pantalla (`.dpad-wrap`) se muestran **solo en pantallas táctiles** (`pointer: coarse`).
- Frente a la puerta que toca aparece «¡Abrir!»; con Enter, Espacio, `E`, un clic en el mapa o el botón `A` (solo en pantallas táctiles; en la computadora la tecla A mueve a la izquierda, como en WASD) se abre la actividad real posicionada en ese ejercicio.
- **La puerta se abre cuando todos los ítems del ejercicio están comprobados bien** (botón «Comprobar» de cada ítem). Al volver al mapa, la puerta recién superada se desliza con un **destello dorado de chispas** y el aviso **«¡Puerta N abierta!»**.
- En pantallas de 900 px o más, los desafíos van **a la derecha del mapa**, que se agranda hasta 576 px según el alto de la ventana. En pantallas angostas quedan debajo, plegados.
- En el celular se ocultan las instrucciones y la pantalla se acomoda para que se vean el mapa y los botones.
- Si el Examen 1 está corregido pero el alumno no pidió ver su puntaje, **no se muestra resultado final**: el juego lo invita a verlo primero.
- Arriba del mapa una barra muestra cuántas puertas están abiertas, el puntaje de práctica al **1.er intento** (`X / 100`) y, si ya se entregó, el del Examen 1.
- Al abrir todas las puertas y llegar al cofre se muestra la tarjeta de **resultado del cuatrimestre en el juego** (`X / 100`, aprobado desde **60/100**).
- El avance se lee de lo que ya guarda la app en el navegador (`localStorage`, incluido `state.first`): el juego no escribe nada propio en Firebase.
- **Duelos (Tanda 2):** cada puerta la cuida un **guardián** que se para frente a ella (viscoso, hechicero, golem, hombre lobo y momia, en ese orden y repitiéndose: una práctica de 4 ejercicios no repite ninguno; el **Caballero Oscuro** cuida la del Examen 1). Su **vida es lo que falta para abrir la puerta**: cada ítem comprobado bien le saca 1. Equivocarse **no resta nada** y no le devuelve vida a nadie.
- Sobre el guardián de la puerta actual se ve su barra de vida (`faltan/total`). Al volver de un desafío, cada ítem nuevo bien es un golpe: el guardián se sacude, sube el daño («-2») y el aviso dice cuánta vida le queda. Con un tercio o menos de vida queda aturdido; cuando se vence, cae y se desvanece mientras la puerta se abre. Si el alumno se acerca, el guardián amaga un ataque.
- **Dentro del desafío** hay un banner fijo arriba con el guardián, su barra de vida y un mensaje; se actualiza solo al comprobar cada ítem (lee lo que la actividad guarda en el navegador). Tiene un botón **🗺️ Mapa** para volver sin desplazarse hasta arriba; al volver, la pantalla queda acomodada en el mapa. Respeta «reducir movimiento» (sin sacudida ni daño flotante) y tiene texto para lectores de pantalla.
- **El jefe (Examen 1) no cae por entregar.** Antes de entregar no se sabe qué está bien, así que **su vida queda llena mientras se escribe** (escribir cualquier cosa no lo debilita; el avance ya lo muestra la barra de abajo del examen). Al entregar queda «esperando» a que el alumno vea su puntaje; recién ahí la vida pasa a ser lo que le falta al puntaje para 100 y **solo se vence con 60/100 o más**. Entregar en blanco (0/100) lo deja con la vida llena. La puerta se abre al entregar, como antes: no se bloquea el cofre a quien no llegó al mínimo; el resultado final ya dice si aprobó el juego.
- **Entrada del jefe:** al abrir el desafío del Examen 1 (antes de entregar) aparece una pantalla corta: fondo rojo oscuro, el Caballero Oscuro entra desde la derecha, tiembla con un destello y dice qué hay que lograr (60/100). Suena el efecto del jefe, se cierra sola a los 3,4 s o con «Entrar al duelo», Esc o un toque. **Sale una vez por sesión y por actividad.** Con «reducir movimiento» no se anima y no se cierra sola. No sale si el examen ya se entregó.
- **Cartel del resultado del jefe (11/12/2026):** al tocar «Ver mi puntaje» dentro del duelo aparece un cartel a pantalla completa (`ResultadoJefe.jsx`), **una sola vez** (no al reabrir un examen ya visto). Con 60/100 o más: «¡Venciste al Caballero Oscuro!», el puntaje y los premios (capa; desde 90, también la espada de fuego). Con menos: «El Caballero Oscuro resistió», el puntaje y tres botones: **Volver a intentar**, Ver mi corrección y Volver al mapa. No se cierra solo; Esc lo cierra y el foco no sale del cartel. Respeta «reducir movimiento».
- **Volver a intentar el mismo examen:** hace lo mismo que «Empezar de nuevo» de la actividad (respuestas en blanco y ronda nueva, `reintentarExamen` en `Juego.jsx`). Está en el cartel y, si el jefe resistió, también en la tarjeta del final del mapa. **En el panel del docente sigue contando el primer examen corregido** (regla que ya tenía la app); los reintentos son práctica. Mientras se reintenta, la puerta del jefe vuelve a cerrarse; el resultado del juego usa el último intento y los objetos ya ganados se conservan. El **Examen 2 no se usa en el juego**: lo habilita el docente aparte y todavía no decidió si conviene que se pueda comprobar antes de rendirlo en clase; cuando lo habilite se podría ofrecer como segundo duelo.
- **Cofres de repaso:** al superar la puerta de un ejercicio de la práctica, si algún ítem salió mal **al 1.er intento** (`state.first === false`), aparece en el piso de arriba, a un costado (alterna izquierda y derecha), un cofre con una chispa dorada. Con «Abrir» se ve el repaso: los ítems que costaron, con la pista del sabio (`pistas.js`), y dos botones: «Repasar el ejercicio» (abre la actividad) y «Seguir caminando». **Es solo repaso: no cambia el puntaje ni lo que se registra.** Si no hubo errores al 1.er intento, no hay cofre. Arriba del mapa se cuenta «Cofres abiertos/total». Los cofres abiertos se recuerdan en el aparato (`localStorage`, clave `juego-cofres:<actividad>`); el Examen 1 no tiene cofre. Suena un arpegio corto al abrirlo por primera vez.
- **Objetos del personaje:** el personaje del mapa (y solo ese: no cambia los avatares de la app) gana objetos que se dibujan encima, de frente, de espaldas y de costado, siempre a todo color. Se ganan así: 🪖 **Casco** (moderno, de cara abierta: deja ver el rostro) al abrir la 1.ª puerta; 🛡️ **Escudo** al superar dos tercios de las puertas de la práctica; 🪓 **Hacha de guerra** al abrir todas las puertas (reemplazó a la espada común el 11/12/2026); 🦸 **Capa** (roja con forro dorado) al vencer al jefe (Examen 1 con 60/100 o más); 🔥 **Espada de fuego** (premio mayor: espada grande con llamas, ocupa el lugar del hacha) con 90/100 o más en el Examen 1. **Se llevan 3 como máximo a la vez**, para que no quede recargado: al ganar uno se anuncia y se pone solo si hay lugar; si no, queda guardado. El hacha y la espada de fuego ocupan el mismo lugar (ponerse una saca la otra); lo guardado con la espada común pasa a ser el hacha. La corona se retiró el 11/12/2026 porque no tenía sentido con el casco: quien la tenía guardada pasa a tener la espada de fuego. En «Objetos del personaje» (debajo de los desafíos) hay una vista previa y se puede poner o sacar cada uno. Los objetos ganados y puestos se guardan en el aparato (`localStorage`, clave `juego-objetos:<actividad>`; lo guardado con la gorra y la bufanda de la primera versión se adapta solo y los anteojos, que se retiraron el 11/12/2026, se descartan solos); no se sube nada a Firebase ni cambia el puntaje.
- **Sonido:** golpe al comprobar bien un ítem, puerta al volver al mapa con una puerta nueva, victoria al vencer a un guardián y entrada del jefe (también suena si resiste). **No hay sonido de error.** En el examen, completar un ítem no suena: antes de entregar no se sabe si está bien. Botón 🔊/🔇 en el mapa y en el banner; la elección se recuerda en el aparato. Los efectos se generan por código, sin archivos de audio.
- **El sabio:** cuando un ítem de la práctica sale mal, aparece «Pedir una pista al sabio». La pista orienta sin dar resultados y queda a la vista mientras se corrige. No cambia el puntaje (el 1.er intento ya quedó registrado), pero ese ítem ya no suma color al avatar, igual que al abrir el desarrollo. **No aparece en los exámenes.**
- **Modo prueba (solo docente):** el botón «Completar y entregar el Examen 1» reemplaza las respuestas del examen por las correctas, lo deja entregado y lo abre para tocar «Ver mi puntaje». No registra puntaje. Los alumnos no lo ven. La capa y la espada de fuego que se ganen así quedan guardadas en ese aparato.
- El bloque plegable **«Desafíos del recorrido»** es la alternativa accesible sin teclado ni cruceta; ahora muestra también el guardián y su vida de cada puerta.

## Decisiones tomadas

- **Se abre la actividad completa, no un ejercicio suelto.** Con un ejercicio solo, la etapa del avatar subiría antes de tiempo y esa etapa no baja nunca.
- **Estilo Zelda y no Mario:** sin saltos ni física; solo baldosas y choques. Es lo más simple y se lleva bien con pixel art.
- **Arte propio en pixel art.** Héroe, árboles, muro, puertas, faroles, cofre y humo son dibujos propios generados con IA (Nano Banana 3), reducidos al tamaño del juego y guardados en `public/juego/` (`heroe.png`, `escenario.png`, `objetos.png`). El suelo se dibuja por código. Baldosas de 32 px, mostradas sin suavizar.
- **Mapa más ancho en la computadora (11/12/2026):** desde 900 px de ancho el campo de visión suma 2 columnas de bosque a cada lado (15×9 casillas en lugar de 11×9, proporción 5:3). Es solo decoración: el mapa por el que se camina sigue siendo de 11 columnas. El dibujo se agranda hasta 800 px y la columna de la derecha sube de 260 a 280 px. En el celular y en pantallas angostas se mantiene el ancho de antes, para que el personaje no se vea más chico (`MARG` en `mapa.js`).
- **El héroe empieza en gris y gana color** con cada puerta superada, igual que los avatares de la app.
- **El error no resta vida ni bloquea; el resultado es un puntaje sobre 100, como un examen.** Se calcula con los resultados de la primera comprobación de cada ítem (`state.first`, que `Activity.jsx` ya guarda) y con la misma cuenta de los exámenes (`scoreOf`: todos los ejercicios valen lo mismo). Ejemplo: 9 de 10 ítems bien a la primera = 90/100. La puerta igual se abre recién cuando todo está bien.
- **Aprobado o no en el juego (mínimo fijado en 60/100 el 11/12/2026; antes era 70):** se muestra al completar todas las puertas del cuatrimestre (promediando práctica a la primera y Examen 1, cuando el puntaje del examen ya se vio). `60/100` es el mínimo que decidió el docente. Es un resultado del juego, aparte de la nota oficial; para mejorarlo se repite la práctica con «Empezar de nuevo».
- **Vida = ítems que faltan, no puntos de golpe.** Así el duelo no inventa una regla nueva: es la misma condición de siempre para abrir la puerta, contada al revés. Si el alumno edita un ítem ya comprobado, ese ítem vuelve a quedar sin comprobar y el guardián recupera esa vida (es lo que pide la puerta).
- **Villanos nuevos (11/12/2026):** hombre lobo (`hombreLobo.jpg`, fila 4) y momia (`mummy.jpg`, fila 5) se sumaron a la hoja (ahora 6×6 celdas, 432×384). Reemplazan al viscoso que se repetía en el ejercicio 4. `preparar_villanos.py` conserva las filas cuyas láminas no estén en la carpeta, así que no hace falta volver a pasar las viejas.
- **Arte de villanos elegido** (de las dos versiones que se pasaron): viscoso `viscoso1`, hechicero `hechicero1` (cristal dorado, combina con las chispas), golem `golemv1` y jefe `villano1`. Se reducen con `scripts/preparar_villanos.py` a `public/juego/villanos.png` (6 poses × 6 personajes, celdas de 72×64, 28 colores por personaje). Las otras versiones (`*2`, `Golem.jpeg`) quedan fuera del repo; se pueden cambiar editando la lista del script.
- **El jefe solo se desvanece si se lo venció (11/12/2026).** Antes se desvanecía al ver el puntaje aunque fuera menor al mínimo (usaba `retirado`); ahora usa `vence`. Si resiste, queda en el mapa.
- **El sonido arranca encendido**, pero solo después de un toque o una tecla (regla de los navegadores). En algunos iPhone el modo silencio también apaga estos efectos.
- **La hoja de guardianes es opcional:** si no carga, el juego sigue sin guardianes.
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
| 10/12/2026 17:23 | **Tanda 2 — Duelos:** guardianes frente a cada puerta con barra de vida, golpe/daño/aturdido/vencido, jefe del Examen 1, banner de duelo dentro del desafío y `scripts/preparar_villanos.py` con el arte nuevo (`public/juego/villanos.png`). |
| 10/12/2026 21:10 | **Sonido** de golpe, puerta, victoria y jefe, con botón para silenciar. **Arreglo:** el banner del duelo tapaba el ejercicio al abrir el desafío. Probado en navegador a 375 px y 1280 px. |
| 10/12/2026 21:53 | **El sabio:** pista escrita para cada ítem de las dos prácticas de 1.º (`src/juego/pistas.js`), solo después de un error. |
| 10/12/2026 22:45 | **Entrada del jefe:** pantalla animada hecha por código (`EntradaJefe.jsx`) con el sprite del Caballero Oscuro, sin video; una vez por sesión y se puede saltar. El sonido del jefe pasó de `Duelo.jsx` a esta pantalla. |
| 10/12/2026 23:05 | **Cofres de repaso:** cofre al costado del camino tras cada puerta con errores al 1.er intento, con el repaso y la pista del sabio (`Cofre.jsx`, `cofresRepaso` y `lugarCofre` en `mapa.js`). |
| 10/12/2026 23:23 | **Arreglo de controles en la computadora:** Enter, Espacio y `E` actúan aunque el foco haya quedado en un botón del costado, el clic en el mapa también abre la puerta o el cofre que se tiene adelante, y el globo muestra «· Enter» si no es pantalla táctil. El botón `A` solo existe en el celular; la tecla A mueve a la izquierda. |
| 11/12/2026 06:49 | **Objetos del personaje:** gorra, anteojos, bufanda, capa y corona (`objetos.js`, `Armario.jsx`, dibujo en `drawHero`), con reglas por avance y vista previa. Solo para el personaje del mapa. |
| 11/12/2026 06:57 | **Objetos, segunda versión:** casco moderno de cara abierta en lugar de la gorra, escudo y espada nuevos, bufanda retirada, capa roja con forro dorado y máximo de 3 objetos puestos. |
| 11/12/2026 08:15 | **Botón 🗺️ Mapa** en el banner del duelo; al volver de un desafío la pantalla se acomoda en el mapa también en la computadora. |
| 11/12/2026 14:30 | **Pantalla más corta y villanos nuevos:** objetos del personaje en fichas de un ícono (sin lista de botones), modo prueba plegable, encabezado de una línea y desafíos más compactos; se quitaron los anteojos; hombre lobo y momia como guardianes 4 y 5; la entrada del jefe pasó de 3,4 s a 10 s con el texto escalonado y una barra de tiempo. |
| 11/12/2026 19:40 | **Arreglos:** la vida del jefe ya no baja al escribir respuestas (antes medía ítems completados aunque estuvieran mal); la corona pasó a ser la **espada de fuego** (90/100 o más en el Examen 1). |
| 11/12/2026 21:00 | **Mapa más ancho** en la computadora (bosque a los costados, canvas de hasta 800 px y panel lateral de 280 px) y **hacha de guerra** en lugar de la espada común. |
| 11/12/2026 22:30 | **El jefe, segunda vuelta:** mínimo de 60/100 (antes 70; también para la capa), cartel de resultado (`ResultadoJefe.jsx`), el jefe ya no se desvanece si resiste y se puede volver a intentar el mismo examen. |
| 11/12/2026 08:20 | **Modo prueba** para docente: completa y entrega el Examen 1 para probar la caída del jefe y el cofre final. |

## Próximos pasos

1. **Probar en un celular real** el volumen y el sonido (en el navegador de prueba se verificó que los efectos se disparan, no cómo se escuchan en cada aparato) y el golpe al volver al mapa.
2. **Pulir los duelos:** la entrada del jefe ya está (por código). Falta decidir si se le suma el video del hechicero invocando espíritus (pesa 8 MB y no es una hoja de dibujos, no se integró) y probar la pantalla en un celular real.
3. **Probar en un celular real:** cofres, objetos y entrada del jefe en pantalla chica (los objetos ya están; solo cambian al personaje del mapa).
4. **Arte restante:** hojas de sprites de Leo, Sofía, Ada y Alan (parado y caminando en cuatro direcciones). Los guardianes ya están.
5. Si convence: otros cursos (2.º, 3.º, 5.º, 6.º) y abrirlo a los alumnos. **Decidido (11/12/2026):** cada curso llevará su propio escenario (otro mapa, otro fondo y otros guardianes), no el mismo recorrido. Hoy el escenario está atado a 1.º (`escenario.png`, `villanos.png` y el dibujo del suelo en `sprites.js`); habrá que pasarlo a datos por curso antes de sumar el segundo.

## Archivos

- `src/juego/Juego.jsx`: pantalla del juego, movimiento, celebración de puertas, puntaje y apertura de ejercicios.
- `src/juego/Duelo.jsx`: banner de duelo dentro del desafío (vida del guardián en vivo).
- `src/juego/objetos.js`: los 6 objetos (dibujo por rectángulos en la celda de 40×40 del héroe, reglas para ganarlos y lugar del cuerpo).
- `src/juego/Armario.jsx`: vista previa y botones para poner o sacar objetos.
- `src/juego/Cofre.jsx`: ventana del cofre de repaso (ítems que costaron y pista del sabio).
- `src/juego/ResultadoJefe.jsx`: cartel con el resultado del jefe al ver el puntaje (vence o resiste, con «Volver a intentar»).
- `src/juego/EntradaJefe.jsx`: pantalla de entrada del jefe antes del Examen 1 (decide `mostrarEntradaJefe` en `mapa.js`).
- `src/juego/sonido.js` y `BotonSonido.jsx`: efectos generados con Web Audio y botón para silenciar.
- `src/juego/Sabio.jsx` y `pistas.js`: el sabio y sus pistas (se editan en `pistas.js`).
- `scripts/preparar_villanos.py`: arma `public/juego/villanos.png` desde las láminas con fondo magenta.
- `src/juego/mapa.js`: lógica pura (guardianes, vida y poses, nivel compacto, puertas, detección de puertas recién abiertas, avance por ejercicio y puntaje sobre 100 con mínimo 70).
- `src/juego/sprites.js`: dibujo (suelo por código, sprites PNG propios, héroe en gris a color, puertas con destello de chispas, cofre y globo).
- `public/juego/*.png`: hojas de dibujos (héroe 3×3 de 40 px, escenario 4×2 de 56 px, objetos 4×2 de 40 px, villanos 6×6 de 72×64 px).
- `src/juego/aventura.css`: estilos (HUD, controles táctiles con `pointer: coarse`, tarjeta final y desafíos plegables).
- `tests/juego.test.js`: pruebas de la lógica, del puntaje y de que el mosaico permanezca oculto.
- Ruta: `src/intensificacion/Intensificacion.jsx` (`slug === 'juego'`, cargado con `lazy`).
