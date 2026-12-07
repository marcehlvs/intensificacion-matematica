// Barra de la cuenta de prueba: elegir con qué curso se ve la app, sin registrarse de nuevo.
import { useState } from 'react'
import { useAccount, switchTestGroup } from './store'
import { CURSOS } from '../cursos/data'
import { groupId } from './access'

export default function PruebaBanner() {
  const { profile } = useAccount()
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)
  if (!profile) return null
  const change = async (id) => {
    setError(false)
    setBusy(true)
    try { window.location.hash = await switchTestGroup(id) } catch { setError(true) }
    setBusy(false)
  }
  return (
    <div className="notice info" role="status">
      <span className="ico" aria-hidden="true">ℹ</span>
      <p>
        <b>Cuenta de prueba.</b> Ves la app como un alumno de{' '}
        <label className="inline-field">
          <span className="sr-only">Curso con el que probás</span>
          <select value={groupId(profile)} disabled={busy} onChange={(e) => change(e.target.value)}>
            {CURSOS.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </label>
        .<span className="hide-sm"> Se ven también las herramientas todavía cerradas a los alumnos.</span>
        {error && <> No se pudo cambiar de curso: revisá la conexión y que las reglas estén publicadas.</>}
      </p>
    </div>
  )
}
