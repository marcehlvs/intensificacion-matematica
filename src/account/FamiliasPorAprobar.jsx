// Aprobación de familias que ingresaron con el código del cuaderno: el directivo (o el docente) contrasta con la matrícula
// y aprueba o rechaza. Esta pantalla no protege nada por sí sola: lo controlan las reglas de Firestore.
import { useState } from 'react'
import Notice from '../shared/Notice'
import { backend } from './store'
import { useLoad, Status } from './common'

export default function FamiliasPorAprobar() {
  const { data, error, reload } = useLoad('listFamiliasPorAprobar')
  const [busy, setBusy] = useState('')
  const [note, setNote] = useState(null)
  if (!data) return <Status error={error} reload={reload} />
  const act = async (f, ok) => {
    setBusy(f.uid)
    setNote(null)
    try {
      const b = await backend()
      await (ok ? b.aprobarFamilia(f.uid) : b.rechazarFamilia(f.uid))
      setNote({ tone: 'success', text: ok ? `Aprobaste a ${f.nombre}.` : `Rechazaste a ${f.nombre}. Si fue un error, la familia puede pedir un código nuevo a la escuela.` })
      reload()
    } catch { setNote({ tone: 'error', text: 'No se pudo guardar. Revisá la conexión y volvé a intentar.' }) }
    setBusy('')
  }
  return (
    <>
      <p className="qpts">Estas familias ingresaron con el código del cuaderno. Mirá que los hijos coincidan con la matrícula antes de aprobar: aprobar les da acceso a las notas y la asistencia.</p>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
      {data.length === 0 ? <p className="qpts">No hay familias esperando aprobación.</p> : (
        <ul className="slist">
          {data.map((f) => (
            <li key={f.uid}>
              <span>{f.nombre}<br /><span className="qpts">Hijos: {f.hijos.map((h) => `${h.nombre}${h.curso ? ` (${h.curso})` : ''}`).join(', ')}</span></span>
              <span>
                <button type="button" className="btn small" disabled={busy === f.uid} onClick={() => act(f, true)} aria-label={`Aprobar a ${f.nombre}`}>Aprobar</button>{' '}
                <button type="button" className="btn small ghost" disabled={busy === f.uid} onClick={() => act(f, false)} aria-label={`Rechazar a ${f.nombre}`}>Rechazar</button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
