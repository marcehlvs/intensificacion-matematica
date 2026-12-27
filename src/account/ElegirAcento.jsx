import { useState } from 'react'
import { ACENTOS, elegirAcento, leerAcento } from '../shared/acento'

export default function ElegirAcento() {
  const [actual, setActual] = useState(leerAcento)
  return (
    <fieldset className="card acentos">
      <legend>Tu color</legend>
      {ACENTOS.map(([id, label]) => (
        <label key={id} className="check">
          <input type="radio" name="acento" checked={actual === id} onChange={() => { setActual(id); elegirAcento(id) }} />
          <span className={`muestra ${id}`} aria-hidden="true" />{label}
        </label>
      ))}
      <p className="qpts">Se guarda en este dispositivo.</p>
    </fieldset>
  )
}
