// «Tu año en nuestra escuela»: arma las historias del resumen anual del alumno.
// Solo usa datos que el propio alumno ya puede leer (intensificación, mini boletín autorizado por el docente, avatar y
// videos vistos). Lógica sin Firebase ni pantalla: la prueban los tests.

import { TITULO_ANIO } from './nombre'
// «3¼» → 3.25, «½» → 0.5, «2,5» → 2.5 (las faltas del mini boletín vienen escritas con fracciones).
const GLIFOS = { '¼': 0.25, '½': 0.5, '¾': 0.75 }
export function faltaNumero(texto) {
  const s = String(texto ?? '').trim()
  if (!s) return null
  const glifo = Object.keys(GLIFOS).find((g) => s.endsWith(g))
  if (glifo) { const base = s.slice(0, -1); return (base ? Number(base) : 0) + GLIFOS[glifo] }
  const n = Number(s.replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

const notaNumero = (t) => { const n = Number(String(t ?? '').replace(',', '.')); return String(t ?? '').trim() && Number.isFinite(n) ? n : null }

// Mejor nota final de las materias que el docente autorizó (cuatrimestres y año). Desempata por la más reciente.
export function mejorNota(rows = []) {
  let best = null
  for (const r of rows) {
    const candidatas = [...r.cuatrimestres.map((t) => ({ n: notaNumero(t.nota), cuando: t.nombre })), { n: notaNumero(r.anual), cuando: 'Año' }]
    for (const c of candidatas) if (c.n != null && (!best || c.n >= best.nota)) best = { materia: r.nombre, nota: c.n, cuando: c.cuando }
  }
  return best
}

// Materia con menos faltas en el año, entre las que muestran asistencia (con registro).
export function mejorAsistencia(rows = []) {
  let best = null
  for (const r of rows) {
    const total = r.faltas ? faltaNumero(r.faltas.total) : null
    if (total != null && (!best || total < best.faltas)) best = { materia: r.nombre, faltas: total, texto: r.faltas.total }
  }
  return best
}

// Resumen de la intensificación a partir de los informes por cuatrimestre (termReport de progressData).
export function resumenIntensificacion(reportes = []) {
  const activos = reportes.filter((r) => r && (r.total.done || r.total.helped))
  if (!activos.length) return null
  const ok = activos.reduce((s, r) => s + r.total.ok, 0)
  const done = activos.reduce((s, r) => s + r.total.done, 0)
  const avance = Math.round(activos.reduce((s, r) => s + r.advance, 0) / activos.length)
  const temas = activos.flatMap((r) => r.topics).filter((t) => t.level === 'bien')
  const mejorTema = temas.sort((a, b) => b.pct - a.pct)[0] || null
  return { avance, aciertos: done ? Math.round((ok / done) * 100) : null, ok, done, mejorTema: mejorTema ? { titulo: mejorTema.title, pct: mejorTema.pct } : null }
}

// Cada historia: { id, kind, titulo, grande, detalle, compartir } (compartir: texto corto para la imagen, o null).
// Una historia sin dato no se arma: nunca se muestra un cero ni un «sin datos» como si fuera un logro.
export function construirHistorias({ nombre = '', anio, intensificacion = null, notas = [], avatar = null, videos = 0 } = {}) {
  const out = [{ id: 'inicio', kind: 'inicio', titulo: `Tu ${anio}`, grande: TITULO_ANIO, detalle: nombre ? `${nombre}, mirá todo lo que hiciste.` : 'Mirá todo lo que hiciste.', compartir: null }]
  if (intensificacion) {
    out.push({ id: 'intensificacion', kind: 'intensificacion', titulo: 'Intensificación', grande: `${intensificacion.avance}%`, detalle: 'de avance en tus prácticas y exámenes de Matemática.', compartir: `${intensificacion.avance}% de avance en Matemática` })
    if (intensificacion.aciertos != null) out.push({ id: 'aciertos', kind: 'aciertos', titulo: 'Tus aciertos', grande: `${intensificacion.aciertos}%`, detalle: `${intensificacion.ok} de ${intensificacion.done} ítems bien, sin ayuda.`, compartir: `${intensificacion.aciertos}% de aciertos` })
    if (intensificacion.mejorTema) out.push({ id: 'tema', kind: 'tema', titulo: 'Tu tema fuerte', grande: intensificacion.mejorTema.titulo, detalle: `${intensificacion.mejorTema.pct}% de aciertos.`, compartir: `Tema fuerte: ${intensificacion.mejorTema.titulo}` })
  }
  if (avatar && avatar.etapa > 0) out.push({ id: 'avatar', kind: 'avatar', titulo: 'Tu avatar', grande: `${avatar.nombre} · etapa ${avatar.etapa} de ${avatar.etapas}`, detalle: avatar.etapa >= avatar.etapas ? '¡Recuperó todo el color!' : 'Fue ganando color con tus aciertos.', compartir: avatar.etapa >= avatar.etapas ? 'Mi avatar recuperó todo el color' : `Mi avatar: etapa ${avatar.etapa} de ${avatar.etapas}` })
  const nota = mejorNota(notas)
  if (nota) out.push({ id: 'nota', kind: 'nota', titulo: 'Tu mejor nota', grande: String(nota.nota).replace('.', ','), detalle: `${nota.materia} · ${nota.cuando}.`, compartir: `Mejor nota: ${String(nota.nota).replace('.', ',')} en ${nota.materia}` })
  const asistencia = mejorAsistencia(notas)
  if (asistencia) out.push({ id: 'asistencia', kind: 'asistencia', titulo: 'Tu mejor asistencia', grande: asistencia.faltas === 0 ? 'Sin faltas' : `${asistencia.texto} ${asistencia.faltas === 1 ? 'falta' : 'faltas'}`, detalle: `${asistencia.materia}.`, compartir: asistencia.faltas === 0 ? `Sin faltas en ${asistencia.materia}` : `Solo ${asistencia.texto} ${asistencia.faltas === 1 ? 'falta' : 'faltas'} en ${asistencia.materia}` })
  if (videos > 0) out.push({ id: 'videos', kind: 'videos', titulo: 'Videos de síntesis', grande: String(videos), detalle: videos === 1 ? 'video de síntesis visto.' : 'videos de síntesis vistos.', compartir: `${videos} ${videos === 1 ? 'video de síntesis visto' : 'videos de síntesis vistos'}` })
  out.push({ id: 'cierre', kind: 'cierre', titulo: 'Gracias por este año', grande: `¡Buen ${Number(anio) + 1}!`, detalle: out.length > 1 ? 'Elegí qué querés mostrar y compartilo.' : 'Cuando haya más datos, vas a ver acá tu resumen completo.', compartir: null })
  return out
}

// ¿Lo ve este usuario? Cerrado por defecto: el alumno lo ve solo si el administrador lo activó (config/tuAnio).
// El docente y la cuenta de prueba lo ven siempre, para probarlo.
export const tuAnioVisible = ({ teacher = false, tester = false, tuAnio = false, cuentas = true } = {}) => !cuentas || teacher || tester || tuAnio === true
