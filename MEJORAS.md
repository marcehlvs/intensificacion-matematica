# Mejoras

Estado de las mejoras surgidas de la revisión del **08/12/2026**.
✅ hecho · ⚠️ hecho, falta probarlo · ⬜ pendiente

## Bloque 1: reglas y datos

| Fecha | Mejora | Estado | Se hizo el |
|---|---|---|---|
| 08/12/2026 | Un QR no sirve para más de una cuenta (alumno y familia) | ⚠️ | 08/12/2026 |
| 08/12/2026 | Pendientes y bajas no leen ni escriben en el curso | ⚠️ | 08/12/2026 |
| 08/12/2026 | Borrar un alumno limpia también los datos de la escuela | ⚠️ | 08/12/2026 |
| 08/12/2026 | El alumno no cambia su nombre; lo cambia el administrador | ⚠️ | 08/12/2026 |
| 08/12/2026 | Baja y borrado definitivo de alumno, docente, preceptor, directivo y familia | ⚠️ | 08/12/2026 |

⚠️: las pruebas de lógica pasan, pero falta `npm run test:reglas` y probar las pantallas antes de publicar.

## Bloque 2: antes de 2027

| Fecha | Mejora | Estado |
|---|---|---|
| 08/12/2026 | Retirar «Notas», «Boletín» y «Asistencia» viejos de Mis cursos (`calificaciones`, `asistencia`): no llegan al boletín oficial | ⬜ a decidir |
| 08/12/2026 | Decidir si el mini boletín muestra la nota final antes de que la apruebe el preceptor (hoy puede) | ⬜ a decidir |
| 08/12/2026 | Pruebas automáticas en GitHub | ⬜ |
| 08/12/2026 | Activar App Check | ⬜ |
| 08/12/2026 | Exportar notas y faltas como copia de seguridad | ⬜ |

## Bloque 3: orden y mantenimiento

| Fecha | Mejora | Estado |
|---|---|---|
| 08/12/2026 | Dividir `backend.js` por tema | ⬜ |
| 08/12/2026 | Dejar una sola guía en PDF | ⬜ |
| 08/12/2026 | `npm audit fix` (`websocket-driver`) | ⬜ |
| 08/12/2026 | Corregir «7 / 10» en el video (la app puntúa sobre 100) | ⬜ |

## Cómo circulan las notas y las faltas

- El docente carga las notas de su materia; el preceptor aprueba la final y esa va al boletín oficial.
- Mini boletín del docente: parciales, faltas de **su materia** y la misma nota final del boletín.
- Boletín oficial: asistencia de **todo el año**, que carga el preceptor.

## Límites del borrado

- La cuenta de ingreso (email) se elimina a mano en Firebase → Authentication.
- La baja de un alumno no lo saca de las listas del curso; para eso, quitarlo en Estructura.
