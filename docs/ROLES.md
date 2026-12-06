# Roles: plan y estado

Última actualización: 6 de diciembre de 2026, 12:45 (hora de Argentina).

## Idea
Hoy hay dos tipos de cuenta: el **docente** (existe `admins/{UID}`) y los **alumnos** (email verificado y perfil con curso).
Se suman más roles sin rediseñar el ingreso. **Nadie se asigna un rol: lo habilita el administrador** (el docente/directivo), cargando antes el email de la persona.

## Hoy: solo ingresan alumnos y solo se ve la intensificación
- **Roles apagados:** Familia, Directivo, Preceptor y Docente están desmarcados (`enabled: false` en `src/account/roles.js`). Nadie puede ingresar con uno de esos roles: quien se registra entra como alumno. Se encienden de a uno cuando estén probados.
- **Aunque se enciendan, nadie se los asigna:** la colección `roles/{UID}` la escribe solo el docente (desde **Panel docente → Ajustes → Roles** o desde la consola). Las reglas rechazan a cualquier otra cuenta y aceptan únicamente `familia`, `directivo`, `preceptor` o `docente`. El perfil del alumno tampoco admite un campo de rol.
- **Todo oculto menos la intensificación:** mientras todas las herramientas de Mis cursos estén cerradas (`open: false`), el alumno no ve «Mis cursos» ni en el menú ni en la portada; ve solo Intensificación. El docente y la cuenta de prueba siguen viendo todo. Rige además la política `SOLO_INTENSIFICACION` (`src/sections.js`): mientras esté en `true`, el alumno ve solo la intensificación, su cuenta y su progreso aunque una herramienta tenga `open: true`; las direcciones que no le corresponden lo devuelven a la portada. Para abrir una herramienta a los alumnos hay que pasarla a `open: true` **y** poner la política en `false`.

## Cómo asignar un rol
**Desde el panel (lo más simple):** **Panel docente → Ajustes → Roles → Asignar un rol.** Elegí la cuenta registrada (o pegá su UID), el rol y tocá «Asignar rol». «Quitar» lo borra. **Hoy no da ningún acceso** (los roles están apagados); deja todo preparado.

**Desde la consola de Firebase** (alternativa, por ejemplo para alguien que todavía no se registró):
1. La persona se registra en la app con su email y lo verifica (hoy el registro pide un curso: con eso queda como alumno, y el rol se suma aparte).
2. **Firebase → Authentication → Users:** buscá su email y copiá el **User UID**.
3. **Firebase → Firestore Database → Data.** Si no existe la colección `roles`, tocá **Start collection** y escribí `roles` como ID. Si existe, entrá y tocá **Add document**.
4. **Document ID:** pegá el UID (no uses «Auto-ID»).
5. Campo `rol`, tipo **string**, con uno de estos valores exactos y en minúscula: `familia`, `directivo`, `preceptor` o `docente`. **Save**.
6. Para una familia, más adelante se suma el campo `hijos` (tipo **array**, con el UID de cada alumno vinculado, en string).
7. Para quitar el rol, borrá ese documento.

Notas: tu cuenta docente sigue siendo `admins/{UID}`; no hace falta ponerte en `roles`. Los alumnos tampoco necesitan documento. La cuenta de prueba es `pruebas/{UID}`. Un valor mal escrito aparece en el panel como «Rol desconocido».

## Cómo se ingresa (decidido el 6 de diciembre de 2026)
Reemplaza a la propuesta anterior («Soy familia» + aprobación), que tenía un riesgo: no se podía confirmar que el email fuera de la familia, y un alumno podría crear una segunda cuenta.

| Quién | Cómo entra | Quién le da el rol |
|---|---|---|
| **Alumno** | Se registra solo, con el email verificado, y elige su curso | Ninguno: es alumno por defecto |
| **Familia** | Ingresa con su cuenta de Google o email | El administrador carga antes su **email y los hijos** vinculados |
| **Docente, preceptor, directivo** | Ingresa con su cuenta | El administrador carga antes su **email y su rol** (y los cursos o materias que le tocan) |

- **Invitación por email.** El administrador crea `invitaciones/{email en minúscula}` con el rol y, según el caso, los hijos (`hijos`: UID de cada alumno) o los cursos. Cuando esa persona ingresa con ese email **verificado**, la app crea su `roles/{UID}` (y `familias/{UID}` con sus hijos) y marca la invitación como usada. Las reglas aceptan ese alta solo si la invitación existe y coincide con lo que se pide: la persona **no puede reclamar otro rol ni otros hijos**.
- **Por qué no se copia el C# exacto** (crear la cuenta con contraseña provisoria y mandarla por mail): en Firebase la app no puede crear cuentas de otras personas sin un servidor (Cloud Functions, plan de pago), y mandar contraseñas es menos seguro que el ingreso con Google. La invitación logra lo mismo.
- **Sin invitación** la persona entra como alumno y no ve nada más. **La familia nunca elige a qué alumno pertenece.**
- **Panel docente → Ajustes → Roles** sigue sirviendo para los pocos docentes y preceptores y para quitar roles. Para familias hace falta una pantalla con la lista de emails y los hijos, con carga por CSV.

## Qué ve y qué puede cambiar cada rol (propuesta)
| Rol | Ve | Puede cambiar |
|---|---|---|
| Administrador / **Directivo** (el `Admin` del C#) | Todo | La estructura de la escuela (cursos, materias, quién dicta cada una, inscripciones), las invitaciones y los roles; observaciones y materias pendientes |
| **Docente** | Los alumnos de los cursos donde dicta una materia (los alumnos son compartidos entre docentes) | Las notas **solo de sus materias**; ver Notas, exámenes y tareas |
| **Preceptor** | Los cursos a su cargo: asistencia, notas y boletines | Asistencia, observaciones y materias pendientes; **publica el boletín** del curso |
| **Familia** | Notas publicadas, boletín, asistencia, avisos y pendientes de **cada hijo vinculado** (puede tener más de uno) | Nada |
| **Alumno** | Su curso y solo sus datos; sus notas y boletín cuando se publican | Consultas y entregas |
| Cuenta de prueba | Lo de un alumno, incluidas las herramientas cerradas, en el curso que se elija | Como un alumno |

En el C# el docente del curso (`Curso.ProfesorUserId`) cumple el papel de preceptor. Acá se separan: el preceptor tiene cursos a cargo y el docente tiene materias.

## Decisiones tomadas
- Se empieza por el paso 1 (cuenta de prueba y «Ver como»).
- Una familia puede tener **más de un hijo vinculado**.
- El directivo ve las observaciones y las materias pendientes y **puede modificarlas**, igual que el preceptor.
- El alta de cada rol la da el administrador (no hay autoasignación), **por invitación de email** (ver «Cómo se ingresa»).
- **Alumno:** se registra solo. **Familia, docente, preceptor y directivo:** los carga el administrador antes.
- **Una familia siempre está vinculada a uno o más hijos**, y el vínculo lo carga el administrador (como `Alumno.FamiliaUserId` en el C#), nunca la familia.
- **Cada curso tiene sus materias; cada curso, sus alumnos; cada materia, su docente.** Los docentes comparten alumnos y cada uno carga solo las notas de lo que dicta. El directivo arma esa estructura.
- **Periodos jerárquicos** (primaria y secundaria): parcial → trimestre o cuatrimestre → anual. El parcial es una nota suelta; el trimestre o cuatrimestre promedia sus parciales y el anual promedia sus periodos. Una nota cargada a mano gana sobre el promedio.
- **La final anual** se promedia sola **solo si todos sus periodos están entre 7 y 10** (regla del RITE, igual que `NotaCalculadora` en el C# y que la app hoy); si no, queda en blanco y el alumno pasa a intensificación o materias pendientes.
- **Boletín publicado por curso y año** (`BoletinPublicacion` en el C#): lo publica el preceptor o el directivo; hasta entonces familia y alumno no ven nada, ni que existe.

## Referencia: el proyecto en C#
Modelo a emular: https://github.com/marcehlvs/proyecto-pagos-administracion (rama `notas-boletin`, ASP.NET Core MVC con Identity).
- **Roles:** `Admin`, `Docente`, `Preceptor`, `Familia` y `Alumno`. Los crea `DbInitializer.SeedRolesAdminAsync`; el primer Admin sale de la configuración, no del código.
- **Alta:** solo `Admin` crea docentes, preceptores, familias y alumnos (`DocentesController`, `PreceptoresController`, `FamiliasController`, `AlumnosController`). Es el mismo criterio que acá.
- **Familia ↔ alumno:** cada alumno guarda `FamiliaUserId` (y `AlumnoUserId`); una familia ve a todos sus hijos con un selector si tiene más de uno.
- **Permisos por pantalla** (`[Authorize(Roles = …)]`):
  - Boletines: ver `Admin, Familia, Alumno, Preceptor`; publicar y editar `Admin, Preceptor`.
  - Materias pendientes: `Admin, Preceptor`.
  - Asistencia (tomar): `Admin, Preceptor, Docente`; ver la propia: `Alumno`.
  - Notas, exámenes y tareas (cargar): `Admin, Docente`; ver y entregar: `Alumno, Familia`.
- **Lección clave:** además del rol, la consulta filtra por el vínculo (`FamiliaUserId == usuario`). Cambiar el número en la URL no deja ver a un alumno ajeno. Acá lo hacen las **reglas de Firestore**, no la pantalla.
- **Estructura:** `Curso` (nivel, grado, turno, preceptor a cargo), `Asignatura`, `CursoAsignatura` (qué materia se dicta en qué curso y **qué docente la dicta**), `Inscripcion` (alumno en un curso).
- **Notas:** `Periodo` jerárquico (`Parcial`, `Trimestral`, `Cuatrimestral`, `Anual`, con `PeriodoPadre`, fechas e año lectivo) y `Nota` (inscripción + materia del curso + periodo + orden). Orden 0 = valor consolidado; 1, 2, 3… = notas sueltas. `NotaCalculadora` promedia hacia arriba; una nota manual (`EsPromedioAutomatico = false`) gana; la anual aplica la regla 7–10. También guarda la valoración preliminar (TEA/TEP/TED) y la intensificación de diciembre y febrero.
- **Publicación:** `BoletinPublicacion` por curso y año; familia y alumno ven el boletín solo si **todos** los cursos del alumno están publicados.
- Cómo se traduce: `isTeacher()` pasa a ser `hasRole('docente')`, y se suman `isPreceptor()`, `isDirective()` y `isFamilyOf(uidAlumno)`. Para las familias, un documento `familias/{UID}` con la lista `hijos` (solo lo escribe el docente).

## Modelo de datos propuesto (Firestore)
Hoy el curso del alumno está en `users/{UID}` (`course`, `section`) y las notas en `calificaciones/{año_curso_materia_uid}` con dos cuatrimestres fijos (`t1`, `t2`). La estructura nueva **convive con eso hasta migrar**: nada de lo que funciona hoy se rompe.

| Colección | Qué guarda | Quién escribe |
|---|---|---|
| `roles/{UID}` (ya existe), `familias/{UID}` (`hijos`: lista de UID de alumnos) | Rol de cada cuenta y vínculo familia–hijos | Administrador, o la propia persona **solo** al reclamar su invitación |
| `invitaciones/{email}` | Rol, hijos o cursos pendientes de reclamar | Administrador |
| `cursos/{id}` | Nivel (primaria o secundaria), año, sección, turno, preceptor a cargo | Directivo |
| `asignaturas/{id}` | Nombre de la materia | Directivo |
| `cursoAsignaturas/{curso_materia}` | Qué materia se dicta en qué curso y `docenteUid` | Directivo |
| `inscripciones/{año_curso_alumno}` | Alumno en un curso en un año lectivo | Directivo |
| `periodos/{año_id}` | Nombre, tipo, `padreId`, fechas, año lectivo | Directivo |
| `calificaciones/{año_curso_materia_uid}` (ya existe, **no se toca**) | Lo que usan hoy Notas y Boletín: dos cuatrimestres fijos (`t1`, `t2`). Se queda así hasta migrar | El docente |
| `notasMateria/{periodo_curso_materia_alumno}` (paso 4) | Notas de un alumno en una materia y un periodo: sueltas, a mano, valoración, intensificación y observación. Reemplaza a `calificaciones` cuando se migre | El docente, o el docente de esa materia en ese curso |
| `boletinPublicaciones/{curso_año}` | Publicado o no, fecha, quién lo publicó | Preceptor o directivo |

Las reglas usarían funciones nuevas: `hasRole('docente')`, `isPreceptor()`, `isDirective()`, `isFamilyOf(uidAlumno)` (mira `familias/{UID}.hijos`) y `teachesSubject(curso, materia)` (mira `cursoAsignaturas`). Los promedios **no se guardan**: se calculan en la app, como hoy.

## Orden de trabajo
Regla de cada fase: **primero las reglas y sus pruebas con el emulador, después la pantalla**, y recién entonces se enciende el rol.

0. **Hecho:** cuenta de prueba y «Ver como»; roles apagados y alumno solo con la intensificación; panel docente en cuatro solapas; buscador de cuentas en Roles; las reglas de roles y cuenta de prueba pasaron con el emulador (17 pruebas, 6 de diciembre de 2026).
1. **Pruebas de reglas de lo que ya existe** — escritas (`tests-reglas/cursos.reglas.js`), **falta correrlas** en tu computadora y corregir lo que muestren. Además se cerró lo que el alumno podía escribir aunque la herramienta estuviera oculta: **consultas y entregas** ahora piden `config/herramientas` (ver `docs/FIREBASE.md`, 3 ter).
2. **Estructura de la escuela:** cursos, materias, docente de cada materia e inscripciones, con el rol de directivo. Convive con `users.course/section`. **Reglas, pruebas y pantalla escritas** (`cursos`, `asignaturas`, `cursoAsignaturas`, `inscripciones`, `isDirective()`; ver «Paso 2»); **falta correr las pruebas de reglas** en tu computadora y probar la pantalla con las reglas publicadas.
3. **Invitaciones y familias:** alta por email, vínculo familia–hijos, `isFamilyOf`, y la pantalla con carga por CSV. **Reglas, pruebas y pantalla escritas** (ver «Paso 3»); **falta correr las pruebas de reglas** y conectar el reclamo al ingreso cuando se encienda el rol Familia.
4. **Periodos jerárquicos y notas por materia:** reglas (`periodos`, `notasMateria`, `boletinPublicaciones`), pruebas (`tests-reglas/periodos.reglas.js`, falta correrlas) y lógica (`src/account/periodosLogic.js`, port de `NotaCalculadora`, con pruebas que pasan) **escritas, sin pantalla**; convive con `calificaciones` y es invisible a alumnos y familias (ver «Paso 4»). Falta la pantalla del docente, el aviso al publicar y migrar las notas viejas.
5. **Preceptor y docentes por curso en las reglas y pantallas**, y el boletín con una fila por materia. Es el cambio más grande: hoy la app asume que la única materia es Matemática.

Quedan fuera por ahora: cuotas, pagos y Mercado Pago del proyecto en C#, y la auditoría (`AuditLog`), que se puede sumar después.

## Paso 1: cuenta de prueba y «Ver como»
**Cuenta de prueba.** Es un alumno común (email verificado y perfil) con un documento `pruebas/{su UID}`, que se crea a mano desde la consola (igual que `admins`; ver docs/FIREBASE.md). Con eso:
- Ve también las herramientas cerradas a los alumnos (`open: false`), para probarlas con las reglas de un alumno antes de abrirlas.
- Arriba de cada pantalla aparece un selector de curso. Al cambiarlo se guarda en su perfil (`users/{UID}.course` y `.section`), así que las reglas y todas las pantallas la tratan como a un alumno de ese curso. No hace falta registrarse de nuevo.
- Es lo único que suma: las reglas permiten a esta cuenta cambiar **solo** `course` y `section` de su propio perfil. No lee ni escribe nada ajeno.
- Sus datos quedan marcados: figura como «Cuenta de prueba» en el panel y en Alumnos, no entra en las estadísticas del curso y sus puntajes dicen «(prueba)». Para limpiarlos: **Panel docente → Alumnos → Ver detalle → Borrar su registro**.

**Ver como.** En **Mis cursos → curso → Alumnos**, tocá el nombre de un alumno: abre su ficha, de **solo lectura** (perfil, qué herramientas ve hoy y cuáles tiene cerradas, asistencia, notas con o sin publicar, materias pendientes, entregas, consultas y práctica). Sirve para revisar qué tiene cargado cada uno. **No prueba los permisos**: para eso está la cuenta de prueba.

## Paso 2: estructura de la escuela
- **Quién escribe:** el docente (`admins`) y el **directivo** (`roles/{UID}` con `rol: directivo`, verificado). El directivo escribe **solo** esta estructura: no toca notas, asistencia, avisos, material, pendientes ni roles, y todavía no lee perfiles de alumnos. Como el rol lo asigna solo el docente, mientras nadie lo asigne nada cambia.
- **`cursos/{nivel-año-sección-turno}`** (ej. `secundaria-1-A-manana`): el id evita repetidos. Campos: nivel (primaria o secundaria), año 1 a 6, sección, turno (mañana o tarde), `nombre` y `grupo` opcionales (une con los cursos de la intensificación, ej. `1-A`), `preceptorUid` (para el paso 5) y `activo`. **No se borran**: se dan de baja con `activo: false`, como en el C#.
- **`asignaturas/{id}`:** catálogo de materias, una por nivel.
- **`cursoAsignaturas/{cursoId_asignaturaId}`:** qué materia se dicta en qué curso y `docenteUid` (puede quedar vacío). El curso y la materia deben existir y ser del **mismo nivel**. Lo lee el staff, el docente de esa materia y los alumnos inscriptos en ese curso.
- **`inscripciones/{año_cursoId_uidAlumno}`:** alumno en un curso en un año. El alumno lee solo la suya. Los docentes la leerán en el paso 5 y las familias en el paso 3.
- **Decisiones que quedan para la pantalla:** (a) para inscribir, el directivo necesita ver las cuentas de alumnos (nombre, email, curso): hay que decidir si lee `users` o se arma la lista desde `padron`; (b) las reglas no impiden inscribir a un alumno en dos cursos del mismo año: lo controla la pantalla; (c) Primaria todavía no tiene alumnos en la app: la estructura la admite, pero los cursos de la intensificación son todos de secundaria.
- **Pantalla:** Panel docente → Ajustes → **Estructura** (`src/account/EstructuraPanel.jsx`, lógica en `estructuraLogic.js`). Tres partes: **Cursos** (crear, dar de baja y de alta), **Materias** (catálogo por nivel) y **Por curso** (elegir curso y ciclo lectivo; sumar o quitar materias, elegir el docente de cada una entre las cuentas con rol Docente, e inscribir o quitar alumnos con buscador). Avisa si un alumno figura en dos cursos el mismo año. Hoy la ve solo el docente: cuando se encienda el directivo hay que mostrársela a él también.
- **Para elegir un docente** la cuenta tiene que tener antes el rol Docente (Ajustes → Roles); eso incluye al docente principal si dicta una materia. Los roles siguen apagados: asignarlos no da acceso.
- **Lista de alumnos a inscribir:** por ahora sale de las cuentas registradas (`users`, que lee el docente). Para el directivo falta decidir si lee `users` o si se arma desde `padron`.
- Cuando se publiquen las reglas: `npm run deploy`.

## Paso 3: invitaciones y familias
- **`invitaciones/{email en minúscula}`:** rol (familia, directivo, preceptor o docente), `hijos` (UID de cada alumno; obligatorio y de 1 a 20 para una familia, no va en los otros roles), `nombre` opcional y `usada`. **La crea solo el docente** (todavía no el directivo, para que nadie se dé a sí mismo permisos de más). Una invitación usada ya no se modifica; el docente puede revocar una pendiente.
- **Reclamo:** la persona ingresa con ese email **verificado** y, en un solo lote, crea su `roles/{UID}`, su `familias/{UID}` (los mismos hijos de la invitación) y marca la invitación como usada. Las reglas comparan todo con la invitación: no se puede reclamar otro rol, otros hijos, ni reclamar a nombre de otra cuenta; y una invitación se reclama una sola vez. `claimInvitation` está en `src/firebase/backend.js`.
- **`familias/{UID}`:** `hijos`. Lo escribe el docente o se copia, idéntico, de la invitación; la familia lo lee pero no lo cambia. **Roles → Quitar** borra el rol **y** el vínculo.
- **`isFamilyOf(uidAlumno)`:** la cuenta tiene el rol `familia` **y** el alumno figura en sus hijos (sin el rol no ve nada aunque quede el vínculo). Ya habilita **leer** de cada hijo: notas **publicadas**, asistencia, materias pendientes e inscripciones. No lee consultas, entregas ni el perfil. La app tiene que consultar de a un hijo (`where uid == hijo`).
- **Pantalla:** Panel docente → Ajustes → **Familias**. Se pega la lista o se carga un CSV (hay modelo para descargar): una línea por persona con su email, nombre, rol y, para una familia, el email con que se registró cada hijo. Muestra qué se guarda (nueva, reemplaza una pendiente, ya reclamada) y las líneas que no se pueden cargar (hijo no registrado, hijo repetido, etc.) antes de guardar. Lista las invitaciones pendientes y reclamadas.
- **Todavía no está conectado:** el reclamo al ingresar (pantalla de ingreso para familias y llamada a `claimInvitation`) y la pantalla de la familia. Van cuando se encienda el rol Familia (paso 5 en adelante). Los docentes y preceptores invitados reciben el rol, pero los cursos o materias que les tocan se asignan en el paso 5.
- Cuando se publiquen las reglas: `npm run deploy`.

## Paso 4: periodos, notas por materia y boletín publicado
Decisión (6 de diciembre de 2026): **colecciones nuevas que conviven con `calificaciones`**, sin tocarla. Hoy Notas, Boletín y el CSV leen `calificaciones` con dos cuatrimestres fijos y sus reglas validan esas claves una por una; cambiar eso de golpe rompería lo que ya funciona. Por eso la estructura nueva se arma al costado y se migra al final, cuando esté probada.

**Invisible para alumnos y familias, por cuatro lados:**
1. No hay ninguna pantalla que use las colecciones nuevas (lo comprueba `tests/periodos.test.js`: ningún archivo de `src` las nombra salvo la lógica).
2. Las reglas dejan leer a un alumno o a una familia **solo** si el candado `boletinEscuela` de `config/herramientas` está en `true` **y** el boletín de ese curso y año está publicado. Sin documento, el candado queda cerrado.
3. Alumnos y familias nunca escriben ahí.
4. `calificaciones`, la intensificación y las políticas de `src/sections.js` no cambian.

**Colecciones**
- **`periodos/{año_slug}`** (ej. `2026_1-cuatrimestre`): `nombre`, `tipo` (`trimestre`, `cuatrimestre` o `anual`), `anio`, `padreId` (o `null`), `fechaInicio` y `fechaFin` (`AAAA-MM-DD` o `null`), `activo`. El padre tiene que ser del mismo año y de un nivel más alto (trimestre → cuatrimestre → anual). No se borran: se dan de baja. Lo escribe el docente o el directivo; lo leen el personal, los docentes y los preceptores. La «nota suelta» (el parcial) no es un periodo: vive en `notasMateria`.
- **`notasMateria/{periodo_curso_materia_alumno}`**: un documento por periodo, materia y alumno, con `g` (notas sueltas, hasta 20), `manual` (la calificación cargada a mano, que gana), `valoracion` (TEA, TEP o TED, solo en un cuatrimestre), `dic` y `feb` (intensificación, solo en el periodo anual), `obs`, `por` (quién escribió) y `at`. Las escribe el docente (`admins`) o el docente de esa materia en ese curso (rol `docente` y `docenteUid` en `cursoAsignaturas`); el alumno tiene que estar inscripto y el periodo, la materia y la inscripción tienen que estar activos. Los promedios **no se guardan**: salen de `consolidated()`.
- **`notasFinales/{periodo_curso_materia_alumno}`** (mismo id que `notasMateria`): `nota` (la calificación del periodo, calculada por la app con `consolidated()`), `valoracion` (solo cuatrimestre), `dic` y `feb` (solo anual), `por`, `at`. Solo de un cuatrimestre o del año. **No lleva las notas sueltas:** Firestore no oculta campos de un documento, y por eso lo final y lo parcial viven en documentos distintos. La escribe el docente o el docente de esa materia (en el mismo lote que su `notasMateria`); el directivo la lee siempre, también por consulta. Las reglas no comprueban que `nota` coincida con las sueltas: lo hace la app.
- **`solicitudesNotas/{periodo_curso_materia_directivo}`**: el pedido del directivo para ver las parciales de una materia en un periodo. Campos: `directivoUid`, `docenteUid` (el de `cursoAsignaturas` al pedir), `estado` (`pendiente`, `aceptada`, `rechazada` o `revocada`), `motivo` (hasta 200), `respuesta` (hasta 200), `resueltaPor`, `at`. El directivo lo crea `pendiente`; solo el docente de esa materia (o el de `admins`) lo pasa a `aceptada`, `rechazada` o `revocada`. El directivo no se acepta a sí mismo; tras un rechazo o una revocación puede volver a pedir, y cancela un pedido pendiente. Lo aceptado vale para **ese periodo, ese curso y esa materia** y solo para quien lo pidió; si el docente de la materia cambia, la aceptación sigue hasta que se revoque.
- **`boletinPublicaciones/{año_cursoId}`**: `publicado`, `publicadoPor`, `at`. Lo escribe el docente, el directivo o el **preceptor de ese curso** (`cursos.preceptorUid`). Despublicar es `publicado: false`; no se borra.

**Quién lee las notas:** el docente, el docente de esa materia, el preceptor de ese curso, y el alumno y su familia con el candado abierto y el boletín publicado. **El directivo no lee `notasMateria` por serlo:** ve las notas **finales de cada cuatrimestre** (y del año) en `notasFinales`, y las **parciales** (las notas sueltas) solo si el docente de esa materia acepta su pedido en `solicitudesNotas`. **Se leen de a un documento por su id (`noteId`), no por consulta**, porque las reglas dependen de otros documentos y Firestore no puede probar que una consulta cumple. Solo el docente de `admins` puede listar la colección. **Al guardar notas, un alumno por lote** (`ALUMNOS_POR_LOTE = 1`: su `notasMateria` y su `notasFinales` juntas): las reglas pueden leer 20 documentos por lote y, probado con el emulador, un lote de 8 alumnos no entra (falla en el 3.º o 4.º). Para varios alumnos se hacen varios lotes, en paralelo: cada uno es un pedido aparte con su propio límite.

**`consolidated()`** (port de `NotaCalculadora.CalcularAsync`): la calificación a mano gana; con subperiodos, promedia las notas de abajo; sin subperiodos, promedia las sueltas; el **anual** solo promedia si **todos** sus periodos tienen nota y están entre 7 y 10, si no queda en blanco y `yearStatus()` dice «a intensificar» o «en curso». `boletinVisible()` aplica la regla del C#: el alumno ve su boletín solo si **todos** sus cursos de ese año están publicados (las reglas miran el curso de cada nota; lo de «todos» lo resuelve la app).

**Diferencias con el C#, a propósito**
- Un documento por periodo, materia y alumno (el C# usa una fila por nota, con `Orden`). La nota consolidada no se guarda como caché: se calcula siempre.
- Tipos `trimestre`, `cuatrimestre` y `anual`; el «Parcial» del C# es acá una nota suelta.
- Un periodo dado de baja no cuenta en los promedios.
- El C# genera un **Aviso** al publicar por primera vez: acá todavía no.
- La valoración posterior a la intensificación (`inten`) de `calificaciones` no tiene equivalente en `notasMateria`: queda pendiente decidir si se suma. `legacyToNotes()` (migración de `t1`/`t2`, `dic`, `feb` y `finalManual`) no la lleva.

**Falta:** la pantalla del docente (propuesta: Ajustes → Periodos y notas), el aviso al publicar, correr las pruebas de reglas, migrar las notas existentes con `legacyToNotes()` y las pantallas del directivo (ver las finales, pedir parciales) y del docente (aceptar o rechazar). Con esto el directivo ya no lee `notasMateria` sin permiso: **al cargar notas, la app tiene que guardar también `notasFinales`** (`finalDoc()` en `periodosLogic.js`); hasta que haya pantalla, nada cambia para nadie. Para abrirlo a familias y alumnos: `docs/FIREBASE.md`, 3 quáter. Cuando se publiquen las reglas: `npm run deploy`.

## Pruebas
- `npm test`: la lógica y el texto de las reglas (`tests/cuenta_prueba.test.js`).
- `npm run test:reglas`: las reglas con el emulador de Firestore: `tests-reglas/roles.reglas.js` (roles y cuenta de prueba), `tests-reglas/cursos.reglas.js` (todas las demás colecciones y el candado de consultas y entregas) `tests-reglas/estructura.reglas.js` (cursos, materias, docente por materia e inscripciones; paso 2) `tests-reglas/familias.reglas.js` (invitaciones, reclamo y lo que ve una familia; paso 3) `tests-reglas/periodos.reglas.js` (periodos, notas por materia y boletín publicado; paso 4) y `tests-reglas/directivo.reglas.js` (notas finales, pedidos del directivo y permiso del docente). Las de los pasos 2, 3 y 4 todavía sin correr (el emulador necesita bajar un archivo de Google que no se pudo en el entorno donde se escribieron). `npm test` (lógica y texto de las reglas) pasa completo. **Necesita Java y correrse en tu computadora.** Corrida el 6 de diciembre de 2026: las **17 pruebas de `roles.reglas.js` pasan** (cuenta de prueba, alumno común, docente y roles apagados). Las de `cursos.reglas.js` todavía no se corrieron. Los `PERMISSION_DENIED` que se ven en pantalla son esperados: son las pruebas que comprueban que algo queda prohibido.

## Cuidados
- Los roles cambian quién puede leer datos de menores. Para familias y directivos, consultar con la escuela antes de cargar datos reales.
- Las reglas de las colecciones nuevas no se probaron con cuentas reales hasta publicarlas (`npm run deploy`).
