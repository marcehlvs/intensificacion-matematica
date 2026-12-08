# Retomar el trabajo (nota de sesión)

Última actualización: 8 de diciembre de 2026 (hora de Argentina).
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
- **Pruebas:** `npm test` (472, al 8/12) y `npm run build` pasan. Pruebas de reglas: 253 de 254 pasaron el 7/12 por la noche (ver ESTADO.md).
- **Cerrado a los alumnos** (decisión del docente): herramientas de Mis cursos, «Mis notas» y el candado `boletinEscuela`, hasta probar con cuentas reales.

## Qué sigue (en este orden)
Revisado el 8/12: los pasos de diseño del 7/12 (candados por materia, pedido del preceptor con fecha límite, intensificación y nota final) **están en `main`** y la corrección de `boletinPublicado.reglas.js` ya se aplicó (commit «fix reglas»). `npm test` y `npm run build` pasan. Lo que falta es probarlos.
1. **Correr `npm run test:reglas` completo** (los commits «pedido calificaciones…» e «intensificacion» cambiaron `firestore.rules` y `tests-reglas/pedidos.reglas.js`) y **repetir `tests-reglas/estructura.reglas.js` solo** (el 7/12 se cerró el proceso en Windows, código 3221226505; si vuelve a pasar, avisar a Claude con el mensaje completo).
2. **Publicar (`npm run deploy`) y probar con cuentas reales:** QR (paso 15 de `ESTADO.md`), boletín publicado (paso 16), candados por materia, pedido de calificaciones con fecha límite e intensificación y final.
3. **Confirmar con la escuela** el caso de un cuatrimestre aprobado con 4 en diciembre o febrero (entra en el promedio de la final).
4. **Patches de la revisión del 8/12** (no tocan reglas): `0001` documentación al día, `0002` Panel docente → Alumnos compacto en el celular, `0003` asistencia compacta del preceptor y del docente de materia (con aviso de feriado). Pendientes de OK: `0004` solapas deslizables en el celular, sesión unificada en los paneles y limpieza de CSS (`--space-*`, `.h2`, `.bol-pend`); `0005` aviso cuando se abre un QR con una cuenta ya registrada (hoy el código se descarta sin avisar). Para `0004`: `.seg` está definida dos veces en `src/index.css` (un botón de otro control y el grupo de radios de Asistencia), y por eso la Asistencia de Mis cursos dibuja un marco alrededor de sus botones; `.seg-mini` ya lo anula.
5. A futuro: separar la cuenta administradora de la docente; subida de archivos (plan Blaze); ciclo lectivo y migración de notas viejas; avisos al celular.

## Qué leer según el tema
| Tema | Leer |
|---|---|
| QR de alumnos y familias | `docs/ROLES.md` («Ingreso por código»), `src/account/codigosLogic.js`, `CodigosPanel.jsx`, `FamiliasPorAprobar.jsx`, `tests-reglas/codigos.reglas.js` |
| Boletín oficial del curso y su publicación | `src/account/boletinOficialLogic.js`, `BoletinCurso.jsx`, `BoletinPublicado.jsx`, `tests-reglas/boletinPublicado.reglas.js` |
| Candados y mini boletín por materia (siguiente paso) | `docs/ROLES.md` («Boletín por materia…»), `src/account/miniBoletinLogic.js`, `MisNotas.jsx`, `tests-reglas/faltas.reglas.js` |
| Reglas de seguridad | `firestore.rules`, `tests-reglas/`, `docs/FIREBASE.md` |
| Modelo de referencia en C# | repo `proyecto-pagos-administracion`, rama `notas-boletin` |
