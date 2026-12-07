// Panel docente. Cuatro solapas: Progreso, Notas, Alumnos (registro de ingresos) y Ajustes (Ejercicios, Material, Roles, Estructura y Familias).
// Esta pantalla no protege nada por sí sola: el acceso a los datos lo controlan las reglas de Firestore.
import { useState } from 'react'
import Notice from '../shared/Notice'
import Empty from '../shared/Empty'
import Dialog from '../shared/Dialog'
import { Chart } from '../shared/Icons'
import Activity from '../intensificacion/engine/Activity'
import { unpack } from '../firebase/privateMaterial'
import { useAccount, backend } from './store'
import { fmtDate, readPrivateFile, matchesSearch, sortStudents, inactiveSince, STUDENT_SORTS, INACTIVITY_FILTERS } from './logic'
import { ClassProgress, Roster } from './ClassProgress'
import { GROUPS } from './groups'
import { cleanIntensifica, groupId } from './access'
import Exercises from './Exercises'
import Scores, { unreadOf } from './Scores'
import RolesPanel from './RolesPanel'
import EstructuraPanel from './EstructuraPanel'
import FamiliasPanel from './FamiliasPanel'
import CodigosPanel from './CodigosPanel'
import FamiliasPorAprobar from './FamiliasPorAprobar'
import { isPending, pendingStudents } from './aprobacion'
import { useLoad, Status, downloadCsv, groupName } from './common'

function History({ uid }) {
  const { data, error, reload } = useLoad('listEvents', uid)
  if (!data) return <Status error={error} reload={reload} />
  return (
    <ul className="slist">
      {data.map((e) => <li key={e.id}><span>{e.type === 'pdf' ? `PDF · ${e.label}` : 'Ingreso'}</span><strong>{fmtDate(e.at)}</strong></li>)}
      {data.length === 100 && <li><span>Se muestran los últimos 100 movimientos.</span></li>}
    </ul>
  )
}

// Curso actual del alumno y materias que intensifica. Solo lo cambia el docente: el alumno ve su curso y,
// además, el material de los cursos que se marquen acá.
function GroupsEditor({ s, onSaved }) {
  const own = groupId(s)
  const [current, setCurrent] = useState(own)
  const [extra, setExtra] = useState(cleanIntensifica(s.intensifica || [], own))
  const [note, setNote] = useState(null)
  const toggle = (id) => setExtra((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]))
  const save = async () => {
    const [course, section] = current.split('-')
    setNote({ tone: 'info', text: 'Guardando…' })
    try {
      await (await backend()).setStudentGroups(s.uid, { course, section, intensifica: cleanIntensifica(extra, current) })
      setNote({ tone: 'success', text: 'Guardado. El alumno lo ve al abrir o recargar la página.' })
      onSaved()
    } catch {
      setNote({ tone: 'error', text: 'No se pudo guardar. Volvé a intentar.' })
    }
  }
  return (
    <fieldset className="fields">
      <legend>Curso y materias que intensifica</legend>
      <label className="field"><span>Curso actual</span>
        <select value={current} onChange={(e) => { setCurrent(e.target.value); setExtra((l) => l.filter((x) => x !== e.target.value)) }}>
          {GROUPS.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
        </select>
      </label>
      <p className="qpts">Materias de otros años que puede abrir (incluido su Examen 2, si lo habilitaste para ese curso):</p>
      {GROUPS.filter((g) => g.id !== current).map((g) => (
        <label key={g.id} className="check"><input type="checkbox" checked={extra.includes(g.id)} onChange={() => toggle(g.id)} /> {g.label}</label>
      ))}
      <button type="button" className="btn small" onClick={save}>Guardar curso y materias</button>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </fieldset>
  )
}

const PAGE = 25 // tarjetas que se muestran de a tandas: con cientos de alumnos, una lista infinita no se puede usar

// Alumnos registrados que esperan el visto bueno: hasta que el docente los aprueba no ven nada.
function Approvals({ students, onDone }) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const waiting = pendingStudents(students)
  if (!waiting.length) return null
  const approve = async (list) => {
    setBusy(true); setFailed(false)
    try { const b = await backend(); await Promise.all(list.map((s) => b.setStudentEstado(s.uid, 'aprobado'))); onDone() } catch { setFailed(true) }
    setBusy(false)
  }
  return (
    <section aria-labelledby="aprobar-titulo">
      <h2 className="h3" id="aprobar-titulo">Esperan tu aprobación ({waiting.length})</h2>
      {failed && <Notice tone="error">No se pudo aprobar. Volvé a intentar.</Notice>}
      {waiting.map((s) => (
        <article key={s.uid} className="card">
          <h3 className="h3">{s.name}</h3>
          <p className="qpts">{s.email} · {groupName(s)}</p>
          <button type="button" className="btn" disabled={busy} onClick={() => approve([s])}>Aprobar como alumno</button>
        </article>
      ))}
      {waiting.length > 1 && <button type="button" className="btn ghost" disabled={busy} onClick={() => approve(waiting)}>Aprobar a los {waiting.length}</button>}
    </section>
  )
}

function Students() {
  const { data, error, reload } = useLoad('listStudents')
  const [group, setGroup] = useState('')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('nombre')
  const [since, setSince] = useState('')
  const [shown, setShown] = useState(PAGE)
  const [open, setOpen] = useState(null)
  const [remove, setRemove] = useState(null)
  const [failed, setFailed] = useState(false)
  if (!data) return <Status error={error} reload={reload} />
  if (!data.length) return <Empty icon={<Chart />} title="Todavía no hay alumnos registrados">Cuando alguien cree su cuenta, va a aparecer acá.</Empty>

  const groups = [...new Set(data.map(groupName))].sort()
  const list = sortStudents(data.filter((s) => (!group || groupName(s) === group) && matchesSearch(s, search) && inactiveSince(s, since)), sort)
  const visible = list.slice(0, shown)
  const change = (set) => (e) => { set(e.target.value); setShown(PAGE) }
  const download = () => downloadCsv('registro-alumnos.csv', [['Alumno', 'Email', 'Curso', 'Ingresos', 'Último ingreso', 'Clics en PDF'],
    ...list.map((s) => [s.name, s.email, groupName(s), s.visits, fmtDate(s.lastVisitAt), s.pdfClicks])])

  return (
    <>
      <Approvals students={data} onDone={reload} />
      <div className="fields">
        <label className="field"><span>Buscar alumno</span>
          <input type="search" placeholder="Nombre o email" value={search} onChange={change(setSearch)} />
        </label>
        <label className="field"><span>Curso</span>
          <select value={group} onChange={change(setGroup)}>
            <option value="">Todos</option>
            {groups.map((g) => <option key={g}>{g}</option>)}
          </select>
        </label>
        <label className="field"><span>Ordenar por</span>
          <select value={sort} onChange={change(setSort)}>{STUDENT_SORTS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
        </label>
        <label className="field"><span>Actividad</span>
          <select value={since} onChange={change(setSince)}>{INACTIVITY_FILTERS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
        </label>
      </div>
      <p className="qpts" role="status">{list.length > visible.length ? `Mostrando ${visible.length} de ${list.length} alumnos` : `${list.length} ${list.length === 1 ? 'alumno' : 'alumnos'}`}</p>
      {failed && <Notice tone="error">No se pudo borrar el registro. Volvé a intentar.</Notice>}
      {list.length === 0 && <Notice tone="info">No hay alumnos que coincidan. Probá con otro nombre o elegí «Todos» los cursos.</Notice>}
      {visible.map((s) => (
        <article key={s.uid} className="card">
          <h3 className="h3">{s.name}{s.prueba && <> <span className="status-chip">Cuenta de prueba</span></>}{isPending(s) && <> <span className="status-chip">Pendiente</span></>}</h3>
          <p className="qpts">{s.email} · {groupName(s)}</p>
          {s.intensifica?.length > 0 && <p className="qpts">Intensifica: {s.intensifica.map((id) => GROUPS.find((g) => g.id === id)?.label || id).join(', ')}</p>}
          <dl className="counts">
            <div><dt>Ingresos</dt><dd>{s.visits}</dd></div>
            <div><dt>Clics en PDF</dt><dd>{s.pdfClicks}</dd></div>
            <div><dt>Último ingreso</dt><dd>{fmtDate(s.lastVisitAt)}</dd></div>
          </dl>
          <button type="button" className="link" aria-expanded={open === s.uid} onClick={() => setOpen(open === s.uid ? null : s.uid)}>{open === s.uid ? 'Ocultar detalle' : 'Ver detalle'}</button>
          {open === s.uid && <><GroupsEditor key={`${s.uid}-${groupId(s)}`} s={s} onSaved={reload} /><History uid={s.uid} /><button type="button" className="link" onClick={() => setRemove(s)}>Borrar su registro</button></>}
        </article>
      ))}
      {list.length > visible.length && <button type="button" className="btn ghost" onClick={() => setShown((n) => n + PAGE)}>Mostrar {Math.min(PAGE, list.length - visible.length)} más</button>}
      <div className="footer">
        <button type="button" className="btn" disabled={!list.length} onClick={download}>Descargar planilla (CSV)</button>
        <button type="button" className="btn ghost" onClick={reload}>Actualizar</button>
      </div>
      {remove && (
        <Dialog title="¿Borrar el registro?" confirmLabel="Sí, borrar" onCancel={() => setRemove(null)}
          onConfirm={async () => {
            const { uid } = remove
            setRemove(null)
            try { await (await backend()).deleteStudent(uid); setFailed(false); reload() } catch { setFailed(true) }
          }}>
          Se borran los datos y el historial de {remove.name}. No se puede deshacer. Su cuenta de ingreso se elimina aparte, desde Firebase.
        </Dialog>
      )}
    </>
  )
}

function PrivateExams() {
  const { data, error, reload } = useLoad('listPrivate')
  const [current, setCurrent] = useState(null)
  const [note, setNote] = useState(null)
  const [ask, setAsk] = useState(null)
  const upload = async (file) => {
    if (!file) return
    setNote({ tone: 'info', text: 'Subiendo…' })
    try {
      const exams = readPrivateFile(await file.text())
      await (await backend()).savePrivate(exams)
      setNote({ tone: 'success', text: `Se cargaron ${exams.length} exámenes. Lo que ya habías habilitado sigue igual.` })
      reload()
    } catch {
      setNote({ tone: 'error', text: 'No se pudo cargar. Revisá que sea el archivo de material privado.' })
    }
  }
  const release = async (exam, released) => {
    setAsk(null)
    try {
      await (await backend()).setReleased(exam.id, released)
      setNote({ tone: 'success', text: released ? `Examen 2 de ${exam.label}: habilitado para los alumnos.` : `Examen 2 de ${exam.label}: oculto, solo lo ves vos.` })
      reload()
    } catch {
      setNote({ tone: 'error', text: 'No se pudo cambiar. Volvé a intentar.' })
    }
  }

  if (current) {
    return (
      <>
        <button type="button" className="btn ghost" onClick={() => setCurrent(null)}>← Volver al material</button>
        <h2>{current.exam.label} · Examen 2</h2>
        <Activity key={current.exam.id} activity={current.activity} course={current.exam.course} term={current.exam.term} />
      </>
    )
  }
  if (!data) return <Status error={error} reload={reload} />
  return (
    <>
      <p className="qpts">El Examen 2 lo ves solo vos. Cuando decidas, lo habilitás para el curso: el alumno lo abre desde su cuatrimestre y sus resultados se suman al panel. Podés ocultarlo de nuevo cuando quieras.</p>
      {data.length === 0 && <Notice tone="info">Elegí el archivo «material-privado-examen2.json». Se carga una sola vez.</Notice>}
      {[...data].sort((a, b) => a.id.localeCompare(b.id)).map((exam) => (
        <article key={exam.id} className="card">
          <h3 className="h3">{exam.label}</h3>
          <p className="qpts">{exam.released ? 'Visible para los alumnos de este curso.' : 'Solo lo ves vos.'}</p>
          <div className="row-actions">
            <button type="button" className="btn small" onClick={() => setCurrent({ exam, activity: unpack(exam.json) })}>Abrir Examen 2</button>
            {exam.released
              ? <button type="button" className="btn small ghost" onClick={() => release(exam, false)}>Ocultar a los alumnos</button>
              : <button type="button" className="btn small ghost" disabled={!exam.audience?.length} onClick={() => setAsk(exam)}>Habilitar para los alumnos</button>}
          </div>
        </article>
      ))}
      <label className="btn ghost upload">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M5 20h14" /></svg>
        {data.length ? 'Reemplazar desde un archivo' : 'Cargar archivo'}
        <input className="sr-only" type="file" accept=".json,application/json" onChange={(e) => { upload(e.target.files[0]); e.target.value = '' }} />
      </label>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
      {ask && (
        <Dialog title="¿Habilitar el Examen 2?" confirmLabel="Sí, habilitar" onCancel={() => setAsk(null)} onConfirm={() => release(ask, true)}>
          Los alumnos de {ask.course} van a poder abrir el Examen 2 de {ask.term}. Puede verse el contenido del examen en el navegador, igual que el Examen 1. Después lo podés ocultar.
        </Dialog>
      )}
    </>
  )
}

// Ajustes: lo que se toca de vez en cuando (ejercicios, material de examen y roles), junto en una sola solapa.
const SETTINGS = [['ejercicios', 'Ejercicios'], ['material', 'Material'], ['roles', 'Roles'], ['estructura', 'Estructura'], ['familias', 'Familias'], ['codigos', 'Códigos de ingreso'], ['aprobar', 'Aprobar familias']]

function Settings() {
  const [section, setSection] = useState('ejercicios')
  return (
    <>
      <div className="tabs" role="group" aria-label="Ajustes">
        {SETTINGS.map(([id, label]) => <button key={id} type="button" aria-pressed={section === id} onClick={() => setSection(id)}>{label}</button>)}
      </div>
      {section === 'ejercicios' ? <Exercises /> : section === 'roles' ? <RolesPanel /> : section === 'estructura' ? <EstructuraPanel /> : section === 'familias' ? <FamiliasPanel /> : section === 'codigos' ? <CodigosPanel /> : section === 'aprobar' ? <FamiliasPorAprobar /> : <PrivateExams />}
    </>
  )
}

export default function Teacher() {
  const { status, user, teacher, scores } = useAccount()
  const logout = async () => {
    await (await backend()).logout()
    window.location.hash = '#/'
  }
  const [tab, setTab] = useState('progreso')
  const unread = unreadOf(scores).length
  if (status === 'loading') return <p className="narrow" role="status">Cargando…</p>
  if (!teacher) {
    return <Empty icon={<Chart />} title="Esta sección es solo para el docente" action={<a className="btn" href="#/cuenta">Ir a mi cuenta</a>}>Ingresá con la cuenta docente.</Empty>
  }
  return (
    <>
      <header className="hero"><h1>Panel docente</h1></header>
      <div className="session">
        <span>{user.email}</span>
        <button type="button" className="btn small ghost" onClick={logout}>Cerrar sesión</button>
      </div>
      {unread > 0 && tab !== 'notas' && (
        <div className="narrow">
          <Notice tone="info">Tenés {unread} {unread === 1 ? 'examen corregido nuevo' : 'exámenes corregidos nuevos'}. <button type="button" className="link" onClick={() => setTab('notas')}>Ver notas</button></Notice>
        </div>
      )}
      <div className={tab === 'progreso' ? 'wide-panel' : 'narrow'}>
        <div className="modes" role="group" aria-label="Sección del panel">
          {[['progreso', 'Progreso'], ['notas', unread ? `Notas (${unread})` : 'Notas'], ['alumnos', 'Alumnos'], ['ajustes', 'Ajustes']].map(([id, label]) => (
            <button key={id} type="button" aria-pressed={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{label}</button>
          ))}
        </div>
        {tab === 'progreso' ? <ClassProgress /> : tab === 'notas' ? <Scores /> : tab === 'alumnos' ? <><Roster /><Students /></> : <Settings />}
      </div>
    </>
  )
}
