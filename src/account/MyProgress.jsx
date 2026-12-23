// Progreso del propio alumno, en dos vistas: «En el año» (las notas de cada materia que el docente autorizó) y «En la
// intensificación» (la práctica y los exámenes). Las notas las controlan las reglas (candado «miniBoletin»).
import { useState } from 'react'
import { MiniBoletinView } from './MisNotas'
import Cargando from '../shared/Cargando'
import Notice from '../shared/Notice'
import { useLoad, Status } from './common'
import { GROUPS } from './groups'
import { termReport, hasActivity, examen2Id, extraText, WEAK_BELOW } from './progressData'
import { unpack } from '../firebase/privateMaterial'
import { useAccount } from './store'
import { allowedGroups } from './access'

function Term({ group, term, progress }) {
  // El Examen 2 suma solo si el docente lo habilitó para este curso.
  const exam2 = useLoad('getReleased', examen2Id(term))
  if (exam2.data === null && !exam2.error) return <article className="card"><Cargando /></article>
  const report = termReport(term, progress, exam2.data ? [unpack(exam2.data.json)] : [])
  return (
    <article className="card">
      <h2 className="h3">{group.label} · {term.title}</h2>
      <p className="qpts">Avance: {report.advance}% de los ítems{report.total.done > 0 && ` · Aciertos: ${report.total.pct}%`}</p>
      {report.topics.map((t) => (
        <div key={t.n} className="srow">
          <div className="brow"><span>{t.title}</span><strong>{t.done ? `${t.pct}%` : '—'}</strong></div>
          <div className="bar small"><div className={`fill ${t.level === 'reforzar' ? 'low' : t.level === 'bien' ? 'good' : 'mid'}`} style={{ width: `${t.pct || 0}%` }} /></div>
          <span className={`qpts ${t.level === 'reforzar' ? 'weak' : ''}`}>
            {t.done ? `${t.ok} de ${t.done} bien · ${t.level === 'reforzar' ? 'Conviene reforzar' : t.level === 'bien' ? 'Vas bien' : 'Resolvé más para evaluar'}` : extraText(t) ? 'Todavía sin respuestas propias' : 'Sin resolver todavía'}
            {extraText(t) && ` · ${extraText(t)}`}
          </span>
        </div>
      ))}
      <a className="btn small" href={`#/intensificacion/${group.course}/${group.section}`}>Practicar</a>
    </article>
  )
}

export default function MyProgress() {
  const { user, profile, teacher } = useAccount()
  if (!user || teacher || !profile) {
    return <div className="narrow"><Notice tone="info">{teacher ? 'El progreso de tus alumnos está en el panel docente.' : 'Ingresá para ver tu progreso.'}</Notice></div>
  }
  return <Mine uid={user.uid} profile={profile} />
}

const VISTAS = [['anio', 'En el año'], ['intensificacion', 'En la intensificación']]

function Mine({ uid, profile }) {
  const [vista, setVista] = useState('anio')
  const { data, error, reload } = useLoad('getProgress', uid)
  // El curso propio y las materias que el docente habilitó; además, cualquier otro material en el que haya
  // practicado antes. 5.º A y B comparten material.
  const allowed = allowedGroups(profile)
  const shown = !data ? [] : GROUPS.flatMap((group) => group.terms
    .filter((term) => allowed.has(group.id) || (group.course !== profile.course && hasActivity(term, data) && !(group.course === '5' && group.section === 'B')))
    .map((term) => ({ group, term })))
  return (
    <>
      <header className="hero"><h1>Mi progreso</h1><p className="sub">{profile.name}</p></header>
      <div className="narrow">
        <div className="modes" role="group" aria-label="Qué progreso ver">
          {VISTAS.map(([id, texto]) => <button key={id} type="button" aria-pressed={vista === id} className={vista === id ? 'on' : ''} onClick={() => setVista(id)}>{texto}</button>)}
        </div>
        {vista === 'anio' ? <MiniBoletinView uid={uid} /> : !data ? <Status error={error} reload={reload} /> : (
          <>
            <p className="qpts">En la práctica cuenta tu primera comprobación de cada ítem; con «Empezar de nuevo» podés intentarlo otra vez. En cada examen cuenta la primera vez que lo corregís. Los ítems con ayuda o sin responder no entran en el porcentaje de aciertos. «Conviene reforzar» aparece con menos de {WEAK_BELOW}% de aciertos.</p>
            {shown.map(({ group, term }) => <Term key={`${group.id}-${term.id}`} group={group} term={term} progress={data} />)}
          </>
        )}
      </div>
    </>
  )
}
