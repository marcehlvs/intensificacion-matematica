// Notas del curso (lógica sin Firebase). Los límites coinciden con firestore.rules.
// El modelo sale del proyecto de pagos y boletines: notas sueltas por cuatrimestre (sin un número fijo de parciales),
// una calificación del cuatrimestre que es el promedio salvo que el docente la cargue a mano, la valoración
// preliminar (TEA/TEP/TED), la intensificación de diciembre y febrero y una calificación final que solo se promedia
// sola si los dos cuatrimestres están entre 7 y 10.
import { clean } from './consultasLogic'

export const SUBJECT = 'matematica'
export const MAX_GRADES = 20
export const MAX_OBS = 150
export const PASS = 7
export const VALORACIONES = ['TEA', 'TEP', 'TED']
export const TIPOS = ['C', 'R'] // C: cursa por primera vez. R: recursa.
export const VALORACION_NAMES = { TEA: 'Trayectoria avanzada', TEP: 'En proceso', TED: 'Discontinua' }
export const STATUS_LABEL = { aprobada: 'Aprobada', intensifica: 'A intensificar', curso: 'En curso' }

export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100
export const isYear = (s) => /^20\d{2}$/.test(s || '')
export const docId = ({ year, group, uid }) => `${year}_${group}_${SUBJECT}_${uid}`

// «8,5» o «8.5» → 8.5. Vacío → null. Si no es un número de 0 a 10 → NaN.
export function parseGrade(text) {
  const s = clean(text).replace(',', '.')
  if (!s) return null
  if (!/^\d{1,2}(\.\d{1,2})?$/.test(s)) return NaN
  const n = Number(s)
  return n >= 0 && n <= 10 ? n : NaN
}
// «7 8,5 6» → { values: [7, 8.5, 6], bad: [] }. Separan los espacios y el punto y coma.
export function parseGrades(text) {
  const values = []
  const bad = []
  clean(text).split(/[\s;]+/).filter(Boolean).forEach((t) => {
    const n = parseGrade(t)
    if (Number.isNaN(n)) bad.push(t)
    else values.push(n)
  })
  return { values, bad, tooMany: values.length > MAX_GRADES }
}

export const average = (list) => (list.length ? round2(list.reduce((a, b) => a + b, 0) / list.length) : null)
// Calificación del cuatrimestre: la que cargó el docente a mano gana; si no, el promedio de las notas sueltas.
export const termGrade = (t) => t.manual ?? average(t.g)
// Calificación final: la forzada a mano gana. Si no, promedia los dos cuatrimestres solo si ambos están entre 7 y 10.
export function finalGrade({ t1, t2, finalManual }) {
  if (finalManual != null) return finalManual
  const a = termGrade(t1)
  const b = termGrade(t2)
  return a != null && b != null && a >= PASS && b >= PASS ? round2((a + b) / 2) : null
}
// aprobada: final de 7 o más. intensifica: los dos cuatrimestres cargados y sin final que alcance. curso: falta cargar.
export function status(doc) {
  const f = finalGrade(doc)
  if (f != null) return f >= PASS ? 'aprobada' : 'intensifica'
  return termGrade(doc.t1) != null && termGrade(doc.t2) != null ? 'intensifica' : 'curso'
}
// 7,33 (como se escribe en Argentina).
export const fmtGrade = (n) => (n == null ? '—' : n.toLocaleString('es-AR', { maximumFractionDigits: 2 }))

export const emptyTerm = () => ({ g: [], manual: null, prelim: null, inten: null })
export const emptyDoc = () => ({ tipo: null, t1: emptyTerm(), t2: emptyTerm(), dic: null, feb: null, finalManual: null, obs1: '', obs2: '' })

// Formulario (todo texto) ↔ documento.
const txt = (n) => (n == null ? '' : String(n).replace('.', ','))
const termForm = (t) => ({ g: t.g.map(txt).join(' '), manual: txt(t.manual), prelim: t.prelim || '', inten: t.inten || '' })
export const toForm = (d = emptyDoc()) => ({ tipo: d.tipo || '', t1: termForm(d.t1), t2: termForm(d.t2), dic: txt(d.dic), feb: txt(d.feb), fm: txt(d.finalManual), obs1: d.obs1 || '', obs2: d.obs2 || '' })

export function fromForm(f) {
  const term = (t, label) => {
    const { values, bad, tooMany } = parseGrades(t.g)
    if (bad.length) return { error: `${label}: «${bad[0]}» no es una nota de 0 a 10.` }
    if (tooMany) return { error: `${label}: hasta ${MAX_GRADES} notas.` }
    const manual = parseGrade(t.manual)
    if (Number.isNaN(manual)) return { error: `${label}: la calificación tiene que ser de 0 a 10.` }
    return { term: { g: values, manual, prelim: VALORACIONES.includes(t.prelim) ? t.prelim : null, inten: VALORACIONES.includes(t.inten) ? t.inten : null } }
  }
  const t1 = term(f.t1, '1.º cuatrimestre')
  if (t1.error) return t1
  const t2 = term(f.t2, '2.º cuatrimestre')
  if (t2.error) return t2
  const marks = {}
  for (const [key, label] of [['dic', 'Diciembre'], ['feb', 'Febrero'], ['fm', 'Calificación final']]) {
    const n = parseGrade(f[key])
    if (Number.isNaN(n)) return { error: `${label}: tiene que ser una nota de 0 a 10.` }
    marks[key] = n
  }
  const obs1 = clean(f.obs1)
  const obs2 = clean(f.obs2)
  if (obs1.length > MAX_OBS || obs2.length > MAX_OBS) return { error: `Observaciones: hasta ${MAX_OBS} letras.` }
  return { doc: { obs1, obs2, tipo: TIPOS.includes(f.tipo) ? f.tipo : null, t1: t1.term, t2: t2.term, dic: marks.dic, feb: marks.feb, finalManual: marks.fm } }
}

// Planilla CSV con la forma de la hoja de calificaciones.
export const CSV_HEADER = ['Alumno', 'Tipo (C/R)', 'Notas 1° cuatrimestre', 'Calificación 1° cuatrimestre', 'Valoración preliminar 1°', 'Intensificación 1° cuatrimestre',
  'Notas 2° cuatrimestre', 'Calificación 2° cuatrimestre', 'Valoración preliminar 2°', 'Intensificación 2° cuatrimestre',
  'Diciembre', 'Febrero', 'Calificación final', 'Observaciones 1° cuatrimestre', 'Observaciones 2° cuatrimestre', 'Situación']
export function csvRow(name, doc) {
  if (!doc) return [name, ...Array(CSV_HEADER.length - 1).fill('')]
  const blank = (n) => (n == null ? '' : fmtGrade(n))
  const t = (x) => [x.g.map(fmtGrade).join(' '), blank(termGrade(x)), x.prelim || '', x.inten || '']
  return [name, doc.tipo || '', ...t(doc.t1), ...t(doc.t2), blank(doc.dic), blank(doc.feb), blank(finalGrade(doc)), doc.obs1 || '', doc.obs2 || '', STATUS_LABEL[status(doc)]]
}
