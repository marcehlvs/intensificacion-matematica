# Primera carga de la escuela: guía para administrador y directivo

Fecha de la revisión: 17/12/2026. Repo: `marcehlvs/intensificacion-matematica` (con los patches 0003, 0004 y 0005 aplicados).

> Esta guía no incluye nombres de docentes ni de alumnos. Los datos reales se cargan desde la app y viven en Firebase, no en el repo.

---

## 1. Qué es cada cosa (para no confundir los «cursos»)

En el proyecto la palabra «curso» aparece en tres lugares distintos:

| Qué es | Dónde vive | Se puede crear o borrar |
|---|---|---|
| **Intensificación** (1.º, 2.º, 3.º, 5.º y 6.º, A y B) | Fija en el código | No. Es del alumno, no se toca |
| **Mis cursos** (herramientas del docente por curso) | Fija en el código; sale de los mismos grupos de la intensificación | No |
| **Cursos de la escuela** (Estructura: los 12 de secundaria con sus materias, docentes, alumnos, notas y boletín) | **Firebase (colección `cursos`)** | **Sí. De esto trata esta guía** |

**Alumnos de prueba:** en Mis cursos → Alumnos hay una casilla «Mostrar alumnos de prueba» con 20 alumnos ficticios por curso. Se arman en el navegador, no se guardan en Firebase y no los ve nadie más. No hay nada que borrar.

---

## 2. Estado del proyecto

| Parte | Estado |
|---|---|
| Intensificación (práctica, Examen 1 y 2, puntaje, avatar) | En uso por los alumnos |
| Modo aventura | Hecho, pero cerrado a los alumnos hasta activarlo en Ajustes → Intensificación → Modo aventura |
| Escuela completa (estructura, roles, QR, notas, faltas, boletín, recursantes, historial) | Hecha. **Falta probarla con cuentas reales** |
| Mis cursos, «Mis notas» y boletín para alumnos y familias | Cerrados a los alumnos |
| Pedido de notas parciales (directivo → docente) | Hecho el 17/12/2026, sin probar con Firebase real |

**Regla de oro del proyecto:** nada nuevo se ve ni se escribe desde la cuenta de un alumno hasta abrirlo a propósito. Cargar la escuela no cambia lo que hoy ven los alumnos de la intensificación.

**Lo que se agregó hoy (17/12/2026) y todavía no se probó con Firebase real:**
- Solapa **Profesores** en Estructura: asignar a un docente sus materias y cursos (patch 1).
- **Cargar plan de estudios:** crea los 12 cursos con sus materias (patch 2).
- **Educación Física** como materia de los 12 cursos y sus días de contraturno (patches 3 y 4).
- **Invitar docente** por el directivo, solo con rol Docente (patch 5). Toca `firestore.rules`.

**Pendiente antes de usarlo en serio:**
1. Correr `npm run test:reglas` en tu compu (necesita Java). Las pruebas de reglas nuevas no se pudieron correr en la revisión.
2. Publicar con `npm run deploy` (incluye las reglas).
3. Revisar los nombres de las materias que se escribieron completos a partir de abreviaturas (ver el punto 5, paso 1).

---

## 3. Quién hace qué

| Rol | Entra por | Qué hace |
|---|---|---|
| **Administrador** | Panel docente. Existe como documento `admins/{UID}` creado a mano en la consola de Firebase | Todo: roles, invitaciones, estructura, QR, ciclo lectivo, historial, copia de seguridad y **borrado definitivo de cursos** |
| **Directivo** | `#/directivo` | Arma la estructura (cursos, materias, docentes), invita **docentes**, ve faltas y notas finales, carga QR, aprueba familias. Lo demás, solo lectura |
| **Docente** | `#/materias` | Notas, faltas y valoración de **su materia**, y qué ven alumnos y familias |
| **Preceptor** | `#/preceptor` | Asistencia del boletín, pide calificaciones a los docentes, aprueba y publica el boletín |
| **Familia / Alumno** | Ingreso con email verificado o QR | Ven lo que la escuela abre |

**Dónde está cada cosa:**
- **Administrador:** Panel docente → Ajustes → **Escuela** → Estructura, Roles, Códigos de ingreso, Aprobar familias, Familias. Ajustes → **Archivo** → Ciclo lectivo, Historial, Copia de seguridad.
- **Directivo:** `#/directivo` → **Gestión escolar** → Estructura, Códigos de ingreso, Aprobar familias, Fechas de carga, Copia de seguridad.

---

## 4. ¿Tengo cursos de prueba para borrar?

**Desde el repo no lo puedo saber.** El código no crea ningún curso de prueba: solo existen los que alguien creó en Estructura → Cursos mientras probaba. Para saberlo, mirá esa lista.

**Cómo revisarlo (como administrador):**
1. Panel docente → Ajustes → Escuela → **Estructura** → solapa **Cursos**.
2. Mirá cada curso de la lista: año, sección, turno, nombre y si está Activo o De baja.

**Qué borrar y qué no:**

| Situación | Qué hacer |
|---|---|
| Curso con una sección o turno raro (por ejemplo «Z» o «prueba») | Borrarlo |
| Curso con alumnos reales inscriptos | **No borrarlo** (ver la advertencia de abajo) |
| Curso con el mismo año, sección y turno que uno del plan (por ejemplo 1.º A mañana) | No borrarlo. Se usa tal cual: «Cargar plan de estudios» le completa lo que falte |
| Curso del plan que está **De baja** | «Dar de alta». El plan **no** le suma materias a un curso de baja |
| Curso con notas, faltas o boletín | La app no deja borrarlo: solo darlo de baja |

### Cómo borrar un curso (solo el administrador)

El directivo no ve el botón de borrado.

1. Estructura → Cursos → en el curso, tocá **Dar de baja**. Pasa a «De baja».
2. En ese mismo curso aparece **Borrar definitivamente**.
3. La app revisa que no tenga notas, faltas ni boletín. Si tiene, te lo dice y no deja continuar.
4. Te muestra qué se borra con el curso. Para confirmar, escribí la frase que te pide, por ejemplo `BORRAR 1A MAÑANA` (si el curso tiene nombre, la frase usa ese nombre). Las mayúsculas y las tildes no importan.

**Qué se borra con el curso:** sus materias (vínculos con docentes), inscripciones, planteles, códigos QR sin usar, permisos de mini boletín, pedidos de calificaciones y pedidos de notas parciales, y los resúmenes de faltas.

**Qué NO se borra:**
- Los códigos QR ya usados quedan como registro (ya no sirven para entrar).
- Las cuentas de los alumnos y docentes. Los emails se borran a mano en Authentication.
- El catálogo de materias (Estructura → Materias): una materia solo se da de baja. **No des de baja las materias del plan**, porque «Cargar plan de estudios» no las vuelve a vincular a los cursos.

> **Advertencia:** al borrar un curso se borran también las inscripciones de sus alumnos. La app solo bloquea el borrado si hay notas, faltas o boletín. Un curso con alumnos reales inscriptos, pero todavía sin notas, **sí se puede borrar** y los alumnos quedarían sin curso. Revisá antes que no haya alumnos reales.

---

## 5. Primera carga, paso a paso

Hacé la **prueba piloto con 1.º A (mañana)** antes de abrir el resto.

### Antes de empezar
- Los patches 0003, 0004 y 0005 aplicados con `git am`, y publicado con `npm run deploy`.
- Tu cuenta de administrador (`admins/{tu UID}`) ya creada.
- Un email real y verificado de cada docente: con ese email van a ingresar.

### Paso 1. Datos de la escuela
Estructura → al pie, «Datos de la escuela» (escuela, distrito, turno). Salen en el encabezado de todos los boletines. El DNI no se guarda.

### Paso 2. Cursos y materias
- **Todos juntos (recomendado):** Estructura → Cursos → **Cargar plan de estudios**. Antes de cargar, la app muestra cuántos cursos, materias y vínculos falta crear. Crea los 12 cursos de secundaria (1.º a 6.º, A mañana y B tarde), sus materias con Educación Física y los días de Educación Física de cada curso. No pisa nada de lo que ya exista y se puede repetir.
- **Solo uno:** Estructura → Cursos → formulario **Crear curso** (nivel, año, sección, turno). Después, en Por curso, sumás sus materias una por una. El plan no se puede cargar curso por curso: carga los 12.

**Revisá estos nombres antes de cargar.** Se escribieron completos a partir de abreviaturas de las fotos y algunos son suposición:

| En la foto | Quedó como |
|---|---|
| Ciudadanía (1.º a 3.º) | Construcción de Ciudadanía |
| P. Lenguaje | Prácticas del Lenguaje |
| Salud y Ad. | Salud y Adolescencia |
| Teoría Org. | Teoría de las Organizaciones |
| Gestión Org. | Gestión de las Organizaciones |
| Proyecto Org. | Proyecto de las Organizaciones |
| SIC I / SIC II | Sistemas de Información Contable I / II |
| Micro y Macro | Micro y Macroeconomía |
| Economía P. | Economía Política |
| Com. Cul y S. | Comunicación, Cultura y Sociedad |

Si alguno no es así, se corrige en `NOMBRES` de `src/account/planEstudios.js` **antes** de cargar. Después de cargar, cambiar un nombre crea una materia duplicada.

### Paso 3. Períodos del ciclo
Estructura → **Por curso**. Si dice «Faltan los períodos de 2026», tocá **Crear los períodos de 2026** (Anual, 1.º y 2.º Cuatrimestre). Sin ellos los docentes no pueden cargar notas.

Verificá también el ciclo activo en Ajustes → Archivo → **Ciclo lectivo**.

### Paso 4. Docentes
1. Estructura → **Profesores** → **Invitar docente**. Cargá el email (el nombre es opcional). Lo pueden hacer el administrador y el directivo.
2. La persona ingresa a la app con ese email verificado y recibe el rol Docente sola.
3. Hasta que ingrese, la invitación figura como «Pendiente». Se puede revocar.

### Paso 5. Asignar materias a cada docente
**Uno por uno:** Estructura → **Profesores** → elegí docente → elegí curso → tildá sus materias → **Guardar materias**.

**Varios de una vez:** en la misma solapa, «Cargar asignaciones desde una lista». Pegás una línea por materia con el formato `email ; curso ; materia`, por ejemplo `docente@ejemplo.com ; 1A ; Matemática`. También sirve pegar columnas de una planilla. El docente se identifica por el email de su invitación, que ya tiene que haber ingresado, y el curso se puede escribir `1A`, `1 A` o `1.º A`. Tocás «Revisar la lista», la app marca cada línea (se asigna, ya estaba o error con el motivo) y «Asignar» aplica solo las correctas. La lista no se guarda en ningún lado. No saca materias ya asignadas ni pisa las de otro docente.
- Las materias que dicta otro docente quedan bloqueadas: se cambian en **Por curso**.
- Al guardar se actualiza la lista de docentes del curso.

### Paso 6. Preceptores y directivos
- Invitación por email con el rol correspondiente desde Ajustes → Escuela → **Familias**, o asignación directa desde **Roles**. Solo el administrador.
- El preceptor se asigna al curso en Estructura → Cursos → «Preceptor y Educación Física».
- El directivo ve las cuentas a través de un directorio que arma el administrador (bloque de directorio al pie de Estructura): actualizalo después de cargar alumnos.

### Paso 7. Alumnos
Ajustes → Escuela → **Códigos de ingreso**:
1. Elegí el curso y el ciclo.
2. Cargá la lista con **nombre y apellido reales** (pegada o desde un CSV). La clave de familia es opcional.
3. **Crear códigos** y después **Imprimir o guardar como PDF** la hoja de QR para el cuaderno de comunicaciones.
4. Cada alumno escanea su QR: entra **aprobado** y queda **inscripto** en su curso. El código no vence y se usa una sola vez. Si se pierde antes de que ingrese, borrá el código y cargá al alumno de nuevo.

Las familias reciben su código o invitación y **esperan aprobación** (Aprobar familias).

### Paso 8. Empezar a usar la escuela
- **Aviso del directorio:** si en Estructura aparece un aviso amarillo, el directivo todavía no ve cuentas nuevas o con cambios. Tocá «Actualizar el directorio».
- **Docente:** carga notas de su materia por período, faltas y valoración.
- **Preceptor:** carga la asistencia del boletín, pide calificaciones, aprueba y publica.
- **Directivo:** consulta faltas y notas finales. Para ver las notas sueltas (parciales) de una materia, en `#/directivo` → Seguimiento por curso → **Notas parciales (con permiso)** elige el periodo y pide permiso con un motivo. El docente lo ve en «Mis materias» y acepta, rechaza o revoca. Mientras no acepte, el directivo no ve nada.

**Reglas del boletín que ya están en el código:**
- **Faltas sin Educación Física:** ausente = 1, tarde = ¼.
- **Faltas con Educación Física:** clase ausente = ½ y tarde = ¼; Educación Física ausente = ½ y tarde = 0.
- **Nota final:** cursada e intensificación aprueban con 7; diciembre y febrero con 4. Promedia la nota con que se aprobó cada cuatrimestre.
- **Recursantes:** inscripción de una materia suelta en el curso inferior y un único boletín en el curso principal.

---

## 6. Después de la prueba piloto

- Si algo de 1.º A salió mal, corregilo ahí: con el curso sin notas todavía se puede borrar y volver a cargar.
- Pasá al resto de los cursos recién cuando el circuito completo (docente → notas → preceptor → boletín) funcione con cuentas reales.
- **Al cerrar el año:** Ajustes → Archivo → Ciclo lectivo permite pasar a los alumnos al curso siguiente y cerrar el año en solo lectura. Antes, bajá una **Copia de seguridad**.
- **Copia de seguridad:** hacela antes de cualquier borrado grande.
