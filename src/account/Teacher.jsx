// Panel docente. Cinco solapas: Progreso y Notas (de quienes intensifican, con filtro), Planilla (de intensificación), Alumnos (registro de ingresos; la lista de alumnos esperados por email,
// anterior al QR, va al final) y Ajustes (Ejercicios, Material, Roles, Estructura, Familias, Códigos, Aprobar familias e Historial).
// Esta pantalla no protege nada por sí sola: el acceso a los datos lo controlan las reglas de Firestore.
import { TITULO_ANIO } from '../anio/nombre'
import { useState } from 'react'
import Notice from '../shared/Notice'
import Empty from '../shared/Empty'
import Dialog from '../shared/Dialog'
import Skeleton from '../shared/Skeleton'
import { Chart, Chevron } from '../shared/Icons'
import Activity from '../intensificacion/engine/Activity'
import { unpack } from '../firebase/privateMaterial'
import { useAccount, backend } from './store'
import { fmtDate, readPrivateFile, matchesSearch, sortStudents, inactiveSince, studentMeta, activeFilters, STUDENT_SORTS, INACTIVITY_FILTERS } from './logic'
import { ClassProgress, Roster } from './ClassProgress'
import { GROUPS } from './groups'
import { cleanIntensifica, groupId } from './access'
import Exercises from './Exercises'
import AventuraPanel from './AventuraPanel'
import Resumen from './Resumen'
import TuAnioPanel from './TuAnioPanel'
import Scores, { unreadOf } from './Scores'
import { PlanillaPanel } from './Planillas'
import RolesPanel from './RolesPanel'
import EstructuraPanel from './EstructuraPanel'
import HistorialPanel from './HistorialPanel'
import RespaldoPanel from './RespaldoPanel'
import CicloPanel from './CicloPanel'
import FamiliasPanel from './FamiliasPanel'
import CodigosPanel from './CodigosPanel'
import FamiliasPorAprobar from './FamiliasPorAprobar'
import BarraSesion from './BarraSesion'
import { isPending, isBaja, pendingStudents } from './aprobacion'
import BorrarCuenta from './BorrarCuenta'
import { useLoad, Status, downloadCsv, groupName } from './common'

const HISTORY_SHORT = 5 // en el detalle de cada alumno: los últimos movimientos, y el resto a pedido

function History({ uid }) {
  const { data, error, reload } = useLoad('listEvents', uid)
  const [all, setAll] = useState(false)
  if (!data) return <Status error={error} reload={reload} />
  if (!data.length) return <p className="qpts">Todavía no hay ingresos registrados.</p>
  const shown = all ? data : data.slice(0, HISTORY_SHORT)
  return (
    <>
      <ul className="slist">
        {shown.map((e) => <li key={e.id}><span>{e.type === 'pdf' ? `PDF · ${e.label}` : 'Ingreso'}</span><strong>{fmtDate(e.at)}</strong></li>)}
        {all && data.length === 100 && <li><span>Se muestran los últimos 100 movimientos.</span></li>}
      </ul>
      {data.length > HISTORY_SHORT && <button type="button" className="link" onClick={() => setAll(!all)}>{all ? 'Ver menos' : `Ver los ${data.length} movimientos`}</button>}
    </>
  )
}

// Curso actual del alumno y materias que intensifica. Solo lo cambia el docente: el alumno ve su curso y,
// además, el material de los cursos que se marquen acá.
function GroupsEditor({ s, onSaved }) {
  const own = groupId(s)
  const [name, setName] = useState(s.name)
  const [current, setCurrent] = useState(own)
  const [extra, setExtra] = useState(cleanIntensifica(s.intensifica || [], own))
  const [note, setNote] = useState(null)
  const toggle = (id) => setExtra((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]))
  const save = async () => {
    const [course, section] = current.split('-')
    setNote({ tone: 'info', text: 'Guardando…' })
    try {
      await (await backend()).setStudentGroups(s.uid, { name: name.trim(), course, section, intensifica: cleanIntensifica(extra, current) })
      setNote({ tone: 'success', text: 'Guardado. El alumno lo ve al abrir o recargar la página.' })
      onSaved()
    } catch {
      setNote({ tone: 'error', text: 'No se pudo guardar. Volvé a intentar.' })
    }
  }
  return (
    <fieldset className="fields">
      <legend>Nombre, curso y materias que intensifica</legend>
      <label className="field"><span>Nombre y apellido</span><input type="text" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className="field"><span>Curso actual</span>
        <select value={current} onChange={(e) => { setCurrent(e.target.value); setExtra((l) => l.filter((x) => x !== e.target.value)) }}>
          {GROUPS.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
        </select>
      </label>
      <p className="qpts">Materias de otros años que puede abrir (incluido su Examen 2, si lo habilitaste para ese curso):</p>
      <div className="check-grid">
        {GROUPS.filter((g) => g.id !== current).map((g) => (
          <label key={g.id} className="check"><input type="checkbox" checked={extra.includes(g.id)} onChange={() => toggle(g.id)} /> {g.label}</label>
        ))}
      </div>
      <button type="button" className="btn small" onClick={save}>Guardar cambios</button>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </fieldset>
  )
}

const PAGE = 25 // filas que se muestran de a tandas: con cientos de alumnos, una lista infinita no se puede usar

// Alumnos registrados que esperan el visto bueno: hasta que el docente los aprueba no ven nada.
// Una fila por alumno con el botón en línea; «Aprobar a los N» queda arriba para no tener que bajar.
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
    <section className="card approvals" aria-labelledby="aprobar-titulo">
      <div className="section-head">
        <h2 className="h3" id="aprobar-titulo">Esperan tu aprobación ({waiting.length})</h2>
        {waiting.length > 1 && <button type="button" className="btn small" disabled={busy} onClick={() => approve(waiting)}>Aprobar a los {waiting.length}</button>}
      </div>
      {failed && <Notice tone="error">No se pudo aprobar. Volvé a intentar.</Notice>}
      <ul className="people">
        {waiting.map((s) => (
          <li key={s.uid} className="person-row">
            <span className="person-text">
              <strong>{s.name}{s.prueba ? ' (prueba)' : ''}</strong>
              <span className="person-meta">{groupName(s)} · {s.email}</span>
            </span>
            <button type="button" className="btn small ghost" disabled={busy} aria-label={`Aprobar a ${s.name} como alumno`} onClick={() => approve([s])}>Aprobar</button>
          </li>
        ))}
      </ul>
    </section>
  )
}

// Lista de alumnos. En el celular (375 px) cada alumno es una fila de dos renglones (nombre y «curso · ingresos ·
// último ingreso») y los filtros se pliegan detrás de un botón; el email, los clics en PDF y la edición quedan en el
// detalle, que se abre tocando la fila. Mismo criterio que «Mis cursos»: menos aire y lo secundario a un toque.
function Students() {
  const { data, error, reload } = useLoad('listStudents')
  const [group, setGroup] = useState('')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('nombre')
  const [since, setSince] = useState('')
  const [filters, setFilters] = useState(false)
  const [shown, setShown] = useState(PAGE)
  const [open, setOpen] = useState(null)
  const [remove, setRemove] = useState(null)
  const [failed, setFailed] = useState(false)
  if (!data) return <Status error={error} reload={reload} />
  if (!data.length) return <Empty icon={<Chart />} title="Todavía no hay alumnos registrados">Cuando alguien cree su cuenta, va a aparecer acá.</Empty>

  const groups = [...new Set(data.map(groupName))].sort()
  const list = sortStudents(data.filter((s) => (!group || groupName(s) === group) && matchesSearch(s, search) && inactiveSince(s, since)), sort)
  const visible = list.slice(0, shown)
  const active = activeFilters({ group, sort, since })
  const change = (set) => (e) => { set(e.target.value); setShown(PAGE) }
  const clear = () => { setGroup(''); setSort('nombre'); setSince(''); setShown(PAGE) }
  const toggle = async (s) => {
    try { await (await backend()).setStudentEstado(s.uid, isBaja(s) ? 'aprobado' : 'baja'); setFailed(false); reload() } catch { setFailed(true) }
  }
  const download = () => downloadCsv('registro-alumnos.csv', [['Alumno', 'Email', 'Curso', 'Ingresos', 'Último ingreso', 'Clics en PDF'],
    ...list.map((s) => [s.name, s.email, groupName(s), s.visits, fmtDate(s.lastVisitAt), s.pdfClicks])])

  return (
    <>
      <Approvals students={data} onDone={reload} />
      <div className="toolbar">
        <label className="field grow"><span className="sr-only">Buscar alumno</span>
          <input type="search" placeholder="Buscar por nombre o email" value={search} onChange={change(setSearch)} />
        </label>
        <button type="button" className={`btn small ghost show-sm${active ? ' on' : ''}`} aria-expanded={filters} aria-controls="alumnos-filtros" onClick={() => setFilters(!filters)}>
          Filtros{active ? ` (${active})` : ''}
        </button>
      </div>
      <div id="alumnos-filtros" className={`fields filters${filters ? ' open' : ''}`}>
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
      <div className="list-head">
        <p className="qpts" role="status">{list.length > visible.length ? `Mostrando ${visible.length} de ${list.length} alumnos` : `${list.length} ${list.length === 1 ? 'alumno' : 'alumnos'}`}</p>
        {active > 0 && <button type="button" className="link" onClick={clear}>Quitar filtros</button>}
      </div>
      {failed && <Notice tone="error">No se pudo cambiar. Revisá la conexión y que las reglas estén publicadas (npm run deploy).</Notice>}
      {list.length === 0 && <Notice tone="info">No hay alumnos que coincidan. Probá con otro nombre o quitá los filtros.</Notice>}
      {visible.length > 0 && (
        <ul className="card people">
          {visible.map((s) => {
            const isOpen = open === s.uid
            return (
              <li key={s.uid} className={isOpen ? 'open' : ''}>
                <button type="button" className="person" aria-expanded={isOpen} aria-controls={`detalle-${s.uid}`} onClick={() => setOpen(isOpen ? null : s.uid)}>
                  <span className="person-text">
                    <span className="person-name">
                      <strong>{s.name}</strong>
                      {isPending(s) && <span className="status-chip warn">Pendiente</span>}
                      {isBaja(s) && <span className="status-chip warn">De baja</span>}
                      {s.prueba && <span className="status-chip">Prueba</span>}
                    </span>
                    <span className="person-meta">{studentMeta(s, groupName(s))}<span className="hide-sm"> · {s.email}</span></span>
                  </span>
                  <Chevron />
                </button>
                {isOpen && (
                  <div className="person-detail" id={`detalle-${s.uid}`}>
                    <p className="qpts">{s.email}</p>
                    {s.intensifica?.length > 0 && <p className="qpts">Intensifica: {s.intensifica.map((id) => GROUPS.find((g) => g.id === id)?.label || id).join(', ')}</p>}
                    <dl className="counts">
                      <div><dt>Ingresos</dt><dd>{s.visits}</dd></div>
                      <div><dt>Clics en PDF</dt><dd>{s.pdfClicks}</dd></div>
                      <div><dt>Último ingreso</dt><dd>{fmtDate(s.lastVisitAt)}</dd></div>
                    </dl>
                    <GroupsEditor key={`${s.uid}-${groupId(s)}`} s={s} onSaved={reload} />
                    <History uid={s.uid} />
                    <div className="row-actions">
                      <button type="button" className="link" onClick={() => toggle(s)}>{isBaja(s) ? 'Dar de alta' : 'Dar de baja'}</button>
                      {isBaja(s) && <button type="button" className="link danger" onClick={() => setRemove(s)}>Borrar definitivamente</button>}
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {list.length > visible.length && <button type="button" className="btn ghost block" onClick={() => setShown((n) => n + PAGE)}>Mostrar {Math.min(PAGE, list.length - visible.length)} más</button>}
      <div className="footer tight">
        <button type="button" className="btn small" disabled={!list.length} onClick={download}>Descargar planilla (CSV)</button>
        <button type="button" className="btn small ghost" onClick={reload}>Actualizar</button>
      </div>
      {remove && (
        <BorrarCuenta alumno uid={remove.uid} nombre={remove.name} onCancel={() => setRemove(null)}
          onDone={() => { setRemove(null); setOpen(null); reload() }} />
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

// Ajustes: lo que se toca de vez en cuando (ejercicios, material de examen y roles), agrupado en 3 áreas claras para no
// mezclar el material de Intensificación con la gestión de la escuela ni el archivo.
const SETTINGS = [['ejercicios', 'Ejercicios'], ['material', 'Material'], ['aventura', 'Modo aventura'], ['tuanio', TITULO_ANIO], ['roles', 'Roles'], ['estructura', 'Estructura'], ['familias', 'Familias'], ['codigos', 'Códigos de ingreso'], ['aprobar', 'Aprobar familias'], ['historial', 'Historial'], ['respaldo', 'Copia de seguridad'], ['ciclo', 'Ciclo lectivo']]
const SETTINGS_AREAS = [
  ['escuela', 'Escuela', ['estructura', 'roles', 'codigos', 'aprobar', 'familias']],
  ['intensificacion', 'Intensificación', ['ejercicios', 'material', 'aventura', 'tuanio']],
  ['archivo', 'Archivo', ['ciclo', 'historial', 'respaldo']],
]

function Settings({ inicial }) {
  const [section, setSection] = useState(inicial)
  const areaActual = SETTINGS_AREAS.find(([, , ids]) => ids.includes(section)) || SETTINGS_AREAS[0]
  const opciones = areaActual[2].map((id) => SETTINGS.find(([k]) => k === id)).filter(Boolean)
  return (
    <>
      <div className="nav-stack">
        <div className="modes" role="group" aria-label="Área de ajustes">
          {SETTINGS_AREAS.map(([id, label, ids]) => (
            <button key={id} type="button" aria-pressed={areaActual[0] === id} className={areaActual[0] === id ? 'on' : ''} onClick={() => setSection(ids[0])}>{label}</button>
          ))}
        </div>
        <div className="tabs" role="group" aria-label="Ajustes">
          {opciones.map(([id, label]) => <button key={id} type="button" aria-pressed={section === id} onClick={() => setSection(id)}>{label}</button>)}
        </div>
      </div>
      {section === 'ejercicios' ? <Exercises /> : section === 'aventura' ? <AventuraPanel /> : section === 'tuanio' ? <TuAnioPanel /> : section === 'roles' ? <RolesPanel /> : section === 'estructura' ? <EstructuraPanel /> : section === 'familias' ? <FamiliasPanel /> : section === 'codigos' ? <CodigosPanel /> : section === 'aprobar' ? <FamiliasPorAprobar /> : section === 'historial' ? <HistorialPanel /> : section === 'ciclo' ? <CicloPanel /> : section === 'respaldo' ? <RespaldoPanel admin /> : <PrivateExams />}
    </>
  )
}

export default function Teacher() {
  const { status, user, teacher, scores } = useAccount()
  const [tab, setTab] = useState('progreso')
  const [ajuste, setAjuste] = useState('estructura')
  const unread = unreadOf(scores).length
  if (status === 'loading') return <div className="narrow"><Skeleton rows={4} /></div>
  if (!teacher) {
    return <Empty icon={<Chart />} title="Esta sección es solo para el docente" action={<a className="btn" href="#/cuenta">Ir a mi cuenta</a>}>Ingresá con la cuenta docente.</Empty>
  }
  return (
    <>
      <header className="hero"><h1>Panel docente</h1></header>
      <BarraSesion email={user.email} rol="Administrador" onLogout={() => { window.location.hash = '#/' }} />
      {unread > 0 && tab !== 'notas' && (
        <div className="narrow">
          <Notice tone="info">Tenés {unread} {unread === 1 ? 'examen corregido nuevo' : 'exámenes corregidos nuevos'}. <button type="button" className="link" onClick={() => setTab('notas')}>Ver notas</button></Notice>
        </div>
      )}
      <div className="narrow">
        <Resumen onAlumnos={() => setTab('alumnos')} onFamilias={() => { setAjuste('aprobar'); setTab('ajustes') }} />
      </div>
      <div className={tab === 'progreso' ? 'wide-panel' : 'narrow'}>
        <div className="modes" role="group" aria-label="Sección del panel">
          {[['progreso', 'Progreso'], ['notas', unread ? `Notas (${unread})` : 'Notas'], ['planilla', 'Planilla'], ['alumnos', 'Alumnos'], ['ajustes', 'Ajustes']].map(([id, label]) => (
            <button key={id} type="button" aria-pressed={tab === id} className={tab === id ? 'on' : ''} onClick={() => { setAjuste('estructura'); setTab(id) }}>{label}</button>
          ))}
        </div>
        {tab === 'progreso' ? <ClassProgress /> : tab === 'notas' ? <Scores /> : tab === 'planilla' ? <PlanillaPanel /> : tab === 'alumnos' ? <><Students /><Roster /></> : <Settings key={ajuste} inicial={ajuste} />}
      </div>
    </>
  )
}
