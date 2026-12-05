// Secciones de la página (portada y menú). Para sumar una: su línea `lazy` y un bloque en esta lista.
import { lazy } from 'react'

// Cada sección se descarga recién cuando se abre.
const Intensificacion = lazy(() => import('./intensificacion/Intensificacion'))

const Cursos = lazy(() => import('./cursos/Cursos'))

export const SECTIONS = [
  {
    path: 'cursos',
    label: 'Mis cursos',
    short: 'Cursos',
    description: 'El espacio de tu curso de Matemática: material, actividades y consultas.',
    Component: Cursos,
  },
  {
    path: 'intensificacion',
    label: 'Intensificación',
    short: 'Intensificación',
    description: 'Recuperá los contenidos de Matemática adeudados y acreditá los cuatrimestres pendientes.',
    Component: Intensificacion,
  },
]
