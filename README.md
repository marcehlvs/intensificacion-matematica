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

## Ocultar ejercicios
En el panel docente, solapa **Ejercicios**, se muestra u oculta cualquier ejercicio de cualquier curso y cuatrimestre. Un ejercicio oculto desaparece de la Práctica, el Examen 1 y el Examen 2 (y de los PDF) y deja de contar en el avance y en las métricas; los resultados ya guardados no se pierden. La lista se guarda en Firestore (`config/ocultos`); mientras no se guarde ninguna, rige la inicial de `src/intensificacion/data/hidden.js` (5.º A y B, 2.º cuatrimestre, ejercicio 4). Siempre queda al menos un ejercicio visible por cuatrimestre.

## Avatar (prueba)
Un personaje en blanco y negro que recupera el color con los aciertos. Lo ven los **alumnos** (y el docente) **solo en las prácticas**, no en los exámenes; lo ganado se guarda en el navegador de cada cuenta y no cambia lo que se registra de los alumnos. El personaje elegido se guarda en la cuenta; lo ganado todavía no se sincroniza entre dispositivos. Sus ojos siguen el mouse, el toque o el casillero donde se escribe (en todas las versiones menos la de anteojos de sol). Los personajes son Leo, Sofía y Ada. La primera vez el alumno elige su personaje y pasa a su curso. Es una ventanita con zoom en la cara: si hay margen libre, aparece **a la izquierda** sin tapar los ejercicios (y se agranda según el espacio); en pantallas angostas, abajo a la derecha. Se puede arrastrar y, al abrirla, volver al lugar original; al tocarla se abre, y ahí se elige **sin nada, gorra o capucha** y los **anteojos**.

El estado de cada paso, las reglas y lo que sigue están en [AvatarYMejoras.md](AvatarYMejoras.md).

## Botones que borran datos
Todos borran **solo lo guardado en ese navegador**, para la cuenta que está en uso. Ninguno modifica lo que los alumnos ya registraron en Firebase.

| Botón | Dónde | Quién lo ve | Qué borra |
|---|---|---|---|
| Reiniciar todo el progreso (prueba) | Intensificación: lista de cursos y página de cada curso | Docente | Respuestas y avance de todas las actividades y el avatar de prueba (no su lugar en la pantalla). Avisa al terminar. |
| Empezar de nuevo | Al final de cada actividad | Todos | Las respuestas de esa actividad. No borra lo ganado por el avatar. |
| Borrar estadísticas | Examen de ingreso, «Mis estadísticas» | Todos | El historial de estadísticas del ingreso. |

## Quitar el examen de ingreso
1. En `src/sections.js`, borrar la línea `const Ingreso = lazy(...)` y su bloque en `SECTIONS`.
2. Borrar la carpeta `src/ingreso/`.

## Publicar
La app se publica en Firebase Hosting: ver [docs/FIREBASE.md](docs/FIREBASE.md).
Después de cada cambio: `npm run deploy` (verifica la configuración, prueba, compila y publica).
