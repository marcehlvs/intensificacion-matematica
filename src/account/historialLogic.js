// Historial de cambios (pedido el 8/12/2026). Lógica sin Firebase.
// Qué guarda: cambios en la estructura de la escuela (cursos, materias, docente de cada materia), roles del personal y
// publicación del boletín. Por cada cambio: quién (nombre o email de la cuenta), qué, sobre qué y cuándo.
// Qué NO guarda, por privacidad: notas ni sus valores, faltas, inscripciones de alumnos, ni nombres de alumnos o
// familias. Lo lee solo el administrador; nadie lo edita ni lo borra (firestore.rules, «historial»).
// Lo escribe la propia app después de cada cambio: las reglas impiden alterarlo, pero no pueden obligar a escribirlo.

export const ACCIONES = {
  'curso.creado': 'Creó un curso',
  'curso.baja': 'Dio de baja un curso',
  'curso.alta': 'Dio de alta un curso',
  'curso.config': 'Cambió preceptor o Educación Física',
  'curso.borrado': 'Borró definitivamente un curso',
  'materia.creada': 'Creó una materia',
  'materia.baja': 'Dio de baja una materia',
  'materia.alta': 'Dio de alta una materia',
  'materia.sumada': 'Sumó una materia a un curso',
  'materia.quitada': 'Quitó una materia de un curso',
  'materia.docente': 'Cambió el docente de una materia',
  'rol.invitado': 'Invitó a un docente por email',
  'rol.revocado': 'Revocó la invitación de un docente',
  'rol.asignado': 'Asignó un rol',
  'rol.quitado': 'Quitó un rol',
  'rol.baja': 'Dio de baja una cuenta con rol',
  'rol.alta': 'Dio de alta una cuenta con rol',
  'rol.borrado': 'Borró definitivamente una cuenta con rol',
  'boletin.publicado': 'Publicó el boletín',
  'boletin.despublicado': 'Despublicó el boletín',
  'ciclo.actual': 'Cambió el ciclo lectivo activo',
  'ciclo.cerrado': 'Cerró un ciclo lectivo en solo lectura',
  'ciclo.reabierto': 'Reabrió un ciclo lectivo',
}
// El preceptor publica el boletín de su curso: es lo único que registra.
export const ACCIONES_PRECEPTOR = ['boletin.publicado', 'boletin.despublicado']

const cut = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n)

// Arma la entrada que se guarda (sin «por», «nombre» ni «at», que pone backend.js). null si la acción no existe.
export function entrada(accion, objeto, detalle = '') {
  if (!ACCIONES[accion]) return null
  const o = cut(objeto, 120)
  if (!o) return null
  const d = cut(detalle, 200)
  return d ? { accion, objeto: o, detalle: d } : { accion, objeto: o }
}

// Nombre de quien hizo el cambio: el de la cuenta, o el email si no tiene.
export const autor = (user) => cut(user?.displayName || user?.email || 'Cuenta sin nombre', 80)

// Un rol de familia no lleva el nombre de la persona (las familias quedan fuera del historial).
export const rolObjeto = (rol, nombre) => (rol === 'familia' ? 'una familia' : cut(nombre, 120) || 'una cuenta')

// Texto de una fila: «8/12/2026 07:21 · Marcelo · Creó un curso: Prueba (detalle)».
export function textoEntrada(e) {
  const when = e.at instanceof Date ? `${e.at.toLocaleDateString('es-AR')} ${e.at.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}` : 'recién'
  return { when, who: e.nombre || 'Cuenta sin nombre', what: `${ACCIONES[e.accion] || e.accion}: ${e.objeto}`, detail: e.detalle || '' }
}

// Filtro del buscador: quién, qué, sobre qué o el detalle.
export function filtrarHistorial(list, q) {
  const n = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const t = n(q).trim()
  if (!t) return list
  return list.filter((e) => [e.nombre, ACCIONES[e.accion], e.objeto, e.detalle].some((x) => n(x).includes(t)))
}
