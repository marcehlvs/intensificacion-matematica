// Solo para el docente: botón con ojo para ocultar o mostrar un ejercicio sin ir al panel.
// Vale para la Práctica, el Examen 1 y el Examen 2 del cuatrimestre.
import { useState } from 'react'
import { useAccount, saveHidden } from '../../account/store'
import { hiddenKey, termIdOf } from '../data/hidden'

export default function EyeToggle({ activity, n }) {
  const { hidden } = useAccount()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const term = termIdOf(activity.id)
  const key = hiddenKey(term, n)
  const off = hidden.includes(key)
  const label = `${off ? 'Mostrar' : 'Ocultar'} el ejercicio ${n} (Práctica y exámenes)`

  const toggle = async () => {
    const lastOne = !off && activity.exercises.filter((e) => !hidden.includes(hiddenKey(term, e.n))).length <= 1
    if (lastOne) return setError('Tiene que quedar al menos un ejercicio visible.')
    setBusy(true)
    setError('')
    try {
      await saveHidden(off ? hidden.filter((k) => k !== key) : [...hidden, key])
    } catch {
      setError('No se pudo guardar. Revisá la conexión y las reglas de Firestore.')
    }
    setBusy(false)
  }

  return (
    <div className="eye">
      <button type="button" className={`eye-btn ${off ? 'off' : ''}`} onClick={toggle} disabled={busy} aria-label={label} title={label}>
        <span aria-hidden="true">{off ? '🙈' : '👁️'}</span>
      </button>
      {error && <p className="hint" role="alert">{error}</p>}
    </div>
  )
}
