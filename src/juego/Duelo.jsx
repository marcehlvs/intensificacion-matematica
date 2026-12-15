// Banner del duelo: se ve mientras el alumno resuelve el desafío y muestra cómo le va al guardián.
import { useCallback, useEffect, useRef, useState } from 'react'
import { vidaGuardian, poseGuardian, sonidoDuelo, mostrarEntradaJefe, mostrarCartelJefe, MIN_APROBADO, poseCaida, sacudidaCaida } from './mapa'
import { VIL_W, VIL_H, drawGuardian } from './sprites'
import { sonar } from './sonido'
import BotonSonido from './BotonSonido'
import EntradaJefe from './EntradaJefe'
import ResultadoJefe from './ResultadoJefe'
import { genero } from './cursos'
import useCaida from './useCaida'

const quieto = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function Duelo({ stop, guardian, art, onVolver, onReintentar }) {
  const [m, setM] = useState(() => stop.medir())
  const [golpe, setGolpe] = useState(0) // cuánto daño recibió en el último golpe (0: ninguno)
  const [tick, setTick] = useState(0)
  const [cartel, setCartel] = useState(false) // resultado del jefe, justo después de ver el puntaje
  const prev = useRef(m.ok)
  const canvas = useRef(null)
  const antes = useRef(m) // última medición que ya sonó

  // La actividad guarda su avance en el navegador cada vez que cambia: se mira cada medio segundo.
  useEffect(() => {
    const id = setInterval(() => {
      const next = stop.medir()
      setM((cur) => (cur.ok === next.ok && cur.total === next.total && cur.vence === next.vence && cur.esperando === next.esperando && cur.retirado === next.retirado ? cur : next))
    }, 500)
    return () => clearInterval(id)
  }, [stop])

  // Entrada del jefe al abrir su desafío: una vez por sesión y por actividad (suena su efecto al aparecer).
  const claveVisto = `juego-jefe:${window.location.hash}`
  const [entrada, setEntrada] = useState(() => {
    let visto = false
    try { visto = sessionStorage.getItem(claveVisto) === '1' } catch { /* sin almacenamiento: se muestra */ }
    return mostrarEntradaJefe({ exam: stop.exam, medicion: stop.medir(), visto })
  })
  const cerrarEntrada = useCallback(() => {
    try { sessionStorage.setItem(claveVisto, '1') } catch { /* sin almacenamiento */ }
    setEntrada(false)
  }, [claveVisto])

  useEffect(() => {
    const s = sonidoDuelo(antes.current, m, stop.exam)
    if (mostrarCartelJefe(antes.current, m, stop.exam)) setCartel(true)
    antes.current = m
    if (s) sonar(s)
  }, [m, stop])

  useEffect(() => {
    if (m.ok > prev.current) { setGolpe(m.ok - prev.current); const id = setTimeout(() => setGolpe(0), 900); prev.current = m.ok; return () => clearTimeout(id) }
    prev.current = m.ok
  }, [m.ok])

  useEffect(() => { if (quieto() || m.vence) return; const id = setInterval(() => setTick((t) => t + 1), 600); return () => clearInterval(id) }, [m.vence])

  const { max, left, pct } = vidaGuardian(m.ok, m.total)
  const caida = useCaida(m.vence)
  const pose = caida !== null ? poseCaida(caida) : poseGuardian({ vencido: m.vence, golpeado: golpe > 0, pct, t: tick * 0.5 })
  const dx = caida !== null ? sacudidaCaida(caida) : 0
  const esc = art?.s || 1, hd = !!art?.hd

  useEffect(() => {
    const c = canvas.current
    if (!c || !art?.vil) return
    const ctx = c.getContext('2d')
    ctx.setTransform(esc, 0, 0, esc, 0, 0)
    ctx.imageSmoothingEnabled = hd
    if (hd) ctx.imageSmoothingQuality = 'high'
    ctx.clearRect(0, 0, VIL_W, VIL_H)
    drawGuardian(ctx, art, guardian.fila, pose, VIL_W / 2, VIL_H - 2, { dx })
  }, [art, guardian, pose, dx, esc, hd])

  if (!max) return null
  const msg = m.vence
    ? `¡${guardian.nombre} ${genero(guardian, 'vencido')}! Volvé al mapa.`
    : golpe > 0 && !stop.exam ? `¡Golpe! ${genero(guardian, 'Al')} ${guardian.nombre} le quedan ${left} de ${max}.`
      : !stop.exam ? `Cada ítem comprobado bien le saca 1 de vida ${genero(guardian, 'al')} ${guardian.nombre}. Si te equivocás, no pasa nada.`
        : m.esperando ? 'Entregaste. Mirá tu puntaje para ver si lo vencés.'
          : m.retirado ? `Resistió: sacaste ${m.nota}/100 y hacen falta ${MIN_APROBADO} para vencerlo. Podés volver a intentarlo.`
            : `Su vida no baja mientras escribís. Entregá el examen: tu puntaje lo debilita y con ${MIN_APROBADO}/100 o más lo vencés.`
  const label = 'Vida'

  return (
    <>
    {entrada && <EntradaJefe guardian={guardian} art={art} onClose={cerrarEntrada} />}
    {cartel && <ResultadoJefe guardian={guardian} art={art} nota={m.nota} onCerrar={() => setCartel(false)} onMapa={() => { setCartel(false); onVolver() }} onReintentar={() => { setCartel(false); onReintentar() }} />}
    <aside className={`duelo${golpe ? ' hit' : ''}${m.vence ? ' won' : ''}`} aria-label={`Duelo contra ${guardian.nombre}`}>
      {art?.vil
        ? <canvas ref={canvas} className={`duelo-sprite${hd ? ' hd' : ''}`} width={VIL_W * esc} height={VIL_H * esc} aria-hidden="true" />
        : <span className="duelo-sprite duelo-emoji" aria-hidden="true">⚔️</span>}
      <div className="duelo-info">
        <b>{guardian.nombre}</b>
        <div className="duelo-bar" role="progressbar" aria-label={`${label} ${genero(guardian, 'del')} ${guardian.nombre}`} aria-valuemin={0} aria-valuemax={max} aria-valuenow={left}>
          <span style={{ width: `${pct * 100}%` }} />
        </div>
        <small>{label}: {left} de {max}</small>
        <p className="duelo-msg" role="status" aria-live="polite">{msg}</p>
      </div>
      <div className="duelo-acciones">
        <button type="button" className="duelo-mapa" onClick={onVolver} aria-label="Volver al mapa" title="Volver al mapa">
          <span aria-hidden="true">🗺️</span><small aria-hidden="true">Mapa</small>
        </button>
        <BotonSonido />
      </div>
      {golpe > 0 && <span className="duelo-dmg" aria-hidden="true">-{golpe}</span>}
    </aside>
    </>
  )
}
