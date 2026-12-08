// Estado de las notas finales que carga el docente y aprueba el preceptor para el boletín:
//   cargada  → la cargó el docente (o la cambió: vuelve a este estado);
//   revisar  → el preceptor pidió que la revise (con un aviso);
//   aprobada → el preceptor la aprobó. El preceptor nunca cambia la nota ni la valoración: solo aprueba o avisa.
export const ESTADOS_NOTA = { cargada: 'Cargada', revisar: 'A revisar', aprobada: 'Aprobada' }
export const estadoNota = (f) => (f ? f.estado || 'cargada' : 'sin')
export const estadoLabel = (e) => ESTADOS_NOTA[e] || 'Sin cargar'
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
