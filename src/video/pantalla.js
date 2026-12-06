// Pantalla completa y giro del celular para los videos (que son horizontales, 16:9). En un celular parado un video
// horizontal ocupa solo el ancho de la pantalla y se ve chico; de costado o en pantalla completa se ve grande.
import { useEffect, useState } from 'react'

const CELULAR_PARADO = '(orientation: portrait) and (max-width: 700px)'

// true mientras el celular esté parado (en una compu o de costado, false).
export function useCelularParado() {
  const [parado, setParado] = useState(() => globalThis.matchMedia?.(CELULAR_PARADO).matches ?? false)
  useEffect(() => {
    const mq = globalThis.matchMedia?.(CELULAR_PARADO)
    if (!mq) return undefined
    const sync = () => setParado(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])
  return parado
}

// ¿Este navegador puede abrir un video en pantalla completa?
export const puedePantallaCompleta = () =>
  !!(globalThis.document?.fullscreenEnabled || (typeof HTMLVideoElement !== 'undefined' && 'webkitEnterFullscreen' in HTMLVideoElement.prototype))

// Abre «box» en pantalla completa y, donde se puede (Android), pone el celular de costado. En iPhone no se puede
// forzar el giro, pero el video se abre en su reproductor grande. Devuelve true si se abrió, false si no se pudo.
export async function enterFullscreen(box, video) {
  try {
    if (box?.requestFullscreen) {
      await box.requestFullscreen()
      try { await globalThis.screen?.orientation?.lock?.('landscape') } catch { /* no se puede forzar el giro: ya se ve grande */ }
      const soltar = () => {
        if (globalThis.document?.fullscreenElement) return
        try { globalThis.screen?.orientation?.unlock?.() } catch { /* nada que soltar */ }
        globalThis.document?.removeEventListener('fullscreenchange', soltar)
      }
      globalThis.document?.addEventListener('fullscreenchange', soltar)
      return true
    }
    if (video?.webkitEnterFullscreen) { video.webkitEnterFullscreen(); return true }
  } catch { /* el navegador no lo permitió */ }
  return false
}

// Sale de la pantalla completa (por ejemplo, cuando termina el video del inicio).
export function exitFullscreen() {
  if (globalThis.document?.fullscreenElement) globalThis.document.exitFullscreen?.().catch(() => {})
}
