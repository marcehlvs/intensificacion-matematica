// Avance guardado de cada actividad de Intensificación (lo escribe Activity.jsx en localStorage).
import { userKey, clearUserKeys } from './storage'
import { applyHidden } from '../intensificacion/data/hidden'
import { countedItems, fieldsOf, isFilled, isItemOk, itemResult, scoreOf } from '../intensificacion/engine/check'

// Botón de prueba del docente: borra de este navegador el avance de todas las actividades de
// Intensificación y también el avatar de prueba (no su lugar en la pantalla).
// Devuelve cuántas claves borró.
export const resetAllProgress = () => clearUserKeys('intensificacion:') + clearUserKeys('avatar:')

export const activityKey = (a) => userKey(`intensificacion:${a.mode === 'examen' ? 'v2' : 'v1'}:${a.id}`)

// status: 'none' | 'progress' | 'done'
// done: ítems completados (en práctica, los comprobados bien; en examen, los completos o, ya corregido, todos)
// score: solo exámenes corregidos, ítems bien. pct: en esos, el puntaje sobre 100.
// hidden: examen corregido cuyo puntaje todavía no se pidió ver.
export function activityProgress(given) {
  const activity = applyHidden(given)
  let state = null
  try { state = JSON.parse(localStorage.getItem(activityKey(activity))) } catch { /* sin almacenamiento */ }
  const values = state?.values || {}, checked = state?.checked || {}, submitted = !!state?.submitted
  const exam = activity.mode === 'examen'
  const items = activity.exercises.flatMap((e) => countedItems(e, values))
  const total = items.length
  if (!total) return { status: 'none', done: 0, total: 0, pct: 0, exam }

  if (exam && submitted) {
    const score = items.filter((i) => isItemOk(i, values)).length
    const pct = scoreOf(activity.exercises, Object.fromEntries(items.map((i) => [i.id, itemResult(i, values)]))).score
    return { status: 'done', done: total, total, score, pct, hidden: !state.scoreSeen, exam }
  }
  const touched = Object.values(values).some(isFilled) || Object.values(checked).some(Boolean)
  if (!touched) return { status: 'none', done: 0, total, pct: 0, exam }

  const done = exam
    ? activity.exercises.flatMap((e) => countedItems(e, values, 'filled')).filter((i) => fieldsOf(i).every((f) => isFilled(values[f.key]))).length
    : items.filter((i) => checked[i.id] && isItemOk(i, values)).length
  return { status: !exam && done === total ? 'done' : 'progress', done, total, pct: Math.round((done / total) * 100), exam }
}

// Suma de todas las actividades de un curso (todas sus secciones y cuatrimestres).
export function courseProgress(course) {
  let done = 0, total = 0, started = 0
  new Set(Object.values(course.sections)).forEach((sec) => sec.terms.forEach((t) => t.activities.forEach((a) => {
    const p = activityProgress(a)
    done += p.done; total += p.total
    if (p.status !== 'none') started++
  })))
  return { done, total, started, pct: total ? Math.round((done / total) * 100) : 0 }
}
