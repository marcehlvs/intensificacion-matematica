// Pantalla del docente de una materia: valoración y nota final de cada cuatrimestre, y faltas de su materia.
// Lógica sin Firebase: los documentos coinciden con lo que exigen las reglas (notasMateria, notasFinales, notasParciales, asistenciaMateria).
import { periodId, emptyNote, checkNote, finalDoc, noteId, average, round2, MAX_GRADES } from './periodosLogic'
import { fraccionFalta } from './faltasLogic'

export const VALORACIONES = [['', 'Sin valoración'], ['TEA', 'TEA (avanzada)'], ['TEP', 'TEP (en proceso)'], ['TED', 'TED (discontinua)']]

// Periodos estándar de un ciclo lectivo: el año y sus dos cuatrimestres (el padre se crea primero). Sin fechas: se pueden
// completar después.
export function standardPeriods(anio) {
  const y = String(anio)
  const mk = (nombre, tipo, padreId) => ({ id: periodId(y, nombre), nombre, tipo, anio: y, padreId, fechaInicio: null, fechaFin: null, activo: true })
  const anual = mk('Anual', 'anual', null)
  return [anual, mk('1.º Cuatrimestre', 'cuatrimestre', anual.id), mk('2.º Cuatrimestre', 'cuatrimestre', anual.id)]
}
// Los que faltan crear (por id).
export const missingPeriods = (anio, existing) => standardPeriods(anio).filter((p) => !existing.some((e) => e.id === p.id))
export const cuatrimestres = (periods, anio) => periods.filter((p) => p.anio === String(anio) && p.tipo === 'cuatrimestre' && p.activo !== false)
  .sort((a, b) => (a.fechaInicio || '').localeCompare(b.fechaInicio || '') || a.nombre.localeCompare(b.nombre, 'es'))

// Nota final de un cuatrimestre: número de 0 a 10 (coma o punto) o vacío.
export function parseNota(text) {
  const t = String(text ?? '').trim().replace(',', '.')
  if (t === '') return { value: null, error: '' }
  const n = Number(t)
  if (!Number.isFinite(n) || n < 0 || n > 10) return { value: null, error: 'La nota va de 0 a 10.' }
  return { value: Math.round(n * 100) / 100, error: '' }
}

// Notas parciales escritas en un solo campo: «7 8,5 6» (separadas por espacios; la coma o el punto son decimales).
export function parseSueltas(text) {
  const parts = String(text ?? '').split(/[\s;]+/).filter(Boolean)
  if (parts.length > MAX_GRADES) return { value: [], error: `Hasta ${MAX_GRADES} notas parciales.` }
  const parsed = parts.map(parseNota)
  if (parsed.some((p) => p.error || p.value == null)) return { value: [], error: 'Notas parciales de 0 a 10, separadas por espacios (por ejemplo 7 8,5 6).' }
  return { value: parsed.map((p) => p.value), error: '' }
}

// Notas parciales cargadas de a una por casillero. Los vacíos se ignoran.
export { MAX_GRADES }
export const MIN_CASILLEROS = 5
export function parseCeldas(celdas = []) {
  const parsed = celdas.map(parseNota)
  if (parsed.some((p) => p.error)) return { value: [], error: 'Cada parcial va de 0 a 10, una nota por casillero.' }
  return { value: parsed.filter((p) => p.value != null).map((p) => p.value), error: '' }
}
// Casillero (desde 0) de cada nota que devuelve parseCeldas: así un casillero vacío no corre las demás de columna.
export const columnasDe = (celdas = []) => celdas.flatMap((c, i) => (parseNota(c).value == null ? [] : [i]))

// Cuántos casilleros mostrar: los de quien más parciales tiene, con un mínimo y un máximo.
export const casilleros = (cantidades = [], pedidos = 0) => Math.min(MAX_GRADES, Math.max(MIN_CASILLEROS, pedidos, ...cantidades))

// Los dos documentos de un alumno en un cuatrimestre (se guardan juntos): notasMateria y notasFinales. La nota final se
// guarda como la calificación «a mano» del cuatrimestre (gana sobre el promedio). Conserva lo que ya tenía (notas
// sueltas y observación, salvo que se pasen sueltas nuevas en «g»). «partial» es la copia de las sueltas que puede ver el
// alumno. Devuelve { note, final, partial, error }.
export function noteDocs({ periodo, periods, cursoId, asignaturaId, uid, nota, valoracion, g, c, prev }) {
  const base = { ...emptyNote({ anio: periodo.anio, cursoId, asignaturaId, periodoId: periodo.id, uid }), ...(prev ? { g: prev.g || [], obs: prev.obs || '', dic: prev.dic ?? null, feb: prev.feb ?? null } : {}) }
  const note = { ...base, g: g ?? base.g, manual: nota ?? null, valoracion: valoracion || null }
  const col = g ? c : prev?.c
  if (col) note.c = col
  const error = checkNote(note, periodo)
  if (error) return { error }
  const final = { ...finalDoc({ periodo, periods, notes: { [periodo.id]: note }, cursoId, asignaturaId, uid }), estado: 'cargada' } // lo que carga el docente vuelve a «cargada»
  const partial = { anio: note.anio, cursoId, asignaturaId, periodoId: periodo.id, uid, g: note.g, ...(note.c ? { c: note.c } : {}) }
  const preliminar = { anio: note.anio, cursoId, asignaturaId, periodoId: periodo.id, uid, v: note.valoracion }
  return { note, final, partial, preliminar, error: '' }
}
export const noteDocId = (periodo, cursoId, asignaturaId, uid) => noteId({ periodoId: periodo.id, cursoId, asignaturaId, uid })

// Faltas de una materia (no van al boletín): ausente 1, tarde 1/4, justificado igual que ausente, presente 0.
export const subjectAbsenceId = (cursoId, asignaturaId, fecha, uid) => `${cursoId}_${asignaturaId}_${fecha}_${uid}`
export const faltaMateria = (estado) => fraccionFalta('clase', estado, false)
export const totalFaltasMateria = (registros) => registros.reduce((s, r) => s + faltaMateria(r.estado), 0)

// ---- Intensificación y nota final (decidido el 7/12) ----
// Durante el ciclo (cursada y 1.ª intensificación, que es solo del 1.er cuatrimestre) se aprueba con 7. En diciembre y
// febrero, con 4. Quien debe los dos cuatrimestres puede rendir toda la materia junta («dic» o «feb», esa es la final) o
// aprobar uno solo («dic1», «dic2», «feb1», «feb2»). La final es el promedio de la nota con que aprobó cada cuatrimestre.
export const APRUEBA_CURSADA = 7
export const APRUEBA_INTENSIFICACION = 4
export const CAMPOS_INTENSIFICACION = ['int1', 'dic', 'dic1', 'dic2', 'feb', 'feb1', 'feb2']

const desde = (n, min) => n != null && n >= min
export const debe1 = (c1, v = {}) => !desde(c1, APRUEBA_CURSADA) && !desde(v.int1, APRUEBA_CURSADA)
export const debe2 = (c2) => !desde(c2, APRUEBA_CURSADA)

// Nota final calculada (null si le queda algo sin aprobar). «c1» y «c2» son las calificaciones de la cursada.
export function finalCalculada(c1, c2, v = {}) {
  if (debe1(c1, v) && debe2(c2)) {
    const entera = [v.dic, v.feb].find((n) => desde(n, APRUEBA_INTENSIFICACION))
    if (entera != null) return entera
  }
  const n1 = desde(c1, APRUEBA_CURSADA) ? c1 : desde(v.int1, APRUEBA_CURSADA) ? v.int1 : [v.dic1, v.feb1].find((n) => desde(n, APRUEBA_INTENSIFICACION))
  const n2 = desde(c2, APRUEBA_CURSADA) ? c2 : [v.dic2, v.feb2].find((n) => desde(n, APRUEBA_INTENSIFICACION))
  return n1 == null || n2 == null ? null : round2(average([n1, n2]))
}

// Los tres documentos del periodo anual de un alumno. «changed» evita volver a guardar (y quitarle la aprobación del
// preceptor) lo que no cambió.
export function anualDocs({ periodo, cursoId, asignaturaId, uid, c1, c2, values = {}, manual = null, prev, prevFinal }) {
  const extra = Object.fromEntries(CAMPOS_INTENSIFICACION.map((k) => [k, values[k] ?? null]))
  const note = { ...emptyNote({ anio: periodo.anio, cursoId, asignaturaId, periodoId: periodo.id, uid }), g: prev?.g || [], obs: prev?.obs || '', ...extra, manual }
  const nota = manual ?? finalCalculada(c1, c2, extra)
  const final = { anio: periodo.anio, cursoId, asignaturaId, periodoId: periodo.id, uid, nota, valoracion: null, ...extra, estado: 'cargada' }
  const partial = { anio: periodo.anio, cursoId, asignaturaId, periodoId: periodo.id, uid, g: note.g }
  const vacio = nota == null && manual == null && CAMPOS_INTENSIFICACION.every((k) => extra[k] == null)
  const changed = !prev && !prevFinal ? !vacio
    : (prev?.manual ?? null) !== manual || (prevFinal?.nota ?? null) !== nota || CAMPOS_INTENSIFICACION.some((k) => (prevFinal?.[k] ?? null) !== extra[k])
  return { note, final, partial, changed }
}

// Texto de la columna Diciembre o Febrero del boletín: la nota de toda la materia, o la de cada cuatrimestre rendido.
export function textoIntensificacion(doc, mes) {
  const fmt = (n) => String(n).replace('.', ',')
  if (doc?.[mes] != null) return fmt(doc[mes])
  const uno = doc?.[`${mes}1`] ?? (mes === 'dic' && desde(doc?.int1, APRUEBA_CURSADA) ? doc.int1 : null)
  return [[uno, '1.º'], [doc?.[`${mes}2`], '2.º']].filter(([n]) => n != null).map(([n, c]) => `${c}: ${fmt(n)}`).join(' · ')
}
export const tieneIntensificacion = (doc) => CAMPOS_INTENSIFICACION.some((k) => doc?.[k] != null)
