# Estado del proyecto

Última actualización: 04/12/2026.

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

## Qué falta
1. **Asistencia:** tomarla por curso y fecha; el alumno ve la suya; exportar a CSV.
2. **Notas:** cargar calificaciones de las evaluaciones presenciales, separadas de los puntajes de práctica.
3. **Subida de archivos y fotos** en las entregas: pendiente hasta pasar al plan Blaze (de pago por uso).
4. Avisos del curso.
5. Material del curso.
6. Actividades (y enlaces a las otras apps: derivadas, integrales, estadística, geometría, función lineal).
7. Ciclo lectivo (2026, 2027…) para archivar cada año y empezar el siguiente.

## Para tener en cuenta
- Las reglas de Firestore de Consultas y Entregas **no se probaron con el emulador**: probarlas con cuentas de prueba antes de avisar a los alumnos.
- No hay avisos al celular ni por correo.
- Con ingreso abierto, cada alumno elige su curso al registrarse: revisar la lista de cada curso.
- Datos de menores: guardar lo mínimo y consultar con la escuela antes de cargar asistencia y notas.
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
