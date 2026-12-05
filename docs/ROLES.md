# Roles: plan y estado

Última actualización: 5 de diciembre de 2026, 19:00 (hora de Argentina).

## Idea
Hoy hay dos tipos de cuenta: el **docente** (existe `admins/{UID}`) y los **alumnos** (email verificado y perfil con curso).
Se suman más roles sin rediseñar el ingreso. **Nadie se asigna un rol: lo da el docente.**

## Hoy: solo ingresan alumnos y solo se ve la intensificación
- **Roles apagados:** Familia, Directivo, Preceptor y Docente están desmarcados (`enabled: false` en `src/account/roles.js`). Nadie puede ingresar con uno de esos roles: quien se registra entra como alumno. Se encienden de a uno cuando estén probados.
- **Aunque se enciendan, nadie se los asigna:** la colección `roles/{UID}` la escribe solo el docente (desde **Panel docente → Roles** o desde la consola). Las reglas rechazan a cualquier otra cuenta y aceptan únicamente `familia`, `directivo`, `preceptor` o `docente`. El perfil del alumno tampoco admite un campo de rol.
- **Todo oculto menos la intensificación:** mientras todas las herramientas de Mis cursos estén cerradas (`open: false`), el alumno no ve «Mis cursos» ni en el menú ni en la portada; ve solo Intensificación. El docente y la cuenta de prueba siguen viendo todo. Al abrir una herramienta, «Mis cursos» aparece para los alumnos.

## Cómo asignar un rol
**Desde el panel (lo más simple):** **Panel docente → Roles → Asignar un rol.** Elegí la cuenta registrada (o pegá su UID), el rol y tocá «Asignar rol». «Quitar» lo borra. **Hoy no da ningún acceso** (los roles están apagados); deja todo preparado.

**Desde la consola de Firebase** (alternativa, por ejemplo para alguien que todavía no se registró):
1. La persona se registra en la app con su email y lo verifica (hoy el registro pide un curso: con eso queda como alumno, y el rol se suma aparte).
2. **Firebase → Authentication → Users:** buscá su email y copiá el **User UID**.
3. **Firebase → Firestore Database → Data.** Si no existe la colección `roles`, tocá **Start collection** y escribí `roles` como ID. Si existe, entrá y tocá **Add document**.
4. **Document ID:** pegá el UID (no uses «Auto-ID»).
5. Campo `rol`, tipo **string**, con uno de estos valores exactos y en minúscula: `familia`, `directivo`, `preceptor` o `docente`. **Save**.
6. Para una familia, más adelante se suma el campo `hijos` (tipo **array**, con el UID de cada alumno vinculado, en string).
7. Para quitar el rol, borrá ese documento.

Notas: tu cuenta docente sigue siendo `admins/{UID}`; no hace falta ponerte en `roles`. Los alumnos tampoco necesitan documento. La cuenta de prueba es `pruebas/{UID}`. Un valor mal escrito aparece en el panel como «Rol desconocido».

## Cómo se ingresa (propuesta para cuando se enciendan)
1. Todos entran por la misma pantalla, con el email verificado.
2. La primera vez se pregunta: «Soy alumno», «Soy familia» o «Trabajo en la escuela».
3. El alumno sigue como hoy (elige su curso).
4. Los otros quedan **pendientes, sin ver nada**, hasta que el docente los apruebe en su panel.

«Familia» solo envía un pedido. Antes de aprobarlo hay que confirmar que ese email sea de la familia, porque un alumno podría crear una segunda cuenta.

## Qué ve y qué puede cambiar cada rol (propuesta)
| Rol | Ve | Puede cambiar |
|---|---|---|
| Docente (vos) | Todo | Todo, incluidos los roles |
| Alumno | Su curso y solo sus datos | Consultas y entregas |
| Familia | Notas publicadas, boletín, asistencia, avisos y pendientes de **cada alumno vinculado** (puede tener más de uno) | Nada |
| Preceptor | Asistencia, notas y boletines de los cursos que se le asignen | Asistencia, observaciones y materias pendientes |
| Directivo | Asistencia, notas y boletines de todos los cursos | **Observaciones y materias pendientes** (igual que el preceptor) |
| Otros docentes | Solo sus cursos | Lo de sus cursos |
| Cuenta de prueba | Lo de un alumno, incluidas las herramientas cerradas, en el curso que se elija | Como un alumno |

## Decisiones tomadas
- Se empieza por el paso 1 (cuenta de prueba y «Ver como»).
- Una familia puede tener **más de un hijo vinculado**.
- El directivo ve las observaciones y las materias pendientes y **puede modificarlas**, igual que el preceptor.
- El alta de cada rol la da el docente (no hay autoasignación).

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
- Cómo se traduce: `isTeacher()` pasa a ser `hasRole('docente')`, y se suman `isPreceptor()`, `isDirective()` y `isFamilyOf(uidAlumno)`. Para las familias, un documento `familias/{UID}` con la lista `hijos` (solo lo escribe el docente).

## Orden de trabajo
1. **Cuenta de prueba y «Ver como»** — hecho (ver abajo), falta publicar y probar.
2. Roles apagados y solo la intensificación visible — hecho (ver arriba). Falta, cuando se enciendan: familia, con aprobación y vínculo con uno o más alumnos.
3. Directivo (ve todo; modifica observaciones y materias pendientes) y Preceptor.
4. Otros docentes, al final: es el cambio más grande, porque hoy la app asume que la única materia es Matemática y que el docente es uno solo.

## Paso 1: cuenta de prueba y «Ver como»
**Cuenta de prueba.** Es un alumno común (email verificado y perfil) con un documento `pruebas/{su UID}`, que se crea a mano desde la consola (igual que `admins`; ver docs/FIREBASE.md). Con eso:
- Ve también las herramientas cerradas a los alumnos (`open: false`), para probarlas con las reglas de un alumno antes de abrirlas.
- Arriba de cada pantalla aparece un selector de curso. Al cambiarlo se guarda en su perfil (`users/{UID}.course` y `.section`), así que las reglas y todas las pantallas la tratan como a un alumno de ese curso. No hace falta registrarse de nuevo.
- Es lo único que suma: las reglas permiten a esta cuenta cambiar **solo** `course` y `section` de su propio perfil. No lee ni escribe nada ajeno.
- Sus datos quedan marcados: figura como «Cuenta de prueba» en el panel y en Alumnos, no entra en las estadísticas del curso y sus puntajes dicen «(prueba)». Para limpiarlos: **Panel docente → Ingresos → Ver detalle → Borrar su registro**.

**Ver como.** En **Mis cursos → curso → Alumnos**, tocá el nombre de un alumno: abre su ficha, de **solo lectura** (perfil, qué herramientas ve hoy y cuáles tiene cerradas, asistencia, notas con o sin publicar, materias pendientes, entregas, consultas y práctica). Sirve para revisar qué tiene cargado cada uno. **No prueba los permisos**: para eso está la cuenta de prueba.

**Pruebas.**
- `npm test`: la lógica y el texto de las reglas (`tests/cuenta_prueba.test.js`).
- `npm run test:reglas`: las reglas con el emulador de Firestore (`tests-reglas/roles.reglas.js`). **Necesita Java y correrse en tu computadora**; no se pudo ejecutar desde donde se armó. Correlo antes de dar de alta a nadie.

## Cuidados
- Los roles cambian quién puede leer datos de menores. Para familias y directivos, consultar con la escuela antes de cargar datos reales.
- Las reglas de las colecciones nuevas no se probaron con cuentas reales hasta publicarlas (`npm run deploy`).
