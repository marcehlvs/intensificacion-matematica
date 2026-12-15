// Reloj de la caída: devuelve los ms transcurridos, o null si no hay que animar (no vencido, o «reducir movimiento»).
import { useEffect, useState } from 'react'
import { FIN_CAIDA } from './mapa'

const quieto = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// alMontar: anima aunque ya llegue vencido (el cartel); si no, solo cuando pasa a vencido (el banner).
export default function useCaida(vencido, alMontar = false) {
  const [inicial] = useState(vencido && !alMontar)
  const [ms, setMs] = useState(() => (vencido && alMontar && !quieto() ? 0 : null))
  useEffect(() => {
    if (!vencido || inicial || quieto()) { setMs(null); return }
    let raf, desde
    const paso = (now) => {
      desde ??= now
      const t = now - desde
      setMs(t >= FIN_CAIDA ? null : t)
      if (t < FIN_CAIDA) raf = requestAnimationFrame(paso)
    }
    setMs(0)
    raf = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(raf)
  }, [vencido, inicial])
  return ms
}
