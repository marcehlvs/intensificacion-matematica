// Invitaciones y familias (paso 3 de README.md): lectura de la lista cargada por el docente (pegada o desde un
// CSV) y armado de las invitaciones. Sin Firebase, para poder probarlo. Las reglas exigen el mismo formato.

export const INVITE_LABELS = { familia: 'Familia', directivo: 'Directivo', preceptor: 'Preceptor', docente: 'Docente' }
export const MAX_HIJOS = 20

const EMAIL = /[^\s,;<>"'()]+@[^\s,;<>"'()/]+\.[^\s,;<>"'()/]+/g
const ROLE_WORD = /\b(familia|directivo|preceptor|docente)\b/i
export const normEmail = (s) => String(s || '').trim().toLowerCase()
export const validInviteEmail = (s) => { const e = normEmail(s); return e.length <= 254 && /^[^/ @]+@[^/ @]+$/.test(e) }

// Una línea por invitación. El primer email es el de la persona invitada; en una familia, los demás son los emails
// con que se registraron sus hijos. El rol (familia, directivo, preceptor o docente) puede ir en cualquier lugar;
// si falta, es familia. El resto del texto es el nombre. Dos líneas con el mismo email se unen (un hijo por línea).
// Ejemplo: «maria@gmail.com; María Pérez; familia; juan@gmail.com; ana@gmail.com».
export function parseInvites(text, accounts = []) {
  const byEmail = new Map(accounts.filter((a) => a.email).map((a) => [normEmail(a.email), a]))
  const found = new Map()
  const errors = []
  String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean).forEach((line, n) => {
    const emails = (line.match(EMAIL) || []).map(normEmail)
    if (emails.length === 0) return n === 0 && /email|correo/i.test(line) ? null : errors.push({ line, reason: 'No tiene ningún email.' })
    const [email, ...kids] = emails
    if (!validInviteEmail(email)) return errors.push({ line, reason: 'El email no es válido.' })
    const rol = (line.match(ROLE_WORD)?.[1] || 'familia').toLowerCase()
    const nombre = line.replace(EMAIL, ' ').replace(new RegExp(ROLE_WORD.source, 'gi'), ' ').replace(/[<>"';,\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80)
    if (rol !== 'familia' && kids.length) return errors.push({ line, reason: 'Solo una familia lleva hijos.' })
    const unknown = kids.filter((k) => !byEmail.has(k))
    if (unknown.length) return errors.push({ line, reason: `Todavía no se registró como alumno: ${unknown.join(', ')}.` })
    if (kids.includes(email)) return errors.push({ line, reason: 'El email de la familia no puede ser el de un hijo.' })
    const prev = found.get(email)
    if (prev && prev.rol !== rol) return errors.push({ line, reason: `Ese email ya está en la lista con otro rol (${prev.rol}).` })
    const hijos = [...new Set([...(prev?.hijos || []), ...kids.map((k) => byEmail.get(k).uid)])]
    if (hijos.length > MAX_HIJOS) return errors.push({ line, reason: `Una familia puede tener hasta ${MAX_HIJOS} hijos.` })
    found.set(email, { email, rol, nombre: nombre || prev?.nombre || '', hijos })
  })
  const invites = [...found.values()]
  invites.filter((i) => i.rol === 'familia' && i.hijos.length === 0).forEach((i) => errors.push({ line: i.email, reason: 'Una familia necesita al menos un hijo.' }))
  return { invites: invites.filter((i) => i.rol !== 'familia' || i.hijos.length > 0), errors }
}

// Qué pasaría con cada invitación al guardar: nueva, reemplaza una que nadie reclamó todavía, o se salta porque ya se usó.
export const planInvites = (invites, existing = []) => invites.map((i) => {
  const old = existing.find((e) => e.id === i.email)
  return { ...i, status: !old ? 'nueva' : old.usada ? 'usada' : 'reemplaza' }
})

// Para pasar un rol con el vínculo ya cargado (alumno por alumno) al texto del CSV de ejemplo.
export const CSV_EXAMPLE = 'email;nombre;rol;email del hijo\nmaria@gmail.com;María Pérez;familia;juan@gmail.com;ana@gmail.com\nlaura@gmail.com;Laura Gómez;preceptor'

// Invitación de un docente (la hace el directivo o el administrador desde Estructura → Profesores): solo email y nombre.
// Devuelve { invite } o { error }. Las reglas exigen el mismo formato y que el rol sea «docente».
export function docenteInvite(email, nombre = '') {
  const e = normEmail(email)
  if (!e) return { error: 'Escribí el email del docente.' }
  if (!validInviteEmail(e) || !/^[^\s@]+@[^\s@]+\.[^\s@.]+$/.test(e)) return { error: 'El email no es válido.' }
  return { invite: { email: e, rol: 'docente', nombre: String(nombre || '').replace(/\s+/g, ' ').trim().slice(0, 80) } }
}

export const inviteStatus = (invite) => (invite.usada ? 'Reclamada' : 'Pendiente')

// Nombres de los hijos de una familia a partir de sus UID.
export const childNames = (uids = [], accounts = []) => uids.map((u) => accounts.find((a) => a.uid === u)?.name || u)

// Opciones del selector de hijo de la pantalla de la familia: nombre (o «Hijo 1» si no se pudo leer), orden alfabético.
export const hijoOptions = (uids = [], nombres = {}) => uids
  .map((uid, i) => ({ uid, nombre: String(nombres[uid] || '').trim() || `Hijo ${i + 1}` }))
  .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
