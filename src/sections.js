// Secciones de la página (portada y menú). Para sumar una: su línea `lazy` y un bloque en esta lista.
import { lazy } from 'react'
import { taskGroup } from './cursos/entregas'

// Cada sección se descarga recién cuando se abre.
const Intensificacion = lazy(() => import('./intensificacion/Intensificacion'))

const Cursos = lazy(() => import('./cursos/Cursos'))
const MisNotas = lazy(() => import('./account/MisNotas'))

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
  {
    path: 'mis-notas',
    label: 'Mis notas',
    short: 'Notas',
    description: 'Tus notas finales, valoraciones y faltas de cada materia que tu docente decida mostrar.',
    Component: MisNotas,
    miniBoletin: true,
  },
]

// «Mis notas» (mini boletín). Cerrada a los alumnos: solo la ve la cuenta de prueba. Para abrirla hay que cambiar esta
// línea a true Y abrir el candado «miniBoletin» en config/herramientas (docs/FIREBASE.md), y publicar. Aun abierta, cada
// alumno ve solo las materias que su docente autorizó.
export const MIS_NOTAS_ABIERTO = false

// POLÍTICA: el alumno ve SOLO la intensificación. Ingresa, elige su curso y va a la intensificación: nada más.
// Mientras esté en true, abrir una herramienta de «Mis cursos» (open: true en cursos/data.js) no la muestra a los
// alumnos: hay que cambiar esta línea a propósito. El docente y la cuenta de prueba no se ven afectados.
export const SOLO_INTENSIFICACION = true

// Lo único a lo que un alumno puede llegar por la dirección: la portada (con «Mirá el video»), la intensificación,
// su cuenta (para cerrar sesión), su progreso (notas del año e intensificación) y el video de inicio. Lo demás lo devuelve a la portada.
export const STUDENT_PATHS = ['', 'intensificacion', 'cuenta', 'progreso', 'intro', 'tu-anio', ...(MIS_NOTAS_ABIERTO ? ['mis-notas'] : [])]

// Secciones que ve cada persona. «hasOpenTools»: si hay alguna herramienta abierta para los alumnos (ver cursos/data.js).
// Al alumno con su curso cargado la intensificación se le presenta como «Mi curso»: entra a su curso y adentro solo
// está la intensificación (mismo contenido y misma dirección, solo cambia cómo se llama y a dónde lo lleva).
const MI_CURSO = { label: 'Mi curso', short: 'Mi curso', description: 'Entrá a tu curso: acá está tu intensificación de Matemática, con los videos y las actividades de cada cuatrimestre.' }
export const sectionsFor = ({ teacher = false, tester = false, profile = null } = {}, hasOpenTools = false) => {
  const list = SECTIONS.filter((s) => (s.miniBoletin ? (tester || MIS_NOTAS_ABIERTO) && !teacher : !s.needsTools || teacher || tester || (hasOpenTools && !SOLO_INTENSIFICACION)))
  if (teacher || !profile?.course || !profile?.section) return list
  // Sin «Mis cursos» a la vista: la intensificación es «Mi curso».
  if (!list.some((s) => s.path === 'cursos')) return tester ? list : list.map((s) => (s.path === 'intensificacion' ? { ...s, ...MI_CURSO } : s))
  // Con «Mis cursos» a la vista: una sola entrada, «Mi curso», directo a su curso. La intensificación sigue en la lista
  // (su dirección tiene que seguir funcionando) pero no se muestra en el menú, salvo que intensifique otros cursos:
  // en ese caso necesita la entrada para llegar a ellos.
  const group = taskGroup(profile)
  const otros = (profile.intensifica || []).some((g) => g !== group)
  return list.map((s) => {
    if (s.path === 'cursos') return { ...s, ...MI_CURSO, href: `cursos/${group}`, covers: otros ? [] : ['intensificacion'] }
    if (s.path === 'intensificacion' && !otros) return { ...s, hidden: true }
    return s
  })
}

// A dónde se manda a un alumno que abre una dirección que no le corresponde (#/docente, #/cursos…): a la portada.
// Devuelve null si no hay que moverlo (docente, cuenta de prueba, cuenta con rol, sin perfil o ya está en un lugar permitido).
// Una cuenta con rol puede tener además un perfil de alumno: la mueve solo la redirección de su rol (App.jsx). Si las
// dos actúan a la vez, se mandan una a la otra sin fin.
export const studentRedirect = ({ teacher = false, tester = false, profile = null, role = null } = {}, root = '') => {
  if (teacher || tester || role || !profile) return null
  // Al abrir «Mis cursos» (SOLO_INTENSIFICACION en false) se suma solo esa dirección: el resto sigue cerrado.
  const paths = SOLO_INTENSIFICACION ? STUDENT_PATHS : [...STUDENT_PATHS, 'cursos']
  return paths.includes(root) ? null : '#/'
}
