# Este es el repo de trabajo

**marcehlvs/intensificacion-matematica** (React + Vite + Firebase): intensificación en Matemática y «Mis cursos», que se está extendiendo a la escuela completa (roles, familias, materias por curso, periodos y boletín).

- **Se trabaja acá.** Todos los cambios de código, reglas y documentación van en este repo.
- **Solo de referencia (no se modifica):** `marcehlvs/proyecto-pagos-administracion`, rama `notas-boletin` (ASP.NET Core MVC con Identity). De ahí se toman las ideas (modelo `Curso`, `Asignatura`, `CursoAsignatura`, `Inscripcion`, `Periodo`, `Nota`, `BoletinPublicacion`, permisos por rol) y se traducen a Firestore. No se copia código C#. Cuotas, pagos y Mercado Pago quedan fuera.
- **El plan y el orden de las fases** están en `docs/ROLES.md`. Regla de cada fase: primero las reglas de Firestore y sus pruebas con el emulador, después la pantalla, y recién entonces se enciende el rol.
- Estado de lo hecho y lo que falta: `ESTADO.md`. Cada paso actualiza `README.md`, `ESTADO.md` y `docs/ROLES.md`.
- Pruebas: `npm test` (lógica) y `npm run test:reglas` (emulador; necesita Java y correrse en la computadora del docente).
