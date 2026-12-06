import { matchesSearch } from './logic'

// Roles de la escuela. Directivo, preceptor y docente de materia tienen pantalla y están encendidos; la familia sigue apagada
// (todavía no tiene pantalla). Que un rol esté encendido NO le da acceso a nadie por sí solo:
// el rol de una cuenta lo asigna solo el docente (colección «roles» de Firestore: las reglas no dejan que nadie más la escriba).
export const ROLES = [
  { id: 'alumno', label: 'Alumno', enabled: true },
  { id: 'familia', label: 'Familia', enabled: false },
  { id: 'directivo', label: 'Directivo', enabled: true },
  { id: 'preceptor', label: 'Preceptor', enabled: true },
  { id: 'docente', label: 'Docente', enabled: true },
]

// Roles que el docente puede asignar a una cuenta (el alumno no necesita documento: lo es por defecto).
export const ASSIGNABLE = ROLES.filter((r) => r.id !== 'alumno')
export const validUid = (s) => { const v = String(s || '').trim(); return !!v && v.length <= 128 && !/[\/\s]/.test(v) }

export const enabledRoles = () => ROLES.filter((r) => r.enabled)
export const isEnabled = (id) => !!ROLES.find((r) => r.id === id)?.enabled
// Quien se registra solo puede hacerlo como alumno; los demás roles los da el docente.
export const selfServiceRoles = () => enabledRoles().filter((r) => r.id === 'alumno')

// Filas del panel «Roles»: cada documento de «roles/{UID}» con el nombre de esa cuenta (si se registró como alumno).
// «active» es que el rol esté habilitado en la app; mientras no lo esté, el documento no da ningún acceso.
export function roleRows(docs, accounts = []) {
  const byUid = Object.fromEntries(accounts.map((a) => [a.uid, a]))
  return docs.map((d) => {
    const role = ROLES.find((r) => r.id === d.rol)
    return { uid: d.uid, name: byUid[d.uid]?.name || '', email: byUid[d.uid]?.email || '', rol: d.rol || '', label: role?.label || '', known: !!role, active: !!role?.enabled }
  }).sort((a, b) => a.label.localeCompare(b.label, 'es') || a.name.localeCompare(b.name, 'es') || a.uid.localeCompare(b.uid))
}

// Búsqueda de cuentas para asignar un rol: sin mayúsculas ni tildes, cada palabra en cualquier orden, sobre nombre,
// email y curso (labelOf devuelve el texto del curso). Sin texto no muestra nada: con cientos de cuentas, una lista
// completa no ayuda. Devuelve como máximo «limit» y el total, para avisar «mostrando 8 de 23».
export function findAccounts(accounts, text, labelOf = () => '', limit = 8) {
  if (!String(text || '').trim()) return { items: [], total: 0 }
  const all = accounts
    .filter((a) => matchesSearch({ name: a.name || '', email: `${a.email || ''} ${labelOf(a)}` }, text))
    .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'es'))
  return { items: all.slice(0, limit), total: all.length }
}
