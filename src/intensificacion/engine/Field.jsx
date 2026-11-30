// Casillero de respuesta, con teclado de símbolos y vista previa de la fórmula.
import { createContext, useContext, useRef } from 'react'
import Rich from '../../shared/Rich'
import { toTex } from './expr'

// Teclado de fórmulas: cada botón muestra el símbolo como en la carpeta e inserta lo que entiende el corrector.
const EXPR_KEYS = [
  { show: 'x', insert: 'x', name: 'x' },
  { show: '√', insert: '√(', name: 'raíz cuadrada' },
  { show: 'x²', insert: '²', name: 'al cuadrado' },
  { show: 'xⁿ', insert: '^(', name: 'otra potencia' },
  { show: 'a/b', insert: '/', name: 'dividido' },
  { show: '(', insert: '(', name: 'abrir paréntesis' },
  { show: ')', insert: ')', name: 'cerrar paréntesis' },
  { show: 'π', insert: 'π', name: 'pi' },
  { show: 'eˣ', insert: 'e^(', name: 'e elevado a' },
  { show: 'ln', insert: 'ln(', name: 'logaritmo natural' },
  { show: '|x|', insert: '|', name: 'barra de valor absoluto (una para abrir y otra para cerrar)' },
  { show: 'sen', insert: 'sen(', name: 'seno' },
  { show: 'cos', insert: 'cos(', name: 'coseno' },
  { show: 'tan', insert: 'tan(', name: 'tangente' },
]

const INSERT_AT_CURSOR = ['expr', 'exprset', 'pair', 'complex', 'surd', 'surdfrac', 'interval']

// Teclado de símbolos único, fijo al pie: el campo que tiene el foco le avisa qué teclas ofrecer y cómo insertarlas.
export const KeyCtx = createContext(null)
const keyOf = (k) => (typeof k === 'string' ? { show: k, insert: k, name: k } : k)

// Muestra la respuesta como se escribe en papel, para que el alumno controle que sea la que quiso poner.
function Preview({ field, value }) {
  if (!String(value || '').trim()) return null
  const tex = toTex(value, { antiderivative: field.antiderivative })
  return (
    <span className="preview" aria-live="polite">
      {tex
        ? <><span>Se lee así:</span><Rich text={`$${tex}$`} /></>
        : <span>Todavía está incompleto: revisá qué falta escribir.</span>}
    </span>
  )
}

export default function Field({ field, value, onChange, disabled, mark, compact }) {
  const input = useRef(null)
  const kb = useContext(KeyCtx)
  // Inserta donde está el cursor (o reemplaza lo seleccionado).
  const insert = (text) => {
    const el = input.current, now = String(value || '')
    const from = el?.selectionStart ?? now.length, to = el?.selectionEnd ?? now.length
    onChange(now.slice(0, from) + text + now.slice(to))
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(from + text.length, from + text.length) })
  }

  const cls = mark === undefined ? '' : mark ? 'ok' : 'no'
  const label = field.label && <span><Rich text={field.label} /></span>
  const name = field.aria || field.label || 'Respuesta'
  let control
  if (field.kind === 'polar' || field.kind === 'sci') {
    const v = value || ['', '']
    const box = (i, aria, place = '') => (
      <input className={`${cls} short ${place}`} type="text" disabled={disabled} value={v[i] || ''} aria-label={`${name} ${aria}`} autoComplete="off"
        onChange={(e) => { const n = [...v]; n[i] = e.target.value; onChange(n) }} />
    )
    // Se ve como en la carpeta: r con el argumento de subíndice; en notación científica, el exponente arriba.
    control = field.kind === 'polar'
      ? <span className="inrow stacked">{box(0, 'número principal')}{box(1, 'subíndice', 'low')}<b className="low">°</b></span>
      : <span className="inrow stacked">{box(0, 'número')}<b>· 10</b>{box(1, 'exponente', 'high')}</span>
  } else if (field.kind === 'select') {
    control = (
      <select className={cls} value={value || ''} disabled={disabled} aria-label={name} onChange={(e) => onChange(e.target.value)}>
        <option value="">Elegí una opción…</option>
        {field.options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    )
  } else if (field.kind === 'angle') {
    const v = value || ['', '', '']
    control = (
      <span className="inrow">
        {['°', '′', '″'].map((unit, i) => (
          <span key={unit} className="inrow">
            <input className={`${cls} short`} type="text" inputMode="numeric" disabled={disabled} value={v[i] || ''}
              aria-label={['Grados', 'Minutos', 'Segundos'][i]}
              onChange={(e) => { const n = [...v]; n[i] = e.target.value; onChange(n) }} />
            <b>{unit}</b>
          </span>
        ))}
      </span>
    )
  } else {
    // Teclas de ayuda para los símbolos difíciles de escribir en el celular.
    const keys = { factor: [{ show: '·', insert: '·', name: 'multiplicado por' }, '^'], poly: [field.v || 'x', '^', '+', '−'], conj: ['(', ')', field.v, '^', '+', '−', '/'], pair: ['(', ';', ')', '−', '/'], complex: ['i', '+', '−', '/'],
      surd: ['√', '−'], surdfrac: ['(', ')', '√', '+', '/'], interval: ['(', '[', ';', ')', ']', '−∞', '+∞', '−', '/'], exprset: [...EXPR_KEYS, '∅'], set: ['−', '/', '∅'], numset: ['−', '/', ';', '∅'], expr: EXPR_KEYS, limit: ['+∞', '−∞', '−', '/', 'no existe'] }[field.kind] || []
    const usable = keys.filter(Boolean)
    const withKeys = !!kb && usable.length > 0 && !disabled
    if (withKeys) {
      // Siempre la versión más nueva: así la tecla actúa sobre lo que está escrito ahora.
      kb.fns.current[field.key] = (key) => {
        const whole = key.insert === '∅' || key.insert === 'no existe'
        if (whole) onChange(key.insert)
        else if (INSERT_AT_CURSOR.includes(field.kind)) insert(key.insert)
        else onChange(String(value || '').replace('∅', '').replace('no existe', '') + key.insert)
      }
    }
    control = (
      <span className="inrow">
        {field.prefix && <b>{field.prefix}</b>}
        <input ref={input} className={cls} type="text" value={value || ''} disabled={disabled} aria-label={name} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false}
          onChange={(e) => onChange(e.target.value)}
          onFocus={withKeys ? (e) => {
            kb.open(field.key, usable.map(keyOf))
            const el = e.currentTarget
            // Deja el campo a la vista, sobre el teclado de símbolos.
            setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 320)
          } : undefined}
          onBlur={withKeys ? () => kb.close(field.key) : undefined} />
        {field.suffix && <b>{field.suffix}</b>}
      </span>
    )
  }
  if (field.kind === 'expr' || (field.kind === 'exprset' && value !== '∅')) control = <>{control}<Preview field={field} value={value} /></>
  if (compact) return control
  const Tag = ['factor', 'poly', 'set', 'conj', 'limit', 'polar', 'sci', ...INSERT_AT_CURSOR, 'numset'].includes(field.kind) ? 'div' : 'label'
  return <Tag className="field">{field.lead && <span className="lead"><Rich text={field.lead} /></span>}{label}{control}</Tag>
}
