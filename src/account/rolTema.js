// Tema de color según el rol de la sesión. Solo decide un nombre («docente», «preceptor»…); los colores viven en index.css
// bajo «:root[data-rol='…']». El alumno (y quien no ingresó) no lleva atributo: conserva el azul de siempre.
const CON_COLOR = ['docente', 'preceptor', 'directivo', 'familia']

// Color de la barra del navegador en el celular (modo claro), igual al --primary de cada rol.
export const THEME_COLOR = { docente: '#1f6b4f', preceptor: '#0f6b7a', directivo: '#8a1f3d', familia: '#b4460f' }
export const THEME_COLOR_BASE = '#1b3fa0'

export function rolTema({ user, teacher, role } = {}) {
  if (!user) return null
  if (teacher) return 'docente'
  return CON_COLOR.includes(role) ? role : null
}

// Frase corta bajo el saludo de cada panel (clave: la etiqueta del chip de rol de BarraSesion).
export const LEMA = {
  Administrador: 'Cursos, planillas y cuentas de toda la escuela.',
  Docente: 'Tus materias: notas, valoraciones y faltas.',
  Preceptor: 'Asistencia y boletines de tus cursos.',
  Directivo: 'La mirada general de la escuela.',
  Familia: 'Cómo viene tu hijo o hija en la escuela.',
}

export const saludoHora = (hora) => (hora >= 6 && hora < 13 ? 'Buenos días' : hora >= 13 && hora < 20 ? 'Buenas tardes' : 'Buenas noches')
export const primerNombre = (name) => String(name || '').trim().split(/\s+/)[0] || ''

// Aplica el rol al documento: atributo para el CSS y color de la barra del navegador.
export function aplicarRolTema(rol, doc = document) {
  const root = doc.documentElement
  if (rol) root.setAttribute('data-rol', rol)
  else root.removeAttribute('data-rol')
  const meta = doc.querySelector('meta[name="theme-color"][media*="light"]')
  if (meta) meta.setAttribute('content', THEME_COLOR[rol] || THEME_COLOR_BASE)
}
