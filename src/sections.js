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

// Secciones que ve cada persona. «hasOpenTools»: si hay alguna herramienta abierta para los alumnos (ver cursos/data.js).
export const sectionsFor = ({ teacher = false, tester = false } = {}, hasOpenTools = false) =>
  SECTIONS.filter((s) => !s.needsTools || teacher || tester || hasOpenTools)
