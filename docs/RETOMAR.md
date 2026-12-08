# Retomar el trabajo (nota de sesión)

Última actualización: 8 de diciembre de 2026, 07:08 (hora de Argentina).
Para retomar, decile a Claude: **«Leé `docs/RETOMAR.md`, `ESTADO.md` y la sección que corresponda de `docs/ROLES.md`, y seguimos desde "Qué sigue"»**. Si el tema es uno solo, usá la tabla «Qué leer según el tema».

## Para la próxima consulta (cómo seguir)
- **Dónde trabajamos:** repo **`marcehlvs/intensificacion-matematica`**, rama `main`. Es el único que se modifica.
- **En cuál nos fijamos:** repo **`marcehlvs/proyecto-pagos-administracion`**, rama `notas-boletin` (C#), **solo lectura**: se consulta para copiar el modelo, nunca se cambia. Se clona solo si el tema lo necesita (por ejemplo, cómo resolvía algo el boletín o las notas).
- **Hora de trabajo:** la última sesión cerró el **8/12/2026 a las 07:08 (Argentina)**. Quedó `main` con los patches 0001 a 0005 de la revisión del 8/12, el arreglo `hookTimeout` de las pruebas de reglas, el PDF de presentación 3 y el video «Novedades en el sitio» de Mis cursos (tarjeta flotante, no arranca solo; falta verla en un navegador y en el celular).
- **Qué decirle a Claude:** «Estamos en `marcehlvs/intensificacion-matematica` (rama `main`); el de referencia, solo lectura, es `proyecto-pagos-administracion` (`notas-boletin`). Leé `docs/RETOMAR.md`, `ESTADO.md` y la parte que corresponda de `docs/ROLES.md`, y seguimos desde "Qué sigue". Última sesión: 8/12/2026, 07:08.» Si ya hay cambios nuevos en GitHub, avisar: Claude trabaja sobre lo que clona.
- **Al terminar cada sesión**, Claude anota acá la fecha y la hora (hora de Argentina), qué quedó hecho y qué sigue.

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
- **Pruebas:** `npm test` (495, al 8/12) y `npm run build` pasan. **Reglas: 290 de 290 pasaron el 8/12** (la corrida completa dio 268 y las 22 de `directivo.reglas.js` pasaron corridas solas; en Windows la corrida completa a veces cierra el proceso de Node, código 3221226505, y se repite ese archivo solo; ver ESTADO.md). **Publicado el 8/12** (`npm run deploy` correcto).
- **Guía de presentación (PDF) 3.ª versión:** `Matematica-Intensificacion-guia-de-presentacion3.pdf`, generada con `scripts/guia_presentacion.py` (qué hay, qué se puede y qué no, alta por QR, circuito de calificaciones). Los PDF 1 y 2 quedan como historial.
- **Cerrado a los alumnos** (decisión del docente): herramientas de Mis cursos, «Mis notas» y el candado `boletinEscuela`, hasta probar con cuentas reales.

## Qué sigue (en este orden)
**Sesión del 8/12/2026 (tarde):** patches `0001` estética de Estructura → Cursos, `0002` borrado definitivo de cursos (regla nueva en `cursos`) y `0003` historial de cambios (colección nueva `historial`). Después de `git am`: `npm run test:reglas` (archivo nuevo `historial.reglas.js`) y `npm run deploy`. Probar: borrar el curso «Prueba» (darlo de baja, «Borrar definitivamente», escribir «BORRAR PRUEBA») y ver la línea en Ajustes → Historial.
Hecho el 8/12: las pruebas de reglas completas (290 de 290), `npm run deploy` y los patches de la revisión (`0001` documentación al día, `0002` Alumnos compacto, `0003` asistencia compacta, `0004` solapas deslizables, sesión unificada y limpieza de CSS, `0005` aviso al abrir un QR con una cuenta ya registrada).
1. **Probar con cuentas reales** (nada de esto se pudo ver todavía): QR (paso 15 de `ESTADO.md`), boletín publicado (paso 16), candados por materia, pedido de calificaciones con fecha límite e intensificación y final. **Mirar en un celular real** las pantallas nuevas a 375, 768 y 1280 px.
2. **Confirmar con la escuela** el caso de un cuatrimestre aprobado con 4 en diciembre o febrero (entra en el promedio de la final), la fecha límite de carga y quién publica el boletín.
3. **Ciclo lectivo y migración de las notas viejas** (`calificaciones`) a los periodos: es lo que más pesa para empezar 2027.
4. **Pantalla del pedido de notas parciales del directivo** (las reglas y la lógica ya están hechas).
5. A futuro: separar la cuenta administradora de la docente; avisos al celular o por correo; subida de archivos (plan Blaze).

## Qué leer según el tema
| Tema | Leer |
|---|---|
| QR de alumnos y familias | `docs/ROLES.md` («Ingreso por código»), `src/account/codigosLogic.js`, `CodigosPanel.jsx`, `FamiliasPorAprobar.jsx`, `tests-reglas/codigos.reglas.js` |
| Boletín oficial del curso y su publicación | `src/account/boletinOficialLogic.js`, `BoletinCurso.jsx`, `BoletinPublicado.jsx`, `tests-reglas/boletinPublicado.reglas.js` |
| Candados y mini boletín por materia (siguiente paso) | `docs/ROLES.md` («Boletín por materia…»), `src/account/miniBoletinLogic.js`, `MisNotas.jsx`, `tests-reglas/faltas.reglas.js` |
| Reglas de seguridad | `firestore.rules`, `tests-reglas/`, `docs/FIREBASE.md` |
| Presentar el proyecto a la escuela | `Matematica-Intensificacion-guia-de-presentacion3.pdf` y `scripts/guia_presentacion.py` (para actualizarla) |
| Modelo de referencia en C# | repo `proyecto-pagos-administracion`, rama `notas-boletin` |
