// Registra un cambio en el historial sin frenar la pantalla: si falla (sin conexión o reglas sin publicar), el cambio
// ya está hecho y solo se pierde la línea del historial. Ver historialLogic.js.
import { backend } from './store'
import { entrada } from './historialLogic'

export function registrar(accion, objeto, detalle = '') {
  const e = entrada(accion, objeto, detalle)
  if (!e) return Promise.resolve()
  return backend().then((b) => b.registrarCambio(e)).catch(() => { /* el historial es un extra: no bloquea */ })
}
