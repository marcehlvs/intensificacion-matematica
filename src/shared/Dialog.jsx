import { useEffect, useId, useRef, useState } from 'react'

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

// Modal accesible: foco atrapado, Escape para cerrar, devuelve el foco a quien lo abrió.
// Con «phrase» pide escribir esa frase antes de habilitar el botón de confirmar (borrados definitivos); «matches»
// decide si lo escrito coincide (por defecto, igual sin distinguir mayúsculas). «disabled» bloquea el botón por otra razón
// (por ejemplo, mientras se borra) y «danger» lo pinta como acción peligrosa.
export default function Dialog({ title, children, confirmLabel = 'Aceptar', cancelLabel = 'Cancelar', onConfirm, onCancel, phrase, matches, disabled = false, danger = false }) {
  const ref = useRef(null)
  const titleId = useId()
  const bodyId = useId()
  const inputId = useId()
  const [typed, setTyped] = useState('')
  const ok = !phrase || (matches ? matches(typed) : typed.trim().toUpperCase() === phrase.toUpperCase())

  useEffect(() => {
    const opener = document.activeElement
    const root = ref.current
    root.querySelector('[data-autofocus]')?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); onCancel() }
      if (e.key !== 'Tab') return
      const nodes = [...root.querySelectorAll(FOCUSABLE)]
      if (!nodes.length) return
      const first = nodes[0], last = nodes[nodes.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      opener?.focus?.()
    }
  }, [onCancel])

  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel() }}>
      <div ref={ref} className="dialog" role="alertdialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={bodyId}>
        <h2 id={titleId}>{title}</h2>
        <div id={bodyId} className="dialog-body">{children}</div>
        {phrase && (
          <label className="field dialog-phrase" htmlFor={inputId}>
            <span>Para confirmar, escribí <strong className="phrase">{phrase}</strong></span>
            <input id={inputId} type="text" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} />
          </label>
        )}
        <div className="drow">
          <button type="button" className="btn ghost" onClick={onCancel} data-autofocus>{cancelLabel}</button>
          <button type="button" className={danger ? 'btn danger' : 'btn'} onClick={onConfirm} disabled={!ok || disabled}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  )
}
