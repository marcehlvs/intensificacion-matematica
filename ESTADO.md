# Estado del proyecto

Última actualización: 05/12/2026 (Notas).

## Qué es
El sitio para gestionar los cursos de Matemática: 1.º A, 2.º A, 3.º A, 5.º A, 5.º B y 6.º B.
React + Vite, con Firebase (cuentas, Firestore y Hosting). Publicado en https://intensificacion-matematica.web.app

## Qué funciona
| Parte | Qué hace |
|---|---|
| Intensificación | Práctica, Examen 1 y Examen 2 por curso y cuatrimestre, con PDF y puntaje |
| Panel docente | Progreso, puntajes, ingresos, ocultar ejercicios y Examen 2 |
| Avatar | Personaje que recupera el color con los aciertos |
| Mis cursos | El alumno ve su curso; el docente, los seis |

## En esta etapa (falta publicar y probar con cuentas reales)
| Parte | Alumno | Docente |
|---|---|---|
| Consultas | Pregunta y ve la respuesta | Responde, edita y borra |
| Entrega de trabajos | Entrega con texto o enlace https | Publica consigna y fecha, devuelve y ve quién falta |
| Alumnos | No la ve | Lista del curso, alumnos de prueba y CSV |
| Asistencia | Ve la suya: inasistencias por cuatrimestre, días y motivos | Toma por curso y fecha (presente, ausente, tarde, justificado con motivo), resumen del curso y CSV |
| Notas | Ve las suyas cuando el docente las publica: notas, calificación de cada cuatrimestre, valoraciones, intensificación y final | Carga por alumno y ciclo lectivo (notas sueltas, valoración, diciembre y febrero), publica u oculta por curso y descarga la planilla CSV |

## Qué falta
1. **Boletín:** PDF con plantilla propia, que se publica por curso cuando el docente cierra las notas.
2. **Subida de archivos y fotos** en las entregas: pendiente hasta pasar al plan Blaze (de pago por uso).
3. Avisos del curso.
4. Material del curso.
5. Actividades (y enlaces a las otras apps: derivadas, integrales, estadística, geometría, función lineal).
6. Ciclo lectivo (2026, 2027…) para archivar cada año y empezar el siguiente.

## Para tener en cuenta
- **Los alumnos todavía no ven Consultas, Entrega de trabajos, Asistencia ni Notas**: están cerradas (`open: false` en `src/cursos/data.js`) y las ve solo el docente. Para abrir una a los alumnos se cambia a `open: true` y se publica. Notas, además, no muestra nada hasta que el docente publica las notas del curso.
- Las reglas de Firestore de Consultas, Entregas, Asistencia y Notas **no se probaron con el emulador**: probarlas con cuentas de prueba antes de avisar a los alumnos.
- No hay avisos al celular ni por correo.
- Con ingreso abierto, cada alumno elige su curso al registrarse: revisar la lista de cada curso.
- Datos de menores: guardar lo mínimo y consultar con la escuela antes de cargar asistencia y notas.
- Asistencia: ausente y justificado valen 1 falta y tarde 1/4. El motivo es obligatorio en justificado y opcional en ausente. 1.º cuatrimestre = marzo a junio; 2.º = julio a diciembre (igual que la planilla de calificaciones). Los alumnos de prueba no se usan para tomar asistencia porque no se guardan.
- Notas: la calificación de cada cuatrimestre es el promedio de las notas sueltas, salvo que se cargue a mano. La final se promedia sola solo si los dos cuatrimestres están entre 7 y 10 (regla del RITE del proyecto de boletines); la planilla de Excel promedia siempre, así que pueden dar distinto. Las reglas no revisan cada nota suelta (solo la cantidad y el tipo): lo revisa la app, y solo el docente escribe. Los alumnos no ven nada hasta que se publica.
- «Fuera de término» se marca comparando con las 23:59 de la fecha límite; la entrega igual se recibe.

## Cómo publicar
```
git pull
npm test
npm run deploy      # publica la app y las reglas
```

## Cómo probar esta etapa
1. Como docente, publicar un trabajo en un curso.
2. Con un alumno de prueba de ese curso, entregarlo y enviar una consulta.
3. Como docente, responder la consulta y devolver el trabajo.
4. Con un alumno de otro curso o distinto, comprobar que no vea nada de lo anterior.
5. Como docente, tomar asistencia de un curso (una ausencia, una tarde y un justificado con motivo), guardar, volver a abrir el día y corregir.
6. Con el alumno de ese curso, comprobar que ve solo su asistencia y sus inasistencias; con otro alumno, que no ve la de nadie más.
7. Como docente, cargar notas de un alumno (por ejemplo `7 8,5 6` en el 1.º cuatrimestre) y guardar. Con ese alumno comprobar que **todavía no ve nada**. Publicar las notas del curso y comprobar que ahora ve solo las suyas; ocultarlas y comprobar que dejan de verse.
