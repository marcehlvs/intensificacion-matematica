// Efectos de sonido del modo aventura, generados por código (Web Audio): no hay archivos que descargar.
// No hay sonido de error: equivocarse no resta nada.
const KEY = 'juego-sonido' // preferencia del aparato: 'no' = silenciado

// Cada nota: [inicio (s), duración (s), frecuencia inicial (Hz), onda, volumen, frecuencia final]. Onda 'ruido': sin tono.
export const EFECTOS = {
  golpe: [[0, 0.09, 0, 'ruido', 0.5], [0, 0.14, 220, 'square', 0.25, 70]],
  puerta: [[0, 0.35, 90, 'sawtooth', 0.12, 140], [0.22, 0.16, 784, 'triangle', 0.28], [0.34, 0.4, 1175, 'triangle', 0.24]],
  victoria: [[0, 0.12, 523, 'square', 0.18], [0.12, 0.12, 659, 'square', 0.18], [0.24, 0.12, 784, 'square', 0.18], [0.36, 0.5, 1047, 'square', 0.2], [0.36, 0.5, 659, 'triangle', 0.18]],
  cofre: [[0, 0.1, 988, 'triangle', 0.2], [0.09, 0.1, 1319, 'triangle', 0.2], [0.18, 0.3, 1760, 'triangle', 0.22]],
  jefe: [[0, 0.3, 110, 'sawtooth', 0.22], [0.34, 0.3, 104, 'sawtooth', 0.22], [0.68, 0.75, 73, 'sawtooth', 0.28, 55], [0.68, 0.18, 0, 'ruido', 0.25]],
}

let ctx = null
let activo = (() => { try { return localStorage.getItem(KEY) !== 'no' } catch { return true } })()
const oyentes = new Set()

export const sonidoActivo = () => activo
export const suscribirSonido = (f) => { oyentes.add(f); return () => oyentes.delete(f) }

// El navegador solo deja sonar después de un toque o una tecla: hay que llamar a esto desde ese gesto.
export function desbloquear() {
  if (!activo) return null
  try {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx ||= new AC()
    if (ctx.state !== 'running') ctx.resume()?.catch(() => {})
  } catch { return null }
  return ctx
}

export function cambiarSonido(si) {
  activo = si
  try { localStorage.setItem(KEY, si ? 'si' : 'no') } catch { /* sin almacenamiento: vale hasta recargar */ }
  if (si) desbloquear(); else ctx?.suspend?.()?.catch(() => {})
  oyentes.forEach((f) => f())
}

// Programa las notas de un efecto en un contexto de audio (también sirve con OfflineAudioContext).
export function programar(ac, nombre, t0 = ac.currentTime) {
  for (const [ini, dur, hz, onda, vol, fin] of EFECTOS[nombre] || []) {
    const t = t0 + ini, g = ac.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    g.connect(ac.destination)
    let src
    if (onda === 'ruido') {
      const n = Math.ceil(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0)
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n)
      src = ac.createBufferSource(); src.buffer = buf
    } else {
      src = ac.createOscillator(); src.type = onda
      src.frequency.setValueAtTime(hz, t)
      if (fin) src.frequency.exponentialRampToValueAtTime(fin, t + dur)
    }
    src.connect(g); src.start(t); src.stop(t + dur)
  }
}

export function sonar(nombre) {
  const ac = desbloquear()
  if (!ac) return
  if (ac.state === 'running') return programar(ac, nombre)
  // Recién se está activando: suena solo si arranca enseguida (que no salga todo junto más tarde).
  const pedido = Date.now()
  ac.resume()?.then(() => { if (activo && Date.now() - pedido < 500) programar(ac, nombre) }).catch(() => {})
}
