# Matemática – Intensificación y Mis cursos

App React + Vite + Firebase (KaTeX) para un docente de Matemática de secundaria. Publicada en https://intensificacion-matematica.web.app

Configurar y publicar Firebase: [docs/FIREBASE.md](docs/FIREBASE.md). Instrucciones de trabajo: [CLAUDE.md](CLAUDE.md). Guía para presentar el proyecto: `Matematica-Intensificacion-guia-de-presentacion3.pdf` (`scripts/guia_presentacion.py`).

## Uso
```
npm install
npm run dev          # desarrollo
npm test             # lógica
npm run test:reglas  # reglas de Firestore con el emulador (necesita Java)
npm run build
npm run deploy       # verifica, prueba, compila y publica app y reglas
```
En Windows la corrida completa de reglas a veces cierra Node (código 3221226505): correr ese archivo solo.

## Estado
| Parte | Estado |
|---|---|
| Intensificación (práctica, Examen 1 y 2, PDF + hoja de repaso con pistas, puntaje, avatar, PWA offline) | En uso por los alumnos |
| Modo aventura (1.º, 2.º, 3.º, 5.º A y B, 6.º) | Hecho; cerrado a los alumnos hasta activarlo en Ajustes → Intensificación → Modo aventura (16/12/2026); falta probar en celular real |
| Escuela completa (estructura, roles, QR, notas, faltas, boletín, recursantes, historial) | Hecha; falta probar con cuentas reales |
| Mis cursos, «Mis notas», boletín para alumnos y familias | Cerrados a los alumnos |

**Regla de oro:** nada nuevo se ve ni se escribe desde la cuenta de un alumno hasta abrirlo a propósito: `open: true` en `src/cursos/data.js`, `SOLO_INTENSIFICACION` en `src/sections.js` y los candados de `config/herramientas`. En cada cambio de reglas: primero reglas y pruebas, después pantalla.

## Intensificación
- Por curso, sección y cuatrimestre: práctica, Examen 1 y Examen 2. El Examen 2 no está en el código: vive en Firestore y el docente lo habilita. El repo es público: no subir material privado.
- Ingreso con email verificado; el alumno queda pendiente hasta que el docente lo aprueba.
- Puntaje sobre 100; queda oculto hasta que el alumno pide verlo y se registra la primera corrección. Se calcula en el dispositivo (podría alterarse con conocimientos técnicos).
- Respuestas y avatar se guardan en el navegador y en la cuenta, para seguir en otro dispositivo. La app es **instalable como PWA** (`manifest.webmanifest` + `sw.js`: red primero en HTML, caché local de código/fuentes/láminas sin tocar Firebase ni videos) y cada práctica ofrece una **Hoja de repaso imprimible** con los ítems que costaron al 1.er intento más la pista del Sabio.
- El docente puede ocultar ejercicios (Ajustes → Ejercicios).
- Avatar: Leo, Sofía, Ada y Alan recuperan color con los aciertos; se desbloquea uno por actividad completada. Los `id` no se cambian (`src/avatar/rewards.js`).

## Modo aventura
`src/juego/`. Plataforma lateral HD: cada ejercicio de práctica es una puerta con guardián y el Examen 1 es el jefe. Usa los mismos ejercicios y corrector; no escribe nada propio en Firebase.
- Puntaje de práctica al primer intento; se aprueba con 60/100 y hay que vencer al jefe (Examen 1 ≥ 60). Equivocarse no resta. El Examen 2 no participa.
- Escenarios: Bosque (1.º), Cueva de cristales (2.º), Pantano (3.º), Volcán (5.º), Torre helada (6.º). Datos en `src/juego/cursos.js`; láminas en `public/juego/`; pistas del Sabio completas para los cinco cursos en `src/juego/pistas.js`.
- Ruta: `#/intensificacion/N/A/1/juego`. En celular, al girarlo en horizontal pasa solo a pantalla completa con controles superpuestos y flechas de salto diagonal (`↖` y `↗`, más multitáctil). El docente tiene «Modo prueba» para completar el Examen 1.
- **Video «Nuevo: modo aventura» (17/12/2026):** tarjeta en la página del curso, solo cuando el modo aventura está a la vista. Para regenerarlo (necesita ffmpeg y Python con `playwright`, `numpy`; `npx playwright install chromium` la primera vez): `python3 scripts/video_aventura/render.py video 0 1800`, `python3 scripts/video_aventura/audio.py` y `bash scripts/video_aventura/exportar.sh`. `render.py control` saca cuadros sueltos para revisar. Los ejercicios que muestra son inventados.
- **Videos de síntesis por tema (18/12/2026):** un video por cuatrimestre, con el héroe como guía y un ejemplo inventado por tema. Hecho el Video 2 de 1.º A (2.º cuatrimestre, 80 s: Decimales, Porcentaje, Proporcionalidad, Ángulos, Estadística) en `public/video/temas/1ro-cuatrimestre-2/`; el Video 1 (1.er cuatrimestre, 66 s: Potenciación y radicación, M.C.M. y D.C.M., Racionales, Problemas) está en `public/video/temas/1ro-cuatrimestre-1/`. En los dos videos el cofre de la meta del nivel no se dibuja (`escenas.js`, sin tocar `src/juego/`). Cada video es un archivo de datos en `scripts/video_temas/datos/<id>.mjs` (las cuentas salen de `calc.mjs`, nunca a mano). Para regenerar (ffmpeg, Python con `playwright` y `numpy`; con `CHROMIUM=/ruta` se usa otro navegador): `python3 scripts/video_temas/render.py <id> control 3 12 54` para cuadros sueltos, `python3 scripts/video_temas/render.py <id> video 0 2400` (o por tramos), `python3 scripts/video_temas/audio.py <id>` y `bash scripts/video_temas/exportar.sh <id> public/video/temas/<id>`. En el sitio: `src/video/temasData.js` (bandera `visible`, hoy en `false`: cerrado a los alumnos) y `src/video/TemasVideos.jsx` en la página del curso. Para abrirlo, poner `visible: true` en ese video y publicar. Pruebas: `tests/video_temas.test.js`. Video de 2.º año, 2.º cuatrimestre (`2do-cuatrimestre-2`, 96,8 s): como un tema puede tener más de 3 pasos, la línea de tiempo (`linea.mjs`) da a cada tema su propio largo (14 s + 2,4 s por paso de más; las tablas indican en `tabla.pasos` en qué paso entra cada columna) y `inicios(video)` da el segundo de cada bloque. El símbolo ∞ se dibuja como nodo `{ inf: true }` porque la tipografía no lo trae. Video de 2.º año, 1.er cuatrimestre (`2do-cuatrimestre-1`, 82,4 s): Enteros, Racionales, Sumas algebraicas, Expresiones algebraicas y Notación científica; `calc.mjs` tiene los racionales exactos, la distributiva de polinomios y la notación científica que usa.
- **Video de síntesis de 3.er año (19/12/2026):** `3ro-cuatrimestre-1` (Cálculos combinados, Ecuaciones, Perímetro y área con un trapecio rectángulo, Productos especiales, Recta numérica), 82,4 s, y `3ro-cuatrimestre-2` (Inecuaciones, Radicales, Sistemas, Ecuación de la recta, Estadística con tabla y respuestas), 101,6 s, con el mundo de su curso. Un tema con tabla puede llevar `despues`: filas de respuestas que reemplazan a la tabla (hay un paso de pausa para ver la tabla completa). Los de 2.º año (`2do-cuatrimestre-1` y `2do-cuatrimestre-2`) están descritos en el punto anterior. Mismos comandos que arriba; datos en `scripts/video_temas/datos/` y entrada en `src/video/temasData.js` (cerrada: `visible: false`). Pruebas: `tests/video_temas_2do_3ro.test.js` (3.er año) y `tests/video_temas.test.js` (resto).
- **Videos de síntesis de 5.º año (20/12/2026):** `5to-cuatrimestre-1` (Ecuaciones con módulo —por definición, en dos casos con su condición—, Función módulo —por partes— y Ecuaciones exponenciales; 59,2 s) y, para el 2.º cuatrimestre, un video por tema: `5to-cuatrimestre-2-logaritmos` (definición, propiedades y una ecuación; 59,2 s), `5to-cuatrimestre-2-funciones` (estudio de la exponencial y de la logarítmica, con gráfico; 80,4 s), `5to-cuatrimestre-2-combinatoria` (tres preguntas para elegir la fórmula y ejemplos; 75,6 s) y `5to-cuatrimestre-2-estadistica` (Sturges y variabilidad, con hoja de fórmulas; 75,6 s). Mundo del Volcán. Novedades de la base: `matematica.js` suma el subíndice (`{ b: ['log', '2'] }`) y `escenas.js` dibuja gráficos de funciones en el panel (`tema.grafico = { fn, x, y, curva, asintota, puntos }`; lo que lleva `paso` aparece con esa fila). Entradas de `src/video/temasData.js` cerradas (`visible: false`). Pruebas: `tests/video_temas_5to.test.js`. Al regenerar no edites archivos mientras corre `render.py`: el servidor de desarrollo recarga la página y corta el render.
- **Videos de síntesis en la página del curso (20/12/2026):** `TemasVideos` va arriba de los cuatrimestres, con una tarjeta con miniatura y botón de play por cuatrimestre (sin filtro), y cada cuatrimestre tiene su botón «Ver el video de este cuatrimestre» (`VideoDelCuatrimestre`). Las tarjetas y el botón usan la paleta azul/amarillo/blanco del visor (`index.css`, «Videos de síntesis en la página del curso»). `1ro-cuatrimestre-2` ya está activo. Cada video se marca como **visto** (al llegar al 90 % o al terminar) en el navegador y por cuenta (`src/video/visto.js`): la tarjeta muestra «Visto» y pasa a «Ver de nuevo».
- **Activar los videos de síntesis:** en `src/video/temasData.js`, poner `visible: true` en la entrada del video (curso y cuatrimestre salen de la entrada; cada curso muestra solo los suyos). Solo se activa un video cuyos archivos existan en `public/video/temas/<id>/` (`video.mp4`, `video.webm`, `video-1080.mp4`, `poster.webp`, `thumb.webp`): un test lo comprueba. Hoy están activos 1.º (1.er cuatrimestre), 2.º (los dos) y 3.º (los dos);
- **Interruptor (16/12/2026):** los alumnos lo ven solo si el administrador lo activa en Panel docente → Ajustes → Intensificación → Modo aventura (`config/aventura`, `{ activo: true|false }`). Sin documento, o si falla la lectura, queda cerrado. El docente y la cuenta de prueba lo ven siempre. Cerrado, tampoco se entra por la dirección `/juego`. Alcanza con publicar (`npm run deploy`, que incluye las reglas) y apretar el botón; para quitarlo, «Desactivar». Pruebas: `tests/aventura_interruptor.test.js` y `tests-reglas/cursos.reglas.js`.
- Sumar un curso: generar láminas (fondo `#FF00FF`, sin líneas gruesas, guardianes mirando a la derecha, 6 poses), procesarlas con `scripts/preparar_hd.mjs`, agregar la entrada en `cursos.js` y correr `npm test`.

## Escuela completa
- **Roles** (`src/account/roles.js`): los asigna el administrador (invitación por email o Panel docente → Ajustes → Roles). El administrador es `admins/{UID}`; la cuenta de prueba, `pruebas/{UID}` (ambos se crean a mano).
- **Ingreso por QR** (alumnos y familias): código de un solo uso sin vencimiento. Lo reclama el primero que lo escanea: si se pierde, borrarlo y emitir otro. La familia espera aprobación.
- **Docente** (`#/materias`): valoración, notas, faltas de su materia y qué ven alumnos y familias.
- **Preceptor** (`#/preceptor`): asistencia del boletín, pide calificaciones, aprueba (no corrige) y publica el boletín.
- **Directivo** (`#/directivo`): arma la estructura y consulta; las parciales solo con permiso del docente (solapa «Notas parciales (con permiso)»: pide con un motivo; el docente acepta, rechaza o revoca desde «Mis materias»; `Solicitudes.jsx`).
- **Asignación de profesores (17/12/2026):** Estructura → **Profesores** (`Teachers` en `EstructuraPanel.jsx`, lógica en `estructuraLogic.js`), para el administrador y el directivo. Se elige el docente y el curso, y se tildan sus materias: las que el curso todavía no tiene se suman al guardar (solo del mismo nivel) y las que dicta otro docente quedan bloqueadas (se cambian en «Por curso»). Usa las reglas de `cursoAsignaturas` tal como están y recalcula los docentes del plantel. Pruebas: `tests/profesores_asignacion.test.js`.
- **Plan de estudios (17/12/2026):** Estructura → Cursos → **Cargar plan de estudios** (`PlanEstudios`; datos y lógica en `src/account/planEstudios.js`). Crea los 12 cursos de secundaria (1.º a 6.º, A mañana y B tarde) con sus materias (incluida Educación Física) y los días de Educación Física de cada curso (lunes a viernes según la grilla de contraturno; solo se cargan donde están vacíos) para el ciclo activo, sin docente. Solo crea lo que falta (no pisa cursos, materias ni docentes ya cargados, ni suma materias a cursos o materias de baja) y se puede repetir. Los nombres completos de las materias están en `NOMBRES`. No vincula con la intensificación (`grupo`): eso queda a mano. Pruebas: `tests/plan_estudios.test.js`.
- **Alta de docentes por el directivo (17/12/2026):** Estructura → Profesores → **Invitar docente** (`InvitarDocentes` en `EstructuraPanel.jsx`; validación en `docenteInvite`, `familiasLogic.js`), para el directivo y el administrador. Se carga el email (y el nombre, opcional); la persona ingresa con ese email verificado y recibe el rol Docente sola. **Toca `firestore.rules` (publicar con `npm run deploy`):** el directivo crea, edita y revoca solo invitaciones sin usar de rol `docente`; las lee con la consulta `where rol == docente` y no ve las de familias ni de otros roles; no puede invitar directivos, preceptores ni familias, ni cambiar roles. Pruebas: `tests/docente_invitacion.test.js` y, con el emulador, `tests-reglas/familias.reglas.js` (`npm run test:reglas`).
- **Aviso del directorio (17/12/2026):** en Estructura, el administrador ve un aviso amarillo con un botón cuando el directorio del directivo quedó desactualizado (cuentas nuevas, con cambios o para quitar; `DirectorioAviso` y `directorioDiff`). El alumno que ingresa por QR ya se agrega solo al directorio; el resto se actualiza con el botón.
- **Cargar asignaciones desde una lista (17/12/2026):** Estructura → Profesores → «Cargar asignaciones desde una lista» (`ImportarAsignaciones.jsx`, lógica en `asignacionesLogic.js`), para el administrador y el directivo. Se pega una línea `email ; curso ; materia` por materia (también columnas de una planilla); el docente se identifica por el email de su invitación ya reclamada, nunca por nombre. Se revisa contra lo cargado y se asignan solo las líneas correctas; no saca materias ni pisa las de otro docente. La lista no se guarda: ni en el repo ni en Firestore. Usa las reglas de `cursoAsignaturas` tal como están.
- **Faltas del boletín:** sin Educación Física, ausente 1 y tarde ¼. Con EF: clase ausente ½ y tarde ¼; EF ausente ½ y tarde 0.
- **Nota final:** cursada e intensificación aprueban con 7; diciembre y febrero con 4. Promedia la nota con que se aprobó cada cuatrimestre.
- **Recursantes:** inscripción de materia suelta en el curso inferior y un único boletín en el curso principal (`TIPO: C` / `R`).
- **Borrado:** primero baja; el borrado definitivo es solo del administrador. El email se borra a mano en Authentication. Un curso con notas, faltas o boletín no se borra.
- **Ciclo lectivo (16/12/2026):** `config/ciclo` = `{ actual, cerrados }` (`src/account/cicloLogic.js`). Un año cerrado queda en solo lectura desde `firestore.rules` (`yearOpen`): nadie crea, edita ni borra notas, asistencias, periodos, inscripciones, planteles, boletines ni QR de ese año, y sus QR sin usar quedan invalidados. Todo sigue disponible para consultar y respaldar. Las pantallas escolares abren en el ciclo activo (`anioActivo()` en `store.js`), no en el reloj. Panel en **Ajustes → Archivo → Ciclo lectivo** (`CicloPanel.jsx`): abrir un ciclo nuevo (con opción de dejar el anterior en solo lectura), reabrir un año, borrar los QR de alumno sin usar de ciclos cerrados y **pasar alumnos al curso siguiente** (1.º «A» → 2.º «A», mismo nivel, sección y turno; saltea recursantes, bajas, ya inscriptos y egresados; no toca el año de origen y se puede repetir). Alumnos con cuenta que escanean un QR de un ciclo nuevo lo reclaman sin registrarse otra vez (`reclamarCicloNuevo`). Pruebas: `tests/ciclo.test.js`, `tests/ciclo_tanda2.test.js` y `tests-reglas/ciclo.reglas.js`.
- Referencia de solo lectura: `marcehlvs/proyecto-pagos-administracion`, rama `notas-boletin` (C#).

## Estructura
- `src/intensificacion/`: contenido (`data/`) y motor (`engine/`). `src/avatar/`, `src/juego/`, `src/video/`, `src/shared/`.
- `src/cursos/`: herramientas de Mis cursos (pantalla y lógica en archivos separados).
- `src/account/`: cuentas y escuela. `src/firebase/backend.js`: único archivo que habla con Firebase. `firestore.rules`.
- `tests/` y `tests-reglas/`.
- No crear archivos que difieran solo en mayúsculas o extensión (falla en Windows).

## Diseño
Tokens al inicio de `src/index.css`, modo oscuro, responsive a 375, 768 y 1280 px, componentes compartidos en `src/shared/`, foco visible, `prefers-reduced-motion` y estados vacío, error, éxito y carga.

## Pendientes
- Probar en celular real (modo aventura y pantallas nuevas) y con cuentas reales (QR, boletín, candados).
- Confirmar con la escuela: alta de familias y directivos (datos de menores), cuatrimestre aprobado con 4 en la final, fecha límite de carga y quién publica.
- Probar el cambio de ciclo 2026 → 2027 con datos reales (correr `npm run test:reglas` antes de publicar) y migrar las notas viejas (`calificaciones`).
- Separar cuenta administradora y docente; avisos al celular; subida de archivos (plan Blaze).
- Dividir `backend.js`; `npm audit fix`; corregir «7 / 10» en el video.

El historial de cambios está en `git log`.
