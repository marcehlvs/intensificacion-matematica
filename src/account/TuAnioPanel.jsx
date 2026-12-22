// Ajustes → Intensificación → Tu año en la escuela: interruptor para abrir o cerrar el resumen anual a los alumnos (config/tuAnio).
// El docente y la cuenta de prueba lo ven siempre, para probarlo antes de abrirlo.
import { TITULO_ANIO } from '../anio/nombre'
import { useState } from 'react'
import Notice from '../shared/Notice'
import Dialog from '../shared/Dialog'
import { useAccount, saveTuAnio, anioActivo } from './store'
import { useLoad, Status } from './common'

function QuienLoAbrio() {
  const vistas = useLoad('listVistasAnio')
  const alumnos = useLoad('listStudents')
  const recargar = () => { vistas.reload(); alumnos.reload() }
  const lista = (vistas.data || []).filter((v) => v.anio === String(anioActivo())).sort((a, b) => (b.at || 0) - (a.at || 0))
  const nombre = (uid) => alumnos.data.find((a) => a.uid === uid)?.name || 'Sin nombre'
  return (
    <article className="card" aria-labelledby="quien-abrio">
      <h3 className="h3" id="quien-abrio">Quién lo abrió</h3>
      {!vistas.data || !alumnos.data ? <Status error={vistas.error || alumnos.error} reload={recargar} rows={2} /> : (
        <>
          <p className="qpts" role="status">{lista.length === 0 ? 'Todavía no lo abrió ningún alumno.' : `${lista.length} ${lista.length === 1 ? 'alumno' : 'alumnos'}`}</p>
          {lista.length > 0 && (
            <ul className="tab-lista">
              {lista.map((v) => (
                <li key={v.uid}>
                  <span>{nombre(v.uid)}<small className="qpts">{v.at ? `Última vez: ${v.at.toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })}` : ''}</small></span>
                  <span className="status-chip">{v.veces} {v.veces === 1 ? 'vez' : 'veces'}</span>
                </li>
              ))}
            </ul>
          )}
          <button type="button" className="btn small ghost" onClick={recargar}>Actualizar</button>
        </>
      )}
    </article>
  )
}

export default function TuAnioPanel() {
  const { tuAnio } = useAccount()
  const [busy, setBusy] = useState(false)
  const [ask, setAsk] = useState(false)
  const [note, setNote] = useState(null)

  const change = async (activo) => {
    setAsk(false)
    setBusy(true)
    setNote(null)
    try {
      await saveTuAnio(activo)
      setNote({ tone: 'success', text: activo ? `${TITULO_ANIO} activado: los alumnos lo ven al abrir o recargar la página.` : `${TITULO_ANIO} desactivado: los alumnos ya no lo ven.` })
    } catch {
      setNote({ tone: 'error', text: 'No se pudo guardar. Revisá la conexión y que las reglas de Firestore estén publicadas (npm run deploy).' })
    }
    setBusy(false)
  }

  return (
    <>
      <p className="qpts">
        «{TITULO_ANIO}» es un resumen animado que cada alumno ve solo de sí mismo: su avance en la intensificación, su avatar y, de las materias que cada docente autorizó, su mejor nota y su mejor asistencia.
        No muestra nada que el alumno no pueda ver ya, ni lo compara con otros. Cada alumno decide qué comparte en la imagen. Vos y la cuenta de prueba lo ven siempre.
      </p>
      <article className="card">
        <h3 className="h3">{TITULO_ANIO} para los alumnos</h3>
        <p className="qpts" role="status">{tuAnio ? 'Activado: lo ven los alumnos desde Mi cuenta.' : 'Desactivado: hoy lo ven solo vos y la cuenta de prueba.'}</p>
        <div className="row-actions">
          {tuAnio
            ? <button type="button" className="btn small ghost" disabled={busy} onClick={() => change(false)}>Desactivar</button>
            : <button type="button" className="btn small" disabled={busy} onClick={() => setAsk(true)}>Activar para los alumnos</button>}
        </div>
      </article>
      <QuienLoAbrio />
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
      {ask && (
        <Dialog title={`¿Activar «${TITULO_ANIO}»?`} confirmLabel="Sí, activar" onCancel={() => setAsk(false)} onConfirm={() => change(true)}>
          Los alumnos van a ver el botón «{TITULO_ANIO}» en Mi cuenta. Solo ven sus propios datos y los de las materias que cada docente ya autorizó. Lo podés desactivar cuando quieras.
        </Dialog>
      )}
    </>
  )
}
