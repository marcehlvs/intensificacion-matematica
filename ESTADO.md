# Estado del proyecto

Última actualización: 6 de diciembre de 2026 (hora de Argentina).

## Qué es
El sitio para gestionar los cursos de Matemática: 1.º A, 2.º A, 3.º A, 5.º A, 5.º B y 6.º B.
React + Vite, con Firebase (cuentas, Firestore y Hosting). Publicado en https://intensificacion-matematica.web.app

## Qué funciona
| Parte | Qué hace |
|---|---|
| Intensificación | Práctica, Examen 1 y Examen 2 por curso y cuatrimestre, con PDF y puntaje |
| Panel docente | Progreso, puntajes, ingresos, ocultar ejercicios y Examen 2 |
| Avatar | Personaje que recupera el color con los aciertos |
| Mis cursos | El alumno ve su curso; el docente, los seis |

## Aprobación de alumnos
El alumno que se registra queda pendiente (`estado: 'pendiente'`) y ve solo «Esperando aprobación» hasta que el docente lo aprueba en Panel docente → Alumnos. Las cuentas anteriores (sin el campo) cuentan como aprobadas. Falta publicar las reglas (`npm run deploy`) y correr `npm run test:reglas`. Límite: la intensificación es código público de la página; lo que protegen las reglas es el Examen 2 y los datos de cada curso.

## Decidido y pendiente: preceptor, mini boletín y faltas
Circuito del 6/12/2026 (ver docs/ROLES.md): el docente carga valoración, nota final y faltas de su materia (mini boletín que autoriza para alumno y familia); el preceptor (tres años a cargo) carga la asistencia del boletín con la regla de Educación Física y solo aprueba o avisa «revisar»; el directivo ve todo. **Hecho:** el cálculo de faltas (`faltasLogic.js`), los días de Educación Física del curso (`cursos.diasEF`) y las reglas de `asistenciaBoletin` (falta correr `npm run test:reglas`). **Pantalla del preceptor hecha** (asistencia del boletín con Educación Física, `#/preceptor`; el rol sigue apagado hasta correr `npm run test:reglas`). **Pantalla del directivo hecha** (solo lectura: faltas y notas finales con valoraciones, `#/directivo`; rol apagado). **Pantalla del docente de materia hecha** (`#/materias`). **Cuentas de prueba:** `scripts/sembrar-pruebas.mjs` (alumno, docente, preceptor y directivo, con 1.º A armado). **Estado de las notas hecho** (cargada, a revisar, aprobada: el preceptor aprueba o avisa desde «Aprobar notas», sin corregir) y **autorización del mini boletín por materia** en la pantalla del docente (candado `miniBoletin`, cerrado). **Pantalla del alumno («Mis notas», `#/mis-notas`) hecha y cerrada** (`MIS_NOTAS_ABIERTO`, candado `miniBoletin`; falta correr `npm run test:reglas`; antes de abrirla, cada docente toca «Recalcular el resumen» en sus faltas). **Pantalla de la familia hecha** (`#/familia`, rol encendido, reclamo de la invitación conectado al ingreso; falta correr `npm run test:reglas`). **Estructura desde la cuenta del directivo hecha** (7/12/2026, solapa «Estructura» de `#/directivo`: cursos, materias, docentes e inscripciones; lee un directorio mínimo —nombre, curso y sección— que el docente actualiza con un botón en Ajustes → Estructura, y la lista de roles; sigue sin leer los perfiles; falta correr `npm run test:reglas`). **Boletín oficial por curso, paso 1 hecho (7/12/2026):** la lógica sin Firebase (`src/account/boletinOficialLogic.js`, `tests/boletin_oficial.test.js`): arma, para cada alumno del plantel, una fila por materia con la valoración preliminar y la calificación de cada cuatrimestre, la nota del año, diciembre y febrero, más los días hábiles y las inasistencias de cada cuatrimestre; **solo entra lo que el preceptor aprobó** y avisa cuántas notas quedan afuera antes de publicar. **Paso 2 hecho (7/12/2026):** solapa **Boletín del curso** en `#/preceptor` y `#/directivo` (`src/account/BoletinCurso.jsx`): vista previa de la hoja de cada alumno con todas sus materias (`BoletinSheet` ahora acepta varias filas), impresión de una hoja o de todas, aviso de lo que queda afuera y botón Publicar / Despublicar (`boletinPublicaciones`, ya con reglas y pruebas). **Corregido (7/12/2026):** los días hábiles y las inasistencias salían vacíos en la vista previa y la impresión porque `hojasBoletin` pasaba `c1/c2` y `BoletinSheet` lee `t1/t2`; ahora `hojasBoletin` los convierte, con su prueba. Probar con las reglas publicadas y la impresión real. **Falta:** que alumno y familia lean el boletín publicado (cambio de reglas: consultar antes).

## Ingreso por código (QR) — paso 1 hecho (7/12/2026, falta correr `npm run test:reglas`)
Reglas de `codigos/{código}` y de las altas por código (perfil aprobado, directorio, inscripción, plantel y familia pendiente), con sus pruebas (`tests-reglas/codigos.reglas.js`, **no se pudieron correr donde se escribieron: hace falta el emulador y Java**), lógica sin Firebase (`src/account/codigosLogic.js`, `tests/codigos.test.js`: generar códigos, leer la lista del curso, armar tarjetas y paginar), reclamo conectado al ingreso (`claimCode` en `backend.js`, `loadAccount`, ruta `#/ingreso/CÓDIGO`) y aprobación de familias (solapa **Aprobar familias** del directivo; la familia pendiente ve «Esperando aprobación»). **Paso 2 hecho (7/12/2026):** pantalla **Códigos de ingreso** (`CodigosPanel.jsx`, en `#/directivo` y en Panel docente → Ajustes): se elige curso y ciclo, se pega o se sube la lista (`Nombre y apellido; clave de familia`, la clave es opcional y junta a los hermanos, hasta 4), se crean los códigos y se imprime la **hoja de QR** (8 por hoja, «Imprimir o guardar como PDF»; usa la librería `qrcode`). Muestra quién ya ingresó y deja borrar un código sin usar. Los QR se pueden volver a imprimir mientras no se usen. En Ajustes del docente también está **Aprobar familias**. **Falta:** probarlo en el navegador con reglas publicadas y la impresión real en papel. Antes de publicar: `npm run test:reglas` y `npm run deploy`.

## En esta etapa (falta publicar y probar con cuentas reales)
| Parte | Alumno | Docente |
|---|---|---|
| Consultas | Pregunta y ve la respuesta | Responde, edita y borra |
| Entrega de trabajos | Entrega con texto o enlace https | Publica consigna y fecha, devuelve y ve quién falta |
| Alumnos | No la ve | Lista del curso, alumnos de prueba y CSV |
| Asistencia | Ve la suya: inasistencias por cuatrimestre, días y motivos | Carga en la grilla del mes o de a un día (presente, ausente, tarde, justificado con motivo), resumen del curso y CSV |
| Notas | Ve las suyas cuando el docente las publica: notas, calificación de cada cuatrimestre, valoraciones, intensificación y final | Carga por alumno y ciclo lectivo (notas sueltas, valoración, diciembre y febrero), publica u oculta por curso y descarga la planilla CSV |
| Boletín | Ve el suyo (formato RITE) cuando se publican las notas y lo guarda en PDF | Completa escuela, distrito y turno, ve la hoja de cada alumno e imprime una o todas |
| Avisos | Ve los activos, generales y de su curso, con «Próximas fechas»; marca cada uno como leído (chip «Nuevo» y contador de sin leer) | Publica, edita, oculta y borra avisos generales o de un curso (Importante, Calendario, Aviso); en cada aviso ve «Leyeron X de N» con quién leyó (y cuándo) y quién no |
| Calendario escolar | No lo ve | Fechas de cada cuatrimestre y feriados por año, para los días hábiles del boletín |
| Material | Ve y abre el de su curso | Publica enlaces para uno o varios cursos, edita, oculta y borra |
| Actividades | Abre las apps de su curso | Elige cuáles se muestran en cada curso |
| Materias pendientes | Ve las suyas | Carga el año adeudado, marca aprobada con fecha y descarga CSV |
| Observaciones | Las ve con sus notas publicadas | Las escribe en Notas; salen en el boletín |
| Cuenta de prueba | Es un alumno que cambia de curso con un selector y ve también las herramientas cerradas | Crea `pruebas/{UID}` a mano; sus datos figuran como «prueba» |
| Ver como | No lo ve | Ficha de solo lectura de cada alumno (Alumnos → nombre) |

## Qué falta
0. **La escuela completa** (roles, familias vinculadas a sus hijos, materias por curso con su docente, periodos jerárquicos y boletín publicado por curso y año): decisiones y fases en [docs/ROLES.md](docs/ROLES.md). Fase 1 (pruebas de reglas de lo que ya existe): escritas, falta correrlas en tu computadora. Fase 2 (estructura de la escuela): reglas, pruebas (`tests-reglas/estructura.reglas.js`, falta correrlas) y pantalla (Ajustes → Estructura) hechas; el directivo la usa desde su pantalla (solapa Estructura, con el directorio mínimo). Fase 3 (invitaciones y familias): reglas, pruebas (`tests-reglas/familias.reglas.js`, falta correrlas) y pantalla (Ajustes → Familias, con carga por CSV) hechas; falta conectar el reclamo al ingreso y la pantalla de la familia. Fase 4 (periodos, notas por materia y boletín publicado por curso y año): reglas (`periodos`, `notasMateria`, `boletinPublicaciones`), pruebas (`tests-reglas/periodos.reglas.js`, falta correrlas) y lógica (`src/account/periodosLogic.js`, con pruebas que pasan) hechas; **sin pantalla y invisible a los alumnos**; convive con `calificaciones`. **El directivo** ve las notas finales de cada cuatrimestre (`notasFinales`) y las parciales solo si el docente de la materia acepta su pedido (`solicitudesNotas`): reglas, pruebas (`tests-reglas/directivo.reglas.js`, falta correrlas) y lógica hechas; falta la pantalla. Siguiente: pantalla del docente para periodos y notas, aviso al publicar y migración de las notas viejas.
1. **Subida de archivos y fotos** en las entregas: pendiente hasta pasar al plan Blaze (de pago por uso).
2. Ciclo lectivo (2026, 2027…) para archivar cada año y empezar el siguiente.

## Para tener en cuenta
- **Cuenta de prueba:** hay que crear `pruebas/{UID}` a mano en Firestore (ver docs/FIREBASE.md, 3 bis), publicar las reglas (`npm run deploy`) y correr `npm run test:reglas` en tu computadora (necesita Java). Sus datos no entran en las estadísticas del curso; se borran desde Panel docente → Alumnos → Ver detalle.
- **Roles apagados:** solo ingresan alumnos. Familia, Directivo, Preceptor y Docente están encendidos en `src/account/roles.js` (sin invitación ni rol asignado nadie los tiene) y los roles se asignan solo desde Panel docente → Ajustes → Roles o la consola (`roles/{UID}`); asignar uno todavía no da acceso. Con todas las herramientas cerradas, el alumno ve solo la intensificación («Mis cursos» queda para el docente y la cuenta de prueba).
- **Ver como** es de solo lectura y no prueba los permisos: para eso, la cuenta de prueba.
- Los roles nuevos cambian quién lee datos de menores: consultar con la escuela antes de dar de alta a familias y directivos.
- **Los alumnos todavía no ven Consultas, Entrega de trabajos, Asistencia, Notas, Boletín, Avisos, Material, Actividades ni Materias pendientes**: están cerradas (`open: false` en `src/cursos/data.js`) y las ve solo el docente. Para abrir una a los alumnos se cambia a `open: true` (y `SOLO_INTENSIFICACION` a `false`) y se publica; Consultas y Entregas piden además el paso 3 ter de docs/FIREBASE.md. Notas, además, no muestra nada hasta que el docente publica las notas del curso.
- **Reglas probadas con el emulador (6 de diciembre de 2026, 17 pruebas):** roles, cuenta de prueba y perfil del alumno. Las de Consultas, Entregas, Asistencia, Notas, Pendientes, Avisos, Calendario, Material, Examen 2, padrón y perfil **ya tienen pruebas** en `tests-reglas/cursos.reglas.js`, pero **todavía no se corrieron**: correr `npm run test:reglas` antes de abrirlas a los alumnos.
- **Candado en Consultas y Entregas:** las reglas dejan escribir al alumno solo si `config/herramientas` tiene `consultas` o `entregas` en `true` (se crea a mano; ver docs/FIREBASE.md, 3 ter). Hoy no existe: están cerradas. El docente y la cuenta de prueba no lo necesitan.
- **Política `SOLO_INTENSIFICACION`** (`src/sections.js`, en `true`): el alumno ve solo la intensificación, su cuenta y su progreso, aunque una herramienta tenga `open: true`. Para abrirlas hay que cambiar las dos cosas.
- Material: son enlaces; la app no controla quién abre el archivo. En Drive hay que compartirlo como «Cualquiera con el enlace».
- Actividades: **probar cada enlace antes de abrirla** (no se verificó que estén publicados). `MundialDeRacionales` y `MundialDeInecuaciones` tienen un `alumnos.json` en repositorios públicos: revisar que no tenga nombres reales.
- Materias pendientes: se ven en el boletín del alumno solo si tiene notas cargadas en ese ciclo. La pantalla muestra las de los alumnos que hoy están en el curso.
- No hay avisos al celular ni por correo.
- Con ingreso abierto, cada alumno elige su curso al registrarse: revisar la lista de cada curso.
- Datos de menores: guardar lo mínimo y consultar con la escuela antes de cargar asistencia y notas.
- Asistencia: ausente y justificado valen 1 falta y tarde 1/4. El motivo es obligatorio en justificado y opcional en ausente. 1.º cuatrimestre = marzo a junio; 2.º = julio a diciembre (igual que la planilla de calificaciones). Los alumnos de prueba no se usan para tomar asistencia porque no se guardan.
- Notas: la calificación de cada cuatrimestre es el promedio de las notas sueltas, salvo que se cargue a mano. La final se promedia sola solo si los dos cuatrimestres están entre 7 y 10 (regla del RITE del proyecto de boletines); la planilla de Excel promedia siempre, así que pueden dar distinto. Las reglas no revisan cada nota suelta (solo la cantidad y el tipo): lo revisa la app, y solo el docente escribe. Los alumnos no ven nada hasta que se publica.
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