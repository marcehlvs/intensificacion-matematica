// Ventana de borrado definitivo de una persona: revisa qué tiene, lo muestra y pide escribir la frase.
import { useEffect, useState } from 'react'
import Dialog from '../shared/Dialog'
import { backend } from './store'
import { frase, fraseCoincide, resumen } from './borrarCuentaLogic'

export default function BorrarCuenta({ uid, nombre, alumno = false, onCancel, onDone }) {
  const [conteo, setConteo] = useState(alumno ? null : {})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!alumno) return
    let alive = true
    backend().then((b) => b.revisarBorradoAlumno(uid)).then((c) => alive && setConteo(c)).catch(() => alive && setError('No se pudo revisar qué datos tiene. Cerrá y volvé a intentar.'))
    return () => { alive = false }
  }, [uid, alumno])
  const { items, escolar } = resumen(conteo || {})
  const borrar = async () => {
    setBusy(true); setError('')
    try {
      const b = await backend()
      await (alumno ? b.deleteStudent(uid) : b.borrarCuentaConRol(uid))
      onDone()
    } catch {
      setBusy(false)
      setError('No se pudo borrar. Revisá la conexión y que las reglas estén publicadas (npm run deploy). Si se borró una parte, volvé a intentar.')
    }
  }
  return (
    <Dialog title="¿Borrar definitivamente?" confirmLabel={busy ? 'Borrando…' : 'Borrar definitivamente'} danger
      phrase={frase(nombre, uid)} matches={(t) => fraseCoincide(t, nombre, uid)} disabled={busy || !conteo}
      onCancel={onCancel} onConfirm={borrar}>
      <p>Se borra a <strong>{nombre || uid}</strong> de la base de datos y <strong>no se puede deshacer</strong>.</p>
      {!conteo && !error && <p role="status">Revisando sus datos…</p>}
      {escolar && <p><strong>Atención: tiene registros escolares</strong> que también se borran. Si dudás, dejalo dado de baja.</p>}
      {items.length > 0 && <ul>{items.map((t) => <li key={t}>{t}</li>)}</ul>}
      {!alumno && <p>Se quita de sus cursos y materias. Las notas y faltas que cargó quedan.</p>}
      <p className="qpts">Su cuenta de ingreso (email) se elimina aparte, en Firebase → Authentication.</p>
      {error && <p role="alert">{error}</p>}
    </Dialog>
  )
}
