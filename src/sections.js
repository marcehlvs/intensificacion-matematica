// Secciones de la página (portada y menú). Para sumar una: su línea `lazy` y un bloque en esta lista.
import { lazy } from 'react'

// Cada sección se descarga recién cuando se abre.
const Intensificacion = lazy(() => import('./intensificacion/Intensificacion'))

export const SECTIONS = [
  {
    path: 'intensificacion',
    label: 'Intensificación',
    short: 'Intensificación',
    description: 'Recuperá los contenidos de Matemática adeudados y acreditá los cuatrimestres pendientes.',
    Component: Intensificacion,
  },
]
