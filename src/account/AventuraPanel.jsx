// Ajustes → Intensificación → Modo aventura: interruptor para abrirlo o cerrarlo a los alumnos (config/aventura).
// El docente y la cuenta de prueba lo ven siempre, para probarlo antes de abrirlo.
import { useState } from 'react'
import Notice from '../shared/Notice'
import Dialog from '../shared/Dialog'
import { COURSES } from '../intensificacion/data/courses'
import { CURSOS_JUEGO } from '../juego/cursos'
import { useAccount, saveAventura } from './store'

export default function AventuraPanel() {
  const { aventura } = useAccount()
  const [busy, setBusy] = useState(false)
  const [ask, setAsk] = useState(false)
  const [note, setNote] = useState(null)

  const cursos = COURSES.filter((c) => CURSOS_JUEGO[c.id])

  const change = async (activo) => {
    setAsk(false)
    setBusy(true)
    setNote(null)
    try {
      await saveAventura(activo)
      setNote({ tone: 'success', text: activo ? 'Modo aventura activado: los alumnos lo ven al abrir o recargar la página.' : 'Modo aventura desactivado: los alumnos ya no lo ven.' })
    } catch {
      setNote({ tone: 'error', text: 'No se pudo guardar. Revisá la conexión y que las reglas de Firestore estén publicadas (npm run deploy).' })
    }
    setBusy(false)
  }

  return (
    <>
      <p className="qpts">
        El modo aventura recorre la práctica y el Examen 1 de cada cuatrimestre como un juego. Usa los mismos ejercicios y el mismo corrector, así que el avance y los puntajes son los de siempre.
        Mientras esté desactivado, los alumnos no ven el mosaico «Modo aventura» (tampoco entrando por la dirección). Vos y la cuenta de prueba lo ven siempre.
      </p>
      <article className="card">
        <h3 className="h3">Modo aventura para los alumnos</h3>
        <p className="qpts" role="status">{aventura ? 'Activado: lo ven los alumnos de ' : 'Desactivado: hoy lo ves solo vos. Al activarlo lo ven los alumnos de '}{cursos.map((c) => c.title).join(', ')}.</p>
        <div className="row-actions">
          {aventura
            ? <button type="button" className="btn small ghost" disabled={busy} onClick={() => change(false)}>Desactivar</button>
            : <button type="button" className="btn small" disabled={busy} onClick={() => setAsk(true)}>Activar para los alumnos</button>}
        </div>
      </article>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
      {ask && (
        <Dialog title="¿Activar el modo aventura?" confirmLabel="Sí, activar" onCancel={() => setAsk(false)} onConfirm={() => change(true)}>
          Los alumnos de {cursos.map((c) => c.title).join(', ')} van a ver el mosaico «Modo aventura» en cada cuatrimestre. Lo podés desactivar cuando quieras: el avance ya guardado no se pierde.
        </Dialog>
      )}
    </>
  )
}
