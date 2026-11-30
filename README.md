# Matemática – Intensificación y examen de ingreso

App React + Vite (KaTeX para las fórmulas) con dos secciones:

- **Intensificación** (`#/intensificacion`): recuperación de contenidos adeudados y acreditación de cuatrimestres pendientes. Organizada por curso (1.º a 6.º), sección y cuatrimestre: una práctica (modelo), el Examen 1 y el Examen 2, cada uno con botón «Descargar PDF» (hoja para resolver, sin respuestas; `engine/Printable.jsx`). Cursos: 1.º A, 2.º A, 3.º A, 5.º A y B (mismo contenido) y 6.º B. El **Examen 2 no está en el código**: vive en Firestore, lo ve solo el docente y este decide cuándo habilitarlo para cada curso (ver docs/FIREBASE.md).
- **Examen de ingreso** (`#/ingreso`, temporal): tres exámenes de 100 puntos, con corrección al final, desarrollo paso a paso, cronómetro y estadísticas. Sus respuestas y estadísticas quedan en el navegador (no figuran en el panel).

- **Ingreso obligatorio con email**: el alumno completa su perfil (nombre, curso y sección), ve solo el material de su curso y ve su progreso por tema (`#/progreso`) y el docente (`#/docente`) ve el de cada curso, los ingresos, los PDF y el Examen 2 (que habilita o esconde por curso).

## Uso
```
npm install
npm run dev      # desarrollo
npm test         # pruebas del corrector, los cursos y el ingreso
npm run build    # genera /dist
npm run preview  # prueba lo compilado (index.html ya no se abre con doble clic)
```

## Estructura
- `src/sections.js`: lista de secciones (portada y menú).
- `src/intensificacion/`: sección de intensificación `data/courses.js` define cursos y secciones, `data/1A.js` el contenido y `engine/` la corrección y los gráficos.
- `src/ingreso/`: todo lo del examen de ingreso. Los exámenes (tiempo, título y etiqueta «Nuevo») se configuran en `exams.js`.
- `src/avatar/`: el avatar que recupera el color (prueba); las imágenes están en `public/avatar/`.
- `src/shared/Rich.jsx`: fórmulas entre `$...$` (LaTeX). Un signo de pesos va escapado: `\$450`.

## Sistema de diseño
- `src/index.css` arranca con los **tokens** (color, tipografía, espaciado, bordes, sombras, tamaño mínimo de toque). Todo el CSS usa `var(--...)`: para cambiar la identidad visual se tocan solo los tokens.
- **Modo oscuro**: sigue el tema del sistema y se puede forzar con el botón de la barra (se guarda en el navegador). Los gráficos y figuras SVG quedan sobre un fondo «papel» fijo (`--paper`).
- **Responsive**: pensado para 375 px (móvil), 768 px (tablet) y 1280 px o más (escritorio: ejercicios en dos columnas).
- **Componentes compartidos** (`src/shared/`): `Dialog` (modal con foco atrapado y Esc), `Notice` (éxito / error / aviso / info), `Empty` (estado vacío), `ThemeToggle`, `storage.js`.
- **Accesibilidad**: enlace «Saltar al contenido», foco visible, `aria-current`, `aria-expanded`, barras de progreso con `role="progressbar"`, respuestas marcadas con ícono además del color, `prefers-reduced-motion`.
- **Estados**: vacío (estadísticas, sin respuestas incorrectas), error (página no encontrada, almacenamiento bloqueado, ítems a revisar), éxito (resultado) y cargando («Preparando…» del PDF).

## Puntaje de los exámenes
Al corregir el Examen 1 o 2, el alumno ve «Examen corregido» y el puntaje queda oculto, junto con la corrección, hasta que toca **Ver mi puntaje**.
- Sobre 100: todos los ejercicios visibles valen lo mismo y, dentro de cada uno, sus ítems (`scoreOf` en `engine/check.js`). Un ítem suma entero o no suma. En los de «elegí» cuentan solo los pedidos.
- En el panel docente, solapa **Notas**: puntaje de cada alumno, si ya lo vio, filtro por curso y planilla CSV. Los nuevos se marcan, con un contador en la solapa y en el ícono de la cuenta, hasta marcarlos como leídos. Es un aviso dentro de la app (no manda correo ni notificación al celular).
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
- El examen de ingreso y la posición de la ventanita siguen solo en el navegador.
- Necesita las reglas publicadas (`npm run deploy`).

## Ocultar ejercicios
En el panel docente, solapa **Ejercicios**, se muestra u oculta cualquier ejercicio de cualquier curso y cuatrimestre. Un ejercicio oculto desaparece de la Práctica, el Examen 1 y el Examen 2 (y de los PDF) y deja de contar en el avance y en las métricas; los resultados ya guardados no se pierden. La lista se guarda en Firestore (`config/ocultos`); mientras no se guarde ninguna, rige la inicial de `src/intensificacion/data/hidden.js` (5.º A y B, 2.º cuatrimestre, ejercicio 4). Siempre queda al menos un ejercicio visible por cuatrimestre.

## Avatar (prueba)
Un personaje en blanco y negro que recupera el color con los aciertos. Lo ven los **alumnos** (y el docente) en las **prácticas y en los exámenes**; lo ganado y el personaje elegido se guardan en la cuenta y no cambia lo que se registra de los alumnos. En la práctica suma al comprobar cada ítem; en el examen, **al corregirlo**. **Cada personaje lleva su propio avance en cada actividad**: al cambiar, el nuevo arranca sin color y el anterior conserva lo suyo. El alumno empieza con el que elige al ingresar y **desbloquea uno más al completar** (todas las mejoras, con cualquier personaje) **la práctica, el Examen 1 y el Examen 2**, hasta los cuatro; elige cualquiera. El desbloqueo se calcula en la app (no lo controlan las reglas). Sus ojos siguen el mouse, el toque o el casillero donde se escribe (en todas las versiones menos la de anteojos de sol). Los personajes son cuatro: Leo, Sofía, Ada y Alan. La primera vez el alumno elige su personaje y pasa a su curso. Es una ventanita con zoom en la cara: si hay margen libre, aparece **a la izquierda** sin tapar los ejercicios (y se agranda según el espacio); en pantallas angostas, abajo a la derecha. Se puede arrastrar y, al abrirla, volver al lugar original; al tocarla se abre, y ahí se elige **sin nada, gorra o capucha** y los **anteojos**.

El estado de cada paso, las reglas y lo que sigue están en [AvatarYMejoras.md](AvatarYMejoras.md).

## Botones que borran datos
Borran solo lo de la cuenta que está en uso. Ninguno modifica los resultados que ve el panel docente.

| Botón | Dónde | Quién lo ve | Qué borra |
|---|---|---|---|
| Reiniciar todo el progreso (prueba) | Intensificación: lista de cursos y página de cada curso | Docente | Sus respuestas, el avance de todas las actividades y lo ganado por el avatar, en el navegador y en la cuenta (no el personaje elegido ni su lugar). Necesita conexión. |
| Empezar de nuevo | Al final de cada actividad | Todos | Las respuestas de esa actividad, en todos los dispositivos. No borra lo ganado por el avatar. |
| Borrar estadísticas | Examen de ingreso, «Mis estadísticas» | Todos | El historial del ingreso guardado en ese navegador. |

## Quitar el examen de ingreso
1. En `src/sections.js`, borrar la línea `const Ingreso = lazy(...)` y su bloque en `SECTIONS`.
2. Borrar la carpeta `src/ingreso/`.

## Publicar
La app se publica en Firebase Hosting: ver [docs/FIREBASE.md](docs/FIREBASE.md).
Después de cada cambio: `npm run deploy` (verifica la configuración, prueba, compila y publica).
