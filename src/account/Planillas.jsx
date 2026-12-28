// Planilla de intensificación (diciembre o febrero): la completa el docente, la aprueba el preceptor del curso y el
// directivo o el preceptor habilitan la instancia. Esta pantalla no protege nada por sí sola: lo controlan las reglas de
// Firestore (planillas y config/planillas). Lógica en planillaLogic.js.
import { useEffect, useState } from 'react'
import Notice from '../shared/Notice'
import Skeleton from '../shared/Skeleton'
import { backend, useAccount, anioActivo } from './store'
import { useLoad, Status, downloadCsv } from './common'
import { alumnosDeMateria, nombreCurso, courseLabel } from './estructuraLogic'
import { cuatrimestres, noteDocId, debe1, debe2, anualDocs, CAMPOS_INTENSIFICACION } from './docenteLogic'
import {
  RESULTADOS, INSTANCIAS, instanciaLabel, estadoLabel, planillaId, temasPorCuatrimestre, usaTemarioDeLaApp, filaDeAlumno, filaVacia, sumarAlumnos, completarFilas, normalizarPendientes,
  errorPlanilla, faltantesParaEnviar, cambiosAlBoletin, campoLabel, docentePuedeEditar, habilitada, porCompletar, tablero, ESTADOS_TABLERO, filasParaExportar, planillaHtml, aprobadasSinVer, devueltasSinVer, MAX_FILAS, MAX_MOTIVO,
} from './planillaLogic'

const BAD = 'No se pudo leer. Revisá la conexión y que las reglas estén publicadas.'
const BAD_SAVE = 'No se pudo guardar. Revisá la conexión y las reglas publicadas.'

function imprimir(html) {
  const f = Object.assign(document.createElement('iframe'), { title: 'Planilla para imprimir' })
  Object.assign(f.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0' })
  document.body.append(f)
  f.contentDocument.open(); f.contentDocument.write(html); f.contentDocument.close()
  f.contentWindow.addEventListener('afterprint', () => f.remove(), { once: true })
  setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print() }, 150)
}
const exportar = (p, etiquetas) => downloadCsv(`planilla-intensificacion-${p.instancia}-${p.anio}.csv`, filasParaExportar(p, etiquetas))

const SelectNota = ({ value, onChange, disabled, label }) => (
  <select value={value} disabled={disabled} aria-label={label} onChange={(e) => onChange(e.target.value)}>
    <option value="">—</option>
    {RESULTADOS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
  </select>
)

// Las dos tablas de la planilla. «onChange» ausente = solo lectura.
export function TablasPlanilla({ filas, onChange, onQuitar }) {
  const set = (i, patch) => onChange(filas.map((f, j) => (j === i ? { ...f, ...patch } : f)))
  const lectura = !onChange
  return (
    <>
      <div className="ptable-wrap pl-wrap" tabIndex={0} role="region" aria-label="Notas de la instancia">
        <table className="ptable pl-table">
          <thead><tr><th scope="col">Nombre y apellido</th><th scope="col">Nota</th><th scope="col">Fecha</th>{onQuitar && <th scope="col"><span className="sr-only">Quitar</span></th>}</tr></thead>
          <tbody>
            {filas.map((f, i) => (
              <tr key={f.uid}>
                <th scope="row">{f.nombre}</th>
                <td><SelectNota value={f.resultado} disabled={lectura} label={`Nota de ${f.nombre}`} onChange={(v) => set(i, { resultado: v })} /></td>
                <td><input type="date" value={f.fecha} disabled={lectura} aria-label={`Fecha en que rindió ${f.nombre}`} onChange={(e) => set(i, { fecha: e.target.value })} /></td>
                {onQuitar && <td><button type="button" className="btn small ghost" onClick={() => onQuitar(f.uid)} aria-label={`Quitar a ${f.nombre}`}>Quitar</button></td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3 className="h3">Contenidos pendientes</h3>
      <div className="ptable-wrap pl-wrap" tabIndex={0} role="region" aria-label="Contenidos pendientes por alumno">
        <table className="ptable pl-table">
          <thead><tr><th scope="col">Nombre y apellido</th><th scope="col">Contenidos pendientes</th><th scope="col">1.er cuatrimestre</th><th scope="col">2.º cuatrimestre</th></tr></thead>
          <tbody>
            {filas.map((f, i) => (
              <tr key={f.uid}>
                <th scope="row">{f.nombre}</th>
                <td className="pl-pend"><Pendientes fila={f} lectura={lectura} onChange={(pendientes) => set(i, { pendientes })} /></td>
                <td><SelectNota value={f.c1} disabled={lectura} label={`1.er cuatrimestre de ${f.nombre}`} onChange={(v) => set(i, { c1: v })} /></td>
                <td><SelectNota value={f.c2} disabled={lectura} label={`2.º cuatrimestre de ${f.nombre}`} onChange={(v) => set(i, { c2: v })} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

function Pendientes({ fila, lectura, onChange }) {
  const [texto, setTexto] = useState('')
  const agregar = () => { if (texto.trim()) { onChange(normalizarPendientes([...fila.pendientes, texto])); setTexto('') } }
  return (
    <>
      <ul className="pl-chips">
        {fila.pendientes.length === 0 && <li className="qpts">Sin contenidos pendientes</li>}
        {fila.pendientes.map((t) => (
          <li key={t} className="status-chip tag">
            {t}
            {!lectura && <button type="button" aria-label={`Quitar «${t}» de ${fila.nombre}`} onClick={() => onChange(fila.pendientes.filter((x) => x !== t))}>×</button>}
          </li>
        ))}
      </ul>
      {!lectura && (
        <span className="pl-add">
          <input type="text" value={texto} maxLength={100} placeholder="Agregar contenido" aria-label={`Agregar contenido pendiente a ${fila.nombre}`}
            onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); agregar() } }} />
          <button type="button" className="btn small ghost" onClick={agregar}>Agregar</button>
        </span>
      )}
    </>
  )
}

// ---------- Docente ----------
export function PlanillaDocente({ link, anio, periods, courses, subjects }) {
  const { user, teacher: esAdmin } = useAccount()
  const [instancia, setInstancia] = useState('dic')
  const [data, setData] = useState({ loading: true, error: false })
  const [filas, setFilas] = useState([])
  const [existente, setExistente] = useState(null)
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const [agregar, setAgregar] = useState('')
  const curso = courses.find((c) => c.id === link.cursoId)
  const id = planillaId({ anio, instancia, cursoId: link.cursoId, asignaturaId: link.asignaturaId })
  const cursoLabel = curso ? courseLabel(curso) : link.cursoId
  const materiaLabel = subjects.find((s) => s.id === link.asignaturaId)?.nombre || link.asignaturaId
  const terms = cuatrimestres(periods, anio)

  useEffect(() => {
    let alive = true
    setData({ loading: true, error: false }); setNote(null)
    ;(async () => {
      try {
        const b = await backend()
        const [config, planilla, plantel] = await Promise.all([b.getConfigPlanillas(), b.getPlanilla(id, user.uid), b.getPlantel(anio, link.cursoId)])
        const alumnos = alumnosDeMateria(plantel?.alumnos || [], link.asignaturaId).map((a) => ({ uid: a.uid, nombre: a.nombre }))
        const anual = periods.find((p) => p.anio === anio && p.tipo === 'anual' && p.activo !== false)
        const ids = [...terms, ...(anual ? [anual] : [])].flatMap((p) => alumnos.map((a) => noteDocId(p, link.cursoId, link.asignaturaId, a.uid)))
        const finales = ids.length ? await b.getNotasFinales(ids) : {}
        const prev = anual && alumnos.length ? await b.getNotasMateria(alumnos.map((a) => noteDocId(anual, link.cursoId, link.asignaturaId, a.uid))) : {}
        const { COURSES } = await import('../intensificacion/data/courses')
        const temas = temasPorCuatrimestre(usaTemarioDeLaApp({ esAdmin, asignaturaId: link.asignaturaId, curso }) ? COURSES.find((c) => c.id === String(curso?.anio))?.sections?.[curso?.seccion]?.terms : [])
        // Quién debe: solo con nota cargada y por debajo de 7 (sin nota no se sabe).
        const deudores = alumnos.map((a) => {
          const [c1, c2] = terms.map((p) => finales[noteDocId(p, link.cursoId, link.asignaturaId, a.uid)]?.nota ?? null)
          const v = anual ? prev[noteDocId(anual, link.cursoId, link.asignaturaId, a.uid)] || {} : {}
          return { alumno: a, debe1: c1 != null && debe1(c1, v), debe2: c2 != null && debe2(c2) }
        }).filter((x) => x.debe1 || x.debe2)
        const deben = deudores.map((x) => filaDeAlumno(x.alumno, x, temas))
        if (!alive) return
        setExistente(planilla)
        const guardadas = planilla?.filas || []
        const alDia = instancia === 'dic' && habilitada(config, anio, instancia) && docentePuedeEditar(planilla)
        const nuevas = alDia ? completarFilas(guardadas, deudores, temas) : planilla ? guardadas : sumarAlumnos([], deben)
        setFilas(nuevas)
        if (planilla && JSON.stringify(nuevas) !== JSON.stringify(guardadas)) setNote({ tone: 'info', text: 'Se sumaron alumnos o contenidos según las notas. Guardá la planilla para que queden.' })
        setData({ loading: false, error: false, config, alumnos, deben, anual, prev, finales })
      } catch { if (alive) setData({ loading: false, error: true }) }
    })()
    return () => { alive = false }
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (data.error) return <Notice tone="error">{BAD}</Notice>
  if (data.loading) return <Skeleton rows={4} />
  const abierta = habilitada(data.config, anio, instancia)
  const editable = abierta && docentePuedeEditar(existente)
  const planilla = { anio, instancia, estado: existente?.estado || 'borrador', filas }
  const etiquetas = { cursoLabel, materiaLabel }
  const faltan = data.alumnos.filter((a) => !filas.some((f) => f.uid === a.uid))

  const guardar = async (estado) => {
    const err = errorPlanilla(planilla)
    if (err) return setNote({ tone: 'error', text: err })
    if (!curso?.preceptorUid) return setNote({ tone: 'error', text: 'Este curso no tiene preceptor asignado: la escuela tiene que asignarlo antes de enviar la planilla.' })
    if (estado === 'completa') {
      const f = faltantesParaEnviar(planilla)
      if (f.vacia) return setNote({ tone: 'error', text: 'La planilla no tiene alumnos.' })
      if (!f.ok) return setNote({ tone: 'error', text: `Falta la nota o la fecha de: ${f.sin.join(', ')}.` })
    }
    setBusy(true); setNote(null)
    try {
      const b = await backend()
      if (!existente) await b.crearPlanilla(id, { anio, instancia, cursoId: link.cursoId, asignaturaId: link.asignaturaId, docenteUid: link.docenteUid, preceptorUid: curso.preceptorUid, filas })
      if (existente || estado === 'completa') await b.guardarPlanilla(id, filas, estado)
      setExistente({ ...(existente || { id, anio, instancia, cursoId: link.cursoId, asignaturaId: link.asignaturaId, docenteUid: link.docenteUid, preceptorUid: curso.preceptorUid, vistaDocente: true }), filas, estado, motivoDevolucion: '' })
      setNote({ tone: 'success', text: estado === 'completa' ? 'Enviada al preceptor. Te avisamos acá cuando la apruebe.' : 'Borrador guardado.' })
    } catch { setNote({ tone: 'error', text: BAD_SAVE }) }
    setBusy(false)
  }

  return (
    <>
      <p className="qpts">Completá la planilla de la instancia. Se arma con los alumnos que deben algo; podés sumar a otros y editar los contenidos pendientes. Al enviarla le llega al preceptor del curso, que la aprueba.</p>
      <div className="modes" role="group" aria-label="Instancia">
        {INSTANCIAS.map((i) => <button key={i.id} type="button" aria-pressed={instancia === i.id} className={instancia === i.id ? 'on' : ''} onClick={() => setInstancia(i.id)}>{i.label}</button>)}
      </div>
      <p><span className={`status-chip${existente?.estado === 'aprobada' ? ' ok' : ''}`}>{existente ? estadoLabel(existente.estado) : 'Todavía sin guardar'}</span></p>
      {!abierta && <Notice tone="info">{instanciaLabel(instancia)} todavía no está habilitada. La habilitan el directivo o el preceptor.</Notice>}
      {existente?.motivoDevolucion && <Notice tone="warn">El preceptor la devolvió: {existente.motivoDevolucion}</Notice>}
      {existente && existente.estado !== 'borrador' && <Notice tone="info">{existente.estado === 'aprobada' ? 'La planilla está aprobada y ya no se edita.' : 'Está con el preceptor. Cuando la apruebe o la devuelva te llega el aviso acá.'}</Notice>}
      {filas.length === 0 ? <Notice tone="info">No hay alumnos con materia adeudada para cargar. Sumá a los que rindan desde la lista de abajo.</Notice>
        : <TablasPlanilla filas={filas} onChange={editable ? setFilas : undefined} onQuitar={editable ? (uid) => setFilas(filas.filter((f) => f.uid !== uid)) : undefined} />}
      {editable && faltan.length > 0 && filas.length < MAX_FILAS && (
        <div className="pl-sumar">
          <label className="field"><span>Sumar un alumno</span>
            <select value={agregar} onChange={(e) => setAgregar(e.target.value)}>
              <option value="">Elegí un alumno</option>
              {faltan.map((a) => <option key={a.uid} value={a.uid}>{a.nombre}</option>)}
            </select>
          </label>
          <button type="button" className="btn small ghost" disabled={!agregar} onClick={() => { const a = faltan.find((x) => x.uid === agregar); setFilas(sumarAlumnos(filas, [filaVacia(a)])); setAgregar('') }}>Sumar</button>
          {data.deben.some((d) => !filas.some((f) => f.uid === d.uid)) && (
            <button type="button" className="btn small ghost" onClick={() => setFilas(sumarAlumnos(filas, data.deben))}>Sumar a todos los que deben</button>
          )}
        </div>
      )}
      {existente?.estado === 'aprobada' && <AlBoletin key={id} planilla={planilla} data={data} link={link} terms={terms} />}
      <div className="stack">
        {editable && <button type="button" className="btn ghost" disabled={busy || !filas.length} onClick={() => guardar('borrador')}>Guardar borrador</button>}
        {editable && <button type="button" className="btn" disabled={busy || !filas.length} onClick={() => guardar('completa')}>Guardar y enviar al preceptor</button>}
        <button type="button" className="btn ghost" disabled={!filas.length} onClick={() => exportar(planilla, etiquetas)}>Exportar (Excel)</button>
        <button type="button" className="btn ghost" disabled={!filas.length} onClick={() => imprimir(planillaHtml(planilla, etiquetas))}>Imprimir / PDF</button>
      </div>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </>
  )
}

// Planilla aprobada → boletín: con 4 se aprueba el cuatrimestre que debía (casillero de diciembre o febrero); CCA y CSA no
// aprueban y no cargan nada. Usa el mismo camino que «Final del año», así que el preceptor sigue aprobando la
// nota final en «Aprobar notas». Nunca pisa lo que el docente ya cargó.
function AlBoletin({ planilla, data, link, terms }) {
  const [hecho, setHecho] = useState(0)
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const { anual } = data
  if (!anual || terms.length < 2) return <Notice tone="info">Para pasar las notas al boletín tienen que estar creados el año y los cuatrimestres.</Notice>
  const idDe = (uid) => noteDocId(anual, link.cursoId, link.asignaturaId, uid)
  const cursada = (uid) => terms.map((p) => data.finales[noteDocId(p, link.cursoId, link.asignaturaId, uid)]?.nota ?? null)
  const estados = Object.fromEntries(planilla.filas.map((f) => {
    const [c1, c2] = cursada(f.uid)
    const actual = data.prev[idDe(f.uid)] || {}
    return [f.uid, { debe1: debe1(c1, actual), debe2: debe2(c2), actual }]
  }))
  const { aprobar, pendientes, yaCargadas } = cambiosAlBoletin(planilla, estados)
  const pasar = async () => {
    setBusy(true); setNote(null)
    try {
      const b = await backend()
      const docs = aprobar.map((c) => {
        const id = idDe(c.uid)
        const prev = data.prev[id]
        const values = { ...Object.fromEntries(CAMPOS_INTENSIFICACION.map((k) => [k, prev?.[k] ?? null])), ...c.campos }
        const [c1, c2] = cursada(c.uid)
        return { id, ...anualDocs({ periodo: anual, cursoId: link.cursoId, asignaturaId: link.asignaturaId, uid: c.uid, c1, c2, values, manual: prev?.manual ?? null, prev, prevFinal: data.finales[id] }) }
      })
      await Promise.all(docs.map((d) => b.saveNotaAlumno(d.note, d.final, d.partial)))
      for (const d of docs) { data.prev[d.id] = d.note; data.finales[d.id] = d.final }
      setHecho((n) => n + docs.length)
      setNote({ tone: 'success', text: `Se pasaron ${docs.length} ${docs.length === 1 ? 'nota' : 'notas'} al boletín. El preceptor las aprueba en «Aprobar notas».` })
    } catch { setNote({ tone: 'error', text: BAD_SAVE }) }
    setBusy(false)
  }
  return (
    <section className="card" aria-labelledby="pl-boletin">
      <h3 className="h3" id="pl-boletin">Pasar al boletín</h3>
      {aprobar.length === 0 && pendientes.length === 0 && yaCargadas.length === 0 && <p className="qpts">{hecho ? 'Ya está todo pasado al boletín.' : 'No hay notas para pasar: nadie aprobó lo que debía en esta instancia.'}</p>}
      {aprobar.length > 0 && (
        <>
          <p className="qpts">Aprobaron con 4 y se cargan en el boletín:</p>
          <ul>{aprobar.map((c) => <li key={c.uid}><strong>{c.nombre}</strong>: {Object.keys(c.campos).map(campoLabel).join(' y ')}</li>)}</ul>
        </>
      )}
      {pendientes.length > 0 && (
        <>
          <p className="qpts">Siguen sin aprobar (CCA o CSA): no se carga nada.</p>
          <ul>{pendientes.map((c) => <li key={c.uid}><strong>{c.nombre}</strong>: {c.sigue.map((x) => `${x.cuatrimestre === 1 ? '1.er' : '2.º'} cuatrimestre ${x.resultado}`).join(', ')}</li>)}</ul>
        </>
      )}
      {yaCargadas.length > 0 && <Notice tone="info">Ya tenían una nota cargada y no se cambia: {yaCargadas.map((c) => `${c.nombre} (${campoLabel(c.campo)})`).join(', ')}. Si hay que corregirla, hacelo en «Intensificación y final».</Notice>}
      {aprobar.length > 0 && <button type="button" className={`btn${busy ? ' loading' : ''}`} disabled={busy} onClick={pasar}>Pasar {aprobar.length} {aprobar.length === 1 ? 'nota' : 'notas'} al boletín</button>}
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </section>
  )
}

// Avisos para el docente: planillas aprobadas o devueltas que todavía no vio.
export function AvisosPlanillasDocente({ lista, links, anio, courses, subjects, onVista }) {
  const config = useLoad('getConfigPlanillas')
  const faltan = config.data ? porCompletar({ config: config.data, anio, links, planillas: lista }) : []
  const aprobadas = aprobadasSinVer(lista)
  const devueltas = devueltasSinVer(lista)
  const [busy, setBusy] = useState(false)
  if (!faltan.length && !aprobadas.length && !devueltas.length) return null
  const nombre = (p) => `${instanciaLabel(p.instancia)} ${p.anio} · ${nombreCurso(courses, p.cursoId)} · ${subjects.find((s) => s.id === p.asignaturaId)?.nombre || p.asignaturaId}`
  const visto = async (p) => { setBusy(true); try { await (await backend()).marcarPlanillaVista(p.id); onVista() } catch { /* se reintenta con el botón */ } setBusy(false) }
  return (
    <>
      {faltan.length > 0 && (
        <Notice tone="warn">
          Falta enviar (solapa «Planilla»): {faltan.map((p) => nombre({ ...p, anio })).join('; ')}.
        </Notice>
      )}
      {aprobadas.map((p) => (
        <Notice key={p.id} tone="success">
          El preceptor aprobó la planilla de {nombre(p)}.{' '}
          <button type="button" className="btn small ghost" disabled={busy} onClick={() => visto(p)}>Entendido</button>
        </Notice>
      ))}
      {devueltas.map((p) => <Notice key={p.id} tone="warn">El preceptor devolvió la planilla de {nombre(p)}: {p.motivoDevolucion}. Corregila en «Planilla».</Notice>)}
    </>
  )
}

// ---------- Pestaña «Planilla» del panel docente: elige el curso de Matemática y abre su planilla ----------
export function PlanillaPanel() {
  const { user } = useAccount()
  const mine = useLoad('listMisMaterias', user?.uid)
  const periods = useLoad('listPeriodos')
  const subjects = useLoad('listAsignaturas')
  const courses = useLoad('listCursos')
  const [lid, setLid] = useState('')
  const anio = anioActivo()
  const all = [mine, periods, subjects, courses]
  const bad = all.find((r) => !r.data)
  if (bad) return <Status error={bad.error} reload={() => all.forEach((r) => r.reload())} />
  const links = mine.data.filter((l) => l.activo !== false && l.anio === anio)
    .sort((a, b) => a.cursoId.localeCompare(b.cursoId))
  const link = links.find((l) => l.id === lid) || links[0]
  if (!link) return <Notice tone="info">No tenés materias asignadas en {anio}. Se asignan en Ajustes → Estructura.</Notice>
  const label = (l) => `${nombreCurso(courses.data, l.cursoId)} · ${subjects.data.find((s) => s.id === l.asignaturaId)?.nombre || l.asignaturaId}`
  return (
    <>
      <label className="field"><span>Curso y materia</span>
        <select value={link.id} onChange={(e) => setLid(e.target.value)}>{links.map((l) => <option key={l.id} value={l.id}>{label(l)}</option>)}</select>
      </label>
      <PlanillaDocente key={`pl-${link.id}-${anio}`} link={link} anio={anio} periods={periods.data} courses={courses.data} subjects={subjects.data} />
    </>
  )
}

// ---------- Habilitar diciembre y febrero (directivo, preceptor y administrador) ----------
export function HabilitarPlanillas() {
  const anio = anioActivo()
  const { data, error, reload } = useLoad('getConfigPlanillas')
  const [guardado, setGuardado] = useState(null) // lo último que se guardó desde esta tarjeta
  const [cambios, setCambios] = useState(null) // lo marcado y todavía sin guardar
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState(null)
  if (!data && !error) return <Skeleton rows={2} />
  if (error) return <Status error reload={reload} />
  const actual = guardado ?? { dic: habilitada(data, anio, 'dic'), feb: habilitada(data, anio, 'feb') }
  const elegido = cambios ?? actual
  const pendiente = INSTANCIAS.some((i) => elegido[i.id] !== actual[i.id])
  const marcar = (id) => { setCambios({ ...elegido, [id]: !elegido[id] }); setNote(null) }
  const guardar = async () => {
    setBusy(true); setNote(null)
    try {
      await (await backend()).setConfigPlanillas(anio, elegido.dic, elegido.feb)
      setGuardado(elegido); setCambios(null)
      setNote({ tone: 'success', text: 'Cambios guardados.' })
    } catch { setNote({ tone: 'error', text: BAD_SAVE }) }
    setBusy(false)
  }
  return (
    <section className="card hab" aria-labelledby="hab-planillas">
      <h2 className="h3" id="hab-planillas">Planillas de intensificación {anio}</h2>
      <p className="qpts">Los docentes solo pueden completar la planilla de una instancia habilitada.</p>
      <ul className="hab-list">
        {INSTANCIAS.map((i) => (
          <li key={i.id}>
            <label className="hab-row">
              <span className="hab-name">{i.label}</span>
              <span className={`status-chip${elegido[i.id] !== actual[i.id] ? ' warn' : elegido[i.id] ? ' ok' : ''}`} aria-hidden="true">
                {elegido[i.id] !== actual[i.id] ? 'Sin guardar' : elegido[i.id] ? 'Habilitado' : 'Cerrado'}
              </span>
              <input type="checkbox" role="switch" className="hab-switch" aria-label={`Habilitar ${i.label}`} checked={elegido[i.id]} disabled={busy} onChange={() => marcar(i.id)} />
            </label>
          </li>
        ))}
      </ul>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
      <div className="hab-actions">
        {pendiente && <button type="button" className="btn ghost" disabled={busy} onClick={() => { setCambios(null); setNote(null) }}>Descartar</button>}
        <button type="button" className={`btn${busy ? ' loading' : ''}`} disabled={!pendiente || busy} onClick={guardar}>Guardar cambios</button>
      </div>
    </section>
  )
}

// ---------- Tablero de avance (preceptor y directivo) ----------
function Tablero({ links, planillas, cursos, subjects }) {
  const anio = anioActivo()
  const [instancia, setInstancia] = useState('dic')
  const nombre = (f) => subjects.find((s) => s.id === f.asignaturaId)?.nombre || f.asignaturaId
  const filas = tablero({ anio, instancia, links, planillas })
  const grupos = cursos.map((c) => ({ curso: c, filas: filas.filter((f) => f.cursoId === c.id).sort((a, b) => nombre(a).localeCompare(nombre(b), 'es')) }))
    .filter((g) => g.filas.length > 0).sort((a, b) => courseLabel(a.curso).localeCompare(courseLabel(b.curso), 'es'))
  const visibles = grupos.flatMap((g) => g.filas)
  return (
    <section className="card" aria-labelledby="tablero-planillas">
      <h2 className="h3" id="tablero-planillas">Avance de planillas {anio}</h2>
      <div className="tabs" role="group" aria-label="Instancia">
        {INSTANCIAS.map((i) => <button key={i.id} type="button" aria-pressed={instancia === i.id} onClick={() => setInstancia(i.id)}>{i.label}</button>)}
      </div>
      {visibles.length === 0 ? <Notice tone="info">No hay materias cargadas para {anio}. Se asignan en Estructura.</Notice> : (
        <>
          <ul className="tab-resumen">
            {ESTADOS_TABLERO.map((e) => <li key={e.id}><strong>{visibles.filter((f) => f.estado === e.id).length}</strong><span className={`status-chip${e.tono}`}>{e.label}</span></li>)}
          </ul>
          {grupos.map((g) => (
            <div key={g.curso.id}>
              {grupos.length > 1 && <h3 className="h3 tab-curso">{courseLabel(g.curso)}</h3>}
              <ul className="tab-lista">
                {g.filas.map((f) => {
                  const e = ESTADOS_TABLERO.find((x) => x.id === f.estado)
                  return (
                    <li key={f.asignaturaId}>
                      <span>{nombre(f)}{f.sinDocente && <small className="qpts"> Sin docente asignado</small>}</span>
                      <span className={`status-chip${e.tono}`}>{e.label}</span>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </>
      )}
    </section>
  )
}

// ---------- Preceptor ----------
export function PlanillasPreceptor({ course }) {
  const { user } = useAccount()
  const lista = useLoad('listPlanillasPreceptor', user?.uid)
  const subjects = useLoad('listAsignaturas')
  const materias = useLoad('listMateriasDeCurso', course.id)
  const [abierta, setAbierta] = useState('')
  const [motivo, setMotivo] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState(null)
  if (!lista.data || !subjects.data) return <Status error={lista.error || subjects.error} reload={() => { lista.reload(); subjects.reload() }} />
  const delCurso = lista.data.filter((p) => p.cursoId === course.id).sort((a, b) => b.anio.localeCompare(a.anio) || a.instancia.localeCompare(b.instancia))
  const materia = (p) => subjects.data.find((s) => s.id === p.asignaturaId)?.nombre || p.asignaturaId
  const resolver = async (p, aprobar) => {
    if (!aprobar && !motivo.trim()) return setNote({ tone: 'error', text: 'Escribí qué tiene que corregir el docente.' })
    setBusy(true); setNote(null)
    try {
      await (await backend()).resolverPlanilla(p.id, aprobar, motivo)
      setNote({ tone: 'success', text: aprobar ? 'Planilla aprobada. Le avisamos al docente.' : 'Planilla devuelta al docente.' })
      setAbierta(''); setMotivo(''); lista.reload()
    } catch { setNote({ tone: 'error', text: BAD_SAVE }) }
    setBusy(false)
  }
  return (
    <>
      <HabilitarPlanillas />
      {materias.data
        ? <Tablero links={materias.data} planillas={lista.data} cursos={[course]} subjects={subjects.data} />
        : <Status error={materias.error} reload={materias.reload} rows={2} />}
      <p className="qpts">Acá llegan las planillas de intensificación que los docentes envían de {courseLabel(course)}. Revisalas y aprobalas, o devolvelas con el motivo.</p>
      {delCurso.length === 0 ? <Notice tone="info">Todavía no hay planillas de este curso.</Notice> : delCurso.map((p) => (
        <article key={p.id} className="card">
          <h3 className="h3">{instanciaLabel(p.instancia)} {p.anio} · {materia(p)} <span className={`status-chip${p.estado === 'aprobada' ? ' ok' : p.estado === 'completa' ? ' warn' : ''}`}>{estadoLabel(p.estado)}</span></h3>
          <div className="stack">
            <button type="button" className="btn small ghost" aria-expanded={abierta === p.id} onClick={() => { setAbierta(abierta === p.id ? '' : p.id); setMotivo(''); setNote(null) }}>{abierta === p.id ? 'Ocultar' : 'Ver planilla'}</button>
            <button type="button" className="btn small ghost" onClick={() => exportar(p, { cursoLabel: courseLabel(course), materiaLabel: materia(p) })}>Exportar (Excel)</button>
            <button type="button" className="btn small ghost" onClick={() => imprimir(planillaHtml(p, { cursoLabel: courseLabel(course), materiaLabel: materia(p) }))}>Imprimir / PDF</button>
          </div>
          {abierta === p.id && (
            <>
              <TablasPlanilla filas={p.filas} />
              {p.estado === 'completa' && (
                <>
                  <label className="field"><span>Motivo (solo si la devolvés)</span><input type="text" maxLength={MAX_MOTIVO} value={motivo} onChange={(e) => setMotivo(e.target.value)} /></label>
                  <div className="stack">
                    <button type="button" className="btn" disabled={busy} onClick={() => resolver(p, true)}>Aprobar planilla</button>
                    <button type="button" className="btn ghost" disabled={busy} onClick={() => resolver(p, false)}>Devolver al docente</button>
                  </div>
                </>
              )}
            </>
          )}
        </article>
      ))}
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </>
  )
}

// ---------- Directivo ----------
export function PlanillasDirectivo() {
  const lista = useLoad('listPlanillas')
  const cursos = useLoad('listCursos')
  const subjects = useLoad('listAsignaturas')
  const links = useLoad('listCursoAsignaturas')
  const todo = [lista, cursos, subjects, links]
  const bad = todo.find((r) => !r.data)
  // El tablero muestra el ciclo activo; la tabla, las planillas de ciclos anteriores.
  const anteriores = bad ? [] : lista.data.filter((p) => p.anio !== String(anioActivo()))
  return (
    <>
      <HabilitarPlanillas />
      {bad ? <Status error={bad.error} reload={() => todo.forEach((r) => r.reload())} /> : (
        <Tablero links={links.data} planillas={lista.data} cursos={cursos.data} subjects={subjects.data} />
      )}
      {anteriores.length > 0 && (
        <div className="ptable-wrap" tabIndex={0} role="region" aria-label="Planillas de ciclos anteriores">
          <table className="ptable">
            <thead><tr><th scope="col">Curso</th><th scope="col">Materia</th><th scope="col">Instancia</th><th scope="col">Estado</th></tr></thead>
            <tbody>
              {[...anteriores].sort((a, b) => b.anio.localeCompare(a.anio) || a.cursoId.localeCompare(b.cursoId)).map((p) => (
                <tr key={p.id}>
                  <th scope="row">{nombreCurso(cursos.data, p.cursoId)}</th>
                  <td>{subjects.data.find((s) => s.id === p.asignaturaId)?.nombre || p.asignaturaId}</td>
                  <td>{instanciaLabel(p.instancia)} {p.anio}</td>
                  <td>{estadoLabel(p.estado)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
