// Instalación de la app: guarda el aviso del navegador (Chrome/Edge/Android lo emiten una sola vez, a veces antes de que
// la pantalla exista) y detecta si ya está instalada o si es iPhone/iPad (sin botón: se instala desde Compartir).
let evento = null
const oyentes = new Set()
const avisar = () => oyentes.forEach((f) => f())

export function escucharInstalacion() {
  if (typeof window === 'undefined') return
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); evento = e; avisar() })
  window.addEventListener('appinstalled', () => { evento = null; avisar() })
}

export const puedeInstalar = () => evento !== null
export const suscribirInstalacion = (f) => { oyentes.add(f); return () => oyentes.delete(f) }

export const yaInstalada = () => {
  try { return !!window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true } catch { return false }
}

export const esIOS = (ua = typeof navigator !== 'undefined' ? navigator.userAgent : '', touch = typeof navigator !== 'undefined' ? navigator.maxTouchPoints : 0) =>
  /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch > 1)

export async function instalar() {
  if (!evento) return 'no-disponible'
  const e = evento
  evento = null
  avisar()
  await e.prompt()
  const r = await e.userChoice
  return r?.outcome === 'accepted' ? 'aceptada' : 'rechazada'
}
