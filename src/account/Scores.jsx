// Panel docente: puntajes de los exámenes. Los nuevos aparecen solos y quedan marcados hasta que se leen.
import { useState } from 'react'
import Notice from '../shared/Notice'
import Empty from '../shared/Empty'
import { Chart } from '../shared/Icons'
import { useAccount, backend, retryScores } from './store'
import { fmtDate } from './logic'
import { useLoad, Status, downloadCsv, groupName } from './common'

export const unreadOf = (scores) => (scores || []).filter((s) => !s.read)

export default function Scores() {
  const { scores, scoresError } = useAccount()
  const students = useLoad('listStudents')
  const [group, setGroup] = useState('')
  const [failed, setFailed] = useState(false)
  if (scoresError) return <Status error reload={retryScores} />
  if (!scores || !students.data) return <Status error={students.error} reload={students.reload} />
  if (!scores.length) return <Empty icon={<Chart />} title="Todavía no hay exámenes corregidos">Cuando un alumno corrija un examen, va a aparecer acá.</Empty>

  const byUid = Object.fromEntries(students.data.map((s) => [s.uid, s]))
  const rows = scores.map((s) => ({ ...s, name: (byUid[s.uid]?.name || 'Alumno sin perfil') + (byUid[s.uid]?.prueba ? ' (prueba)' : ''), group: byUid[s.uid] ? groupName(byUid[s.uid]) : '—' }))
    .sort((a, b) => (b.at || 0) - (a.at || 0))
  const groups = [...new Set(rows.map((r) => r.group))].sort()
  const list = rows.filter((r) => !group || r.group === group)
  const read = async (items) => {
    setFailed(false)
    try { await (await backend()).markScoresRead(items) } catch { setFailed(true) }
  }
  const download = () => downloadCsv('notas.csv', [['Alumno', 'Curso', 'Examen', 'Puntaje (sobre 100)', 'Ítems bien', 'Ítems', 'Corregido', 'Vio su puntaje'],
    ...list.map((r) => [r.name, r.group, r.label, r.score, r.ok, r.total, fmtDate(r.at), r.seenAt ? fmtDate(r.seenAt) : 'No'])])

  return (
    <>
      <label className="field"><span>Curso</span>
        <select value={group} onChange={(e) => setGroup(e.target.value)}>
          <option value="">Todos</option>
          {groups.map((g) => <option key={g}>{g}</option>)}
        </select>
      </label>
      <p className="qpts">Puntaje de la primera corrección de cada examen. Lo calcula la app en el dispositivo del alumno: sirve de seguimiento; revisalo antes de usarlo como calificación.</p>
      {failed && <Notice tone="error">No se pudo marcar como leída. Volvé a intentar.</Notice>}
      {unreadOf(list).length > 0 && <button type="button" className="btn small ghost" onClick={() => read(unreadOf(list))}>Marcar todas como leídas</button>}
      {list.map((r) => (
        <article key={`${r.uid}-${r.id}`} className={`card score-row ${r.read ? '' : 'new'}`}>
          <h3 className="h3">{r.name}: {r.score} / 100</h3>
          <p className="qpts">{r.label}</p>
          <p className="qpts">{r.group} · {r.ok} de {r.total} ítems bien · {fmtDate(r.at)} · {r.seenAt ? 'Ya vio su puntaje' : 'Todavía no vio su puntaje'}</p>
          {!r.read && <button type="button" className="link" onClick={() => read([r])}>Marcar como leída (nueva)</button>}
        </article>
      ))}
      <div className="footer"><button type="button" className="btn" disabled={!list.length} onClick={download}>Descargar notas (CSV)</button></div>
    </>
  )
}
