# Mejoras

Estado de las mejoras surgidas de la revisión del **08/12/2026**.
✅ hecho · ⚠️ hecho, falta probar reglas/pantallas · ⬜ pendiente

## Bloque 1: reglas y datos

| Fecha | Mejora | Estado | Se hizo el |
|---|---|---|---|
| 08/12/2026 | Un QR no sirve para más de una cuenta (alumno y familia) | ✅ | 08/12/2026 |
| 08/12/2026 | Pendientes y bajas no leen ni escriben en el curso | ✅ | 08/12/2026 |
| 08/12/2026 | Borrar un alumno limpia también los datos de la escuela | ✅ | 08/12/2026 |
| 08/12/2026 | El alumno no cambia su nombre; lo cambia el administrador | ✅ | 08/12/2026 |
| 08/12/2026 | Baja y borrado definitivo de alumno, docente, preceptor, directivo y familia | ✅ | 08/12/2026 |

## Bloque 2: antes de 2027

| Fecha | Mejora | Estado | Se hizo el |
|---|---|---|---|
| 08/12/2026 | Retirar «Notas», «Boletín» y «Asistencia» viejos de Mis cursos (`calificaciones`, `asistencia`) y mover escuela/distrito/turno a Estructura (admin y directivo) | ✅ | 08/12/2026 |
| 08/12/2026 | Decidir si el mini boletín muestra la nota final antes de que la apruebe el preceptor: sí la muestra (coincide con el boletín y marca «Revisada» al aprobarse) | ✅ | 08/12/2026 |
| 08/12/2026 | Quitar botón flotante «Mirá el video» de la portada y ubicar la tarjeta flotante de video (Mis cursos e Intensificación) a la derecha | ✅ | 08/12/2026 |
| 08/12/2026 | Pruebas automáticas en GitHub (`npm test`, `npm run test:reglas`, `npm run build`) | ✅ | 08/12/2026 |
| 08/12/2026 | Exportar notas y faltas como copia de seguridad al cierre de cuatrimestre | ✅ | 08/12/2026 |
| 08/12/2026 | Activar App Check de Firebase (primero en monitoreo) | ⚠️ | 08/12/2026 |
| 08/12/2026 | Alumno recursante en materias puntuales a contraturno (un solo boletín RITE con las materias adeudadas del año anterior) | ⬜ | — |

⚠️ App Check: soporte en código (`src/firebase/config.js`, `appCheckLogic.js`, `backend.js`) y guía paso a paso (`docs/FIREBASE.md`, sección 7) listos el 08/12/2026; queda pegar tu Site Key de reCAPTCHA v3 cuando la registres en la consola de Firebase.

## Bloque 3: orden y mantenimiento

| Fecha | Mejora | Estado |
|---|---|---|
| 08/12/2026 | Dividir `backend.js` por tema | ⬜ |
| 08/12/2026 | Dejar una sola guía en PDF | ⬜ |
| 08/12/2026 | `npm audit fix` (`websocket-driver`) | ⬜ |
| 08/12/2026 | Corregir «7 / 10» en el video (la app puntúa sobre 100) | ⬜ |

## Cómo circulan las notas y las faltas

- El docente carga las notas de su materia en `#/materias`; el preceptor aprueba la final en `#/preceptor` y esa va al boletín oficial.
- Mini boletín del docente: parciales, faltas de **su materia** y la misma nota final del boletín (con chip «Revisada» cuando el preceptor la aprobó).
- Boletín oficial: asistencia de **todo el año**, que carga el preceptor, y encabezado de escuela/distrito/turno configurado en Estructura.

## Límites del borrado

- La cuenta de ingreso (email) se elimina a mano en Firebase → Authentication.
- La baja de un alumno no lo saca de las listas del curso; para eso, quitarlo en Estructura.
