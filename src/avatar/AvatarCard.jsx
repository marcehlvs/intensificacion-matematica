// Avatar flotante: una ventanita chica que se puede arrastrar. Al tocarla se abre con el avance.
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { STAGES, HEADS, CHARACTERS, characterOf, lookOf, headOf, folderOf, eyesOf, focusOf, stagesOf, gazeOf, unlockInfo, canPick, UNLOCK_KINDS } from './rewards'
import { START, clamp, loadPosition, savePosition, clearPosition, sideWidth, sidePosition } from './position'

const src = (reward, stage) => `${import.meta.env.BASE_URL}avatar/${folderOf(reward)}/e${stage}.jpg`

// Anteojos dibujados encima, en las mismas coordenadas que la imagen (1200 × 896).
// Con la capucha puesta las patillas son cortas: más afuera quedan detrás de la tela.
const TEMPLES = { corta: 'M494 276 L478 274 M699 275 L715 273', larga: 'M494 276 L455 270 M699 275 L737 269' }
const Glasses = ({ short }) => (
  <svg viewBox="0 0 1200 896" aria-hidden="true">
    <g fill="#ffffff" fillOpacity="0.12" stroke="#17161a" strokeWidth="6" strokeLinejoin="round">
      <rect x="494" y="262" width="82" height="50" rx="18" />
      <rect x="617" y="261" width="82" height="50" rx="18" />
    </g>
    <path d={`M576 278 Q596 268 617 277 ${short ? TEMPLES.corta : TEMPLES.larga}`} fill="none" stroke="#17161a" strokeWidth="6" strokeLinecap="round" />
  </svg>
)

// Los ojos miran el puntero, el botón que se toca o el casillero donde se escribe.
// Con «reducir movimiento» quedan quietos (se deja el dibujo original).
function useGaze(boxRef, enabled) {
  const [gaze, setGaze] = useState(null) // null: se deja el dibujo original
  useEffect(() => {
    if (!enabled || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)) { setGaze(null); return undefined }
    setGaze({ x: 0, y: 0 })
    let frame = 0
    const look = (x, y) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const r = boxRef.current?.getBoundingClientRect()
        if (r) setGaze(gazeOf({ x: r.left + r.width / 2, y: r.top + r.height * 0.35 }, { x, y }))
      })
    }
    const onPointer = (e) => look(e.clientX, e.clientY)
    const onFocus = (e) => {
      const r = e.target?.getBoundingClientRect?.()
      if (r && e.target !== document.body) look(r.left + r.width / 2, r.top + r.height / 2)
    }
    window.addEventListener('pointermove', onPointer, { passive: true })
    window.addEventListener('pointerdown', onPointer, { passive: true })
    document.addEventListener('focusin', onFocus)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('focusin', onFocus)
    }
  }, [enabled, boxRef])
  return gaze
}

const IRIS = '#2b2830'
const Eyes = ({ config, gaze, stage }) => {
  const id = useId().replace(/:/g, '') // cada avatar con sus propios recortes
  const iris = config.irisColor && stage >= config.colorFrom ? config.irisColor : IRIS
  // Hasta dónde puede correrse el iris: poco, para que no parezca que mira de reojo.
  const mx = (config.rx - config.r * 0.6) * 0.65, my = (config.ry - config.r * 0.45) * 0.65
  return (
    <svg viewBox="0 0 1200 896" aria-hidden="true">
      {config.eyes.map((e, i) => {
        // La mirada se pasa a los ejes del ojo, que puede estar inclinado.
        const a = ((e.angle || 0) * Math.PI) / 180
        const gx = gaze.x * Math.cos(a) + gaze.y * Math.sin(a), gy = gaze.y * Math.cos(a) - gaze.x * Math.sin(a)
        return (
          <g key={i} transform={e.angle ? `rotate(${e.angle} ${e.cx} ${e.cy})` : undefined}>
            <clipPath id={`eye-${id}-${i}`}><ellipse cx={e.cx} cy={e.cy} rx={config.rx} ry={config.ry} /></clipPath>
            <ellipse cx={e.cx} cy={e.cy} rx={config.rx} ry={config.ry} fill={config.white || '#fdfcfa'} />
            {/* El recorte va en un grupo quieto: si estuviera en el que se mueve, se correría junto con el iris. */}
            <g clipPath={`url(#eye-${id}-${i})`}>
              <g style={{ transition: 'transform .12s ease-out', transform: `translate(${gx * mx}px, ${gy * my}px)` }}>
                <circle cx={e.cx} cy={e.cy} r={config.r} fill={iris} />
                <circle cx={e.cx} cy={e.cy} r={config.r * 0.45} fill="#17161a" />
                <circle cx={e.cx + config.r * 0.35} cy={e.cy - config.r * 0.35} r={config.r * 0.28} fill="#fff" />
              </g>
            </g>
            <ellipse cx={e.cx} cy={e.cy} rx={config.rx} ry={config.ry} fill="none" stroke="#17161a" strokeWidth="2.5" />
          </g>
        )
      })}
    </svg>
  )
}

// Los anteojos dibujados encima son solo del chico de buzo: las chicas ya traen sus accesorios en la imagen.
export const Art = ({ stage, reward, gaze, zoom }) => {
  const folder = folderOf(reward)
  const eyes = eyesOf(folder)
  const focus = zoom ? focusOf(folder) : null // zoom sobre la cara, si se conoce dónde está
  return (
  <span className={`avatar-art${focus ? ' zoomed' : ''}`} style={focus ? { '--fx': focus.fx, '--fy': focus.fy } : undefined}>
   <span className="avatar-zoom">
    <img src={src(reward, stage)} width="840" height="627" draggable="false"
      alt={stage ? `Personaje con ${stage} de ${stagesOf(reward).length} partes a color` : 'Personaje en blanco y negro'} />
    {eyes && gaze && <Eyes config={eyes} gaze={gaze} stage={stage} />}
    {!characterOf(reward.character).looks && reward.glasses && <Glasses short={headOf(reward.head).id === 'capucha'} />}
   </span>
  </span>
  )
}

const ARROWS = { ArrowLeft: [16, 0], ArrowRight: [-16, 0], ArrowUp: [0, 16], ArrowDown: [0, -16] }

export default function AvatarCard({ progress, reward, onChange, typing }) {
  const { done, total, stage, next } = progress
  const character = characterOf(reward.character)
  const unlocks = unlockInfo()
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState(loadPosition) // dónde la dejó (null: lugar automático)
  const [shown, setShown] = useState(position || START) // dónde entra con el tamaño actual
  const [width, setWidth] = useState(null) // ancho cerrada en el margen; null: el de la hoja de estilos
  const box = useRef(null)
  const drag = useRef(null)
  const dragged = useRef(false)
  const first = useRef(done) // salta solo cuando suma un acierto
  const gaze = useGaze(box, !!eyesOf(folderOf(reward)))

  const fit = (p) => (box.current ? clamp(p, { width: box.current.offsetWidth, height: box.current.offsetHeight },
    { width: document.documentElement.clientWidth, height: window.innerHeight }) : p)

  const place = () => {
    const el = box.current
    if (!el) return
    if (position) { setWidth(null); setShown(fit(position)); return }
    const gutter = document.getElementById('contenido')?.getBoundingClientRect().left ?? 0
    const side = sideWidth(gutter)
    setWidth(side)
    // El ancho se aplica antes de medir, para ubicarla con el tamaño que va a tener.
    el.style.width = side && !open ? `${side}px` : ''
    setShown(fit(side ? sidePosition(gutter, el.offsetWidth, document.documentElement.clientWidth) : START))
  }

  useLayoutEffect(() => { place() }, [position, open])
  useEffect(() => {
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [position, open])

  const move = (p) => { const next_ = fit(p); setPosition(next_); setShown(next_); return next_ }
  const handle = {
    onPointerDown: (e) => {
      if (e.button > 0) return
      dragged.current = false
      drag.current = { x: e.clientX, y: e.clientY, from: shown, last: shown }
      e.currentTarget.setPointerCapture?.(e.pointerId)
    },
    onPointerMove: (e) => {
      const d = drag.current
      if (!d) return
      const dx = e.clientX - d.x, dy = e.clientY - d.y
      if (!dragged.current && Math.hypot(dx, dy) < 6) return // un toque, no un arrastre
      dragged.current = true
      d.last = move({ right: d.from.right - dx, bottom: d.from.bottom - dy })
    },
    onPointerUp: () => {
      if (drag.current && dragged.current) savePosition(drag.current.last)
      drag.current = null
    },
    onPointerCancel: () => { drag.current = null },
    onKeyDown: (e) => {
      const step = ARROWS[e.key]
      if (!step) return
      e.preventDefault()
      savePosition(move({ right: shown.right + step[0], bottom: shown.bottom + step[1] }))
    },
    // Después de arrastrar, el navegador también avisa un clic: ese no abre ni cierra.
    onClick: (e) => { if (e.detail === 0 || !dragged.current) setOpen((o) => !o); dragged.current = false },
  }

  const view = (
    <section ref={box} className={`avatar ${open ? 'open' : ''} ${typing ? 'typing' : ''}`} style={{ right: shown.right, bottom: shown.bottom, width: !open && width ? width : undefined }} aria-label="Avatar">
      <button type="button" className="avatar-handle" aria-expanded={open} {...handle}
        aria-label={`Avatar: ${done} de ${total} ítems. ${open ? 'Tocá para achicarlo' : 'Tocá para ver el avance'}. Se puede arrastrar o mover con las flechas.`}>
        <span key={done} className={done > first.current ? 'avatar-pop' : undefined}><Art stage={stage} reward={reward} gaze={gaze} zoom /></span>
        <span className="avatar-count" aria-hidden="true">{done}/{total}</span>
      </button>
      <p className="sr-only" role="status">{done} de {total} ítems.</p>
      {open && (
        <div className="avatar-panel">
          <p>
            <strong>{done} de {total} ítems.</strong>{' '}
            {next ? `${next.left === 1 ? 'Falta 1' : `Faltan ${next.left}`} para: ${next.name}.` : '¡Personaje completo!'}
          </p>
          <div className="avatar-steps" aria-hidden="true">
            {stagesOf(reward).map((name, i) => <i key={name} className={i < stage ? 'on' : undefined} />)}
          </div>
          <p className="avatar-label" aria-hidden="true">Personaje</p>
          <div className="avatar-heads two" role="group" aria-label="Personaje">
            {CHARACTERS.map((c) => {
              const open = canPick(unlocks, character.id, c.id)
              return (
                <button key={c.id} type="button" aria-pressed={character.id === c.id} disabled={!open}
                  title={open ? undefined : 'Se desbloquea al completar la práctica, el Examen 1 o el Examen 2'}
                  onClick={() => onChange({ character: c.id })}>{c.name}{open ? '' : ' 🔒'}</button>
              )
            })}
          </div>
          <p className="avatar-hint">
            Cada personaje gana color por separado en cada actividad. Completá la práctica, el Examen 1 y el Examen 2 para desbloquear más personajes
            ({unlocks.kinds.length} de {UNLOCK_KINDS.length}).
          </p>
          {character.looks ? (
            <>
            <p className="avatar-label" aria-hidden="true">Versión</p>
            <div className="avatar-heads two" role="group" aria-label="Versión">
              {character.looks.map((l) => (
                <button key={l.id} type="button" aria-pressed={lookOf(character, reward.look).id === l.id} onClick={() => onChange({ look: l.id })}>{l.name}</button>
              ))}
            </div>
            </>
          ) : (
            <>
              <p className="avatar-label" aria-hidden="true">En la cabeza</p>
              <div className="avatar-heads" role="group" aria-label="En la cabeza">
                {HEADS.map((h) => (
                  <button key={h.id} type="button" aria-pressed={headOf(reward.head).id === h.id} onClick={() => onChange({ head: h.id })}>{h.name}</button>
                ))}
              </div>
              <label className="avatar-opt"><input type="checkbox" checked={!!reward.glasses} onChange={(e) => onChange({ glasses: e.target.checked })} /> Anteojos</label>
            </>
          )}
          <p className="qpts">El avance se guarda en tu cuenta. Arrastralo para cambiarlo de lugar.</p>
          {position && <button type="button" className="link" onClick={() => { clearPosition(); setPosition(null) }}>Volver al lugar original</button>}
        </div>
      )}
    </section>
  )

  return typeof document === 'undefined' ? view : createPortal(view, document.body)
}
