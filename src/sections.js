// Secciones de la página (portada y menú). Para sumar una: su línea `lazy` y un bloque en esta lista.
import { lazy } from 'react'

// Cada sección se descarga recién cuando se abre.
const Intensificacion = lazy(() => import('./intensificacion/Intensificacion'))

const Cursos = lazy(() => import('./cursos/Cursos'))

// «Mis cursos» solo aparece para quien tiene algo para mostrar ahí: el docente, la cuenta de prueba o un alumno con
// alguna herramienta abierta. Mientras todas estén cerradas, el alumno ve solo la intensificación.
export const SECTIONS = [
  {
    path: 'cursos',
    label: 'Mis cursos',
    short: 'Cursos',
    description: 'El espacio de tu curso de Matemática: material, actividades y consultas.',
    Component: Cursos,
    needsTools: true,
  },
  {
    path: 'intensificacion',
    label: 'Intensificación',
    short: 'Intensificación',
    description: 'Recuperá los contenidos de Matemática adeudados y acreditá los cuatrimestres pendientes.',
    Component: Intensificacion,
  },
]

// POLÍTICA: el alumno ve SOLO la intensificación. Ingresa, elige su curso y va a la intensificación: nada más.
// Mientras esté en true, abrir una herramienta de «Mis cursos» (open: true en cursos/data.js) no la muestra a los
// alumnos: hay que cambiar esta línea a propósito. El docente y la cuenta de prueba no se ven afectados.
export const SOLO_INTENSIFICACION = true

// Lo único a lo que un alumno puede llegar por la dirección: la portada (con «Mirá el video»), la intensificación,
// su cuenta (para cerrar sesión), su progreso en la intensificación y el video de inicio. Lo demás lo devuelve a la portada.
export const STUDENT_PATHS = ['', 'intensificacion', 'cuenta', 'progreso', 'intro']

// Secciones que ve cada persona. «hasOpenTools»: si hay alguna herramienta abierta para los alumnos (ver cursos/data.js).
export const sectionsFor = ({ teacher = false, tester = false } = {}, hasOpenTools = false) =>
  SECTIONS.filter((s) => !s.needsTools || teacher || tester || (hasOpenTools && !SOLO_INTENSIFICACION))

// A dónde se manda a un alumno que abre una dirección que no le corresponde (#/docente, #/cursos…): a la portada.
// Devuelve null si no hay que moverlo (docente, cuenta de prueba, sin perfil o ya está en un lugar permitido).
export const studentRedirect = ({ teacher = false, tester = false, profile = null } = {}, root = '') => {
  if (!SOLO_INTENSIFICACION || teacher || tester || !profile) return null
  return STUDENT_PATHS.includes(root) ? null : '#/'
}
