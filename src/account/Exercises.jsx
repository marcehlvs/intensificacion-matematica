// Panel docente: mostrar u ocultar ejercicios de cualquier curso y cuatrimestre.
import { useState } from 'react'
import Notice from '../shared/Notice'
import { COURSES } from '../intensificacion/data/courses'
import { hiddenKey, termIdOf } from '../intensificacion/data/hidden'
import { useAccount, saveHidden } from './store'

// Un conjunto por material distinto: 5.º A y B comparten el mismo, así que figuran juntos.
const SETS = COURSES.flatMap((c) => {
  const byMaterial = new Map()
  Object.entries(c.sections).forEach(([name, sec]) => byMaterial.set(sec, [...(byMaterial.get(sec) || []), name]))
  return [...byMaterial].map(([sec, names]) => ({
    id: `${c.id}-${names.join('')}`, short: `${c.id}.º ${names.join(' y ')}`, label: `${c.title} ${names.map((n) => `«${n}»`).join(' y ')}`, terms: sec.terms,
  }))
})

export default function Exercises() {
  const { hidden } = useAccount()
  const [setId, setSetId] = useState(SETS[0].id)
  const [termId, setTermId] = useState('1')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState(null)

  const group = SETS.find((s) => s.id === setId)
  const term = group.terms.find((t) => t.id === termId) || group.terms[0]
  const practice = term.activities.find((a) => a.slug === 'practica')
  const termKey = termIdOf(practice.id)
  const isOff = (e) => hidden.includes(hiddenKey(termKey, e.n))
  const visible = practice.exercises.filter((e) => !isOff(e)).length

  const toggle = async (e) => {
    const key = hiddenKey(termKey, e.n)
    if (!isOff(e) && visible <= 1) return setNote({ tone: 'error', text: 'Tiene que quedar al menos un ejercicio visible en el cuatrimestre.' })
    setBusy(true)
    setNote(null)
    try {
      await saveHidden(isOff(e) ? hidden.filter((k) => k !== key) : [...hidden, key])
      setNote({ tone: 'success', text: `Ejercicio ${e.n} ${isOff(e) ? 'visible' : 'oculto'} en ${group.label} · ${term.title}.` })
    } catch {
      setNote({ tone: 'error', text: 'No se pudo guardar. Revisá la conexión y que las reglas de Firestore estén publicadas.' })
    }
    setBusy(false)
  }

  return (
    <>
      <p className="qpts">Un ejercicio oculto desaparece de la Práctica, del Examen 1 y del Examen 2 (y de los PDF), y deja de contar en el avance y en las métricas. Los resultados ya guardados no se pierden: vuelven a contar si lo mostrás de nuevo. El cambio se ve en cuanto el alumno abre o recarga la página.</p>
      <div className="modes" role="group" aria-label="Curso">
        {SETS.map((s) => <button key={s.id} type="button" aria-pressed={s.id === group.id} className={s.id === group.id ? 'on' : ''} onClick={() => { setSetId(s.id); setTermId('1'); setNote(null) }}>{s.short}</button>)}
      </div>
      <div className="modes" role="group" aria-label="Cuatrimestre">
        {group.terms.map((t) => <button key={t.id} type="button" aria-pressed={t.id === term.id} className={t.id === term.id ? 'on' : ''} onClick={() => { setTermId(t.id); setNote(null) }}>{t.title}</button>)}
      </div>
      {practice.exercises.map((e) => (
        <article key={e.n} className="card">
          <h3 className="h3">Ejercicio {e.n}. {e.title}</h3>
          <p className="qpts">{isOff(e) ? 'Oculto: los alumnos no lo ven y no cuenta en las métricas.' : 'Visible para los alumnos.'}</p>
          <div className="row-actions">
            <button type="button" className={`btn small ${isOff(e) ? '' : 'ghost'}`} disabled={busy} onClick={() => toggle(e)}>{isOff(e) ? 'Mostrar' : 'Ocultar'}</button>
          </div>
        </article>
      ))}
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </>
  )
}
