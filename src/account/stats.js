// Medidas del panel docente (sin Firebase ni React, para poder probarlas).
// Trabajan sobre los informes de termReport: uno por alumno.
import { summarize, MIN_ITEMS } from './progressData'

const sum = (list) => list.reduce((a, b) => a + b, 0)

// Medidas de posición y dispersión. El grupo se toma completo (no es una muestra): la varianza se divide por n.
export function describe(values) {
  const n = values.length
  if (!n) return { n: 0, mean: null, median: null, sd: null, cv: null, min: null, max: null }
  const sorted = [...values].sort((a, b) => a - b)
  const mean = sum(sorted) / n
  const mid = Math.floor(n / 2)
  const median = n % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
  // Con un solo dato no hay dispersión que medir.
  const sd = n > 1 ? Math.sqrt(sum(sorted.map((v) => (v - mean) ** 2)) / n) : null
  const cv = sd !== null && mean > 0 ? (sd / mean) * 100 : null
  return { n, mean, median, sd, cv, min: sorted[0], max: sorted[n - 1] }
}

// Porcentaje de cada alumno, solo si resolvió lo suficiente para sacar una conclusión.
const percentages = (results) => results.filter((r) => r.done >= MIN_ITEMS).map((r) => (r.ok / r.done) * 100)

// Un renglón por tema. «pct» es el total del grupo (aciertos sobre ítems resueltos);
// mediana y desvío se calculan sobre el porcentaje de cada alumno.
export function topicStats(topics, reports) {
  return topics.map((t, i) => {
    const results = reports.map((r) => r.topics[i])
    const total = summarize(sum(results.map((r) => r.ok)), sum(results.map((r) => r.done)))
    const per = percentages(results)
    return {
      n: t.n, title: t.title, ...total, errors: total.done - total.ok,
      students: results.filter((r) => r.done > 0).length,
      helped: sum(results.map((r) => r.helped || 0)),
      blank: sum(results.map((r) => r.blank || 0)),
      toReinforce: results.filter((r) => r.level === 'reforzar').length,
      measures: describe(per),
    }
  })
}

// De mayor a menor dificultad; los temas sin datos suficientes quedan al final.
export const byDifficulty = (stats) => [...stats].sort((a, b) => (a.level === 'pocos') - (b.level === 'pocos') || (a.pct ?? 101) - (b.pct ?? 101) || a.n - b.n)

export const groupMeasures = (reports) => describe(percentages(reports.map((r) => r.total)))

// Cuántos alumnos hay en cada situación.
export function studentLevels(reports) {
  const count = (test) => reports.filter((r) => test(r.total)).length
  const nothing = (t) => !t.done && !t.helped && !t.blank
  return [
    { id: 'bien', label: 'Bien', value: count((t) => t.level === 'bien') },
    { id: 'reforzar', label: 'Reforzar', value: count((t) => t.level === 'reforzar') },
    { id: 'pocos', label: 'Pocos datos', value: count((t) => t.level === 'pocos' && !nothing(t)) },
    { id: 'nada', label: 'Sin registros', value: count(nothing) },
  ]
}

// Distribución de los porcentajes de los alumnos en intervalos [a, b); el último incluye el 100.
export function histogram(reports) {
  const values = percentages(reports.map((r) => r.total))
  return [0, 20, 40, 60, 80].map((from) => ({
    from, to: from + 20, label: `[${from} ; ${from + 20}${from === 80 ? ']' : ')'}`,
    value: values.filter((v) => v >= from && (from === 80 || v < from + 20)).length,
  }))
}

// Reparto de los errores entre temas: los que más tienen y el resto junto en «Otros».
export function errorShares(stats, top = 5) {
  const withErrors = stats.filter((t) => t.errors > 0).sort((a, b) => b.errors - a.errors || a.n - b.n)
  const cut = withErrors.length > top + 1 ? top : withErrors.length
  const shown = withErrors.slice(0, cut).map((t, i) => ({ id: `s${i + 1}`, label: t.title, value: t.errors }))
  const rest = sum(withErrors.slice(cut).map((t) => t.errors))
  // Con seis temas justos, el sexto va con su nombre en el color neutro.
  if (shown.length === top + 1) shown[top].id = 'otros'
  return rest ? [...shown, { id: 'otros', label: `Otros (${withErrors.length - cut} temas)`, value: rest }] : shown
}
