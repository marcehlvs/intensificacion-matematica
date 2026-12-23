# Configurar y publicar con Firebase (plan gratuito Spark)

## 0. Antes de empezar
- Instalá **Node.js 22** (o 20.19 o superior) desde https://nodejs.org. Para comprobarlo: `node -v`.
- Descomprimí el ZIP en una **carpeta nueva** (no encima del repositorio viejo).
- Guardá `material-privado-examen2.json` **fuera** de esa carpeta (por ejemplo en una carpeta «Respaldo» o en un pendrive).
  Es el único lugar donde está el Examen 2 una vez que borres el repositorio público.

## 1. Proyecto en Firebase
1. En https://console.firebase.google.com creá un proyecto (no hace falta Analytics).
2. **Authentication → Sign-in method:** habilitá **Google** y **Correo electrónico/contraseña**.
3. **Firestore Database → Create database:** modo de producción. La ubicación no se puede cambiar después.
4. **Configuración del proyecto → Tus apps → Web (`</>`):** registrá la app y copiá `firebaseConfig`
   en `src/firebase/config.js` (reemplazá `null` por el objeto). Estos datos no son secretos; la protección la dan las reglas.

## 2. Publicar
En la carpeta del proyecto:
```
npm ci
npx firebase-tools@15 login
npx firebase-tools@15 use --add     # elegí tu proyecto
npm run deploy                      # prueba, compila y publica la app y las reglas
```
La dirección queda como `https://<id-del-proyecto>.web.app`. El nombre sale del ID del proyecto.
Si usás otro dominio, agregalo en **Authentication → Settings → Authorized domains**.
Cada cambio posterior se publica con `npm run deploy`.

## 3. Tu cuenta docente
1. Abrí la app, ingresá con Google y copiá el **Identificador de la cuenta** que aparece abajo (no completes el curso).
2. **Firestore → Data:** creá la colección `admins` con un documento cuyo ID sea ese identificador
   (campo `rol`, texto, `docente`). Recargá la página: ahora ves el **Panel docente**.

## 3 bis. Cuenta de prueba (opcional)
Sirve para ver la app como la ve un alumno, incluidas las herramientas todavía cerradas, y cambiar de curso sin registrarse de nuevo.
1. Creá otra cuenta (otro email) y registrala como alumno común: email verificado y perfil con un curso cualquiera.
2. Copiá el **Identificador de la cuenta** (UID) de esa cuenta.
3. **Firestore → Data:** creá la colección `pruebas` con un documento cuyo ID sea ese UID (campo `rol`, texto, `prueba`). Solo se crea a mano: las reglas no dejan escribirla desde la app.
4. Publicá las reglas (`npm run deploy`) y recargá con esa cuenta: arriba aparece «Cuenta de prueba» con el selector de curso.
5. Sus datos figuran como «Cuenta de prueba» en el panel y no cuentan en las estadísticas. Para limpiarlos: **Panel docente → Alumnos → Ver detalle → Borrar su registro** (no borra `pruebas/{UID}`).
Más en [README.md](../README.md).

## 3 ter. Abrir Consultas y Entrega de trabajos a los alumnos
Son las dos herramientas donde el alumno escribe, así que tienen un candado en las reglas además de estar ocultas en la pantalla. Solo hace falta cuando quieras abrirlas; mientras tanto el alumno no puede escribir ahí aunque arme la petición a mano.
1. Probala primero con la cuenta de prueba (ver 3 bis): esa cuenta las usa sin este paso.
2. En `src/cursos/data.js` pasá la herramienta a `open: true` y en `src/sections.js` poné `SOLO_INTENSIFICACION = false` (eso muestra «Mis cursos» a los alumnos: se ve cada herramienta con `open: true`).
3. **Firestore → Data → colección `config`:** creá el documento `herramientas` (ese ID exacto) con los campos `consultas` y/o `entregas`, tipo **boolean**, en `true`. Un campo en `false` o ausente la deja cerrada.
3 bis. Para que los alumnos puedan **marcar los avisos como leídos**, agregá también el campo `lecturas` (boolean, `true`) en ese mismo documento. Sin él, el alumno lee los avisos igual pero «Marcar como leído» da error.
4. `npm run deploy`. Para cerrarla de nuevo, poné el campo en `false` (alcanza con eso: el alumno deja de poder escribir al instante).

## 3 quáter. Abrir el boletín de la escuela a alumnos y familias (todavía no)
Es el candado de las notas por materia y el boletín publicado (ver README.md). **No lo abras todavía**: no hay pantalla que lo use y los roles están apagados. Cuando exista:
1. **Firestore → Data → colección `config` → documento `herramientas`** (si no existe, creálo con ese ID exacto): agregá el campo `boletinEscuela`, tipo **boolean**, en `true`. Ausente o en `false` deja todo cerrado.
2. Además, el boletín de cada curso tiene que estar **publicado** (`boletinPublicaciones`); hasta entonces ni el alumno ni la familia ven nada, aunque el candado esté abierto.
3. `npm run deploy` publica las reglas. Para cerrarlo de nuevo, poné el campo en `false`.

## 3 quinquies. Abrir el mini boletín por materia («Mis notas»)
Es el candado `miniBoletin`: el alumno y su familia ven la nota final y la valoración de una materia **solo si el docente de esa materia lo autoriza** (casilla en su pantalla «Mis materias»). La **nota final con su valoración**, las **notas parciales** y la **asistencia** tienen cada una su propia casilla, independientes entre sí. No reemplaza al boletín oficial y **no espera la aprobación del preceptor** (decisión del 6/12/2026): la pantalla marca «Revisada» las notas que el preceptor ya aprobó. La pantalla es `#/mis-notas` y está cerrada a los alumnos hasta que hagas las tres cosas, en este orden:
1. Publicá las reglas (`npm run deploy`) y corré antes `npm run test:reglas`.
2. **Firestore → Data → colección `config` → documento `herramientas`**: agregá el campo `miniBoletin`, tipo **boolean**, en `true`. Ausente o en `false` deja todo cerrado, aunque el docente haya autorizado.
3. En `src/sections.js` cambiá `MIS_NOTAS_ABIERTO` a `true` y publicá otra vez. Hasta entonces la ve solo la cuenta de prueba.

La familia ve lo mismo que el alumno, de cada hijo vinculado, desde `#/familia`: no necesita el paso 3 (el rol Familia ya está encendido) pero sí el candado `miniBoletin` abierto. La cuenta `familia.prueba@matematica.test` que crea `scripts/sembrar-pruebas.mjs` queda vinculada al alumno de prueba.

Para probar **sin abrir los candados a nadie más**, creá `pruebas/{UID}` (campo `rol`, texto, `prueba`) para cada cuenta de prueba, alumno o familia: con eso leen `miniBoletin`, `faltas` y `boletinEscuela` como si estuvieran abiertos.

Antes de abrirlo: cada docente de materia entra a **Faltas de mi materia** y toca **Recalcular el resumen que ven los alumnos** una vez, para que cuenten los días cargados antes de este cambio. Para cerrarlo de nuevo, poné el campo en `false`.

**Ojo con el aviso del preceptor:** cuando pide revisar una nota, su aviso se guarda dentro de la misma nota final, y Firestore no puede ocultar un campo. Un alumno con conocimientos técnicos podría leerlo; la pantalla no lo muestra. Pedile al preceptor que escriba avisos neutros (por ejemplo «revisar la nota del 2.º cuatrimestre»).

## 3 sexies. Abrir el modo aventura a los alumnos
Es un botón, no hace falta tocar Firestore a mano ni cambiar código.
1. Corré `npm run test:reglas` y publicá con `npm run deploy` (las reglas nuevas permiten escribir `config/aventura`; sin ellas el botón da error al guardar).
2. Entrá como administrador: **Panel docente → Ajustes → Intensificación → Modo aventura → Activar para los alumnos**. Aparece en 1.º, 2.º, 3.º, 5.º y 6.º (no hay 4.º).
3. El alumno lo ve al abrir o recargar la página. «Desactivar» lo cierra de nuevo (también la dirección `/juego`). Mientras esté cerrado, solo lo ven el administrador y la cuenta de prueba.
Detrás hay un documento `config/aventura` con el campo `activo` (boolean). Ausente o en `false` = cerrado.

## 4. Examen 2: cargarlo y decidir quién lo ve
1. **Panel docente → Ajustes → Material → Cargar archivo:** elegí `material-privado-examen2.json`. Se carga una sola vez y aparecen 10 tarjetas (una por curso y cuatrimestre).
2. Al principio **solo lo ves vos**. Con «Abrir Examen 2» lo revisás como lo vería el alumno.
3. Cuando quieras que lo resuelvan: **Habilitar para los alumnos** en esa tarjeta (pide confirmación). El alumno de ese curso lo ve en su cuatrimestre, junto a la Práctica y el Examen 1.
4. **Ocultar a los alumnos** lo vuelve a dejar solo para vos, cuando quieras. Los resultados ya guardados no se pierden: vuelven a contar si lo habilitás de nuevo.
5. 5.º A y 5.º B comparten examen: una sola tarjeta lo habilita para los dos cursos.
6. Si volvés a cargar el archivo, lo que habilitaste queda como estaba.
7. Mientras está habilitado, el Examen 2 se suma a la tabla del docente (temas, avance y PDF) y a «Mi progreso» del alumno.

## 4 bis. Ocultar o mostrar ejercicios
- **Panel docente → Ajustes → Ejercicios:** elegí el curso y el cuatrimestre y usá «Ocultar» / «Mostrar» en cada ejercicio. Vale para la Práctica, el Examen 1 y el Examen 2 a la vez, y también para los PDF.
- Un ejercicio oculto no cuenta en el avance ni en las métricas (panel y «Mi progreso»). Los resultados ya guardados no se borran: vuelven a contar si lo mostrás de nuevo.
- El alumno ve el cambio cuando abre o recarga la página. Siempre queda al menos un ejercicio visible por cuatrimestre.
- La lista vive en Firestore (`config/ocultos`) y la lee cualquier cuenta con email verificado; solo el docente la cambia. **Hay que publicar las reglas** (`npm run deploy`) para que funcione; sin ellas la app usa la lista inicial de `src/intensificacion/data/hidden.js`.

## 5. Alumnos: no hace falta una lista
- Puede entrar cualquier alumno: crea su cuenta, verifica el email y completa su **perfil** (nombre, curso y sección). Con eso ve **su curso y nada más**, salvo las materias de otros años que vos le habilites (ver abajo).
- Vos los ves en el panel agrupados por el curso que eligieron. Quien no se registró no aparece, porque no se sabe quién falta.
- Opcional: en **Panel docente → Alumnos → Lista de alumnos esperados** podés pegar nombre y email por curso si algún día querés ver quién nunca ingresó.
- **El alumno no puede cambiar su curso** (solo su nombre): si se equivocó, lo corregís vos en **Panel docente → Alumnos → Ver detalle → Curso y materias que intensifica**.
- **Materias que intensifica**: en ese mismo lugar marcás los cursos de otros años que puede abrir (por ejemplo, un alumno de 3.º A con 2.º A). Se guardan aparte del curso actual (`users/{uid}.intensifica`, por ejemplo `['2-A']`), y solo el docente las escribe. El alumno las ve al abrir o recargar la página, en «Intensificación», y también en «Mi progreso». Si habilitaste el Examen 2 de ese curso, también lo puede abrir.
- En el panel, el alumno figura en **su curso real**; en el curso que intensifica aparece como «De 3.º «A»», y sus notas llevan en la etiqueta qué examen rindió.
- **Alumnos que antes cambiaron su curso para rendir una materia**: figuran con el curso nuevo. Cambiales el curso actual al real y marcá la materia como intensificación; lo que ya hicieron no se pierde, porque cada actividad se guarda por su identificador.

## 6. Antes de compartir: comprobá las reglas
Con una cuenta de prueba de alumno (de un curso, por ejemplo 1.º A):
- Corregí un examen: tiene que quedar el puntaje oculto y aparecer el aviso en tu panel, solapa **Notas**. Tocá «Ver mi puntaje»: en el panel tiene que pasar a «Ya vio su puntaje». Marcala como leída.
- Resolvé un ítem en el celular, esperá unos segundos e ingresá en la computadora con la misma cuenta: tienen que aparecer la respuesta y el color del avatar. No debe salir el aviso «no se pudo sincronizar».
- Si usa contraseña, no debe entrar hasta verificar el email.
- Resolvé dos ítems, comprobalos y tocá «Descargar PDF»: tienen que verse en «Mi progreso» y en tu panel.
- Entrá a `#/docente`: tiene que decir que es solo para el docente.
- Con el Examen 2 **sin habilitar**: en 1.º A tiene que decir «Todavía no está habilitado» y la dirección `#/intensificacion/1/A/1/examen-2` tiene que mostrar el aviso, no el examen.
- Habilitá el Examen 2 de 1.º A, volvé a entrar con el alumno: ahora tiene que poder abrirlo. Ocultalo y tiene que volver a bloquearse.
- En **Firestore → Rules → Rules Playground**, simulá con el UID de un alumno la lectura (get) de `/privado/1A-c1-examen-2`:
  rechazada si `released` es false o no existe, aceptada si es true y el alumno es de 1.º A, y rechazada si es de otro curso.
  También tiene que ser rechazada la lectura de `/padron/prueba@x.com`.
Después borrá el registro de prueba desde el panel.

## Cómo se calcula
- **Práctica:** cuenta la primera comprobación de cada ítem en cada ronda. Con «Empezar de nuevo» un resultado nuevo reemplaza al anterior.
- **Exámenes:** cuenta la primera corrección guardada. Repetir el examen no la cambia. Para reiniciarla, borrar el documento de esa actividad en
  `users/{uid}/progreso` y en `users/{uid}/notas` desde la consola de Firebase.
- **Con ayuda:** en la práctica, abrir el desarrollo antes de comprobar. **Sin responder:** ítem de examen sin nada escrito.
  Ninguno de los dos entra en el porcentaje de aciertos; el panel los muestra aparte.
- Los resultados guardados antes de esta versión solo dicen bien o mal.
- Tema = ejercicio (los ocultos no cuentan). Suma la práctica, el Examen 1 y, si está habilitado, el Examen 2. «Reforzar»: menos de 60% con 2 o más ítems
  (se cambia en `src/account/progressData.js`).
- Avance = ítems respondidos o trabajados con ayuda sobre el total del cuatrimestre.
- PDF: se registra el clic, no si el archivo se guardó.
- Ingreso nuevo: después de 30 minutos sin actividad.

## Límites
- Los resultados los envía el navegador del alumno: sirven para seguimiento, no como prueba ni calificación.
- La práctica y el Examen 1 viajan con la página. El Examen 2 solo se entrega a tu cuenta, o a los alumnos del curso donde lo habilitaste. Una vez habilitado, un alumno con conocimientos técnicos podría ver su contenido (incluidas las respuestas) desde las herramientas del navegador, igual que en el Examen 1.
- El curso lo elige el alumno **al crear su cuenta**; después solo lo cambia el docente (las reglas no se lo permiten). Aun así, la práctica y el Examen 1 de **todos** los cursos viajan con la página: la separación por curso ordena lo que ve cada alumno, pero no esconde el contenido a quien sepa mirar el código. Solo el Examen 2 se entrega únicamente a quien corresponde.
- Se puede registrar cualquier persona con un email verificado y elegir cualquier curso. No hay control de que sea alumno de la escuela.

## 7. Activar Firebase App Check (reCAPTCHA Enterprise)
Dificulta que un script externo (fuera de tu página) consuma tu cuota gratuita de Firestore o Authentication. El código ya está preparado en `src/firebase/backend.js` (proveedor `ReCaptchaEnterpriseProvider`) y **queda apagado** mientras `recaptchaSiteKey` en `src/firebase/config.js` esté vacío (`''`).

Hacelo en **dos etapas** (primero monitoreo, después bloqueo) para no dejar afuera a ningún celular:

1. **Crear la clave en Google Cloud:**
   - En https://console.cloud.google.com, con el proyecto de Firebase elegido arriba, abrí **reCAPTCHA Enterprise** (hoy puede figurar como «Fraud Defense») y, si te lo pide, activá la API.
   - Creá una **clave de tipo Web basada en puntuación** (*score-based*): dejá **sin marcar** «Usar desafío de casilla» y agregá en **Dominios** `intensificacion-matematica.web.app` y `intensificacion-matematica.firebaseapp.com` (y tu dominio propio si algún día sumás uno). **No agregues `localhost`** a esa clave: para probar en tu PC se usa el token de debug (paso 4).
   - Anotá la **clave del sitio** que te muestra. Es pública y **no hay clave secreta** que cargar.
2. **Registrar la clave en Firebase:**
   - En https://console.firebase.google.com → **Build / Compilación → App Check → Pestaña Apps**: abrí tu app Web, elegí **reCAPTCHA Enterprise**, pegá la clave del sitio y guardá. Dejá el umbral de riesgo en el valor recomendado (0,5) si te lo deja elegir: en el plan Spark, Firebase ofrece solo algunos niveles de puntaje hasta vincular una cuenta de facturación.
3. **Encender el cliente en modo monitoreo (sin bloquear todavía):**
   - En `src/firebase/config.js`, pegá la **clave del sitio** dentro de `export const recaptchaSiteKey = '6Lc...'`.
   - Publicá con `npm run deploy`.
   - En **Firebase → App Check → Pestaña APIs → Cloud Firestore**, **todavía NO toques «Enforce / Aplicar»**: dejalo unos días midiendo tráfico real (alumnos y familias entrando con QR desde distintos celulares).
4. **Activar el bloqueo («Enforce»):**
   - Cuando veas en el gráfico de **App Check → APIs → Cloud Firestore** que casi el 100 % de las solicitudes aparecen como *Verified* (verificadas), tocá **Enforce / Aplicar**. Si alguna vez necesitás apagarlo al instante, tocás **Unenforce** desde esa misma pantalla sin republicar la app.
   - **Para probar desde tu PC (`localhost`) con Enforce activo:** al abrir `npm run dev` en el navegador, la consola (F12) imprime un `App Check debug token: ...`. Copialo una sola vez en **Firebase → App Check → Apps → menú `⋮` → Manage debug tokens**.
