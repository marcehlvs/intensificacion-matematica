// Estado de las notas finales que carga el docente y aprueba el preceptor para el boletín:
//   cargada  → la cargó el docente (o la cambió: vuelve a este estado);
//   revisar  → el preceptor pidió que la revise (con un aviso);
//   aprobada → el preceptor la aprobó. El preceptor nunca cambia la nota ni la valoración: solo aprueba o avisa.
export const ESTADOS_NOTA = { cargada: 'Cargada', revisar: 'A revisar', aprobada: 'Aprobada' }
export const estadoNota = (f) => (f ? f.estado || 'cargada' : 'sin')
export const estadoLabel = (e) => ESTADOS_NOTA[e] || 'Sin cargar'
export const chipTone = (e) => (e === 'aprobada' ? 'ok' : e === 'revisar' ? 'warn' : e === 'cargada' ? 'info' : '')
// ¿Hay algo para aprobar? Solo una nota final cargada con nota o valoración.
export const aprobable = (f) => !!f && estadoNota(f) !== 'aprobada' && (f.nota != null || !!f.valoracion || ['int1', 'dic', 'dic1', 'dic2', 'feb', 'feb1', 'feb2'].some((k) => f[k] != null))
export const pendientesDeAprobar = (finals) => finals.filter(aprobable)
export const MAX_AVISO = 200
export function checkAviso(text) {
  const t = String(text || '').trim()
  if (!t) return 'Escribí qué tiene que revisar el docente.'
  if (t.length > MAX_AVISO) return `El aviso admite hasta ${MAX_AVISO} caracteres.`
  return ''
}

// Indica quién aprobó o pidió revisar una nota final (útil cuando dos preceptores comparten un alumno recursante).
export function revisadoPorLabel(f, myUid = '') {
  const e = estadoNota(f)
  if (!f?.revisadoPor || (e !== 'aprobada' && e !== 'revisar')) return ''
  const propio = !!myUid && f.revisadoPor === myUid
  if (e === 'aprobada') return propio ? 'Aprobada por vos' : 'Aprobada por otro preceptor'
  return propio ? 'Revisión pedida por vos' : 'Revisión pedida por otro preceptor'
}

// Aplana las materias recursadas que figuran en el plantel del curso principal para que su preceptor también pueda aprobarlas.
export function recursadasParaAprobar(alumnos = []) {
  return alumnos.flatMap((a) => (a.recursadas || []).flatMap((rec) => (rec.materias || []).map((m) => ({
    uid: a.uid,
    nombre: a.nombre,
    cursoId: rec.cursoId,
    cursoNombre: rec.cursoNombre || rec.cursoId,
    anioCurso: rec.anioCurso || null,
    asignaturaId: m.id,
    asignatura: m.nombre,
  }))))
}
