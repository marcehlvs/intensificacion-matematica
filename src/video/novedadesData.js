// Video «Novedades en el sitio» de Mis cursos (41 s). Para cambiarlo: reemplazar los archivos de public/novedades/
// (novedades-720.mp4, novedades-1080.mp4, novedades-poster.webp y novedades-thumb.webp) y ajustar acá la duración y los capítulos.
export const DURACION = 41

// Segundo en que empieza cada tema del video (los mismos seis botones de su portada).
export const CAPITULOS = [
  { id: 'roles', t: 3.2, label: '01 Roles', nombre: 'Roles' },
  { id: 'qr', t: 8.2, label: '02 QR', nombre: 'Ingreso por QR' },
  { id: 'asistencia', t: 13.2, label: '03 Asistencia', nombre: 'Asistencia compacta' },
  { id: 'boletin', t: 18.2, label: '04 Boletín', nombre: 'Boletín oficial por curso' },
  { id: 'celular', t: 23.2, label: '05 Celular', nombre: 'Pensado para el celular' },
  { id: 'detalles', t: 28.2, label: '06 Detalles', nombre: 'Detalles' },
]

// Índice del capítulo que se está viendo (-1 mientras suena la portada).
export const capituloActivo = (t) => CAPITULOS.reduce((a, c, i) => (t >= c.t ? i : a), -1)

// 0:03, 0:41…
export const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`

// Alternativa en texto del video, para lectores de pantalla.
export const TRANSCRIPCION = 'Novedades en el sitio, diciembre de 2026. '
  + '1, roles: una escuela con cinco roles; cada uno ve solo lo suyo (alumno, directivo, familia, preceptor, docente de materia y docente principal). '
  + '2, ingreso por QR: un código de un solo uso, sin vencimiento, sin contraseña, con Google o email; el alumno queda aprobado en su curso. '
  + '3, asistencia compacta: un renglón por alumno con los botones P, A, T y J, «Todos presentes» y una barra de Guardar. '
  + '4, boletín oficial por curso: vista previa, publicar y una copia por alumno; lo leen solo alumnos y familias del curso publicado, con el candado abierto. '
  + '5, pensado para el celular: solapas en una sola fila que se desliza y listas de alumnos en filas compactas. '
  + '6, detalles: avisos con «leído», pedido de calificaciones con fecha límite, nota final (7 en la cursada, 4 en diciembre y febrero) y un aviso cuando se abre un QR con una cuenta ya registrada. '
  + 'Mis cursos a su tiempo: entregas, actividades, pendientes, calendario y material están hechos para el docente y cerrados a los alumnos hasta abrirlos a propósito. La intensificación sigue igual.'
