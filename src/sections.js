// Secciones de la página. Para quitar el examen de ingreso:
// 1) borrá su bloque de esta lista y su línea `lazy` de arriba, y 2) borrá la carpeta src/ingreso/.
import { lazy } from 'react'

// Cada sección se descarga recién cuando se abre.
const Ingreso = lazy(() => import('./ingreso/Ingreso'))
const Intensificacion = lazy(() => import('./intensificacion/Intensificacion'))

export const SECTIONS = [
  {
    path: 'intensificacion',
    label: 'Intensificación',
    short: 'Intensificación',
    description: 'Recuperá los contenidos de Matemática adeudados y acreditá los cuatrimestres pendientes.',
    Component: Intensificacion,
  },
  {
    path: 'ingreso',
    label: 'Examen de ingreso',
    short: 'Ingreso',
    description: 'Exámenes modelo de ingreso a 2° año 2027.',
    Component: Ingreso,
  },
]
