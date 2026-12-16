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
  puertaJefe: [[0, 0.55, 80, 'sawtooth', 0.2, 42], [0, 0.3, 0, 'ruido', 0.3], [0.22, 0.2, 392, 'triangle', 0.24], [0.4, 0.2, 523, 'triangle', 0.24], [0.58, 0.2, 659, 'triangle', 0.24], [0.76, 0.8, 1047, 'triangle', 0.27], [0.76, 0.8, 784, 'triangle', 0.18]],
  // Modo lateral (6.º): pasos que crujen en la nieve, salto, aterrizaje y el crepitar de la espada de fuego.
  paso: [[0, 0.05, 0, 'ruido', 0.14], [0.045, 0.045, 0, 'ruido', 0.1], [0.085, 0.04, 0, 'ruido', 0.06]],
  paso2: [[0, 0.04, 0, 'ruido', 0.12], [0.035, 0.055, 0, 'ruido', 0.13], [0.09, 0.035, 0, 'ruido', 0.05]],
  salto: [[0, 0.04, 0, 'ruido', 0.07], [0, 0.17, 300, 'triangle', 0.13, 640]],
  aterriza: [[0, 0.09, 0, 'ruido', 0.2], [0, 0.13, 150, 'sine', 0.2, 70]],
  chasquido: [[0, 0.025, 0, 'ruido', 0.09], [0.045, 0.02, 0, 'ruido', 0.06]],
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
  sincronizarViento()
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

// Viento suave de fondo (solo en el modo lateral). Es ruido filtrado con un vaivén lento de volumen. Se enciende con `viento(true)`,
// pero suena recién cuando el audio está habilitado y el sonido no está silenciado: `sincronizarViento` revisa eso
// (se llama al activar o silenciar y de vez en cuando desde el ciclo del mapa).
const VOL_VIENTO = 0.03
let vientoQuiere = false, vientoModo = 'nieve', vientoNodo = null

export function sincronizarViento() {
  const debe = vientoQuiere && activo && !!ctx && ctx.state === 'running'
  if (debe && !vientoNodo) {
    try {
      const esBosque = vientoModo === 'bosque', esCueva = vientoModo === 'cueva', esPantano = vientoModo === 'pantano', esVolcan = vientoModo === 'volcan'
      const vol = esBosque ? 0.022 : esCueva ? 0.024 : esPantano ? 0.023 : esVolcan ? 0.026 : VOL_VIENTO
      const n = ctx.sampleRate * 3, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0)
      let ult = 0
      for (let i = 0; i < n; i++) { ult = ult * 0.96 + (Math.random() * 2 - 1) * 0.04; d[i] = ult * 8 } // ruido grave (rosado)
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true
      const filtro = ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = esBosque ? 740 : esCueva ? 280 : esPantano ? 410 : esVolcan ? 210 : 520
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, ctx.currentTime); g.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + 1.5)
      const lfo = ctx.createOscillator(); lfo.frequency.value = esBosque ? 0.09 : esCueva ? 0.07 : esPantano ? 0.11 : esVolcan ? 0.08 : 0.13
      const prof = ctx.createGain(); prof.gain.value = vol * 0.55
      lfo.connect(prof); prof.connect(g.gain)
      src.connect(filtro); filtro.connect(g); g.connect(ctx.destination)
      src.start(); lfo.start()
      vientoNodo = { src, lfo, g }
    } catch { vientoNodo = null }
  } else if (!debe && vientoNodo) {
    const { src, lfo, g } = vientoNodo
    vientoNodo = null
    try {
      const t = ctx.currentTime
      g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4)
      src.stop(t + 0.45); lfo.stop(t + 0.45)
    } catch { /* ya estaba detenido */ }
  }
}

export function viento(si, modo = 'nieve') {
  if (si && vientoModo !== modo && vientoNodo) { vientoQuiere = false; sincronizarViento() }
  vientoModo = modo; vientoQuiere = si; sincronizarViento()
}
