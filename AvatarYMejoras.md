# Avatar y mejoras

Qué estamos haciendo, en qué paso estamos y qué sigue.
Última actualización: 30 de noviembre de 2026 (8.ª tanda).

## Prioridad

1. Que todos los temas de intensificación estén bien.
2. El avatar, sin descuidar lo anterior.

Este repositorio es público: acá no va el material privado (Examen 2) ni su contenido.

## Exámenes: puntaje sobre 100

Hecho el 30/11 (detalle en el README): puntaje oculto hasta que el alumno pide verlo, y solapa **Notas** con aviso de los nuevos en el panel docente. Probado con pruebas automáticas y la vista del alumno en un navegador; **falta probar las reglas y el aviso en Firebase real**.

## La idea del avatar

Un personaje de cómic en blanco y negro que **recupera el color con los aciertos**. Es un reconocimiento, no una nota, y no hay ranking.

### Reglas

- Un ítem suma solo si está bien y no se abrió el desarrollo paso a paso en esa ronda.
- Cada ítem suma una sola vez y lo ganado no se pierde.
- El avance es por actividad.
- En los ejercicios de «elegí», cuentan solo los ítems que se piden.
- En los exámenes (más adelante) sumaría después de la corrección.

Orden en que aparece el color: pelo, rostro, capucha, mangas, campera, cierre e insignia, medio fondo y fondo completo.

## Nombres

| `id` (no cambiar) | Nombre visible | Antes |
|---|---|---|
| `buzo` | Leo | Chico de buzo |
| `ondulado` | Sofía | Pelo ondulado |
| `rulos` | Ada | Rulos |
| `camisa` | Alan | Chico de camisa a cuadros |

Para cambiarlos: `src/avatar/rewards.js`, lista `CHARACTERS`, **solo el campo `name`**. Los `id` están en `firestore.rules` y en las elecciones guardadas. En el resto de este archivo se usan las descripciones de antes.

## En qué paso estamos

**Paso 7: alumnos (en curso).** Lo ganado ya se guarda en la cuenta; falta probarlo publicado. El paso 6 quedó cerrado con cuatro personajes. El avatar lo ven los alumnos (y el docente) solo en las prácticas. Lo ganado y el personaje se guardan en la cuenta y no cambia lo que se registra de los alumnos.

| Paso | Qué es | Estado |
|---|---|---|
| 1 | Primer personaje (chico de buzo), color por etapas y anteojos | Hecho |
| 2 | Avatar móvil y más chico | Hecho, falta probarlo con la app publicada |
| 3 | Gorra y capucha puesta | Hecho, falta probarlo con la app publicada |
| 4 | Las dos chicas, con sus accesorios | Hecho (3 versiones cada una), falta probarlo con la app publicada |
| 5 | Ojos que siguen el movimiento | Hecho para los tres personajes en todas sus versiones (menos anteojos de sol, que no muestra los ojos); falta probarlo publicado |
| 6 | Cuarto personaje | Hecho (Alan); el grupo queda en cuatro. Falta verlo publicado |
| 7 | Avatar para los alumnos | Visible para alumnos desde el 30/11. El personaje se elige al ingresar y se guarda en la cuenta y lo ganado también (hecho, falta probarlo con Firebase real). Falta sumar los exámenes |

### Paso 2: avatar móvil

- Es una ventanita chica que queda flotando (más chica en el celular).
- Se arrastra con el mouse o con el dedo. Con el teclado se mueve con las flechas.
- Recuerda dónde quedó y no se sale de la pantalla.
- Al tocarla se agranda y muestra el avance y la opción de anteojos. Al tocarla de nuevo se achica.
- Hace un pequeño salto cuando suma un acierto (no, si el equipo tiene activado «reducir movimiento»).
- En el celular se esconde mientras se escribe, para no tapar los botones. Tampoco sale al imprimir.

Se interpretó «móvil» como «se puede mover de lugar». Si la idea era que se mueva solo (animado), es un agregado aparte.

### Paso 3: gorra y capucha

- En el avatar abierto se elige **sin nada, gorra o capucha**. La elección queda guardada y no cambia lo ganado.
- Cada opción tiene sus nueve imágenes. La gorra toma color en la primera etapa, junto con el pelo; la capucha puesta, en la etapa «Capucha».
- Los anteojos se pueden usar con las tres opciones. Con la capucha, las patillas son más cortas.

### Paso 4: las dos chicas

En la ventanita abierta ahora se elige el **personaje** (chico de buzo, pelo ondulado o rulos). Las chicas tienen sus versiones ya dibujadas: se elige la versión y no se dibujan anteojos encima. La elección se guarda en el navegador y no cambia lo ganado.

| Personaje | Versiones disponibles | Carpeta en `public/avatar/` |
|---|---|---|
| Pelo ondulado | anteojos · gorra · gorra y anteojos | `ondulado-anteojos`, `ondulado-gorra`, `ondulado-gorra-anteojos` |
| Rulos | gorra · anteojos de sol · gorra y anteojos | `rulos-gorra`, `rulos-sol`, `rulos-gorra-anteojos` |

- Cada versión tiene sus nueve imágenes (`e0` a `e8`). El color se aplicó a las ilustraciones en blanco y negro marcando las zonas (pelo, rostro, accesorio, remera, insignia y fondo).
- Etapas de las chicas: Pelo, Rostro, **Accesorio** (la gorra o los anteojos), Remera, Insignia, Un poco de fondo, Medio fondo y Fondo completo.
- La insignia es la brújula con anillo, igual en todas las versiones (las que no la tenían la recibieron pegada).
- Las seis ilustraciones son generaciones distintas: el rostro y el pelo cambian un poco entre versiones. La gorra de rulos con anteojos está dada vuelta y sus anteojos son transparentes, distintos de los de sol.
- Hay manchas chicas de color en algunos bordes del pelo; se pueden retocar si molestan.

**Falta:** las versiones **sin accesorios** de las dos chicas, y gorra sola de rulos con anteojos de sol si se quiere. Con una versión sin accesorios, la etapa «Accesorio» no mostraría ningún cambio.

#### Versiones sin accesorios: ¿hacían falta las imágenes que pasaste?

**Sí, hacían falta, y ya están integradas (30/11, 2.ª tanda).** Los originales están en `docs/avatar-fuentes/` (`sinAccesoriosOndulado.jpg` y `sinAccesoriosRulos.jpg`, 2400 × 1792, en blanco y negro). Quedan **fuera de `public/`**, así que no se publican ni pesan en la app. Las imágenes que usa la app se **generan con `scripts/colorear_sin_accesorios.py`** (`python3 scripts/colorear_sin_accesorios.py`) y salen en `public/avatar/ondulado-sin` y `public/avatar/rulos-sin` (`e0` a `e8`, 840 × 627).

Cómo quedó:
- Son la **primera versión** de cada chica (la que aparece al elegir el personaje).
- Etapas (`SIN_STAGES`): Pelo, Rostro, Remera, Insignia y el fondo en cuatro partes (un cuarto, mitad, tres cuartos y completo). Así ninguna etapa queda sin cambio visible.
- Misma paleta que las otras versiones de cada una (pelo castaño, remera azul o coral, insignia dorada, fondo violeta o verde azulado).
- La insignia (brújula con anillo) se copia de `ondulado-gorra`, porque las ilustraciones nuevas no la traen.
- Retoque pendiente: queda un halo blanco fino en el borde del pelo y los brazos que asoman abajo quedan sin pintar. Si molesta, se ajustan las semillas y el polígono del pelo en el script y se vuelve a correr.

Cómo se hizo (por si se rehacen o se agregan más):

1. Medir en el script las «semillas» de cada zona (rostro, cuello, remera), el polígono del pelo y el marco del fondo (coordenadas en 1200 × 896).
2. Correr el script: pinta por zonas (rostro y remera con «multiplicar», pelo con un mapa de grises a marrones, fondo por franjas) y pega la insignia.
3. Agregar el `look` en `CHARACTERS` (`rewards.js`) con sus `stages`.
4. Las versiones viejas (con gorra o anteojos) siguen con `GIRL_STAGES`; el script no las regenera (no está el original en blanco y negro sin pintar).

### Paso 5: ojos que siguen el movimiento

**Estado: hecho para los tres personajes (30/11, 5.ª tanda).** La lógica está en `useGaze` y `Eyes` (`AvatarCard.jsx`) y las coordenadas, en `EYES` (`rewards.js`).

- Los ojos miran el **mouse**, el **botón o la tecla que se toca** (también en el celular) y el **casillero donde se escribe**.
- Se dibuja el blanco del ojo, el iris y un brillo sobre la imagen. Con «reducir movimiento» queda el dibujo original.
- Medidos: chico de buzo (tres opciones), pelo ondulado (cuatro versiones) y rulos (sin accesorios, gorra, gorra y anteojos). La de **anteojos de sol** queda sin seguimiento porque no se ven los ojos.
- Rulos: cada ojo tiene su inclinación (`angle`). Con lentes oscurecidos, el blanco es más apagado (`white`). En las chicas el iris es marrón desde la etapa «Rostro».
- Corregido: el recorte del iris se movía junto con el iris. Además, cada avatar usa ahora sus propios identificadores de recorte.
- El zoom sobre la cara con el avatar cerrado ya está en todas las versiones.
- Revisado en un navegador de escritorio con las imágenes sueltas. Falta verlo publicado y en un celular real.

Idea original:

La idea: el avatar ya está en pantalla y, mientras se mueve el mouse, sus ojos lo siguen.

- **Dificultad:** baja a media.
- **Cómo:** sobre la imagen se dibujan el blanco de cada ojo, el iris y la pupila. El iris se desplaza hacia el puntero, con un tope para que no se salga del ojo.
- **En el celular** no hay mouse. Propuesta: que mire hacia donde se toca o hacia el casillero en el que se está escribiendo.
- **Imágenes nuevas:** no hacen falta. Cada personaje necesita que se marque dónde están sus ojos.
- **A cuidar:** que se vea natural con el avatar chico y con anteojos; que quede quieto si está activado «reducir movimiento»; que no distraiga al resolver.
- **Cómo avanzar:** primero una prueba con el chico de buzo. Si convence, se aplica a los demás.

### Paso 6: el cuarto personaje

**Hecho (30/11). El grupo queda cerrado en cuatro:** Leo, Sofía, Ada y Alan. No se suman el chico de pelo oscuro ni otra chica.

- Alan (chico de camisa a cuadros): sin accesorios, anteojos y gorra, con ojos que siguen el movimiento y zoom en la cara.
- Originales en `docs/avatar-fuentes/camisa-*.jpg`; las imágenes se generan con `python3 scripts/colorear_camisa.py` (con `--zonas` se ven las máscaras).
- Se reemplazó la estrella, que la camisa tapaba, por la brújula con anillo, y se borró la mancha gris junto al ojo.
- Etapas como las de los otros, con «Camisa» en lugar de «Remera». Los anteojos toman color rojo y la gorra, azul.
- En la versión con gorra cambian un poco el pelo y la expresión, porque así es el original. No hay versión con gorra y anteojos.
- «Elegí tu personaje» y el selector de la ventanita muestran los cuatro en dos columnas.
- Revisado en un navegador de escritorio (también con ancho de celular). Falta verlo publicado.
- **Hay que publicar las reglas** para que la cuenta acepte la elección de Alan.

### Paso 7: alumnos

- (Hecho el 30/11) Que lo vean los alumnos en las prácticas.
- (Hecho el 30/11, 4.ª tanda) **Elegir personaje al ingresar.** Cuando el alumno ya puede usar la app (email verificado y datos completos, o sea, recién registrado también) y todavía no eligió, aparece «Elegí tu personaje» (`AvatarChooser.jsx`, montado en `App.jsx`) con el texto de que el personaje va a ir mejorando y ganando color a medida que resuelve ejercicios. Tiene «Elegir después» (no se vuelve a ofrecer en ese navegador; se cambia siempre desde la ventanita). Ya no aparece en la primera práctica. El docente no lo ve: elige desde la ventanita. Sin Firebase configurado (modo desarrollo) tampoco aparece al ingresar.
- (Hecho el 30/11, 4.ª tanda) **Guardado en la cuenta.** La elección (personaje, versión, gorra, anteojos) vale para **todas las actividades**; lo ganado sigue siendo por actividad y no se toca. Se guarda en el documento `users/{uid}/ajustes/avatar` (aparte del progreso: no cambia lo que se registra) y siempre también en el navegador (`avatar:pref`).
  - Al ingresar: si la cuenta tiene elección, se usa (así se ve igual en otro dispositivo); si no la tiene pero el navegador sí (alumnos que ya habían elegido), se sube. Cada cambio hecho en la ventanita también se sube.
  - Sin conexión o si falla: sigue andando con el navegador. Se marca `avatar:sync` y en el próximo ingreso se vuelve a intentar subir lo del navegador (en ese caso gana el navegador). «Elegir después» no se guarda en la cuenta.
  - Cualquier valor que llegue de la cuenta o del navegador se limpia (`cleanPref`) antes de usarse.
- **Reglas** (`firestore.rules`, bloque `ajustes`): el alumno solo puede crear o cambiar el documento `avatar` de **su propia** cuenta, con email verificado, solo con `character`, `look`, `head`, `glasses` y `updatedAt` (hora del servidor), y con valores de la lista (`character`, `look` y `head` iguales a los de la app: una prueba avisa si se desparejan). El docente puede leer y borrar; nadie más lee. No se tocaron las reglas de `users`, `events` ni `progreso`. Al borrar un alumno desde el panel también se borra este documento. **Hay que publicar las reglas** (`npm run deploy` o `npx firebase-tools deploy --only firestore:rules`).
- (Hecho el 30/11, 5.ª tanda) Al elegir el personaje en «Elegí tu personaje», el alumno va a su curso y sección (`courseHash` en `src/account/logic.js`). Si su curso no tiene material, va a la lista de cursos. Con «Elegir después», o al cambiarlo desde la ventanita, se queda donde está. Falta probarlo con una cuenta de alumno real.
- (Hecho el 30/11, 6.ª tanda) **Seguir en otro dispositivo:** lo ganado y las respuestas se guardan en `users/{uid}/respaldo/{actividad}` (ver README). El docente también sincroniza su avance y su personaje. Cambió el aviso de privacidad: ahora las respuestas sí se guardan en la cuenta; **avisar a los alumnos que ya habían ingresado**. Probado con una cuenta simulada; **las reglas no se probaron en el emulador ni en Firebase real**.
- (Hecho, 9.ª tanda) **Exámenes:** el avatar (con ojos) también está en los exámenes y suma **al corregir**: los ítems bien resueltos van al personaje en uso. Repetir el examen con otro personaje lo colorea aparte.
- (Hecho, 9.ª tanda) **Avance por personaje y actividad:** `users/{uid}/respaldo/{actividad}` suma el campo `by` (texto con `{ personaje: { won, best } }`). `won` y `best` se siguen escribiendo (todos los personajes juntos) porque las reglas los piden. Lo ganado antes pasa al personaje que el alumno tenía elegido. **Hay que publicar las reglas junto con la app** (`npm run deploy` lo hace).
- (Hecho, 9.ª tanda) **Desbloqueo:** se empieza con un personaje y se habilita otro por cada actividad completada (práctica, Examen 1 y Examen 2, de cualquier cuatrimestre), hasta cuatro. Se elige cualquiera. Los no habilitados se ven con candado. Es una regla de la app, no de Firestore.
- Pendiente: ver los exámenes con el avatar en un celular real y decidir si «completar» exige todas las mejoras (hoy sí).

### Estética (30/11, 3.ª tanda)

- **Lugar:** a la izquierda, pegado al contenido, si el margen libre alcanza (120 px o más para el avatar; tope de 210 px). Si no alcanza (celular, tablet), abajo a la derecha: a la izquierda taparía los enunciados y «Comprobar».
- Quien ya lo había arrastrado conserva su lugar. Al abrirlo aparece **Volver al lugar original**.
- Abierto es más ancho y puede tapar parte de un ejercicio hasta que se cierra.
- **Encuadre:** menos zoom, para no cortar el pelo.
- **Panel:** barra de ocho etapas, rótulos para cada grupo, botones en el azul de la app y las cuatro versiones en dos columnas.
- **Mirada:** el iris se mueve menos, para que no parezca que mira de reojo.
- Falta verlo publicado y en un celular real.

## Botón «Reiniciar todo el progreso (prueba)»

Al revisarlo, borraba las respuestas, pero tenía dos problemas: no avisaba al terminar y dejaba el avatar con color. Ahora reinicia también el avatar de prueba (conserva su lugar en la pantalla) y muestra un aviso. No modifica lo registrado por los alumnos.

## Mejoras en los contenidos

Se revisaron las respuestas de las actividades de 1.º, 2.º, 3.º, 5.º y 6.º. No aparecieron respuestas mal calculadas. Sí había respuestas válidas que el corrector rechazaba y consignas o explicaciones confusas.

### Cambios hechos

- **5.º, 2.º cuatrimestre, ecuación logarítmica 1b:** ahora el resultado es entero.
  - Práctica: `log₉x − log₉(x − 4) = log₉(x − 5) + 4^(−0,5)`. Resultado: x = 6. Se descarta 10/3.
  - Examen 1: `log₄x − log₄(x − 3) = log₄(x − 5) + 4^(−0,5)`. Resultado: x = 6. Se descarta 5/2.
- **Probabilidad (6g):** acepta la fracción o el decimal con al menos tres cifras.
- **Integrales:** acepta `ln|x|` y hay un botón `|x|` en el teclado.
- **Integral definida con resultado exacto:** acepta el valor exacto (por ejemplo, e − 1) o redondeado a dos decimales.
- **Redacción:** se corrigieron la consigna de los goles (3.º), las explicaciones de límites, rectas y continuidad (6.º), el texto de los logaritmos (5.º) y los signos menos.

### Revisión de contenidos

**Hecha por el docente (30/11).**

### En prueba

- Recorrido con alumnos de prueba (30/11, en curso).
- Examen 2: ya cargado en la app (30/11), en prueba.

Si ya había respuestas registradas de la ecuación 1b anterior, quedan como estaban.

## Cómo se prueba

```bash
npm test          # pruebas automáticas
npm run dev       # probar en la computadora
npm run deploy    # revisar, compilar y publicar
```

El Examen 2 no está en el repositorio: se carga desde el panel del docente. Si cambia el archivo, hay que volver a cargarlo.

## Archivos del avatar

- `src/avatar/AvatarCard.jsx`: la ventanita.
- `src/avatar/position.js`: posición y límites de la pantalla.
- `src/avatar/rewards.js`: reglas, etapas, personajes y sus versiones; también la elección guardada (`cleanPref`, `savePrefs`, `loadPrefs`).
- `src/avatar/AvatarChooser.jsx`: «Elegí tu personaje» al ingresar. La lógica de guardado en la cuenta está en `src/account/store.js` (`chooseAvatar`) y `src/firebase/backend.js`.
- `public/avatar/`: imágenes (`capucha`, `capucha-gorra` y `capucha-puesta` son las tres opciones del chico de buzo; el resto son las de las chicas).
- `tests/avatar.test.js`: pruebas.

## Registro de pasos

| Fecha | Qué se hizo |
|---|---|
| 29/11 | Correcciones de contenidos, ecuación 1b con resultado entero y avatar móvil (publicado en GitHub, commit «avatar y correcciones»). |
| 30/11 | Botón de reiniciar corregido. Gorra y capucha. |
| 30/11 | Las dos chicas: seis versiones coloreadas, elección de personaje y de versión. |
| 30/11 | El avatar pasa a verse para los alumnos en las prácticas. |
| 30/11 | 2.ª tanda: zoom sobre la cara con el avatar cerrado (más grande), selector «Elegí tu personaje», elección guardada por cuenta, versiones sin accesorios generadas con `scripts/colorear_sin_accesorios.py` y ojos del pelo ondulado. |
| 30/11 | 3.ª tanda: avatar a la izquierda cuando hay margen, encuadre, panel y mirada más suave. |
| 30/11 | Ojos que siguen el mouse, el toque o el casillero activo (chico de buzo). Imágenes sin accesorios guardadas en `docs/avatar-fuentes/`, sin integrar. |
| 30/11 | 4.ª tanda (paso 7): «Elegí tu personaje» al ingresar en vez de en la primera práctica, elección guardada en la cuenta (`users/{uid}/ajustes/avatar`) con respaldo en el navegador, reglas de Firestore y pruebas. No cambia lo que se registra del progreso. |
| 30/11 | 5.ª tanda: ojos en todas las versiones que los muestran, corrección del recorte del iris, nombres Leo, Sofía y Ada, y paso al curso propio al elegir personaje. |
| 30/11 | 6.ª tanda: las respuestas y lo ganado por el avatar se guardan en la cuenta para seguir en otro dispositivo; reinicios, aviso de privacidad y reglas actualizados. |
| 30/11 | 7.ª tanda: revisión de contenidos hecha por el docente; Examen 2 cargado y en prueba; puntaje oculto sobre 100 y avisos en el panel docente. |
| 30/11 | 8.ª tanda: cuarto y último personaje (Alan), con tres versiones; selector en dos columnas. |
| 30/11 | 9.ª tanda: video de intro antes del ingreso (`src/intro/`, archivos en `public/intro/`): empieza sin sonido con botón «Activar sonido», «Saltar intro» y, al terminar, «Ingresar» (lleva a `#/cuenta`); una vez por sesión, `#/intro` la abre a pedido. El personaje principal del video pasa a ser Leo. No cambia lo que se registra. |
