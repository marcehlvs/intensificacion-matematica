# Matemática – Intensificación y Mis cursos

Última actualización: 10 de diciembre de 2026, 08:38 (hora de Argentina).

Repositorio: https://github.com/marcehlvs/intensificacion-matematica

App React + Vite + Firebase (KaTeX para las fórmulas) para un docente de Matemática de secundaria: la **intensificación** que usan los alumnos, y **Mis cursos**, que se está extendiendo a la escuela completa (roles, familias, materias por curso, periodos y boletín). **Este es el único README**: el estado, el plan y la referencia al proyecto en C# están resumidos acá y detallados en los documentos enlazados.

Mejoras pendientes y hechas: [MEJORAS.md](MEJORAS.md).

## Contenido
1. [Los dos repositorios](#los-dos-repositorios)
2. [Estado de un vistazo](#estado-de-un-vistazo)
3. [Documentos del repo](#documentos-del-repo)
4. [Uso y publicación](#uso) · [Estructura](#estructura) · [Nombres de archivos](#nombres-de-archivos)
5. [Intensificación (lo que ven los alumnos)](#intensificación-lo-que-ven-los-alumnos)
6. [Mis cursos (herramientas del curso)](#mis-cursos-herramientas-del-curso)
7. [La escuela completa: roles, familias, materias y periodos](#la-escuela-completa-roles-familias-materias-y-periodos)
8. [Cuentas del docente](#cuentas-del-docente-y-crecimiento)
9. [Puntaje de los exámenes](#puntaje-de-los-exámenes) · [Seguir en otro dispositivo](#seguir-en-otro-dispositivo) · [Ocultar ejercicios](#ocultar-ejercicios) · [Avatar](#avatar-prueba) · [Botones que borran datos](#botones-que-borran-datos)
10. [Sistema de diseño](#sistema-de-diseño)
11. [Registro de cambios](#registro-de-cambios)

## Los dos repositorios
| | Repo | Para qué sirve |
|---|---|---|
| **Se trabaja acá** | `marcehlvs/intensificacion-matematica` (React + Vite + Firebase) | Todo el código, las reglas de Firestore y la documentación. |
| **Solo de referencia** | `marcehlvs/proyecto-pagos-administracion`, rama `notas-boletin` (ASP.NET Core MVC con Identity, C#) | De ahí salen las ideas y el modelo (cursos, materias, inscripciones, periodos, notas, boletín publicado, permisos por rol). **No se modifica y no se copia código C#**: se traduce a Firestore. Cuotas, pagos y Mercado Pago quedan fuera. |

Cómo se traduce el modelo del C# a Firestore:

| En el C# | Acá (Firestore) | Paso |
|---|---|---|
| Roles `Admin`, `Docente`, `Preceptor`, `Familia`, `Alumno` | `admins/{UID}` (docente principal), `roles/{UID}` (familia, directivo, preceptor, docente) | 1 y 3 |
| `Curso`, `Asignatura`, `CursoAsignatura` (con el docente), `Inscripcion` | `cursos`, `asignaturas`, `cursoAsignaturas`, `inscripciones` | 2 |
| `Alumno.FamiliaUserId` | `familias/{UID}.hijos` + `invitaciones/{email}` | 3 |
| `Periodo` (jerárquico), `Nota`, `NotaCalculadora` | `periodos`, `notasMateria`, `src/account/periodosLogic.js` | 4 |
| `BoletinPublicacion` | `boletinPublicaciones/{año_cursoId}` | 4 |
| Preceptor por curso, boletín con una fila por materia | `cursos.preceptorUid`, pantallas del preceptor y del docente por materia | 5 |

## Estado de un vistazo
Actualizado el 8 de diciembre de 2026, 16:10. Pruebas de reglas del emulador: **304 de 304** pasaron el 8/12 en los 12 archivos; `npm test`: **524**; integración continua en `.github/workflows/ci.yml`.

| Parte | Estado |
|---|---|
| Intensificación (práctica, Examen 1 y 2, PDF, puntaje, avatar, respaldo) | **En uso por los alumnos.** Publicada. |
| Mis cursos: consultas, entregas, alumnos, avisos (con «leído» por alumno), calendario, material, actividades, pendientes | Hecha, **cerrada a los alumnos** (`open: false` y `SOLO_INTENSIFICACION`). Solo la ve el docente. Las pantallas viejas de Notas, Asistencia y Boletín se retiraron el 08/12/2026 en favor del circuito de la escuela. |
| Aprobación de alumnos | Hecha. Quien se registra solo queda *pendiente* hasta que el docente lo aprueba. |
| Estructura de la escuela (cursos, materias, docente por materia, inscripciones, preceptor, Educación Física) | Hecha: Ajustes → Estructura y solapa Estructura del directivo. |
| Roles: familia por invitación (CSV), pantalla de la familia, docente de materia (`#/materias`), preceptor (`#/preceptor`), directivo (`#/directivo`) | Hechos y encendidos. |
| **Ingreso por QR** (alumnos y familias) | **Hecho:** códigos de un solo uso, lista del curso, hoja de QR para imprimir, copiar enlace, aprobar familias. Falta probarlo con cuentas reales. |
| Notas por materia, estados (cargada, revisar, aprobada), mini boletín y «Mis notas» del alumno | Hechos; «Mis notas» **cerrada** (candado). |
| **Boletín oficial por curso** (preceptor y directivo) | Hecho: vista previa por alumno, impresión, publicar (copia por alumno) y despublicar. **Alumno y familia lo leen** (Mis notas y pantalla de la familia) solo con el curso publicado y el candado `boletinEscuela` abierto. |
| Boletín por materia, candados de parciales y asistencia, pedido del preceptor a los docentes con fecha límite, intensificación y nota final | **Hechos** (7 y 8/12), publicados; falta probarlos con cuentas reales. |

**Regla de oro:** nada nuevo se ve ni se escribe desde la cuenta de un alumno hasta que se abra a propósito. Las pruebas con el emulador (`npm run test:reglas`, hay que correrlas en tu computadora, necesita Java) son lo primero que se corre antes de abrir algo. Detalle y pasos para probar: [ESTADO.md](ESTADO.md).

## Documentos del repo
| Archivo | Qué hay |
|---|---|
| **README.md** | Este documento: visión general, estado, estructura y funciones. |
| [ESTADO.md](ESTADO.md) | Qué funciona, qué falta, lo que hay que tener en cuenta y cómo probar cada etapa. |
| [docs/ROLES.md](docs/ROLES.md) | Plan de la escuela completa: roles, decisiones, modelo de datos, fases, reglas y pruebas de cada paso. |
| [docs/FIREBASE.md](docs/FIREBASE.md) | Cómo configurar y publicar Firebase, abrir herramientas a los alumnos y revisar las reglas. |
| [AvatarYMejoras.md](AvatarYMejoras.md) | Estado y reglas del avatar. |
| [JUEGO.md](JUEGO.md) | Modo aventura (juego de la intensificación, prototipo oculto): cómo se juega, decisiones, avances y próximos pasos. |
| `Matematica-Intensificacion-guia-de-presentacion3.pdf` | **Guía para presentar el proyecto (3.ª versión, 08/12/2026):** qué hay, qué se puede y qué no, cómo se da de alta con el QR y cómo circulan las calificaciones. Se genera con `scripts/guia_presentacion.py`. |
| [CLAUDE.md](CLAUDE.md) | Instrucciones de trabajo: qué repo se modifica y cuál es solo referencia. |

## Uso
```
npm install
npm run dev      # desarrollo
npm test         # pruebas del corrector, los cursos (consultas, trabajos, asistencia y notas) y las cuentas
npm run test:reglas   # reglas de Firestore con el emulador, de todas las colecciones (necesita Java; ver docs/ROLES.md)
npm run build    # genera /dist
npm run preview  # prueba lo compilado (index.html ya no se abre con doble clic)
```

### Publicar
La app se publica en Firebase Hosting: ver [docs/FIREBASE.md](docs/FIREBASE.md).
Después de cada cambio: `npm run deploy` (verifica la configuración, prueba, compila y publica).

## Estructura
- `src/sections.js`: lista de secciones (portada y menú).
- `src/intensificacion/`: sección de intensificación `data/courses.js` define cursos y secciones, `data/1A.js` el contenido y `engine/` la corrección y los gráficos.
- `src/avatar/`: el avatar que recupera el color (prueba); las imágenes están en `public/avatar/`.
- `src/cursos/`: Mis cursos. Cada herramienta tiene su pantalla (`Consultas.jsx`, `Trabajos.jsx`, `Alumnos.jsx`, `Avisos.jsx`, `Calendario.jsx`, `Material.jsx`, `Pendientes.jsx`, `Actividades.jsx`) y su lógica sin Firebase en un archivo aparte (`consultasLogic.js`, `entregas.js`, `avisosLogic.js`, `calendarioLogic.js`, `asistenciaLogic.js`, `materialLogic.js`, `pendientesLogic.js`), que es lo que prueban los tests. `Boletin.jsx` conserva `BoletinSheet` y `usePrint` para el boletín oficial. `data.js` lista las herramientas y cuáles están habilitadas (`ready`).
- `src/account/EstructuraPanel.jsx` y `estructuraLogic.js`: la estructura de la escuela (cursos, materias, docentes, inscripciones y encabezado de escuela/distrito/turno para el boletín). `FamiliasPanel.jsx` y `familiasLogic.js`: invitaciones por email y vínculo familia–hijos.
- `src/firebase/backend.js`: el único archivo que habla con Firebase. `firestore.rules`: las reglas de acceso de cada colección.
- `src/video/`: la tarjeta flotante compartida (`TarjetaVideo.jsx`, ubicada abajo a la derecha) que usan las novedades de Mis cursos (`Novedades.jsx`, `novedadesData.js`) y «Mirá el video» en Intensificación (`ComoFuncionaTarjeta.jsx`, `comoFuncionaData.js`), y la pantalla completa compartida (`PantallaCompleta.jsx`, `pantalla.js`). Los archivos están en `public/video/` y `public/novedades/`.
- `src/shared/Rich.jsx`: fórmulas entre `$...$` (LaTeX). Un signo de pesos va escapado: `\$450`.
- `src/account/boletinOficialLogic.js`: boletín oficial por curso (paso 1, solo lógica): una fila por materia con valoración preliminar y calificación de cada cuatrimestre, año, diciembre y febrero, y las inasistencias del boletín por cuatrimestre; solo entra lo que el preceptor aprobó. Paso 2: `src/account/BoletinCurso.jsx`, solapa «Boletín del curso» del preceptor y del directivo (vista previa con todas las materias, impresión y publicar/despublicar por curso y año; `hojasBoletin` entrega días hábiles e inasistencias como `t1/t2`, que es lo que lee la hoja). Falta la lectura de alumno y familia.
- `src/account/periodosLogic.js`: periodos jerárquicos, notas por materia, pedidos de parciales del directivo y publicación del boletín (paso 4): ids, validaciones, `consolidated()`, `finalDoc()` y `legacyToNotes()`.
- `tests/` (lógica, `npm test`) y `tests-reglas/` (reglas de Firestore con el emulador, `npm run test:reglas`).

## Nombres de archivos
Windows y macOS no distinguen mayúsculas. Si dos archivos de una carpeta se llaman igual salvo por las mayúsculas o la extensión (por ejemplo `Asistencia.jsx` y `asistencia.js`), `import Asistencia from './Asistencia'` puede leer el equivocado y el build falla con «"default" is not exported». Por eso la pantalla es `Asistencia.jsx` y su lógica `asistenciaLogic.js`. `tests/nombres.test.js` falla si se repite el problema.

## Intensificación (lo que ven los alumnos)
- **Intensificación** (`#/intensificacion`): recuperación de contenidos adeudados y acreditación de cuatrimestres pendientes. Organizada por curso (1.º a 6.º), sección y cuatrimestre: una práctica (modelo), el Examen 1 y el Examen 2, cada uno con botón «Descargar PDF» (hoja para resolver, sin respuestas; `engine/Printable.jsx`). Cursos: 1.º A, 2.º A, 3.º A, 5.º A y B (mismo contenido) y 6.º B. El **Examen 2 no está en el código**: vive en Firestore, lo ve solo el docente y este decide cuándo habilitarlo para cada curso (ver docs/FIREBASE.md).
- **Ingreso obligatorio con email**: el alumno completa su perfil (nombre, curso y sección; el curso después solo lo cambia el docente), ve el material de su curso (más las materias de otros años que el docente le habilite) y ve su progreso por tema (`#/progreso`) y el docente (`#/docente`) ve el de cada curso, los ingresos, los PDF y el Examen 2 (que habilita o esconde por curso).

## Mis cursos (herramientas del curso)
`#/cursos`: el espacio de cada curso (1.º A, 2.º A, 3.º A, 5.º A, 5.º B y 6.º B). El alumno ve el suyo; el docente, todos. Todo lo que guarda datos necesita las cuentas de Firebase y las reglas publicadas (`npm run deploy`). El detalle de qué está hecho y qué falta está en [ESTADO.md](ESTADO.md). **Los alumnos no ven ninguna herramienta nueva hasta que se abra**: en `src/cursos/data.js` cada una tiene `open: false` (solo el docente la ve) y se pasa a `open: true` cuando está probada con cuentas de prueba y lista para los alumnos. Además rige la política `SOLO_INTENSIFICACION` (`src/sections.js`, hoy en `true`): mientras esté así, el alumno ve solo la intensificación, su cuenta y su progreso, aunque una herramienta esté en `open: true`; para abrirlas a los alumnos hay que cambiar las dos cosas. **Consultas y Entrega de trabajos** (las dos herramientas donde el alumno escribe) tienen además un candado en las reglas: el alumno solo puede escribir ahí si el documento `config/herramientas` tiene `consultas` o `entregas` en `true` (se crea a mano en la consola; ver [docs/FIREBASE.md](docs/FIREBASE.md), 3 ter). El docente y la cuenta de prueba no lo necesitan.
  - **Consultas**: el alumno pregunta y solo él y el docente ven la consulta y la respuesta. El docente responde entrando al curso; en la lista de cursos se ve cuántas faltan. Colección `consultas`.
  - **Entrega de trabajos**: el docente publica la consigna con fecha límite; el alumno entrega con texto o con un enlace `https://` y puede cambiarla hasta que haya devolución. «Fuera de término» se marca comparando con las 23:59 de la fecha límite (la entrega igual se recibe). El docente devuelve y ve quién falta. Colecciones `trabajos` y `entregas`.
  - **Alumnos** (solo docente): lista del curso, alumnos ficticios (no se guardan en ningún lado) y descarga en CSV. Cada nombre abre su **ficha «Ver como»**, de solo lectura: perfil, qué herramientas ve hoy y cuáles tiene cerradas, materias pendientes, entregas, consultas y práctica (las notas, las faltas y el boletín van por el circuito de la escuela). No prueba los permisos de un alumno: para eso está la cuenta de prueba.
  - **Materias pendientes**: Matemática de años anteriores que el alumno todavía debe. El docente la carga con una observación opcional y la marca aprobada con su fecha (o la vuelve a pendiente), y descarga el CSV. No depende del ciclo lectivo. El alumno ve las suyas. Colección `pendientes`, un documento por alumno y año adeudado.
  - **Calendario escolar** (solo docente): el inicio y el fin de cada cuatrimestre y los feriados y puentes del ciclo lectivo, que se cargan a mano una vez por año (los puentes se deciden a fin del año anterior, así que nada se calcula solo). Es el mismo para todos los cursos y con él se cuentan los días hábiles del boletín oficial. Colección `calendario`, un documento por año.
  - **Avisos**: tres tipos, como en el proyecto de pagos y boletines: Importante, Calendario (lleva una fecha y aparece en «Próximas fechas» mientras no pase) y Aviso. Cada uno es **general** (lo ven todos los cursos) o **de un curso**. El docente los publica, edita, oculta y borra; el alumno ve los activos generales y los de su curso. Colección `avisos`. **Lecturas:** el alumno toca «Marcar como leído» (colección `lecturas`, un documento `aviso_alumno`, inmutable); el docente ve en cada aviso quién leyó y quién no entre los alumnos aprobados del curso (la cuenta de prueba aparece si leyó, pero no cuenta como faltante). Candado `lecturas` en `config/herramientas` (la cuenta de prueba no lo necesita). En el celular, las herramientas del curso van en grilla de 2 columnas para evitar el scroll largo.
  - **Novedades en el sitio** (`src/video/Novedades.jsx`, `src/video/novedadesData.js`, videos en `public/novedades/`): tarjeta flotante azul abajo a la derecha que **aparece cada vez que se entra a Mis cursos** (lista, curso o herramienta). Se toca para abrir una ventana con el video de 41 s (1080 px en pantallas grandes, 720 px en el resto; no se descarga hasta abrirla y **no arranca solo**, porque los navegadores bloquean el sonido automático y a quien la usa todos los días le cansaría). Tiene botones para saltar a cada tema (Roles, QR, Asistencia, Boletín, Celular, Detalles), pantalla completa, alternativa en texto para lectores de pantalla y un estado de error. Se puede ocultar con la «×» (queda un botón redondo) y vuelve completa la próxima vez que se entra. Tiene **estilo propio** (`.nov-*` en `src/index.css`: azul, amarillo y blanco de la lámina del video), compartido con la tarjeta de Intensificación. Para cambiar el video: reemplazar los cuatro archivos de `public/novedades/` y ajustar la duración y los segundos de cada tema en `novedadesData.js`. Pruebas en `tests/novedades.test.js`.
  - **Material**: programa, apuntes y trabajos prácticos como enlaces `https://` (Drive, etc.), para uno o varios cursos. El docente publica, edita, oculta y borra; el alumno ve solo el de su curso. Quien tenga el enlace puede abrirlo: no cargar exámenes ni respuestas. Colección `material`.
  - **Actividades**: enlaces a las otras apps, repartidas por curso. El docente quita o agrega desde la pantalla (`config/actividades`). La lista de apps está en `src/cursos/actividadesData.js`. Lo que se resuelve en ellas no queda registrado acá.

## La escuela completa: roles, familias, materias y periodos
La idea es llevar a este proyecto (React + Firebase) lo que ya hace el de pagos y boletines en C# (rama `notas-boletin`): https://github.com/marcehlvs/proyecto-pagos-administracion. El detalle, el modelo de datos y las fases están en [docs/ROLES.md](docs/ROLES.md). Lo decidido:
- **Cuentas:** el **alumno se registra solo y queda pendiente hasta que el docente lo aprueba** (campo `estado` en `users/{UID}`; sin el campo, cuenta como aprobado). **Familia, docente, preceptor y directivo los habilita el administrador cargando antes su email y su rol**; después ingresan ellos con su cuenta. Nadie se asigna un rol ni pide aprobación.
- **Familia:** siempre vinculada a uno o más hijos. El vínculo lo carga el administrador; la familia nunca lo elige.
- **Directivo** (el `Admin` del C#): arma la escuela. **Cada curso tiene sus materias, cada curso sus alumnos y cada materia su docente**; los docentes comparten alumnos y cada uno carga solo lo de sus materias. **Preceptor:** los cursos a su cargo (asistencia, publica boletines).
- **Intensificación y nota final (7/12/2026):** se cargan en «Mis materias»; cursada con 7, diciembre y febrero con 4, final calculada y aprobada por el preceptor. Regla completa en `docs/ROLES.md`.
- **Pedido de calificaciones (7/12/2026):** el preceptor las pide desde «Aprobar notas» y ve quién leyó y cuántas hay cargadas; el directivo pone una fecha límite informativa por cuatrimestre. Se corrigió además la lectura de notas y faltas todavía sin cargar para cuentas de preceptor y docente.
- **Candados por materia (7/12/2026):** el docente decide por separado si alumnos y familias ven las **notas parciales** y la **asistencia** de su materia (además de la casilla principal del mini boletín). Las parciales se cargan en «Mis materias»; el alumno lee su copia en `notasParciales` y ya no puede leer `notasMateria`. Reglas nuevas: `npm run test:reglas` y `npm run deploy`.
- **Preceptor, docente y directivo** (decidido el 6/12/2026, detalle en [docs/ROLES.md](docs/ROLES.md), «Circuito de notas y faltas»): cada preceptor tiene a cargo **tres años** (1.º a 3.º o 4.º a 6.º). **El docente** carga por cuatrimestre la valoración y la nota final de su materia y las faltas de su materia (no van al boletín) y ve un **mini boletín** informativo que el alumno y la familia ven solo cuando él lo autoriza. **El preceptor** carga la asistencia del boletín y **solo aprueba** lo del docente (si algo está mal, le avisa para que lo revise; no corrige). **Las faltas** se calculan como en el C# (`AsistenciaCalculadora`): día con Educación Física, falta de clase ½ y de EF ½; tarde de clase ¼; tarde en EF no suma. **El directivo** ve todas las faltas, notas finales y valoraciones, sin cargar nada. Cada nota final tiene estado (cargada, a revisar, aprobada) y el mini boletín de cada materia lo autoriza el docente (candado `miniBoletin`, cerrado hasta tener la pantalla del alumno). **«Mis notas» (`#/mis-notas`) hecha para el alumno y cerrada** (`MIS_NOTAS_ABIERTO` en `src/sections.js` más el candado `miniBoletin`): ve las materias que su docente autorizó, sin esperar al preceptor; las faltas salen de `resumenFaltasMateria`, que el docente mantiene al cargar faltas (ver docs/FIREBASE.md, 3 quinquies). **Familia (`#/familia`) hecha**: elige a su hijo y ve su mini boletín; el vínculo con los hijos lo carga la escuela por invitación de email, que se reclama sola al ingresar.
- **Periodos jerárquicos**, para primaria y secundaria: parcial (nota suelta), trimestre o cuatrimestre (promedio de sus parciales, o la nota cargada a mano, que gana) y anual. **La nota final de la escuela** sigue la regla del 7/12 (`finalCalculada`: cursada con 7, diciembre y febrero con 4; ver «Intensificación y nota final»). La regla anterior (promediar solo con los dos periodos entre 7 y 10) queda en `consolidated` de `periodosLogic.js`, que ninguna pantalla usa, y en las notas viejas de Mis cursos (`calificaciones`).
- **Publicación del boletín por curso y año**, como en el C#. Familia y alumno ven solo lo suyo y solo lo publicado.
- **Paso 4 (periodos, notas por materia y boletín publicado):** colecciones nuevas `periodos`, `notasMateria`, `notasFinales`, `solicitudesNotas` y `boletinPublicaciones` (el directivo ve las notas finales de cada cuatrimestre y las parciales solo si el docente de la materia las autoriza) que **conviven con `calificaciones`** (dos cuatrimestres fijos, lo que usa hoy la app) sin tocarla. Alumnos y familias no ven nada hasta abrir el candado `boletinEscuela` (`config/herramientas`) **y** publicar el boletín del curso. Detalle, diferencias con el C# y lo que falta en [docs/ROLES.md](docs/ROLES.md), «Paso 4».
- Cada paso se hace primero en las **reglas de Firestore, con sus pruebas en el emulador** (`npm run test:reglas`, en tu computadora), y después en la pantalla. Estado de las pruebas de reglas: ver ESTADO.md.

**Boletín por materia y boletín oficial (diseño acordado el 7/12/2026; detalle en [docs/ROLES.md](docs/ROLES.md)).**
- **Cada docente arma el boletín de su materia** y lo ven alumno y familia: valoración preliminar y calificación de cada cuatrimestre, la fecha límite de carga y, si el docente lo permite, las notas parciales; en el 2.º cuatrimestre, también la nota final si aprobó los dos. La intensificación de diciembre del 1.er cuatrimestre, si la aprueba, deja aprobado ese cuatrimestre, y para la nota final cuenta la nota de esa intensificación (si aprobó en el año, la del año).
- **El docente decide por materia si familias y alumnos ven las calificaciones parciales y las asistencias** de su materia.
- **El preceptor** carga la asistencia de todo el año, **solicita las calificaciones** para el boletín oficial (idea: pedido desde la app y aviso a cada docente con «leído»), aprueba (no corrige) y, cuando da el visto bueno, las notas pasan solas al boletín general del curso, que **publica**. Alumno y familia ven el boletín completo cuando el preceptor lo publica.
- **El directivo** ve boletines, cuatrimestres y notas finales; las parciales solo si el docente lo permite.

**Ingreso por código (QR del cuaderno de comunicaciones, 7/12/2026).** Alumnos y familias entran escaneando un QR con un código de un solo uso (sin contraseña, sin vencimiento) e ingresan con Google o email. El alumno queda aprobado en su curso; la familia queda pendiente hasta que el directivo o el docente la aprueban (solapa «Aprobar familias» de `#/directivo`). Docentes, preceptores y directivos siguen por invitación de email. Detalle y riesgos en `docs/ROLES.md`; la carga de la lista del curso y la hoja de QR están en la solapa «Códigos de ingreso».

## Cuentas del docente y crecimiento
Hay tres tipos de cuenta: el **docente** (existe `admins/{su UID}`, que se crea a mano desde la consola), los **alumnos** (con el email verificado) y la **cuenta de prueba**, un alumno con `pruebas/{su UID}` (también a mano) que ve las herramientas cerradas y cambia de curso desde un selector para probar cada una con las reglas de un alumno; sus datos figuran como «prueba» y no entran en las estadísticas. El plan de roles (familia, directivo, preceptor y otros docentes) está en [docs/ROLES.md](docs/ROLES.md). Las reglas usan `isTeacher()` en un solo lugar para todo lo que escribe el docente. Si más adelante lo usan otros docentes, preceptores o directivos, ese es el punto donde se agregan los roles: por ejemplo, ausencias a Educación Física solo para preceptores y boletines para preceptores y directivos. Las notas ya guardan la materia (`subject`) para poder sumar otras, y el boletín tiene una fila por materia.

## Puntaje de los exámenes
Al corregir el Examen 1 o 2, el alumno ve «Examen corregido» y el puntaje queda oculto, junto con la corrección, hasta que toca **Ver mi puntaje**.
- Sobre 100: todos los ejercicios visibles valen lo mismo y, dentro de cada uno, sus ítems (`scoreOf` en `engine/check.js`). Un ítem suma entero o no suma. En los de «elegí» cuentan solo los pedidos.
- En el panel docente, solapa **Notas**: puntaje de cada alumno, si ya lo vio, filtro por curso y planilla CSV. Los nuevos se marcan, con un contador en la solapa y en el ícono de la cuenta, hasta marcarlos como leídos. Es un aviso dentro de la app: no se mandan correos ni notificaciones al celular.
- Queda registrada la **primera corrección** (`users/{uid}/notas/{actividad}`); las reglas no dejan que el alumno la cambie. Si repite el examen ve el puntaje de ese intento, pero el del panel no cambia.
- Un examen corregido antes de este cambio llega al panel cuando el alumno lo vuelve a abrir.
- El puntaje se calcula en el dispositivo del alumno y el Examen 1 viaja con la página: alguien con conocimientos técnicos podría alterarlo. «Mi progreso» muestra porcentajes por tema aunque no se haya abierto el puntaje.
- Las pruebas del docente no generan avisos. Necesita las reglas publicadas.

## Seguir en otro dispositivo
Las respuestas de intensificación y lo ganado por el avatar se guardan en el navegador y en la cuenta (`users/{uid}/respaldo/{actividad}`), para alumnos y docente. La lógica para combinarlos está en `src/account/backup.js`.
- Se sube un instante después de cada cambio y al salir de la pestaña. Se baja al ingresar, al volver a la pestaña y al recuperar la conexión (no es en vivo mientras las dos pantallas están a la vista).
- Si hubo cambios en los dos dispositivos, se juntan; en un mismo casillero gana el dispositivo que está sincronizando.
- «Empezar de nuevo» vale para todos los dispositivos y no borra lo ganado por el avatar.
- Lo resuelto antes de este cambio se sube la primera vez que se abre la app en el dispositivo donde está.
- El panel docente no muestra las respuestas, aunque las reglas permiten leerlas a la cuenta docente (lo necesita para borrarlas al eliminar un alumno) y quien administra el proyecto las puede ver en la consola de Firebase.
- La posición de la ventanita sigue solo en el navegador.
- Necesita las reglas publicadas (`npm run deploy`).

## Ocultar ejercicios
En el panel docente, solapa **Ajustes → Ejercicios**, se muestra u oculta cualquier ejercicio de cualquier curso y cuatrimestre. Un ejercicio oculto desaparece de la Práctica, el Examen 1 y el Examen 2 (y de los PDF) y deja de contar en el avance y en las métricas; los resultados ya guardados no se pierden. La lista se guarda en Firestore (`config/ocultos`); mientras no se guarde ninguna, rige la inicial de `src/intensificacion/data/hidden.js` (5.º A y B, 2.º cuatrimestre, ejercicio 4). Siempre queda al menos un ejercicio visible por cuatrimestre.

## Avatar (prueba)
Un personaje en blanco y negro que recupera el color con los aciertos. Lo ven los **alumnos** (y el docente) en las **prácticas y en los exámenes**; lo ganado y el personaje elegido se guardan en la cuenta y no cambia lo que se registra de los alumnos. En la práctica suma al comprobar cada ítem; en el examen, **al corregirlo**. **Cada personaje lleva su propio avance en cada actividad**: al cambiar, el nuevo arranca sin color y el anterior conserva lo suyo. El alumno empieza con el que elige al ingresar y **desbloquea uno más al completar** (todas las mejoras, con cualquier personaje) **la práctica, el Examen 1 y el Examen 2**, hasta los cuatro; elige cualquiera. El desbloqueo se calcula en la app (no lo controlan las reglas). Sus ojos siguen el mouse, el toque o el casillero donde se escribe (en todas las versiones menos la de anteojos de sol). Los personajes son cuatro: Leo, Sofía, Ada y Alan. La primera vez el alumno elige su personaje y pasa a su curso. Es una ventanita con zoom en la cara: si hay margen libre, aparece **a la izquierda** sin tapar los ejercicios (y se agranda según el espacio); en pantallas angostas, abajo a la derecha. Se puede arrastrar y, al abrirla, volver al lugar original; al tocarla se abre, y ahí se elige **sin nada, gorra o capucha** y los **anteojos**.

El estado de cada paso, las reglas y lo que sigue están en [AvatarYMejoras.md](AvatarYMejoras.md).

## Botones que borran datos
Borran solo lo de la cuenta que está en uso. Ninguno modifica los resultados que ve el panel docente.

| Botón | Dónde | Quién lo ve | Qué borra |
|---|---|---|---|
| Reiniciar todo el progreso (prueba) | Intensificación: lista de cursos y página de cada curso | Docente | Sus respuestas, el avance de todas las actividades y lo ganado por el avatar, en el navegador y en la cuenta (no el personaje elegido ni su lugar). Necesita conexión. |
| Empezar de nuevo | Al final de cada actividad | Todos | Las respuestas de esa actividad, en todos los dispositivos. No borra lo ganado por el avatar. |
| Borrar definitivamente (curso) | Ajustes → Estructura → Cursos, en un curso **de baja** | Administrador | El curso de la base de datos con sus materias, inscripciones, planteles, códigos QR sin usar (y los de familia que solo apuntan a ese curso), permisos de mini boletín, pedidos y resúmenes de faltas. **Pide escribir una frase** («BORRAR PRUEBA», o «BORRAR 1A MAÑANA» si el curso no tiene nombre). **No se puede** si el curso tiene notas, faltas o boletín: queda de baja. Los QR ya usados quedan como registro. Lógica en `src/account/borrarCursoLogic.js`. |

## Sistema de diseño
- `src/index.css` arranca con los **tokens** (color, tipografía, espaciado, bordes, sombras, tamaño mínimo de toque). Todo el CSS usa `var(--...)`: para cambiar la identidad visual se tocan solo los tokens.
- **Modo oscuro**: sigue el tema del sistema y se puede forzar con el botón de la barra (se guarda en el navegador). Los gráficos y figuras SVG quedan sobre un fondo «papel» fijo (`--paper`).
- **Responsive**: pensado para 375 px (móvil), 768 px (tablet) y 1280 px o más (escritorio: ejercicios en dos columnas).
- **Componentes compartidos** (`src/shared/`): `Dialog` (modal con foco atrapado y Esc), `Notice` (éxito / error / aviso / info), `Empty` (estado vacío), `ThemeToggle`, `storage.js`.
- **Accesibilidad**: enlace «Saltar al contenido», foco visible, `aria-current`, `aria-expanded`, barras de progreso con `role="progressbar"`, respuestas marcadas con ícono además del color, `prefers-reduced-motion`.
- **Estados**: vacío (estadísticas, sin respuestas incorrectas), error (página no encontrada, almacenamiento bloqueado, ítems a revisar), éxito (resultado) y cargando («Preparando…» del PDF).

## Registro de cambios
Cada entrada lleva la fecha y la hora (hora de Argentina) de la última actualización de ese día.

### 10 de diciembre de 2026 (21:10)
- **Modo aventura:** «Modo prueba» solo para docente, que completa y entrega el Examen 1.
- **Modo aventura:** botón 🗺️ Mapa en el banner del duelo para volver sin desplazarse hasta arriba.
- **Modo aventura:** un sabio da una pista (sin la respuesta) cuando un ítem de la práctica sale mal.
- **Modo aventura:** efectos de sonido (golpe, puerta, victoria y jefe) con botón para silenciar, y arreglo del banner del duelo, que tapaba el ejercicio al abrirlo.

### 10 de diciembre de 2026 (08:38)
- **Modo aventura (15/12/2026):** aura en lugar del casco, fuego de la espada con brasas y destellos, salto pulido y sonidos (pasos, salto, aterrizaje, viento, crepitar) en 6.º. Lo que falta está en [JUEGO.md](JUEGO.md) → «Próximos pasos».
- **Modo aventura (14/12/2026):** 6.º (torre helada, Rey Lich), héroe nuevo en todos los cursos y caída animada de los vencidos (parado, golpe, aturdido y al piso).
- **Modo aventura** (`src/juego/`, prototipo sin mosaico, detalle en [JUEGO.md](JUEGO.md)): se arregló la compilación y el puntaje; los desafíos pasan a la derecha del mapa, que se agranda; en el celular se ven los botones; vuelve el destello dorado; y el resultado final espera a que el alumno vea el puntaje del Examen 1. **Tanda 2 (duelos):** cada puerta la cuida un guardián (viscoso, hechicero, golem; el Caballero Oscuro cuida el Examen 1) con barra de vida que baja al comprobar bien cada ítem, y un banner de duelo dentro del desafío; equivocarse no resta nada.

### 8 de diciembre de 2026 (16:10 — Bloque 2, paso 4)
- **Soporte de Firebase App Check (reCAPTCHA v3)** (`src/firebase/appCheckLogic.js`, `recaptchaSiteKey` en `src/firebase/config.js`, `initializeAppCheck` en `src/firebase/backend.js`, pruebas en `tests/app_check.test.js` y guía en `docs/FIREBASE.md`, sección 7): queda inactivo mientras `recaptchaSiteKey` esté vacío; al cargar la clave pública activa `ReCaptchaV3Provider` con renovación automática de tokens y modo debug en `localhost`, listo para encender primero en monitoreo en la consola de Firebase.

### 8 de diciembre de 2026 (15:58 — Bloque 2, paso 3)
- **Copia de seguridad y exportación de notas y faltas** (`src/account/respaldoEscolarLogic.js`, `src/account/RespaldoPanel.jsx`, `exportarRespaldoEscolar` en `src/firebase/backend.js`, `downloadJson` en `src/account/common.jsx`; pruebas en `tests/respaldo_escolar.test.js`): nueva solapa **Copia de seguridad** en Panel docente → Ajustes y en `#/directivo`. Reúne los registros del ciclo lectivo elegido (con filtro opcional por curso) y descarga con un clic: (1) **Copia completa en JSON** (estructura, planteles, notas finales, asistencias del boletín y por materia, boletines publicados y, en la cuenta administradora, también las notas parciales de `notasMateria`), (2) **Planilla de notas en CSV**, (3) **Resumen de asistencia en CSV** (con la regla de Educación Física) y (4) **Asistencia día por día en CSV** (con fechas y motivos). Solo lectura: no requiere cambios en `firestore.rules`.

### 8 de diciembre de 2026 (15:48 — Bloque 2, paso 2)
- **Pruebas automáticas en GitHub Actions** (`.github/workflows/ci.yml`, `tests/ci.test.js`): cada subida (`push`) o Pull Request instala Node 22 y Java 21 (con caché de `npm` y del emulador de Firebase) y corre `node scripts/check-config.mjs`, `npm test`, `npm run build` y `npm run test:reglas`.

### 8 de diciembre de 2026 (14:40 — Bloque 2, paso 1)
- **Retiro de Notas, Asistencia y Boletín viejos de «Mis cursos»:** se quitaron `Notas.jsx`, `Asistencia.jsx`, `AsistenciaGrilla.jsx`, `boletinLogic.js`, sus entradas en `src/cursos/data.js` y `Cursos.jsx`, y las funciones de `calificaciones` y `asistencia` en `backend.js`, dejando un único circuito real de notas, faltas y boletín (`#/materias`, `#/preceptor` y `#/directivo`). Se conservan `BoletinSheet` y `usePrint` en `src/cursos/Boletin.jsx` (con la nota al pie alineada a la regla vigente del 7/12), `notasLogic.js`, `calendarioLogic.js`, los helpers de fecha en `asistenciaLogic.js` y las reglas de `calificaciones`/`asistencia` para el borrado limpio de cuentas anteriores. `VerComo.jsx` se actualizó sin lecturas a las colecciones retiradas.
- **Datos de la escuela en Estructura:** la edición de escuela, distrito y turno (`config/escuela`) pasó a `EstructuraPanel.jsx` (disponible para administrador y directivo; regla actualizada a `isStaff()` en `firestore.rules` y prueba en `tests-reglas/estructura.reglas.js`). Si no se fija un turno único en `config/escuela`, `hojasBoletin` usa automáticamente el turno de cada curso (`Mañana` / `Tarde`).
- **Videos flotantes:** se retiró el botón flotante «Mirá el video» de la portada (`Home.jsx` y `src/video/ComoFunciona.jsx`, ya cubierto en Intensificación y Mis cursos) y la tarjeta flotante compartida (`TarjetaVideo.jsx`, `.nov-card` / `.nov-mini`) pasó a ubicarse **abajo a la derecha**.

### 8 de diciembre de 2026 (tarde)
- **Ajustes → Historial** (`src/account/historialLogic.js`, `historial.js`, `HistorialPanel.jsx`; `registrarCambio` y `listHistorial` en `backend.js`): una línea por cambio con quién, qué, sobre qué y cuándo. Registra cursos (crear, baja, alta, preceptor y Educación Física, borrado definitivo), materias (crear, baja, alta, sumar o quitar de un curso, docente), roles del personal y publicación del boletín (también el preceptor). **No guarda** notas, faltas, inscripciones ni nombres de alumnos o familias (un rol de familia figura como «una familia»). Lo lee solo el administrador, con buscador y «Ver más»; nadie lo edita ni lo borra. Lo escribe la app después de cada cambio: si falla, el cambio queda hecho y solo se pierde esa línea. **Regla nueva** `historial` (pruebas en `tests-reglas/historial.reglas.js` y `tests/historial.test.js`).
- **Borrado definitivo de un curso** (`src/account/borrarCursoLogic.js`, `DeleteCourse` en `EstructuraPanel.jsx`, `revisarBorradoCurso` y `borrarCursoDefinitivo` en `src/firebase/backend.js`): solo el administrador, solo con el curso de baja y solo si no tiene notas, faltas ni boletín (lo revisa la app dos veces: al abrir la ventana y al confirmar). La ventana lista qué se borra y pide escribir la frase; borra en lotes y el curso va en el último. `Dialog.jsx` admite ahora una frase de confirmación (`phrase`), un botón de peligro (`danger`) y contenido con listas. **Regla nueva:** `cursos` → `allow delete: if isTeacher() && resource.data.activo == false` (pruebas en `tests-reglas/estructura.reglas.js` y `tests/borrar_curso.test.js`).
- **Estructura → Cursos en el celular** (`src/account/EstructuraPanel.jsx`, `src/index.css`): los días de Educación Física eran casillas del tamaño de un campo de texto (la regla `.fields input` las agrandaba) con el día debajo. Ahora son casillas de 22 px en dos columnas dentro de un recuadro, y la configuración del curso (preceptor, días y Guardar) ocupa todo el ancho del renglón, debajo del curso. Pruebas en `tests/estructura_estetica.test.js`.

### 8 de diciembre de 2026 (última actualización a las 07:08)
- **Video «Novedades en el sitio» en Mis cursos:** tarjeta flotante con estilo propio que aparece cada vez que se entra a la sección y abre el video de 41 s con saltos por tema (detalle en «Mis cursos»). No arranca solo.
- **Guía de presentación 3.ª versión (PDF)** y `scripts/guia_presentacion.py` para regenerarla. Incluye el alta por QR paso a paso y el circuito de calificaciones.
- **Pruebas de reglas:** `hookTimeout: 60000` en `vitest.reglas.config.js` (`cursos.reglas.js` se cortaba al arrancar el emulador); 290 de 290 pasaron.
- **Asistencia compacta del preceptor y del docente de materia** (`src/account/FilaAsistencia.jsx`): un alumno por renglón con botones P · A · T · J (los de Educación Física, P · A · J, debajo, en los días con EF), el botón marcado con el color de su estado, el renglón con falta apenas teñido y el motivo a lo ancho solo en justificado. «Todos presentes», aviso si el día es sábado o feriado según el Calendario escolar, y una **barra fija de «Guardar»** con el resumen del día («2 ausentes · 1 tarde») y el resultado al guardar. En «Faltas de mi materia», «Recalcular el resumen» quedó dentro de un desplegable. A 375 px, 30 alumnos en un día sin EF pasaron de unos 4300 px a unos 2100 px. Pruebas en `tests/asistencia_compacta.test.js`.
- **Panel docente → Alumnos compacto:** cada alumno es una fila de dos renglones (nombre; curso · ingresos · último ingreso) dentro de una sola tarjeta y el detalle se abre tocando la fila (email, contadores, curso y materias, historial de a 5 y borrar). En el celular el buscador queda arriba y Curso, Orden y Actividad se pliegan detrás de «Filtros (n)», con «Quitar filtros». Los pendientes de aprobación van en filas con «Aprobar» en línea y «Aprobar a los N» arriba. La lista de alumnos esperados por email pasó al final de la solapa. A 375 px, una tanda de 25 alumnos pasó de unos 5900 px a unos 1700 px. Estilos en `src/index.css` («Panel docente → Alumnos: lista compacta»); pruebas en `tests/panel_docente.test.js`.
- **Paneles en el celular** (`src/index.css`, `src/account/BarraSesion.jsx`): las solapas de Directivo, Ajustes, Preceptor, Docente de materia y Estructura van en **una sola fila que se desliza** hacia los costados por debajo de 768 px. Todos los paneles (docente, preceptor, directivo, docente de materia, familia y alumno pendiente) muestran la sesión arriba con el mismo componente (email y «Cerrar sesión»). Limpieza de CSS: `.seg` quedó solo para el grupo de botones de radio (el botón de Geometría pasó a `.seg-btn`, y la Asistencia de Mis cursos ya no dibuja un marco alrededor de sus botones), se quitaron `--space-*` (el sistema usa `--s-*`), `.h2` y `.bol-pend`.
- **Aviso al abrir un QR con una cuenta ya registrada** (`loadAccount` y `captureIngresoCode` en `src/account/store.js`): si la cuenta ya tiene perfil o rol, o es la docente, el código no se usa y la app avisa «Esta cuenta ya está registrada…» (antes se descartaba sin decir nada). Con la sesión abierta el aviso sale enseguida, sin esperar otra visita.
- **Documentación al día:** la regla vigente de la nota final (7/12) reemplaza en README, ESTADO y ROLES a la de 7 a 10, y `RETOMAR.md` tiene los pasos que siguen. `consolidated` y `yearStatus` (`periodosLogic.js`) quedan marcadas como la regla anterior: no las usa ninguna pantalla.

### 7 de diciembre de 2026
- **Ingreso por QR:** alumnos y familias entran con un código de un solo uso del cuaderno de comunicaciones (sin contraseña, sin vencimiento), con Google o email. El alumno queda aprobado en su curso con el nombre que cargó la escuela; la familia queda pendiente hasta que la aprueba el directivo o el docente, y solo puede ingresar después que sus hijos. Pantalla **Códigos de ingreso** (lista del curso con clave de familia opcional, hoja de QR de 8 por hoja para imprimir o guardar en PDF, estado de cada código, copiar enlace para probar y borrar los sin usar) y **Aprobar familias**. Reglas de `codigos` y de las altas por código, con 28 pruebas. Los códigos están en `src/account/codigosLogic.js`.
- **Estructura desde la cuenta del directivo** (solapa Estructura de `#/directivo`, con el directorio mínimo).
- **Boletín oficial por curso:** `src/account/boletinOficialLogic.js` arma una hoja por alumno con todas las materias (solo lo que el preceptor aprobó) y avisa lo que queda afuera; solapa **Boletín del curso** en `#/preceptor` y `#/directivo` con vista previa, impresión y publicar o despublicar. Se corrigieron los días hábiles y las inasistencias, que salían vacíos.
- **Avisos leídos:** cada alumno marca un aviso como leído (chip «Nuevo» y contador); el docente ve «Leyeron X de N».
- **Boletín publicado para alumno y familia:** al publicar el boletín del curso se guarda una copia por alumno (`boletinesPublicados/{año_uid}`); el alumno (la suya) y la familia aprobada (la de sus hijos) la leen solo con el curso publicado y el candado `boletinEscuela` abierto. Pantalla `BoletinPublicado.jsx` en Mis notas y en la familia; 14 pruebas de reglas nuevas (`tests-reglas/boletinPublicado.reglas.js`).
- **Documentación ordenada** y circuito del boletín por materia acordado (ver arriba).

### 6 de diciembre de 2026 (última actualización a las 16:00)
- **Aprobación de alumnos:** el alumno se registra con `estado: 'pendiente'` (las reglas no dejan registrarse ya aprobado ni que el alumno cambie su estado); ve la pantalla «Esperando aprobación» (`src/account/Pending.jsx`) y nada más. El docente aprueba de a uno o a todos en **Panel docente → Alumnos → Esperan tu aprobación**. Las cuentas anteriores no tienen el campo y cuentan como aprobadas. Las reglas piden estar aprobado para abrir el Examen 2. Pruebas: `tests/aprobacion.test.js` (pasan) y `tests-reglas/cursos.reglas.js` (`npm run test:reglas`, en tu computadora). Reglas nuevas: `npm run deploy`.

### 6 de diciembre de 2026 (anteriores a las 12:45)
- **Estructura desde el directivo (7/12/2026):** solapa «Estructura» en `#/directivo` (reutiliza `EstructuraPanel.jsx`). El directivo lee `directorio/{uid}` (nombre, curso y sección; lo actualiza el docente con un botón en Ajustes → Estructura) y lista `roles`; no lee los perfiles de los alumnos. Reglas y pruebas en `firestore.rules`, `tests/estructura.test.js` y `tests-reglas/estructura.reglas.js`.
- **Faltas del boletín (circuito del preceptor, paso 1):** `src/account/faltasLogic.js` (port de `AsistenciaCalculadora` del C#: día con Educación Física, clase ½ y EF ½; tarde ¼; tarde en EF no suma; formato «3¼»), `cursos.diasEF` (días de Educación Física de cada curso) y la colección `asistenciaBoletin` con reglas: la carga el preceptor de ese curso, la lee también el directivo (todas) y alumnos y familias solo con el candado `boletinEscuela` abierto y el boletín publicado. **Pantalla del docente de materia hecha (`#/materias`): valoración y nota final por cuatrimestre y faltas de su materia (no van al boletín); roles directivo, preceptor y docente encendidos (familia apagada). Cuentas de prueba: `scripts/sembrar-pruebas.mjs`.** **Pantalla del directivo hecha (`#/directivo`, solo lectura, rol apagado): faltas por curso y notas finales con valoraciones.** **Pantalla del preceptor hecha (`#/preceptor`, rol apagado hasta correr las pruebas de reglas)** y, en Estructura, preceptor y días de Educación Física por curso, con el plantel que lee el preceptor. Sin cambios para alumnos. Pruebas: `tests/faltas.test.js`, `tests/preceptor.test.js` (pasan) y `tests-reglas/faltas.reglas.js` (`npm run test:reglas`, en tu computadora). Reglas nuevas: `npm run deploy`.
- **Roles, paso 4 (periodos, notas por materia y boletín publicado):** reglas nuevas `periodos`, `notasMateria`, `notasFinales`, `solicitudesNotas` y `boletinPublicaciones`, y `src/account/periodosLogic.js` (port de `NotaCalculadora` del proyecto en C#: la nota a mano gana, el anual promedia solo si todos los periodos están entre 7 y 10). **Tiene pantallas para el docente de materia, el preceptor y el directivo, y sin cambios para alumnos ni familias**: no leen nada hasta abrir el candado `boletinEscuela` y publicar el boletín del curso; `calificaciones` y la intensificación no cambian. `config/herramientas` admite el campo `boletinEscuela`. Pruebas en `tests/periodos.test.js` (pasan) y `tests-reglas/periodos.reglas.js` y `tests-reglas/directivo.reglas.js` (`npm run test:reglas`, en tu computadora). Reglas nuevas: `npm run deploy`.
- **README unificado:** un solo documento con el índice, la relación con el proyecto en C# y el estado de cada paso.

### 6 de diciembre de 2026 (anteriores)
- **Roles, paso 3 (invitaciones y familias):** el docente carga invitaciones por email (pegadas o desde un CSV) en **Panel docente → Ajustes → Familias**; la persona las reclama al ingresar con ese email verificado y recibe solo el rol y los hijos cargados. Reglas nuevas: `invitaciones`, `familias` y `isFamilyOf` (la familia lee notas publicadas, asistencia, pendientes e inscripciones de sus hijos). **Roles → Quitar** ahora también quita el vínculo con los hijos. Sin cambios para alumnos; roles todavía apagados. Pruebas en `tests-reglas/familias.reglas.js` (`npm run test:reglas`, en tu computadora). Regla nueva: `npm run deploy`. Detalle en [docs/ROLES.md](docs/ROLES.md).
- **Roles, paso 2 (reglas):** estructura de la escuela en Firestore (`cursos`, `asignaturas`, `cursoAsignaturas` con el docente de cada materia, `inscripciones`) y el rol de directivo, que solo escribe esa estructura. Con pantalla en **Panel docente → Ajustes → Estructura** (cursos, materias, docente de cada materia por curso e inscripciones); sin cambios para alumnos. Pruebas en `tests-reglas/estructura.reglas.js` (`npm run test:reglas`, en tu computadora). Regla nueva: `npm run deploy`. Detalle en [docs/ROLES.md](docs/ROLES.md). Se agregó `CLAUDE.md` con el repo de trabajo y el de referencia.
- **Fase 1 de las reglas:** pruebas con el emulador para todas las colecciones (`tests-reglas/cursos.reglas.js`: consultas, trabajos, entregas, asistencia, calificaciones, pendientes, avisos, material, calendario, configuración, Examen 2, padrón, perfil y lo que guarda cada alumno) y **candado en consultas y entregas**: el alumno no escribe ahí hasta que `config/herramientas` las abra. Regla nueva: `npm run deploy`. Las pruebas nuevas hay que correrlas en tu computadora (`npm run test:reglas`).
- **Hoja de ruta de la escuela completa:** decisiones sobre cuentas, familias, materias por curso y periodos jerárquicos, y fases de trabajo (README y [docs/ROLES.md](docs/ROLES.md)). Sin cambios de código.
- **Reglas probadas con el emulador:** `npm run test:reglas` pasó las 17 pruebas de roles y cuenta de prueba. Las demás colecciones (consultas, entregas, asistencia, notas, boletín, pendientes, avisos, calendario, material) siguen sin pruebas.
- **Panel docente en cuatro solapas:** Progreso, Notas, Alumnos (antes «Ingresos») y Ajustes (Ejercicios, Material y Roles). En Alumnos se ordena por nombre, último ingreso o cantidad de ingresos, se filtra por actividad (sin ingresar hace 7 o 30 días) y se muestran de a 25.
- **Roles → Asignar:** buscador de cuentas por nombre, email o curso, en lugar del desplegable; el UID quedó en «Avanzado».
- **El alumno ve solo la intensificación:** política `SOLO_INTENSIFICACION` en `src/sections.js`; las direcciones que no le corresponden (`#/docente`, `#/cursos`) lo devuelven a la portada.
- **Videos:** en el celular parado aparece «Girá el celular para verlo más grande» y un botón «Pantalla completa» (en Android intenta poner el celular de costado).
- **Grilla de asistencia:** se ajusta a la cantidad de alumnos y de días (en la computadora entran todos los días sin scroll lateral).

### 5 de diciembre de 2026 (última actualización a las 19:00)
- **Panel docente → Roles:** qué roles están encendidos y a quién se le asignó cada uno; el docente asigna y quita roles desde ahí (o desde la consola, ver [docs/ROLES.md](docs/ROLES.md)). Asignar un rol todavía no da acceso. Regla nueva: `npm run deploy`.
- **Roles apagados:** Familia, Directivo, Preceptor y Docente están desmarcados (`src/account/roles.js`): solo se puede ingresar como alumno, y el rol de una cuenta lo asigna únicamente el docente en `roles/{UID}`, desde Panel docente → Roles o desde la consola (las reglas rechazan a cualquier otra cuenta). Mientras todas las herramientas estén cerradas, el alumno ve solo la intensificación (sin «Mis cursos»). Hay una regla nueva (`npm run deploy`).
- **Roles, paso 1:** **cuenta de prueba** (alumno con `pruebas/{UID}`: ve las herramientas cerradas y cambia de curso desde un selector, sin registrarse de nuevo) y **«Ver como»**, la ficha de solo lectura de cada alumno en Mis cursos → Alumnos. Hay reglas nuevas (`npm run deploy`) y pruebas con el emulador (`npm run test:reglas`, en tu computadora). Plan completo, decisiones y el modelo del proyecto en C# en [docs/ROLES.md](docs/ROLES.md).
- **Materias pendientes** de años anteriores, con su tabla en el boletín. Cerrada a los alumnos hasta probarla.
- **Observaciones** por cuatrimestre: se cargan en Notas y salen en el boletín y en el CSV. Hay reglas nuevas (`npm run deploy`).
- **Actividades** por curso con las otras apps. Cerrada a los alumnos hasta probarla; regla nueva en `config/actividades`.
- **Grilla del mes** en Asistencia, editable (la del proyecto de pagos y boletines solo muestra).
- **Material** del curso con enlaces. Cerrado a los alumnos hasta probarlo; hay reglas nuevas (`npm run deploy`).
- **Calendario escolar y días hábiles:** el boletín cuenta los días hábiles con el calendario (lunes a viernes entre las fechas de cada cuatrimestre, sin feriados), como el proyecto de pagos y boletines. Antes contaba los días con asistencia cargada.
- **Avisos** generales y por curso (Importante, Calendario y Aviso).
- **Boletín** en el formato del RITE, con tipo C/R en Notas y datos de la escuela.
- **Herramientas cerradas a los alumnos** (`open: false`) hasta que el docente las abra.
- **Notas** por cuatrimestre con publicación por curso; **Asistencia** con presente, ausente, tarde y justificado.
- **Arreglos del build en Windows:** `consultas.js` pasó a `consultasLogic.js` y `asistencia.js` a `asistenciaLogic.js`; `tests/nombres.test.js` evita que se repita.