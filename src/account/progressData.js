// Cálculo del rendimiento por tema (sin Firebase, para poder probarlo).
import { applyHidden } from '../intensificacion/data/hidden'

export const MIN_ITEMS = 2 // con menos ítems respondidos sin ayuda no se saca conclusión
export const WEAK_BELOW = 60 // % de aciertos

const cleanTitle = (t) => t.replace(/\s*\(elegí [^)]*\)/i, '')

// Un tema por ejercicio. El nombre es el de la práctica; los exámenes se asocian por número de ejercicio.
export const topicsOf = (term) => applyHidden(term.activities.find((a) => a.slug === 'practica')).exercises.map((e) => ({ n: e.n, title: cleanTitle(e.title) }))

export const summarize = (ok, done) => {
  const pct = done ? Math.round((ok / done) * 100) : null
  return { ok, done, pct, level: done < MIN_ITEMS ? 'pocos' : pct < WEAK_BELOW ? 'reforzar' : 'bien' }
}

// El Examen 2 no viaja con la página: se guarda aparte, con este identificador (el de la práctica con «examen-2»).
export const examen2Id = (term) => term.activities.find((a) => a.slug === 'practica').id.replace(/practica$/, 'examen-2')

// Del listado de material privado, el Examen 2 de este cuatrimestre, solo si el docente lo habilitó. `unpack` arma la actividad.
export const releasedExtras = (docs, term, unpack) => {
  const found = (docs || []).find((d) => d.id === examen2Id(term) && d.released === true)
  return found ? [unpack(found.json)] : []
}

// Qué actividades entran: todas, solo la práctica o solo los exámenes.
export const FILTERS = [
  { id: 'todo', label: 'Todo', test: () => true },
  { id: 'practica', label: 'Práctica', test: (a) => a.slug === 'practica' },
  { id: 'examenes', label: 'Exámenes', test: (a) => a.slug !== 'practica' },
]

// progress: { idDeActividad: { items: { idÍtem: true | false | 'ayuda' | 'blanco' }, pdfs } }
// extras: actividades que no están en el código (el Examen 2 habilitado); cuentan igual que las demás.
export function termReport(term, progress = {}, extras = [], filter = 'todo') {
  const activities = [...term.activities, ...extras].map(applyHidden).filter(FILTERS.find((f) => f.id === filter).test)
  const count = {}
  activities.forEach((a) => {
    const saved = progress[a.id]?.items || {}
    a.exercises.forEach((e) => e.items.forEach((item) => {
      const value = saved[item.id]
      if (typeof value !== 'boolean' && value !== 'ayuda' && value !== 'blanco') return
      const c = (count[e.n] ||= { ok: 0, done: 0, helped: 0, blank: 0 })
      if (value === 'ayuda') c.helped++
      else if (value === 'blanco') c.blank++
      else {
        c.done++
        if (value) c.ok++
      }
    }))
  })
  const topics = topicsOf(term).map((t) => ({
    ...t, ...summarize(count[t.n]?.ok || 0, count[t.n]?.done || 0), helped: count[t.n]?.helped || 0, blank: count[t.n]?.blank || 0,
  }))
  const sum = (key) => topics.reduce((s, t) => s + t[key], 0)
  // Avance: ítems resueltos sobre los que hay para resolver (en los de «elegí», solo los que se piden).
  const available = activities.reduce((total, a) => total + a.exercises.reduce((s, e) => s
    + (e.choose ? e.choose.groups.slice(0, e.choose.k).reduce((n, g) => n + g.length, 0) : e.items.length), 0), 0)
  return {
    topics,
    total: { ...summarize(sum('ok'), sum('done')), helped: sum('helped'), blank: sum('blank') },
    // Los ítems con ayuda se trabajaron; los que quedaron en blanco, no.
    advance: Math.min(100, Math.round(((sum('done') + sum('helped')) / available) * 100)),
    pdfs: activities.map((a) => ({ id: a.id, title: a.slug === 'practica' ? 'Práctica' : a.title, count: progress[a.id]?.pdfs || 0 })),
  }
}

// «2 con ayuda · 1 sin responder», o vacío.
export const extraText = ({ helped = 0, blank = 0 }) => [helped && `${helped} con ayuda`, blank && `${blank} sin responder`].filter(Boolean).join(' · ')

export const hasActivity = (term, progress = {}, extras = []) => [...term.activities, ...extras].some((a) => progress[a.id])

// Padrón pegado como texto: una línea por alumno, con el email en cualquier posición.
export function parseRoster(text, course, section) {
  const found = new Map()
  const skipped = []
  text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).forEach((line) => {
    const email = line.match(/[^\s,;<>"']+@[^\s,;<>"'/]+\.[^\s,;<>"'/]+/)?.[0]?.toLowerCase()
    if (!email) return skipped.push(line)
    const name = line.replace(new RegExp(email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '').replace(/[<>"';,\t]+/g, ' ').replace(/\s+/g, ' ').trim()
    found.set(email, { email, name: name.slice(0, 80), course, section })
  })
  return { entries: [...found.values()], skipped }
}

export const missingFrom = (roster, students) => {
  const registered = new Set(students.map((s) => s.email.toLowerCase()))
  return roster.filter((r) => !registered.has(r.email))
}
