# Roles: plan y estado

Última actualización: 8 de diciembre de 2026 (hora de Argentina). Última corrida completa (7/12/2026, 22:14): pasaron 253 de 254 pruebas en 7 de 9 archivos. Falló 1 por un error de la prueba nueva del boletín publicado (corregido) y `estructura.reglas.js` no llegó a correr (se cerró el proceso en Windows, código 3221226505): hay que repetir esos dos archivos; falta publicar las reglas (`npm run deploy`) y probar con cuentas reales.

## Idea
Hoy hay dos tipos de cuenta: el **docente** (existe `admins/{UID}`) y los **alumnos** (email verificado y perfil con curso).
Se suman más roles sin rediseñar el ingreso. **Nadie se asigna un rol: lo habilita el administrador** (el docente/directivo), cargando antes el email de la persona.

## Hoy: qué se ve y quién ingresa
- **Roles encendidos:** Familia, Directivo, Preceptor y Docente están encendidos en `src/account/roles.js` y tienen su pantalla. **Encender un rol no da acceso a nadie:** el rol de cada cuenta lo asigna el administrador (invitación de email, Panel docente → Ajustes → Roles, o por código QR en el caso de alumnos y familias). La colección `roles/{UID}` la escriben solo el docente (administrador) y las altas por invitación o por código que validan las reglas. El perfil del alumno no admite un campo de rol.
- **Los alumnos ven solo la intensificación:** mientras todas las herramientas de Mis cursos estén cerradas (`open: false`), el alumno no ve «Mis cursos». Rige además la política `SOLO_INTENSIFICACION` (`src/sections.js`): mientras esté en `true`, el alumno ve solo la intensificación, su cuenta y su progreso aunque una herramienta tenga `open: true`; las direcciones que no le corresponden lo devuelven a la portada. Para abrir una herramienta hay que pasarla a `open: true` **y** poner la política en `false`. El docente y la cuenta de prueba ven todo.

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
| **Alumno** | Se registra solo, con el email verificado, y elige su curso; queda **pendiente** hasta que el docente lo aprueba | El docente lo aprueba (Panel docente → Alumnos); las cuentas anteriores cuentan como aprobadas |
| **Familia** | Ingresa con su cuenta de Google o email | El administrador carga antes su **email y los hijos** vinculados |
| **Docente, preceptor, directivo** | Ingresa con su cuenta | El administrador carga antes su **email y su rol** (y los cursos o materias que le tocan) |

- **Invitación por email.** El administrador crea `invitaciones/{email en minúscula}` con el rol y, según el caso, los hijos (`hijos`: UID de cada alumno) o los cursos. Cuando esa persona ingresa con ese email **verificado**, la app crea su `roles/{UID}` (y `familias/{UID}` con sus hijos) y marca la invitación como usada. Las reglas aceptan ese alta solo si la invitación existe y coincide con lo que se pide: la persona **no puede reclamar otro rol ni otros hijos**.
- **Por qué no se copia el C# exacto** (crear la cuenta con contraseña provisoria y mandarla por mail): en Firebase la app no puede crear cuentas de otras personas sin un servidor (Cloud Functions, plan de pago), y mandar contraseñas es menos seguro que el ingreso con Google. La invitación logra lo mismo.
- **Sin invitación** la persona entra como alumno y no ve nada más. **La familia nunca elige a qué alumno pertenece.**
- **Panel docente → Ajustes → Roles** sigue sirviendo para los pocos docentes y preceptores y para quitar roles. Para familias hace falta una pantalla con la lista de emails y los hijos, con carga por CSV.

## Ingreso por código (QR del cuaderno de comunicaciones) — decidido el 7 de diciembre de 2026
Reemplaza, para **alumnos y familias**, el registro libre y la carga de familias por email. Docentes, preceptores y directivos **siguen por invitación de email** que da el administrador (son pocos, tienen email y ven datos de muchos alumnos).

**Por qué no usuario y contraseña en el QR:** sin servidor (Cloud Functions, plan Blaze) la app no puede crear la cuenta de otra persona, y una contraseña impresa en el cuaderno de un menor es un riesgo. El QR lleva solo un **código largo, al azar (192 bits), de un solo uso y sin vencimiento**; quien lo escanea ingresa con **Google o email** (verificado) y la app lo vincula sin que escriba nada.

| Quién | Qué hace la escuela | Qué pasa al escanear el QR |
|---|---|---|
| **Alumno** | Carga la lista del curso (nombre y apellido reales). Cada alumno tiene su código | Entra **aprobado**, con el nombre, curso y sección del código (no puede cambiarlos): se crean su perfil, su entrada en el directorio, su inscripción y su fila en el plantel |
| **Familia** | Un código por familia (los hermanos comparten uno; hasta 4 hijos), que apunta a los códigos de los hijos | Queda **pendiente** hasta que el **directivo o el docente la aprueban**; no ve nada de sus hijos hasta entonces. Los hijos son los de su código: no los elige. **Solo puede ingresar después de que ingresaron todos sus hijos** |

**Reglas** (`firestore.rules`, colección `codigos/{código}`): los crean el docente o el directivo (de a uno por lote de 10); cualquiera con sesión verificada **lee uno por su id** pero nadie lista; se reclaman una vez (el código se marca usado en el mismo lote que crea el perfil o el vínculo); uno usado no se borra, uno sin usar sí (si se pierde el cuaderno, se borra y se emite otro). El plantel se suma **aparte** con `arrayUnion` (el alumno no lee el plantel) y solo con su propia fila.

**Riesgo que queda (sin vencimiento):** gana el primero que escanea. Si se pierde un cuaderno antes de que el alumno ingrese, otra persona podría quedar como ese alumno. Se controla viendo el directorio y el plantel, y borrando el código sin usar. Una cuenta alumno que no es la correcta se borra desde Panel docente → Alumnos y se emite un código nuevo.

**Aprobación de familias:** solapa **Aprobar familias** en `#/directivo` (`FamiliasPorAprobar.jsx`); el docente también puede aprobar según las reglas. Una familia pendiente ve «Esperando aprobación». Rechazar borra el vínculo (`familias/{uid}`); el rol queda y se quita desde Roles.

**Ruta:** `#/ingreso/CÓDIGO` guarda el código en el dispositivo; al iniciar sesión, `loadAccount` lo reclama solo si la cuenta es nueva (sin perfil ni rol). **Si la cuenta ya tiene perfil o rol, o es docente, el código se descarta y la app avisa «Esta cuenta ya está registrada…» (8/12/2026); con la sesión abierta se vuelve a cargar la cuenta al abrir el enlace, así que el aviso sale enseguida.**

## Qué ve y qué puede cambiar cada rol (propuesta)
| Rol | Ve | Puede cambiar |
|---|---|---|
| **Administrador** (`admins/{UID}`) y **Directivo** (el `Admin` del C# se reparte entre los dos: el administrador da los roles de personal y la parte técnica; el directivo aprueba familias y arma la estructura) | Todo | La estructura de la escuela (cursos, materias, quién dicta cada una, inscripciones), las invitaciones y los roles; observaciones y materias pendientes |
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
- **La final anual** (regla vigente desde el 7/12/2026, `finalCalculada` en `src/account/docenteLogic.js`): cursada y 1.ª intensificación aprueban con 7; diciembre y febrero, con 4. La final es el promedio de la nota con que aprobó cada cuatrimestre, o la de la materia completa rendida en diciembre o febrero; si le queda algo sin aprobar, queda en blanco. Detalle en «Orden propuesto para hacerlo», paso 5. *Antes* se promediaba solo con los dos periodos entre 7 y 10, como `NotaCalculadora` del C#: esa regla sigue solo en `consolidated` (`periodosLogic.js`), que ninguna pantalla usa, y en las notas viejas de Mis cursos (`calificaciones`).
- **Historial de cambios** (8/12/2026): colección `historial`, de solo agregar. Registra la estructura (cursos, materias, docente por materia), los roles del personal y la publicación del boletín, con quién y cuándo. **No registra** notas, faltas, inscripciones ni nombres de alumnos o familias, para no vigilar el trabajo diario de los docentes ni guardar datos de menores. Lo lee solo el administrador (abrirlo al directivo es una línea en las reglas, si la escuela lo decide); nadie lo edita ni lo borra. Sin Cloud Functions, lo escribe la app: las reglas garantizan que no se altere, no que se escriba siempre.
- **Borrado definitivo de cursos** (8/12/2026): un curso se da de baja; el **administrador** puede borrar definitivamente uno **de baja y sin registros escolares** (notas, parciales, finales, faltas del boletín o de materia, boletín publicado). Pide escribir una frase y borra en cascada lo que depende del curso. Las reglas exigen administrador y curso de baja; la ausencia de registros la revisa la app (`src/account/borrarCursoLogic.js`), porque las reglas no pueden buscar en otras colecciones. El directivo no borra.
- **Boletín publicado por curso y año** (`BoletinPublicacion` en el C#): lo publica el preceptor o el directivo; hasta entonces familia y alumno no ven nada, ni que existe.

## Circuito de notas y faltas: docente, preceptor y directivo (decidido el 6 de diciembre de 2026)
Reemplaza a lo que antes decía el paso 5 sobre quién carga qué. Se toma del proyecto en C# (`AsistenciaCalculadora`, `NotaCalculadora`, `BoletinPublicacion`).

| Rol | Carga | Ve |
|---|---|---|
| **Docente** | Por cuatrimestre y de **su materia**: valoración preliminar (TEA, TEP o TED) y nota final. También las **faltas de su materia**, que **no van al boletín** | Su materia, con un **mini boletín** (notas, valoración y faltas de la materia) que **no reemplaza al boletín** |
| **Preceptor** | **Asistencia del curso** (la que va al boletín), con la regla de Educación Física; y **aprueba** lo que cargó el docente para que pase al boletín del curso | Todo lo de sus cursos |
| **Directivo** | Nada | **Todas las faltas, las notas finales y las valoraciones**; las parciales siguen pidiéndose con permiso del docente |

**Reglas decididas**
- **Preceptor:** tiene a cargo **tres años** (1.º, 2.º y 3.º, o 4.º, 5.º y 6.º), con todas sus secciones. Se guarda en `cursos.preceptorUid`, un curso por vez, así que se asigna a los tres años.
- **El preceptor solo aprueba.** No corrige notas ni valoraciones del docente: si algo no está bien, **avisa al docente para que lo revise** (queda como aviso de «revisar» con un mensaje) y recién entonces aprueba. Lo aprobado entra al boletín del curso.
- **Mini boletín:** lo ven el alumno y la familia **solo cuando el docente lo autoriza** (por materia y cuatrimestre). Es informativo; el boletín oficial es el que publica el preceptor.
- **Faltas del boletín** (las del preceptor), igual que `AsistenciaCalculadora` del C#:
  - Día **sin** Educación Física: ausente = 1, tarde = ¼.
  - Día **con** Educación Física: la falta se reparte mitad y mitad. Clase: ausente = ½, tarde = ¼. Educación Física: ausente = ½; **tarde no suma** (decidido).
  - Presente y justificado no suman. Ejemplos: falta solo a EF y viene a la escuela = ½; falta a EF y llega tarde = ¼ + ½ = ¾.
  - Se muestran como fracción (3 ¼). Hace falta saber **qué días tiene Educación Física cada curso** (`Curso.TieneEducacionFisica` en el C#).
  - La asistencia de hoy de la app (ausente 1, tarde ¼, sin reparto) pasa a ser la **del docente por materia**; la del boletín es la del preceptor, con la regla de EF.
- **Faltas del docente:** son de su materia, se ven en el mini boletín y **no suman al boletín**.

**Hecho (6/12/2026):** `src/account/faltasLogic.js` (port de `AsistenciaCalculadora`: fracción de falta, total, presentismo y formato ¼ ½ ¾; `tests/faltas.test.js`), `cursos.diasEF` y la colección `asistenciaBoletin/{curso_fecha_alumno}` con sus reglas (`tests-reglas/faltas.reglas.js`). **Pantalla del preceptor hecha (6/12/2026):** `src/account/Preceptor.jsx` (`#/preceptor`): elige curso y día, ve los alumnos del curso con clase y Educación Física (desde el 8/12, un renglón compacto por alumno con botones P · A · T · J, aviso de sábado o feriado y barra fija de «Guardar», `FilaAsistencia.jsx`), y guarda la asistencia del boletín (todos arrancan presentes; cada alumno muestra su falta del día, por ejemplo ¾). Para eso, **Panel docente → Ajustes → Estructura → Cursos → «Preceptor y Educación Física»** asigna el preceptor y los días con Educación Física de cada curso, y al inscribir o quitar alumnos se actualiza el **plantel** (`planteles/{año_curso}`: UID y nombre de cada alumno, porque el preceptor no lee los perfiles). El rol Preceptor ya está encendido. Un preceptor entra sin perfil de alumno y ve solo su pantalla.

**Pantalla del directivo hecha (6/12/2026, solo lectura):** `src/account/Directivo.jsx` (`#/directivo`): elige curso y ciclo lectivo y ve **Faltas** (por alumno: 1.º y 2.º cuatrimestre, total, días con asistencia y presentismo, con la regla de Educación Física) y **Notas finales y valoraciones** (por alumno y materia: calificación de cada cuatrimestre y del año, TEA/TEP/TED, intensificación). No carga nada y las notas parciales siguen siendo del docente (se piden con permiso). Las notas finales aparecen cuando los docentes las carguen: hoy ninguna pantalla las escribe. **Todavía no arma la estructura de la escuela desde su cuenta** (inscribir necesita leer los perfiles de los alumnos: decisión pendiente).

**Pantalla del docente de materia hecha (6/12/2026):** `src/account/Materias.jsx` (`#/materias`): elige ciclo, curso y materia (las que le asignaron) y tiene dos solapas: **Valoración y nota final** (por alumno y cuatrimestre; se guarda en `notasMateria` y `notasFinales` en un lote por alumno, con la nota como calificación a mano del cuatrimestre) y **Faltas de mi materia** (colección `asistenciaMateria`, un registro por alumno y día; ausente 1, tarde ¼; **no van al boletín**). El docente lee el plantel del curso porque figura en `planteles.docentes`, que Estructura mantiene al asignar docentes e inscribir. En **Estructura → Por curso** hay un botón para **crear los periodos del ciclo** (Anual, 1.º y 2.º Cuatrimestre): sin ellos no se pueden cargar notas. **Roles encendidos:** directivo, preceptor, docente y familia; encender un rol no da acceso a nadie, el rol de cada cuenta lo asigna el docente principal. **Estado de las notas y mini boletín hechos (6/12/2026):** cada nota final lleva `estado`: **cargada** (la dejó el docente; si la cambia, vuelve a este estado), **revisar** (el preceptor pidió revisarla, con un aviso de hasta 200 caracteres) o **aprobada**. El preceptor la maneja desde la solapa **Aprobar notas** (`Preceptor.jsx`) y las reglas solo le dejan tocar `estado`, `aviso`, `revisadoPor` y `revisadoAt`: nunca la nota ni la valoración. El docente ve el estado y el aviso en su pantalla y tiene la casilla **Mostrar el mini boletín** (`miniBoletines/{ciclo_curso_materia}`). Alumno y familia leen la nota final y las faltas de la materia solo si el docente lo autorizó **y** el candado `miniBoletin` de `config/herramientas` está abierto (cerrado por ahora: falta su pantalla). **Pantalla del alumno hecha (6/12/2026):** `#/mis-notas` (`src/account/MisNotas.jsx`, lógica en `miniBoletinLogic.js`): las materias que el docente autorizó, con la nota y la valoración de cada cuatrimestre, la nota del año y las faltas de la materia; marca «Revisada» lo que el preceptor aprobó y **no exige** esa aprobación. Está cerrada a los alumnos (`MIS_NOTAS_ABIERTO` en `src/sections.js` y el candado `miniBoletin`). Las faltas se leen de `resumenFaltasMateria` (un documento por alumno y materia, con `c1` y `c2`): el docente lo mantiene al guardar sus faltas y tiene un botón para recalcularlo, porque el alumno no puede listar los registros de cada día. Alumno y familia leen `miniBoletines` solo los autorizados y con el candado abierto. **Pantalla de la familia hecha (6/12/2026):** `#/familia` (`src/account/Familia.jsx`): elige a cuál de sus hijos vinculados mirar (selector si tiene más de uno) y ve su mini boletín con el mismo componente que el alumno. **El reclamo de la invitación ya está conectado al ingreso** (`loadAccount` en `src/account/store.js`): quien ingresa con un email verificado que tiene una invitación sin usar recibe su rol y, si es familia, el vínculo con sus hijos; sin invitación, entra como alumno. **Rol Familia encendido** (sin invitación nadie lo tiene, y el mini boletín sigue con el candado cerrado). **Cambio de reglas a consultar con la escuela:** la familia lee el perfil (`users/{hijo}`) de sus hijos vinculados, solo para mostrar el nombre; el perfil incluye el email del hijo y sus visitas. **Boletín oficial, paso 1 hecho (7/12/2026):** `src/account/boletinOficialLogic.js` (port de `BoletinService`/`BoletinData` del C#): por alumno, una fila por materia (valoración preliminar y calificación de cada cuatrimestre, año, diciembre y febrero) y las inasistencias del boletín por cuatrimestre con la regla de Educación Física; solo entra lo `aprobada`. **Paso 2 hecho (7/12/2026):** solapa Boletín del curso (`BoletinCurso.jsx`) para preceptor y directivo: vista previa, impresión y publicación por curso y año (`boletinPublicaciones`); `BoletinSheet` acepta varias filas. **Corregido (7/12/2026):** días hábiles e inasistencias salían vacíos porque `hojasBoletin` pasaba `c1/c2` y la hoja lee `t1/t2`. **Falta:** la lectura de alumno y familia (cambio de reglas).

**Cuentas de prueba:** `node scripts/sembrar-pruebas.mjs` (ver el encabezado del archivo) crea alumno, docente, preceptor y directivo de prueba, con 1.º A armado: preceptor y días de Educación Física, Matemática con su docente, el alumno inscripto, el plantel y los periodos del año. Se corre una vez en tu computadora con una clave de servicio de Firebase.

**Cómo se traduce (lo que falta: pantallas, estado de las notas y mini boletín)**
- `cursos.diasEF` (días de la semana con Educación Física) y `asistenciaPreceptor/{año_curso_alumno_fecha}` con dos registros por día (`clase` y `ef`), más `src/account/faltasLogic.js` (port de `AsistenciaCalculadora`, con `calcularFraccionFalta`, `calcularTotalFaltas` y el formato en fracción).
- `notasFinales` suma un `estado` (`cargada`, `revisar`, `aprobada`) y `miniBoletin` queda autorizado por el docente por materia y cuatrimestre. Solo lo `aprobada` entra al boletín.
- Reglas: el preceptor de ese curso escribe la asistencia del boletín y cambia el `estado` a `aprobada` o `revisar`, **sin poder cambiar la nota**; el directivo lee todo eso. Primero reglas y pruebas, después pantallas.


**Estructura desde la cuenta del directivo hecha (7/12/2026):** la solapa **Estructura** de `#/directivo` reutiliza `EstructuraPanel.jsx` (cursos, materias, preceptor y días de Educación Física, docente de cada materia, periodos e inscripciones). Las reglas ya le dejaban escribir esas colecciones; faltaba que pudiera **leer** a quién inscribir y a quién asignar. Se resolvió sin abrirle los perfiles: (1) **`directorio/{uid}`** (nombre, curso y sección, sin email ni visitas), que escribe solo el docente con el botón **Actualizar el directorio del directivo** (Ajustes → Estructura; hay que tocarlo cuando se registran alumnos nuevos o cambia un nombre, y al borrar un alumno se borra su entrada) y leen el docente y el directivo; (2) el directivo puede **listar `roles`** para elegir preceptor y docentes (solo lectura: sigue sin asignar roles). `users` sigue cerrado para el directivo. Pruebas: `tests/estructura.test.js` y `tests-reglas/estructura.reglas.js`.

## Boletín por materia y boletín oficial (diseño acordado el 7 de diciembre de 2026)
Es lo que hay que gestionar bien. Parte de lo ya hecho (mini boletín, estados de las notas, boletín del curso) y ordena quién ve qué.

**1. Boletín de cada materia (lo genera cada docente)**
- Cada docente arma el boletín **de su materia** y lo ven **el alumno y su familia**.
- **1.er cuatrimestre:** valoración preliminar, calificación del cuatrimestre y, si el docente lo permite, las **notas parciales**. Incluye la **fecha límite de carga** que fija la escuela.
- **2.º cuatrimestre:** lo mismo, y la **nota final** solo si aprobó los dos cuatrimestres.
- **Cómo se aprueba la materia:** si aprueba la **intensificación de diciembre del 1.er cuatrimestre**, queda aprobado ese cuatrimestre; si además aprueba el 2.º, **aprueba la materia y va la nota final**. **Nota del 1.er cuatrimestre para la final (decidido el 7/12):** si lo aprobó en el año, cuenta **esa** nota; si lo desaprobó y aprobó en la **intensificación de diciembre**, cuenta **la nota de la intensificación**. La final sigue pidiendo aprobar los dos cuatrimestres. **Hecho** en el paso 5 (abajo).
- **El docente decide, por materia, si familias y alumnos ven las calificaciones parciales y las asistencias de su materia.** Hoy el candado `miniBoletin` abre o cierra todo junto; hay que separar «parciales» y «asistencia de la materia».

**2. Preceptor**
- Carga **la asistencia de todo el año** (la del boletín, con la regla de Educación Física).
- **Para el boletín oficial recibe las calificaciones cuando las solicita.** Propuesta a definir: el preceptor hace el **pedido desde la app** y a cada docente le llega un **aviso** que marca como **leído** (se puede reutilizar el mecanismo de «Avisos» con «Leyeron X de N»). El docente carga o confirma y el preceptor ve quién respondió y quién falta.
- **Solo aprueba, no corrige** (ya hecho: estados cargada, revisar, aprobada). Cuando da el visto bueno, **lo aprobado pasa solo al boletín general del curso** (ya hecho: el boletín del curso arma las hojas con lo aprobado y avisa lo que queda afuera).
- **Publica el boletín del curso.** Alumno y familia ven **el boletín completo recién cuando el preceptor lo publica**. **Hecho (7/12/2026):** al publicar se guarda una **copia por alumno** (`boletinesPublicados/{año_uid}`, con la hoja ya armada, solo textos) y las reglas dejan leerla al alumno (la suya) y a la familia aprobada (la de sus hijos) **solo con el boletín del curso publicado y el candado `boletinEscuela` abierto**; despublicar la oculta. Publicar de nuevo actualiza las copias. Se lee de a una por su id: una consulta por lista no puede evaluar estas reglas. El alumno la ve en «Mis notas» (cerrada por `MIS_NOTAS_ABIERTO`) y la familia en su pantalla.

**3. Directivo**
- Ve **boletines, cuatrimestres y notas finales**; las **notas parciales solo si el docente lo permite** (ya hecho: `solicitudesNotas`).

**4. Familia y alumno**
- Ven **solo lo propio y solo lo publicado o autorizado**: el boletín de cada materia que el docente autorice y el boletín completo cuando el preceptor lo publique.

**Orden propuesto para hacerlo**
1. **Hecho (7/12):** reglas y pruebas (`tests-reglas/boletinPublicado.reglas.js`): alumno y familia aprobada leen su copia del boletín publicado.
2. **Hecho (7/12):** pantalla de lectura (`BoletinPublicado.jsx`) en la familia y en Mis notas, con estados cargando, sin publicar, error e impresión.
3. **Hecho (7/12), falta correr las pruebas con el emulador:** candados por materia. `miniBoletines` suma `parciales` y `asistencia` (apagados si no están; `visible` sigue siendo la casilla principal). Las parciales se cargan en «Mis materias» y se copian sin observación a `notasParciales`. Alumno y familia **ya no leen `notasMateria`** (antes podían con el boletín publicado). Sin nota final a mano, la del cuatrimestre es el promedio de las parciales.
4. **Hecho (7/12), falta correr las pruebas con el emulador:** pedido de calificaciones (`pedidosCarga`) desde «Aprobar notas», con «leído» del docente en «Mis materias» y «Cargadas X de N». El directivo pone una **fecha límite por cuatrimestre** (`fechasCarga`, solapa «Fechas de carga»), informativa, visible para preceptores y docentes.
5. **Hecho (7/12), falta probar:** intensificación y nota final («Mis materias» → Intensificación y final). Cursada y 1.ª intensificación (solo 1.er cuatrimestre) aprueban con 7; diciembre y febrero con 4. Quien debe los dos puede rendir la materia completa (esa es la final) o aprobar uno solo. Si no, la final es el promedio de la nota con que aprobó cada cuatrimestre (**confirmar con la escuela** el caso de un cuatrimestre aprobado con 4). El docente puede ponerla a mano. El preceptor la aprueba en «Aprobar notas» → Nota final e intensificación. Reemplaza la regla anterior de promediar solo entre 7 y 10.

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
| `calificaciones/{año_curso_materia_uid}` (ya existe, **no se toca**) | Lo que usan hoy Notas y Boletín: dos cuatrimestres fijos (`t1`,
## Baja de cuentas (8/12/2026)

Alumnos: `users.estado = "baja"`. Roles: `roles.activo = false`. En los dos casos no entran. El borrado definitivo lo hace solo el administrador y solo después de la baja.

## Unificación del circuito de notas y datos de la escuela (8/12/2026)

- Se retiraron las pantallas viejas de Notas, Asistencia y Boletín de «Mis cursos» (`calificaciones` y `asistencia` quedan solo en las reglas para permitir limpiar cuentas anteriores). Todo el circuito pasa por `#/materias`, `#/preceptor` y `#/directivo`.
- El encabezado de escuela, distrito y turno (`config/escuela`) se edita en **Estructura** tanto por el administrador como por el directivo (`isStaff()`). Si el turno general queda vacío, cada boletín toma el turno del propio curso.
- El mini boletín conserva la visualización de la nota final de la materia sin exigir la aprobación previa del preceptor (mostrando el chip «Revisada» cuando ya está aprobada).
- Acordado (08/12/2026): soportar alumnos que recursan materias puntuales a contraturno en un curso inferior, emitiendo un único boletín RITE del curso principal con las materias adeudadas. Se hace en tres tandas.

### Alumno recursante (materias sueltas)
**Modelo.** El alumno está inscripto en su **curso principal** (por ejemplo 3.º A) y, además, en el **curso inferior** donde recursa (por ejemplo 2.º A) con una inscripción de **materia suelta**: `inscripciones/{año_curso_alumno}` lleva `soloMaterias` (de 1 a 10 ids de materia) y `principalId` (el curso principal). Sin esos campos la inscripción es la de siempre y cursa todas las materias del curso. Las notas siguen guardándose con el curso inferior en el id (`periodo_curso_materia_alumno`), así que el docente de esa materia las carga como hoy.

**Reglas (tanda 1, 08/12/2026; pruebas en `tests-reglas/recursante.reglas.js`, verificadas 320/320 con el emulador):**
- Crean la inscripción de materia suelta solo el docente y el directivo (`isStaff()`), y solo si el alumno ya está inscripto y activo en el curso principal, que a su vez no puede ser otra materia suelta. El alta por código del alumno no puede traer esos campos.
- `notasMateria`, `notasParciales` y `notasFinales` exigen que el alumno **curse esa materia** (`cursaMateria`): con `soloMaterias`, solo las de la lista.
- El **preceptor del curso principal** lee y aprueba (o pide revisar) las notas finales del alumno en el curso inferior (`isPreceptorPrincipal`), igual que el preceptor del curso inferior. Solo cambia el estado y el aviso, nunca la nota, y queda anotado quién aprobó (`revisadoPor`). No gana ningún otro acceso al curso inferior.
- El plantel del curso inferior lleva `materias` en la fila del recursante (no hace falta cambiar las reglas del plantel).

**Lógica y pantallas (tanda 2, 08/12/2026; pruebas en `tests/recursante.test.js`):**
- En `Estructura → Por curso`, debajo de la inscripción común aparece **«Inscribir alumno recursante (materias sueltas a contraturno)»** cuando el curso tiene materias y existen cursos activos de un año superior del mismo nivel. Al guardar o quitar actualiza tanto el plantel del curso inferior (`materias`) como el del curso principal (`recursadas`). Si se quita al alumno de su curso principal, avisa y quita a la vez sus materias sueltas dependientes.
- En `#/materias` (`Materias.jsx`), `alumnosDeMateria` filtra el plantel para que cada docente del curso inferior vea y cargue notas/faltas únicamente de los alumnos que cursan su materia.
- En `#/preceptor` (`Preceptor.jsx`) y `#/directivo` (`directivoLogic.js`), la asistencia general del día toma solo `alumnosRegulares`. En **Aprobar notas**, ambos preceptores (curso inferior y curso principal) ven las materias recursadas, el estado compartido y quién aprobó o pidió revisar (`revisadoPorLabel`). En `MisNotas.jsx`, el mini boletín recorre todas las inscripciones del alumno (marcando `(recursada)` en las materias sueltas).

**Boletín único RITE (tanda 3, 08/12/2026; pruebas en `tests/boletin_oficial.test.js`):**
- El boletín oficial del **curso inferior** excluye a los alumnos recursantes (`alumnosRegulares`), no pide sus notas ni publica copia para ellos.
- El boletín oficial del **curso principal** (`boletinOficialLogic.js`, `BoletinCurso.jsx`, `Boletin.jsx`) marca las materias propias con `TIPO: C` (y el año del curso principal) y agrega debajo las materias recursadas con `TIPO: R` (y el año del curso inferior en la columna `AÑO`), respetando que solo entran calificaciones aprobadas y advirtiendo las pendientes antes de publicar.
