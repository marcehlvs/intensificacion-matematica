# Avatar y mejoras

Qué estamos haciendo, en qué paso estamos y qué sigue.
Última actualización: 29 de noviembre de 2026.

## Prioridad

1. Que todos los temas de intensificación estén bien.
2. El avatar, sin descuidar lo anterior.

Este repositorio es público: acá no va el material privado (Examen 2) ni su contenido.

## La idea del avatar

Un personaje de cómic en blanco y negro que **recupera el color con los aciertos**. Es un reconocimiento, no una nota, y no hay ranking.

### Reglas

- Un ítem suma solo si está bien y no se abrió el desarrollo paso a paso en esa ronda.
- Cada ítem suma una sola vez y lo ganado no se pierde.
- El avance es por actividad.
- En los ejercicios de «elegí», cuentan solo los ítems que se piden.
- En los exámenes (más adelante) sumaría después de la corrección.

Orden en que aparece el color: pelo, rostro, capucha, mangas, campera, cierre e insignia, medio fondo y fondo completo.

## En qué paso estamos

**Paso 2: avatar de prueba, flotante.** Lo ve solo el docente y solo en las prácticas. Se guarda en el navegador: no usa Firebase y no cambia lo que se registra de los alumnos.

| Paso | Qué es | Estado |
|---|---|---|
| 1 | Primer personaje (chico de buzo), color por etapas y anteojos | Hecho |
| 2 | Avatar móvil y más chico | Hecho, falta probarlo con la app publicada |
| 3 | Gorra y capucha puesta | Sigue |
| 4 | Ojos que siguen el movimiento | Pendiente |
| 5 | Más personajes | Pendiente |
| 6 | Avatar para los alumnos | Pendiente |

### Paso 2: avatar móvil

- Es una ventanita chica que queda flotando (más chica en el celular).
- Se arrastra con el mouse o con el dedo. Con el teclado se mueve con las flechas.
- Recuerda dónde quedó y no se sale de la pantalla.
- Al tocarla se agranda y muestra el avance y la opción de anteojos. Al tocarla de nuevo se achica.
- Hace un pequeño salto cuando suma un acierto (no, si el equipo tiene activado «reducir movimiento»).
- En el celular se esconde mientras se escribe, para no tapar los botones. Tampoco sale al imprimir.

Se interpretó «móvil» como «se puede mover de lugar». Si la idea era que se mueva solo (animado), es un agregado aparte.

### Paso 3: gorra y capucha

Ya están las dos imágenes del mismo personaje y con el mismo encuadre. Falta:

- marcar las zonas de color de cada una (la gorra necesita su propio color);
- preparar las etapas de color de cada variante;
- ajustar las patillas de los anteojos cuando la capucha está puesta;
- agregar el selector: sin nada, gorra o capucha.

### Paso 4: ojos que siguen el movimiento

La idea: el avatar ya está en pantalla y, mientras se mueve el mouse, sus ojos lo siguen.

- **Dificultad:** baja a media.
- **Cómo:** sobre la imagen se dibujan el blanco de cada ojo, el iris y la pupila. El iris se desplaza hacia el puntero, con un tope para que no se salga del ojo.
- **En el celular** no hay mouse. Propuesta: que mire hacia donde se toca o hacia el casillero en el que se está escribiendo.
- **Imágenes nuevas:** no hacen falta. Cada personaje necesita que se marque dónde están sus ojos.
- **A cuidar:** que se vea natural con el avatar chico y con anteojos; que quede quieto si está activado «reducir movimiento»; que no distraiga al resolver.
- **Cómo avanzar:** primero una prueba con el chico de buzo. Si convence, se aplica a los demás.

### Paso 5: más personajes

Grupo elegido: chico de buzo (ya integrado), chico de camisa a cuadros, chico de pelo oscuro, chica de los poliedros, chica de la ciudad y una chica más.

Antes de integrarlos:

- Generar la chica que falta: anteojos, trenzas o pelo atado, buzo amplio, insignia de estrella de ocho puntas **con círculo**, fondo tranquilo de plano cartesiano, sin letras, números ni color.
- Unificar la insignia (brújula con anillo) en la chica de la ciudad y el chico de la camisa.
- Usar en todos el marco simple.
- Chico de la camisa: sacar la mancha gris cerca del ojo y destapar la insignia.
- Chica de los poliedros: corregir los poliedros del fondo, que no son geométricamente correctos.
- La imagen del chico del pizarrón queda afuera: las fórmulas no tienen sentido.

### Paso 6: alumnos

- Elegir personaje al registrarse.
- Guardar el personaje y el avance en la cuenta (requiere cambios en Firebase y en sus reglas).
- Sumar los exámenes después de la corrección.
- Decidir si el avance sigue siendo por actividad o se acumula.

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

### Pendiente de revisar

- Comparar 6.º año con un modelo de examen propio, si aparece. Es el único que no se armó a partir de un modelo.
- Que el docente lea las consignas en la app publicada.
- Probar con Firebase real y revisar los PDF.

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
- `src/avatar/rewards.js`: reglas y etapas.
- `public/avatar/`: imágenes.
- `tests/avatar.test.js`: pruebas.
