// Ingreso por código (QR del cuaderno de comunicaciones). Sin Firebase, para poder probarlo; las reglas de
// firestore.rules exigen el mismo formato. Cada alumno y cada familia recibe un código largo, al azar, de un solo uso
// y sin vencimiento. El QR lleva solo el código (nunca una contraseña): quien lo escanea ingresa con su Google o su
// email y la app lo vincula a su nombre y curso sin que escriba nada.

export const CODE_RE = /^[A-Za-z0-9_-]{32,64}$/
export const MAX_HIJOS_CODIGO = 4 // tope de las reglas: una familia con código vincula hasta 4 hijos
export const GRUPOS_VALIDOS = { course: ['1', '2', '3', '5', '6'], section: ['A', 'B'] }

export const validCode = (c) => typeof c === 'string' && CODE_RE.test(c)

// Código nuevo: 24 bytes al azar (192 bits) en base64 sin símbolos raros = 32 caracteres. «bytes» se puede inyectar en pruebas.
export function newCode(bytes = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n))) {
  const raw = Array.from(bytes(24), (b) => String.fromCharCode(b)).join('')
  return btoa(raw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

// «secundaria-1-A-manana» → { course: '1', section: 'A' }; null si ese curso no corresponde a los grupos de la app
// (el perfil del alumno solo admite 1.º a 6.º salvo 4.º, y secciones A o B).
export function groupOfCourse(cursoId) {
  const m = /^(?:primaria|secundaria)-([1-6])-([A-Za-z0-9]{1,6})-(?:manana|tarde)$/.exec(String(cursoId || ''))
  if (!m) return null
  const [, course, section] = m
  return GRUPOS_VALIDOS.course.includes(course) && GRUPOS_VALIDOS.section.includes(section) ? { course, section } : null
}

const clean = (s) => String(s || '').replace(/[<>"';\t]+/g, ' ').replace(/\s+/g, ' ').trim()

// Lista del curso, una línea por alumno: «Nombre y apellido», con grupo familiar opcional separado por «;» o
// tabulación. La coma separa la familia solo si el encabezado lo indica o si lo que sigue parece una clave (número,
// minúsculas, «fam…» o una palabra del nombre); si no, es «Apellido, Nombre» y no agrupa a nadie.
const plano = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

function columnas(line, comaSepara) {
  const q = /^"((?:[^"]|"")*)"\s*(?:[;,\t](.*))?$/.exec(line)
  if (q) return { nombre: q[1], familia: q[2] || '', apellido: q[1].includes(',') ? q[1].split(',')[0] : '' }
  if (/[;\t]/.test(line)) {
    const [nombre, familia = ''] = line.split(/[;\t]/)
    return { nombre, familia }
  }
  const i = line.lastIndexOf(',')
  if (i < 0) return { nombre: line, familia: '' }
  const antes = line.slice(0, i).trim()
  const despues = line.slice(i + 1).trim()
  const esClave = comaSepara || !despues || /\d/.test(despues) || despues === despues.toLowerCase()
    || /^fam/i.test(despues) || plano(antes).split(/\s+/).includes(plano(despues))
  return esClave ? { nombre: antes, familia: despues } : { nombre: `${despues} ${antes}`, familia: '', apellido: antes }
}

export function parseListaCurso(text) {
  const rows = []
  const errors = []
  const apellidos = {}
  const seen = new Set()
  let comaSepara = false
  String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean).forEach((line, n) => {
    if (n === 0 && /^"?(nombre|alumno|apellido)/i.test(line) && /(famili|hermano|nombre)/i.test(line)) {
      comaSepara = !/[;\t]/.test(line) && /,.*(famili|hermano)/i.test(line)
      return
    }
    const c = columnas(line, comaSepara)
    const nombre = clean(c.nombre)
    if (/^ejemplo\b/i.test(nombre)) return
    if (!nombre) return errors.push({ line, reason: 'Falta el nombre y apellido.' })
    if (nombre.length > 80) return errors.push({ line, reason: 'El nombre es demasiado largo (máximo 80).' })
    const key = nombre.toLowerCase()
    if (seen.has(key)) return errors.push({ line, reason: 'Ese alumno ya está en la lista.' })
    seen.add(key)
    if (c.apellido) apellidos[nombre] = clean(c.apellido)
    rows.push({ nombre, familia: clean(c.familia).toLowerCase() })
  })
  return { rows, errors, apellidos }
}

// Posibles hermanos: mismo apellido (sin tildes ni mayúsculas) y sin grupo cargado. Solo se sugiere.
export function sugerirHermanos(rows, apellidos = {}) {
  const grupos = new Map()
  rows.filter((r) => !r.familia).forEach((r) => {
    const palabras = r.nombre.split(' ')
    if (!apellidos[r.nombre] && palabras.length < 2) return
    const k = plano(apellidos[r.nombre] || palabras[palabras.length - 1])
    grupos.set(k, [...(grupos.get(k) || []), r.nombre])
  })
  return [...grupos].filter(([, l]) => l.length > 1 && l.length <= MAX_HIJOS_CODIGO).map(([clave, nombres]) => ({ clave, nombres }))
}

export const agruparHermanos = (rows, sugeridos, elegidos) => rows.map((r) => {
  const g = sugeridos.find((s) => elegidos.includes(s.clave) && s.nombres.includes(r.nombre))
  return g ? { ...r, familia: `__h_${g.clave}` } : r
})

// Excel en español suele guardar el CSV en Windows-1252: si no es UTF-8 válido, se lee así.
export function decodificarCsv(buffer) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buffer) } catch { return new TextDecoder('windows-1252').decode(buffer) }
}

export const PLANTILLA_CSV = '\uFEFF' + ['Nombre y apellido;Grupo familiar (solo hermanos, opcional)', 'Ejemplo Ana Pérez;1', 'Ejemplo Luis Pérez;1', 'Ejemplo María Gómez;'].join('\r\n') + '\r\n'

// Documentos de «codigos/{código}» y tarjetas para imprimir. Un código de alumno por fila y un código de familia por
// clave de familia (o por alumno sin clave). Devuelve { codigos: [{ id, data }], tarjetas } o { error }.
export function buildCodigos({ rows, cursoId, anio, creadoPor, gen = newCode }) {
  const g = groupOfCourse(cursoId)
  if (!g) return { error: 'Ese curso no admite ingreso por código: el perfil del alumno solo admite 1.º, 2.º, 3.º, 5.º y 6.º con secciones A o B.' }
  if (!/^20[0-9]{2}$/.test(String(anio))) return { error: 'El ciclo lectivo tiene que ser un año (por ejemplo 2026).' }
  if (!creadoPor) return { error: 'Falta quien crea los códigos.' }
  if (!rows.length) return { error: 'La lista está vacía.' }
  const used = new Set()
  const fresh = () => { let c = gen(); while (used.has(c)) c = gen(); used.add(c); return c }
  const alumnos = rows.map((r) => ({ ...r, id: fresh() }))
  const grupos = new Map()
  alumnos.forEach((a) => { const k = a.familia || `__solo__${a.id}`; grupos.set(k, [...(grupos.get(k) || []), a]) })
  for (const [k, hijos] of grupos) {
    if (hijos.length > MAX_HIJOS_CODIGO) return { error: `La familia «${k}» tiene ${hijos.length} hijos: el máximo es ${MAX_HIJOS_CODIGO}.` }
  }
  const codigos = []
  const tarjetas = []
  alumnos.forEach((a) => {
    codigos.push({ id: a.id, data: { tipo: 'alumno', nombre: a.nombre, anio: String(anio), cursoId, course: g.course, section: g.section, usado: false, creadoPor } })
    tarjetas.push({ tipo: 'alumno', nombre: a.nombre, codigo: a.id })
  })
  for (const [k, hijos] of grupos) {
    const id = fresh()
    const nombre = hijos.length === 1 ? `Familia de ${hijos[0].nombre}` : `Familia de ${hijos.map((h) => h.nombre).join(' y ')}`.slice(0, 80)
    codigos.push({ id, data: { tipo: 'familia', nombre, hijosCodigos: hijos.map((h) => h.id), usado: false, creadoPor } })
    tarjetas.push({ tipo: 'familia', nombre, codigo: id, hijos: hijos.map((h) => h.nombre), grupo: k.startsWith('__solo__') ? '' : k })
  }
  return { codigos, tarjetas }
}

// Dirección que lleva el QR. «base» es la dirección del sitio, sin «#».
export const ingresoUrl = (base, codigo) => `${String(base || '').replace(/[#?].*$/, '').replace(/\/?$/, '/')}#/ingreso/${codigo}`

// Código que trae una dirección «#/ingreso/…» (o null si no es válido).
export function codeFromHash(hash) {
  const m = /^#?\/?ingreso\/([^/?#\s]+)/.exec(String(hash || ''))
  return m && validCode(m[1]) ? m[1] : null
}

// Aviso cuando alguien abre un QR con una cuenta que ya tiene perfil, rol o es docente: el código no se usa ni se reclama.
export const YA_TIENE_CUENTA = 'Esta cuenta ya está registrada, por eso no se usó el código. Pedile a la escuela que revise.'

// Qué hace la app con un código ya leído de Firestore: tipo, y si se puede reclamar ahora.
export function claimStatus(code, kidCodes = []) {
  if (!code) return { ok: false, reason: 'no-existe', message: 'Ese código no existe. Revisá el QR del cuaderno o pedí uno nuevo a la escuela.' }
  if (code.usado) return { ok: false, reason: 'usado', message: 'Ese código ya se usó. Si no fuiste vos, avisá a la escuela.' }
  if (code.tipo === 'familia') {
    const pendientes = (code.hijosCodigos || []).filter((id, i) => !kidCodes[i]?.usadoPor)
    if (pendientes.length) return { ok: false, reason: 'hijos-pendientes', message: 'Primero tiene que ingresar su hijo o hija con su propio QR. Después podés ingresar vos.' }
    return { ok: true, tipo: 'familia' }
  }
  return code.tipo === 'alumno' ? { ok: true, tipo: 'alumno' } : { ok: false, reason: 'tipo', message: 'Código no válido.' }
}

// Hojas para imprimir: tarjetas agrupadas de a N por hoja (alumnos primero, familias después).
export const paginarTarjetas = (tarjetas, porHoja = 8) => {
  const orden = [...tarjetas].sort((a, b) => (a.tipo === b.tipo ? a.nombre.localeCompare(b.nombre, 'es') : a.tipo === 'alumno' ? -1 : 1))
  const hojas = []
  for (let i = 0; i < orden.length; i += porHoja) hojas.push(orden.slice(i, i + porHoja))
  return hojas
}

// Estado de una familia que reclamó con código: queda pendiente hasta que el directivo o el docente la aprueban.
export const familiaPendiente = (f) => f?.estado === 'pendiente'
export const pendientesFamilias = (list) => list.filter(familiaPendiente)

// Tarjetas para (re)imprimir de un curso y ciclo: los códigos de alumno sin usar y los de familia sin usar que apuntan
// a alguno de ellos. Un código usado no se imprime (ya no sirve).
export function tarjetasDelCurso(codes, cursoId, anio) {
  const alumnos = codes.filter((c) => c.tipo === 'alumno' && c.cursoId === cursoId && c.anio === String(anio))
  const ids = new Set(alumnos.map((a) => a.id))
  const familias = codes.filter((c) => c.tipo === 'familia' && (c.hijosCodigos || []).some((h) => ids.has(h)))
  const nombreDe = (id) => alumnos.find((a) => a.id === id)?.nombre || ''
  return [
    ...alumnos.filter((a) => !a.usado).map((a) => ({ tipo: 'alumno', nombre: a.nombre, codigo: a.id })),
    ...familias.filter((f) => !f.usado).map((f) => ({ tipo: 'familia', nombre: f.nombre, codigo: f.id, hijos: (f.hijosCodigos || []).map(nombreDe).filter(Boolean) })),
  ]
}

// Resumen para la pantalla: cuántos alumnos y familias ya ingresaron.
export function resumenCodigos(codes, cursoId, anio) {
  const alumnos = codes.filter((c) => c.tipo === 'alumno' && c.cursoId === cursoId && c.anio === String(anio))
  const ids = new Set(alumnos.map((a) => a.id))
  const familias = codes.filter((c) => c.tipo === 'familia' && (c.hijosCodigos || []).some((h) => ids.has(h)))
  const usados = (l) => l.filter((x) => x.usado).length
  return { alumnos, familias, alumnosIngresaron: usados(alumnos), familiasIngresaron: usados(familias) }
}
