# Retomar el trabajo (nota de sesión)

Última actualización: 7 de diciembre de 2026, 22:30 (hora de Argentina).
Para retomar, decile a Claude: **«Leé `docs/RETOMAR.md`, `ESTADO.md` y la sección que corresponda de `docs/ROLES.md`, y seguimos desde "Qué sigue"»**. Si el tema es uno solo, usá la tabla «Qué leer según el tema».

## Repositorios
| Repo | Para qué | Cómo se usa |
|---|---|---|
| **https://github.com/marcehlvs/intensificacion-matematica** (rama `main`) | **Es el proyecto.** App React + Vite + Firebase: intensificación de los alumnos y la escuela completa (estructura, roles, QR, notas, boletín). | Claude lo clona, hace los cambios, corre `npm test` y `npm run build`, y entrega los cambios como **patch** (`git format-patch`). El docente los aplica con `git am` y después corre `npm run test:reglas` y `npm run deploy`. |
| **https://github.com/marcehlvs/proyecto-pagos-administracion** (rama `notas-boletin`) | **Referencia, solo lectura.** Proyecto ASP.NET MVC en C#: de ahí se copia el modelo (Asignatura, CursoAsignatura, Inscripción, periodos y notas, boletín). No se modifica. | Claude lo clona para consultar cómo resolvía cada cosa y adaptarlo a Firestore. |

Los demás repos del docente (`geometria-app`, `examen-ingreso`, `presentismo-5to`, etc.) **no** forman parte de este trabajo.

## Reglas de trabajo acordadas
- Las **reglas de Firestore** se cambian solo con el OK del docente, y cada cambio va con sus pruebas en `tests-reglas/`.
- Las pruebas de reglas **no corren en el entorno de Claude** (hace falta el emulador y Java): las corre el docente en su computadora (`npm run test:reglas`) y pasa el resultado.
- Cada paso actualiza `README.md`, `ESTADO.md` y `docs/ROLES.md`.
- Pantallas: responsive (375, 768 y 1280 px), todos los estados (cargando, vacío, error, éxito), accesibles y con los mismos componentes en toda la app.
- El docente trabaja a menudo desde el celular: respuestas cortas y patches ordenados (`0001`, `0002`…).

## Dónde estamos (resumen)
- **Hecho y en `main`:** estructura de la escuela; roles (familia, preceptor, directivo, docente de materia); **ingreso por QR** (códigos de un solo uso, lista del curso, hoja de QR, copiar enlace, aprobar familias); notas por materia con estados; **boletín oficial por curso** (vista previa, impresión, publicar con una **copia por alumno**); **alumno y familia leen el boletín publicado** (`BoletinPublicado.jsx`); avisos con «leído».
- **Pruebas:** `npm test` (464) y `npm run build` pasan. Pruebas de reglas: 253 de 254 pasaron el 7/12 por la noche (ver ESTADO.md).
- **Cerrado a los alumnos** (decisión del docente): herramientas de Mis cursos, «Mis notas» y el candado `boletinEscuela`, hasta probar con cuentas reales.

## Qué sigue (en este orden)
1. **Aplicar el patch de esta nota** (corrige `tests-reglas/boletinPublicado.reglas.js`: el lote usaba dos conexiones distintas) y volver a correr `npm run test:reglas`.
2. **Repetir `tests-reglas/estructura.reglas.js` solo** (en la corrida del 7/12 el proceso se cerró en Windows, código 3221226505; no fue una falla de reglas). Si se vuelve a cerrar, avisar a Claude con el mensaje completo.
3. **Publicar las reglas (`npm run deploy`) y probar con cuentas reales:** QR (paso 15 de `ESTADO.md`) y boletín publicado (paso 16).
4. **Hecho (7/12), falta probar:** candados por materia (parciales y asistencia por separado) y carga de notas parciales en «Mis materias». Aplicar el patch, correr `npm run test:reglas` y recién entonces `npm run deploy`.
5. **Hecho (7/12), falta probar:** pedido del preceptor a los docentes con «leído» y fecha límite informativa que pone el directivo. Aplicar el patch, `npm run test:reglas` y `npm run deploy`.
6. **Hecho (7/12), falta probar** (la regla vigente está en `docs/ROLES.md`). Texto anterior: si el 1.er cuatrimestre se aprobó en el año cuenta esa nota; si no, la de la **intensificación de diciembre**; la final pide aprobar los dos cuatrimestres. Hoy la app promedia solo con ambos entre 7 y 10.
7. A futuro: separar la cuenta administradora de la docente; subida de archivos (plan Blaze); ciclo lectivo y migración de notas viejas; avisos al celular.

## Qué leer según el tema
| Tema | Leer |
|---|---|
| QR de alumnos y familias | `docs/ROLES.md` («Ingreso por código»), `src/account/codigosLogic.js`, `CodigosPanel.jsx`, `FamiliasPorAprobar.jsx`, `tests-reglas/codigos.reglas.js` |
| Boletín oficial del curso y su publicación | `src/account/boletinOficialLogic.js`, `BoletinCurso.jsx`, `BoletinPublicado.jsx`, `tests-reglas/boletinPublicado.reglas.js` |
| Candados y mini boletín por materia (siguiente paso) | `docs/ROLES.md` («Boletín por materia…»), `src/account/miniBoletinLogic.js`, `MisNotas.jsx`, `tests-reglas/faltas.reglas.js` |
| Reglas de seguridad | `firestore.rules`, `tests-reglas/`, `docs/FIREBASE.md` |
| Modelo de referencia en C# | repo `proyecto-pagos-administracion`, rama `notas-boletin` |
