# Estado del proyecto

Última actualización: 8 de diciembre de 2026, 15:45 (hora de Argentina). Última corrida de reglas (8/12/2026, ~15:35): pasaron las **304 de 304 pruebas** en los 12 archivos (`npm run test:reglas`, incluidas bajas, códigos QR usados solo borrables con baja y `config/escuela` para `isStaff()`).

## Qué es
El sitio para gestionar los cursos de Matemática: 1.º A, 2.º A, 3.º A, 5.º A, 5.º B y 6.º B.
React + Vite, con Firebase (cuentas, Firestore y Hosting). Publicado en https://intensificacion-matematica.web.app

## Qué funciona
| Parte | Qué hace |
|---|---|
| Intensificación | Práctica, Examen 1 y Examen 2 por curso y cuatrimestre, con PDF y puntaje. Tarjeta flotante «Mirá el video» abajo a la derecha al entrar |
| Panel docente | Progreso, puntajes, ingresos, ocultar ejercicios y Examen 2. Alumnos: lista compacta (una fila por alumno, filtros plegados en el celular). En el celular, las solapas de los paneles se deslizan en una sola fila y la sesión (email y «Cerrar sesión») va arriba en todos |
| Avatar | Personaje que recupera el color con los aciertos |
| Mis cursos | El alumno ve su curso; el docente, los seis. Con la tarjeta flotante «Novedades en el sitio» abajo a la derecha (video de 41 s) cada vez que se entra a la sección. Las pantallas viejas de Notas, Asistencia y Boletín se retiraron el 08/12/2026 (unificadas en `#/materias`, `#/preceptor` y `#/directivo`) |

## Aprobación de alumnos
El alumno que se registra queda pendiente (`estado: 'pendiente'`) y ve solo «Esperando aprobación» hasta que el docente lo aprueba en Panel docente → Alumnos. Las cuentas anteriores (sin el campo) cuentan como aprobadas. Límite: la intensificación es código público de la página; lo que protegen las reglas es el Examen 2 y los datos de cada curso.

## La escuela completa: qué está hecho (7/12/2026)
Detalle, decisiones y modelo de datos en [docs/ROLES.md](docs/ROLES.md).
| Parte | Estado |
|---|---|
| Estructura (cursos, materias, docente por materia, inscripciones, preceptor, días de Educación Física, periodos y datos de escuela/distrito/turno para el boletín) | Hecha: Ajustes → Estructura y solapa Estructura de `#/directivo`. El directivo lee un directorio mínimo (nombre, curso y sección) que actualiza el docente con un botón, y tanto administrador como directivo editan el encabezado de la escuela (`config/escuela`). |
| Familias por invitación (CSV) y pantalla de la familia (`#/familia`) | Hechas. |
| **Ingreso por QR** (alumnos y familias) | Hecho: Códigos de ingreso (lista del curso, hoja de QR, copiar enlace, borrar sin usar) y Aprobar familias (directivo y docente). Falta probarlo con cuentas reales. |
| Docente de materia (`#/materias`): valoración, nota final y faltas de su materia | Hecho. Faltas de la materia: no van al boletín. |
| Preceptor (`#/preceptor`): asistencia del boletín con Educación Física, Aprobar notas, Boletín del curso | Hecho. Solo aprueba o avisa «revisar»; no corrige. |
| Directivo (`#/directivo`): faltas, notas finales y valoraciones, boletín del curso, estructura, aprobar familias, códigos | Hecho. Las notas parciales se piden con permiso del docente. |
| Estado de las notas (cargada, a revisar, aprobada) y mini boletín autorizado por materia | Hechos. |
| «Mis notas» del alumno (`#/mis-notas`) | Hecha y **cerrada** (`MIS_NOTAS_ABIERTO` y candado `miniBoletin`). Antes de abrirla, cada docente toca «Recalcular el resumen» en sus faltas. |
| Boletín oficial por curso (vista previa por alumno, impresión, publicar y despublicar) | Hecho. Solo entra lo que el preceptor aprobó. Si los días hábiles quedan vacíos, cargar el Calendario escolar. **Al publicar se guarda una copia por alumno** que leen el alumno y la familia aprobada cuando el curso está publicado y el candado `boletinEscuela` está abierto (`config/herramientas`). Para ver cambios hay que **publicar de nuevo**. |
| Historial de cambios (8/12) | Hecho, falta probar: Ajustes → Historial (solo el administrador). Registra estructura, roles del personal y boletín; no guarda notas, faltas ni nombres de alumnos o familias. Empieza vacío: lo anterior no figura. **Regla nueva** `historial`. |
| Borrado definitivo de un curso (8/12) | Hecho, falta probar: Estructura → Cursos → «Borrar definitivamente» en un curso de baja (solo el administrador; no se puede si tiene notas, faltas o boletín; pide escribir «BORRAR …»). **Regla nueva:** publicar con `npm run deploy` después de `npm run test:reglas`. |
| Cuentas de prueba | `node scripts/sembrar-pruebas.mjs` crea alumno, docente, preceptor y directivo de prueba con 1.º A armado. |

## En esta etapa (falta publicar y probar con cuentas reales)
| Parte | Alumno | Docente |
|---|---|---|
| Consultas | Pregunta y ve la respuesta | Responde, edita y borra |
| Entrega de trabajos | Entrega con texto o enlace https | Publica consigna y fecha, devuelve y ve quién falta |
| Alumnos | No la ve | Lista del curso, alumnos de prueba y CSV |
| Avisos | Ve los activos, generales y de su curso, con «Próximas fechas»; marca cada uno como leído (chip «Nuevo» y contador de sin leer) | Publica, edita, oculta y borra avisos generales o de un curso (Importante, Calendario, Aviso); en cada aviso ve «Leyeron X de N» con quién leyó (y cuándo) y quién no |
| Calendario escolar | No lo ve | Fechas de cada cuatrimestre y feriados por año, para los días hábiles del boletín |
| Material | Ve y abre el de su curso | Publica enlaces para uno o varios cursos, edita, oculta y borra |
| Actividades | Abre las apps de su curso | Elige cuáles se muestran en cada curso |
| Materias pendientes | Ve las suyas | Carga el año adeudado, marca aprobada con fecha y descarga CSV |
| Cuenta de prueba | Es un alumno que cambia de curso con un selector y ve también las herramientas cerradas | Crea `pruebas/{UID}` a mano; sus datos figuran como «prueba» |
| Ver como | No lo ve | Ficha de solo lectura de cada alumno (Alumnos → nombre) |

## Qué falta
1. **Boletín por materia y boletín oficial: diseño acordado el 7/12** (detalle y orden en [docs/ROLES.md](docs/ROLES.md)): (hecho el 7/12: alumno y familia leen el boletín completo cuando el preceptor lo publica); (hecho el 7/12, falta probar: el docente decide por materia si se ven **parciales y asistencias**); (hecho el 7/12, falta probar: el preceptor **pide las calificaciones desde la app** con «leído» del docente, y el directivo pone la fecha límite); (hecho el 7/12, falta probar) nota final con las intensificaciones (decidido: si el 1.er cuatrimestre se aprobó en el año cuenta esa nota; si no, la de la intensificación).
2. **Probar con cuentas reales** (reglas publicadas con `npm run deploy`): QR, aprobación de familias y boletín del curso.
3. **Separar la cuenta administradora de la docente**: hoy `admins/{UID}` es el administrador y la misma cuenta dicta clases; a futuro el administrador puede ser una cuenta técnica y el docente tener su rol.
4. **Subida de archivos y fotos** en las entregas: pendiente hasta pasar al plan Blaze (de pago por uso).
5. **Ciclo lectivo** para archivar cada año y empezar el siguiente, y **migración de las notas viejas** (`calificaciones`) a los periodos.
6. **Avisos al celular o por correo:** hoy no hay.

## Para tener en cuenta
- **Cuenta de prueba:** hay que crear `pruebas/{UID}` a mano en Firestore (ver docs/FIREBASE.md, 3 bis), publicar las reglas (`npm run deploy`) y correr `npm run test:reglas` en tu computadora (necesita Java). Sus datos no entran en las estadísticas del curso; se borran desde Panel docente → Alumnos → Ver detalle.
- **Roles encendidos:** Familia, Directivo, Preceptor y Docente están encendidos en `src/account/roles.js`; encender un rol no da acceso a nadie: el rol de cada cuenta lo asigna el docente principal (Ajustes → Roles, invitación de email o código QR). Con todas las herramientas cerradas, el alumno ve solo la intensificación.
- **Ver como** es de solo lectura y no prueba los permisos: para eso, la cuenta de prueba.
- Los roles nuevos cambian quién lee datos de menores: consultar con la escuela antes de dar de alta a familias y directivos. **Un QR sin vencimiento lo reclama el primero que lo escanea**: si se pierde un cuaderno antes de que el alumno ingrese, borrar el código sin usar y emitir otro.
- **Los alumnos todavía no ven Consultas, Entrega de trabajos, Asistencia, Notas, Boletín, Avisos, Material, Actividades ni Materias pendientes**: están cerradas (`open: false` en `src/cursos/data.js`) y las ve solo el docente. Para abrir una a los alumnos se cambia a `open: true` (y `SOLO_INTENSIFICACION` a `false`) y se publica; Consultas y Entregas piden además el paso 3 ter de docs/FIREBASE.md. Notas, además, no muestra nada hasta que el docente publica las notas del curso.
- **Reglas probadas con el emulador:** `npm run test:reglas` (10 archivos en `tests-reglas/`, 290 pruebas). Última corrida (8/12/2026, ~01:50): pasaron las **290 pruebas** (268 en la corrida completa y las 22 de `directivo.reglas.js` corridas solas, porque en Windows el proceso de Node se cerró con el código 3221226505 en ese archivo; antes le había pasado a `estructura.reglas.js`). `cursos.reglas.js` se cortaba por el tiempo de arranque del emulador y se arregló con `hookTimeout: 60000` en `vitest.reglas.config.js`. Reglas y aplicación publicadas el 8/12 (`npm run deploy` correcto). Falta probar con cuentas reales. Si un archivo se cierra en Windows, correrlo solo, por ejemplo `npx firebase-tools@15 emulators:exec --only firestore "vitest run -c vitest.reglas.config.js tests-reglas/directivo.reglas.js"`. Correrlo de nuevo antes de abrir algo a los alumnos y cada vez que cambien las reglas.
- **Candado en Consultas y Entregas:** las reglas dejan escribir al alumno solo si `config/herramientas` tiene `consultas` o `entregas` en `true` (se crea a mano; ver docs/FIREBASE.md, 3 ter). Hoy no existe: están cerradas. El docente y la cuenta de prueba no lo necesitan.
- **Política `SOLO_INTENSIFICACION`** (`src/sections.js`, en `true`): el alumno ve solo la intensificación, su cuenta y su progreso, aunque una herramienta tenga `open: true`. Para abrirlas hay que cambiar las dos cosas.
- Material: son enlaces; la app no controla quién abre el archivo. En Drive hay que compartirlo como «Cualquiera con el enlace».
- Actividades: **probar cada enlace antes de abrirla** (no se verificó que estén publicados). `MundialDeRacionales` y `MundialDeInecuaciones` tienen un `alumnos.json` en repositorios públicos: revisar que no tenga nombres reales.
- Materias pendientes: se ven en el boletín del alumno solo si tiene notas cargadas en ese ciclo. La pantalla muestra las de los alumnos que hoy están en el curso.
- Con ingreso abierto, cada alumno elige su curso al registrarse: revisar la lista de cada curso.
- Datos de menores: guardar lo mínimo y consultar con la escuela antes de cargar asistencia y notas.
- Asistencia: ausente y justificado valen 1 falta y tarde 1/4. El motivo es obligatorio en justificado y opcional en ausente. 1.º cuatrimestre = marzo a junio; 2.º = julio a diciembre (igual que la planilla de calificaciones). Los alumnos de prueba no se usan para tomar asistencia porque no se guardan.
- Notas **de Mis cursos** (las viejas de Matemática, colección `calificaciones`; las de la escuela siguen la regla del 7/12, ver docs/ROLES.md): la calificación de cada cuatrimestre es el promedio de las notas sueltas, salvo que se cargue a mano. La final se promedia sola solo si los dos cuatrimestres están entre 7 y 10 (regla del RITE del proyecto de boletines); la planilla de Excel promedia siempre, así que pueden dar distinto. Las reglas no revisan cada nota suelta (solo la cantidad y el tipo): lo revisa la app, y solo el docente escribe. Los alumnos no ven nada hasta que se publica.
- Boletín: es una hoja por alumno con la materia Matemática (una fila). «Días hábiles» son los del calendario escolar (lunes a viernes entre el inicio y el fin de cada cuatrimestre, sin feriados): **hay que cargar las fechas y los feriados en Calendario escolar**; sin eso quedan en blanco. Si la asistencia se toma solo los días de clase de Matemática, el resumen del curso va a marcar como «faltan» los demás días hábiles. Incluye las observaciones y, si hay, las materias pendientes. Se publica junto con las notas. El DNI no se guarda. Escuela, distrito y turno se guardan en `config/escuela`; las reglas nuevas hay que publicarlas con `npm run deploy`.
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
8. Como docente, completar escuela, distrito y turno en Boletín, abrir el boletín de un alumno con notas y asistencia cargadas, e imprimirlo («Guardar como PDF»): comprobar que entra en una hoja A4. Con el alumno, comprobar que ve su boletín solo después de publicar las notas.
9. Como docente, cargar en Calendario escolar las fechas de los cuatrimestres y un feriado. En Asistencia, elegir ese feriado y comprobar que avisa. En Boletín, comprobar que los días hábiles coinciden con el calendario.
10. Como docente, publicar un aviso general y otro de un curso (uno de tipo Calendario con fecha futura). Con la cuenta de un alumno de ese curso (después de abrir Avisos), comprobar que ve los dos; con un alumno de otro curso, que ve solo el general. Ocultar uno y comprobar que desaparece.
11. En Asistencia > Grilla del mes, tocar el número de un día, cambiar un casillero a J con motivo, guardar y comprobar que «Un día» muestra lo mismo.
12. Como docente, publicar un material para dos cursos. Con un alumno de uno de ellos (después de abrir Material), comprobar que lo ve y abre; con uno de otro curso, que no. Ocultarlo y comprobar que desaparece.
13. En Actividades de cada curso, abrir cada enlace. Quitar una, recargar y comprobar que sigue quitada.
14. En Materias pendientes, cargar una a un alumno de prueba, marcarla aprobada y volverla a pendiente. Escribir una observación en Notas, abrir el boletín e imprimirlo: comprobar que entra en una hoja A4. Con otro alumno, comprobar que no ve nada ajeno.
15. **Probar el ingreso por QR** (con un curso de prueba para no ensuciar uno real): en Estructura crear «1.º B» de prueba; en Códigos de ingreso elegirlo y cargar `Alumno Prueba; prueba` (más un hermano con la misma clave, si querés). Con **otra cuenta de Google** (no la docente ni las cuentas sembradas, que ya tienen perfil o rol: con una de esas la app avisa «Esta cuenta ya está registrada…» y no usa el código), abrir el enlace de «Copiar enlace» del alumno: debe entrar aprobado, con su nombre y su curso. Después abrir el enlace de la familia con una tercera cuenta: si el hijo todavía no ingresó, avisa que ingrese primero; si ya ingresó, queda «Esperando aprobación». Aprobarla en Aprobar familias y comprobar que la familia ve a su hijo. Al terminar, borrar al alumno de prueba en Panel docente → Alumnos y desactivar el curso.
16. **Probar el boletín publicado:** abrir el candado `boletinEscuela` en `config/herramientas` (docs/FIREBASE.md, el paso del candado). Como preceptor, aprobar notas de un curso y, en Boletín del curso, **Publicar boletín**. Con la cuenta del alumno (habilitar «Mis notas» o usar la cuenta de prueba) y con la familia aprobada de ese alumno, comprobar que ven **solo su hoja** y que la pueden imprimir. **Despublicar** y comprobar que dejan de verla. Con un alumno o una familia de otro curso, comprobar que no ven nada ajeno.


- 08/12/2026: baja y borrado definitivo de personas, y ajustes de reglas. Detalle en la sección «Mejoras» de este archivo.
- 08/12/2026 (Bloque 2, paso 1): retiradas las pantallas viejas de Notas, Asistencia y Boletín de «Mis cursos» (las reglas de `calificaciones` y `asistencia` se conservan para limpieza al borrar cuentas); datos de escuela, distrito y turno movidos a Estructura para administrador y directivo (`config/escuela` → `isStaff()`); quitado el botón «Mirá el video» de la portada y pasada la tarjeta flotante de video a la derecha en Mis cursos e Intensificación. Detalle en MEJORAS.md.
- 08/12/2026 (Bloque 2, paso 2): configurado GitHub Actions (`.github/workflows/ci.yml`, pruebas en `tests/ci.test.js`) para ejecutar `npm test`, `npm run build` y `npm run test:reglas` automáticamente en cada subida o Pull Request.
- 08/12/2026 (Bloque 2, paso 3): agregada la solapa **Copia de seguridad** en Panel docente → Ajustes y en `#/directivo` (`RespaldoPanel.jsx`, `respaldoEscolarLogic.js`, `exportarRespaldoEscolar` en `backend.js`, pruebas en `tests/respaldo_escolar.test.js`) para exportar por ciclo lectivo o por curso planillas CSV de notas, resumen y detalle diario de asistencia, y una copia completa en JSON.
- 08/12/2026 (Bloque 2, paso 4): preparado el soporte de **Firebase App Check (reCAPTCHA v3)** en `src/firebase/config.js`, `src/firebase/appCheckLogic.js` y `src/firebase/backend.js` (apagado hasta pegar `recaptchaSiteKey`, con token de debug automático en `localhost`; pruebas en `tests/app_check.test.js`) y documentada su activación en dos etapas (monitoreo → *Enforce*) en `docs/FIREBASE.md` (sección 7).
- 08/12/2026 (limpieza de documentos): `MEJORAS.md` se unió a este archivo; se quitaron `docs/RETOMAR.md`, `AvatarYMejoras.md` y las guías PDF 1 y 2.

## Mejoras
Surgidas de la revisión del **08/12/2026**. ✅ hecho · ⚠️ hecho, falta probar reglas/pantallas · ⬜ pendiente


### Bloque 1: reglas y datos

| Fecha | Mejora | Estado | Se hizo el |
|---|---|---|---|
| 08/12/2026 | Un QR no sirve para más de una cuenta (alumno y familia) | ✅ | 08/12/2026 |
| 08/12/2026 | Pendientes y bajas no leen ni escriben en el curso | ✅ | 08/12/2026 |
| 08/12/2026 | Borrar un alumno limpia también los datos de la escuela | ✅ | 08/12/2026 |
| 08/12/2026 | El alumno no cambia su nombre; lo cambia el administrador | ✅ | 08/12/2026 |
| 08/12/2026 | Baja y borrado definitivo de alumno, docente, preceptor, directivo y familia | ✅ | 08/12/2026 |

### Bloque 2: antes de 2027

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

### Bloque 3: orden y mantenimiento

| Fecha | Mejora | Estado |
|---|---|---|
| 08/12/2026 | Dividir `backend.js` por tema | ⬜ |
| 08/12/2026 | Dejar una sola guía en PDF | ✅ |
| 08/12/2026 | `npm audit fix` (`websocket-driver`) | ⬜ |
| 08/12/2026 | Corregir «7 / 10» en el video (la app puntúa sobre 100) | ⬜ |

### Cómo circulan las notas y las faltas

- El docente carga las notas de su materia en `#/materias`; el preceptor aprueba la final en `#/preceptor` y esa va al boletín oficial.
- Mini boletín del docente: parciales, faltas de **su materia** y la misma nota final del boletín (con chip «Revisada» cuando el preceptor la aprobó).
- Boletín oficial: asistencia de **todo el año**, que carga el preceptor, y encabezado de escuela/distrito/turno configurado en Estructura.

### Límites del borrado

- La cuenta de ingreso (email) se elimina a mano en Firebase → Authentication.
- La baja de un alumno no lo saca de las listas del curso; para eso, quitarlo en Estructura.
