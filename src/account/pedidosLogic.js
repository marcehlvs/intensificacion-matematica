// Pedido de calificaciones del preceptor a los docentes y fecha límite de carga que pone el directivo. Lógica sin
// Firebase: los documentos coinciden con lo que exigen las reglas (pedidosCarga y fechasCarga).
export const MAX_MENSAJE = 200
export const pedidoId = (periodoId, cursoId, asignaturaId) => `${periodoId}_${cursoId}_${asignaturaId}`

export const checkMensaje = (texto) => (String(texto || '').trim().length > MAX_MENSAJE ? `El mensaje admite hasta ${MAX_MENSAJE} caracteres.` : '')

export const pedidoDoc = ({ periodo, cursoId, asignaturaId, mensaje }) =>
  ({ anio: periodo.anio, cursoId, asignaturaId, periodoId: periodo.id, mensaje: String(mensaje || '').trim() })

// «2026-12-15» → «15/12/2026». Es informativa: no bloquea la carga.
export const fechaCorta = (f) => (/^\d{4}-\d{2}-\d{2}$/.test(f || '') ? f.split('-').reverse().join('/') : '')

// Cuántos alumnos del curso tienen la calificación del cuatrimestre. `ids` son los de sus notas finales.
export const cargadas = (finals, ids) => ids.filter((id) => finals[id]?.nota != null).length

export const estadoPedido = (pedido) => (!pedido ? 'Sin pedir' : pedido.leidoPor ? 'Leído' : 'Sin leer')
export const pedidoTone = (pedido) => (!pedido ? '' : pedido.leidoPor ? 'ok' : 'warn')
