// Panel docente: puntajes de los exámenes. Los nuevos aparecen solos y quedan marcados hasta que se leen.
import { useState } from 'react'
import Notice from '../shared/Notice'
import Empty from '../shared/Empty'
import { Chart } from '../shared/Icons'
import { useAccount, backend, retryScores } from './store'
import { fmtDate } from './logic'
import { useLoad, Status, downloadCsv, groupName } from './common'
import { useIntensifican } from './useIntensifican'
import { QuienesFiltro } from './QuienesFiltro'
import { intensificaAlgo, deudaDeAlumno, textoDeuda, resultadoPlanilla, textoResultado, QUIENES_POR_DEFECTO } from './intensificanLogic'

export const unreadOf = (scores) => (scores || []).filter((s) => !s.read)

export default function Scores() {
  const { scores, scoresError } = useAccount()
  const students = useLoad('listStudents')
  const intens = useIntensifican()
  const [group, setGroup] = useState('')
  const [quienes, setQuienes] = useState(QUIENES_POR_DEFECTO)
  const [failed, setFailed] = useState(false)
  if (scoresError) return <Status error reload={retryScores} />
  if (!scores || !students.data || intens.loading) return <Status error={students.error} reload={students.reload} />

  const byUid = Object.fromEntries(students.data.map((s) => [s.uid, s]))
  const info = (uid) => {
    const s = byUid[uid]
    const deuda = textoDeuda(deudaDeAlumno(uid, intens.deudas))
    const plan = textoResultado(resultadoPlanilla(uid, intens.planillas, { anio: intens.anio }))
    return { intensifica: !!s && intensificaAlgo(s, intens.deudas), deuda, plan }
  }
  const rows = scores.map((s) => ({ ...s, ...info(s.uid), name: (byUid[s.uid]?.name || 'Alumno sin perfil') + (byUid[s.uid]?.prueba ? ' (prueba)' : ''), group: byUid[s.uid] ? groupName(byUid[s.uid]) : '—' }))
    .sort((a, b) => (b.at || 0) - (a.at || 0))
  // Quiénes: «Intensifican» (habilitados o con Matemática adeudada), «Todo el curso» (todos los que rindieron) y
  // «Sin ingresar»: los que intensifican y todavía no corrigieron ningún examen.
  const conExamen = new Set(scores.map((s) => s.uid))
  const sinExamen = students.data.filter((s) => !s.prueba && intensificaAlgo(s, intens.deudas) && !conExamen.has(s.uid))
    .map((s) => ({ uid: s.uid, name: s.name, group: groupName(s), ...info(s.uid) })).sort((a, b) => a.name.localeCompare(b.name, 'es'))
  const base = quienes === 'sin' ? [] : quienes === 'curso' ? rows : rows.filter((r) => r.intensifica)
  const groups = [...new Set([...rows, ...sinExamen].map((r) => r.group))].sort()
  const list = base.filter((r) => !group || r.group === group)
  const sinList = sinExamen.filter((r) => !group || r.group === group)
  const read = async (items) => {
    setFailed(false)
    try { await (await backend()).markScoresRead(items) } catch { setFailed(true) }
  }
  const download = () => downloadCsv(`notas-${quienes}.csv`, [['Alumno', 'Curso', 'Examen', 'Puntaje (sobre 100)', 'Ítems bien', 'Ítems', 'Corregido', 'Vio su puntaje', 'Matemática adeudada', 'Planilla'],
    ...list.map((r) => [r.name, r.group, r.label, r.score, r.ok, r.total, fmtDate(r.at), r.seenAt ? fmtDate(r.seenAt) : 'No', r.deuda, r.plan]),
    ...sinList.map((r) => [r.name, r.group, 'Sin examen corregido', '', '', '', '', '', r.deuda, r.plan])])

  return (
    <>
      <QuienesFiltro value={quienes} onChange={setQuienes} />
      <label className="field"><span>Curso</span>
        <select value={group} onChange={(e) => setGroup(e.target.value)}>
          <option value="">Todos</option>
          {groups.map((g) => <option key={g}>{g}</option>)}
        </select>
      </label>
      <p className="qpts">Puntaje de la primera corrección de cada examen. Lo calcula la app en el dispositivo del alumno: sirve de seguimiento; revisalo antes de usarlo como calificación.</p>
      {failed && <Notice tone="error">No se pudo marcar como leída. Volvé a intentar.</Notice>}
      {unreadOf(list).length > 0 && <button type="button" className="btn small ghost" onClick={() => read(unreadOf(list))}>Marcar todas como leídas</button>}
      {!scores.length && quienes !== 'sin' && <Empty icon={<Chart />} title="Todavía no hay exámenes corregidos">Cuando un alumno corrija un examen, va a aparecer acá.</Empty>}
      {scores.length > 0 && quienes === 'intensifican' && list.length === 0 && <Notice tone="info">Ninguno de los que intensifican corrigió un examen todavía. Mirá «Todo el curso» o «Sin ingresar».</Notice>}
      {quienes === 'intensifican' && unreadOf(rows).length > unreadOf(list).length && (
        <Notice tone="info">Hay {unreadOf(rows).length - unreadOf(list).length} {unreadOf(rows).length - unreadOf(list).length === 1 ? 'examen nuevo' : 'exámenes nuevos'} de alumnos que no intensifican. <button type="button" className="link" onClick={() => setQuienes('curso')}>Ver todo el curso</button></Notice>
      )}
      {intens.parcial && <Notice tone="warn">No pude leer todas las notas del boletín: «Intensifican» muestra solo a los que habilitaste.</Notice>}
      {list.map((r) => (
        <article key={`${r.uid}-${r.id}`} className={`card score-row ${r.read ? '' : 'new'}`}>
          <h3 className="h3">{r.name}: {r.score} / 100</h3>
          <p className="qpts">{r.label}</p>
          <p className="qpts">{r.group} · {r.ok} de {r.total} ítems bien · {fmtDate(r.at)} · {r.seenAt ? 'Ya vio su puntaje' : 'Todavía no vio su puntaje'}</p>
          {(r.deuda || r.plan) && <p className="qpts">{[r.deuda, r.plan && `Planilla · ${r.plan}`].filter(Boolean).join(' · ')}</p>}
          {!r.read && <button type="button" className="link" onClick={() => read([r])}>Marcar como leída (nueva)</button>}
        </article>
      ))}
      {quienes === 'sin' && (
        <>
          <h3 className="h3">Intensifican y todavía no corrigieron ningún examen ({sinList.length})</h3>
          {sinList.length === 0 ? <Notice tone="info">Todos los que intensifican ya corrigieron al menos un examen.</Notice>
            : <ul className="slist">{sinList.map((r) => <li key={r.uid}><span>{r.name}<br /><span className="qpts">{r.group}{r.deuda ? ` · ${r.deuda}` : ''}</span></span></li>)}</ul>}
        </>
      )}
      <div className="footer"><button type="button" className="btn" disabled={!list.length && !sinList.length} onClick={download}>Descargar notas (CSV)</button></div>
    </>
  )
}
