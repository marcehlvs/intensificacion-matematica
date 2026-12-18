// Estructura → Profesores → «Cargar asignaciones desde una lista»: pegás una línea «email ; curso ; materia» por cada materia,
// se revisa contra lo cargado y, si está bien, se asigna todo junto. La lista queda solo en el navegador. Usa las mismas
// reglas que la solapa (cursoAsignaturas): quien puede asignar a mano puede asignar así. Lógica en asignacionesLogic.js.
import { useState } from 'react'
import Notice from '../shared/Notice'
import { backend, anioActivo } from './store'
import { registrar } from './historial'
import { plantelCurso, linksAfter } from './estructuraLogic'
import { parseAsignaciones, planAsignaciones } from './asignacionesLogic'

const FAIL = 'No se pudo guardar. Revisá la conexión y que las reglas estén publicadas (npm run deploy).'

export default function ImportarAsignaciones({ data, invites = [], reload }) {
  const { courses, subjects, links, enrollments, accounts, roles } = data
  const anio = anioActivo()
  const [text, setText] = useState('')
  const [plan, setPlan] = useState(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState(null)
  const revisar = () => {
    setNote(null)
    const entries = parseAsignaciones(text)
    if (entries.length === 0) return setNote({ tone: 'info', text: 'Pegá al menos una línea: email ; curso ; materia.' })
    setPlan(planAsignaciones(entries, { courses, subjects, links, roles, invites, accounts }))
  }
  const aplicar = async () => {
    setBusy(true); setNote(null)
    try {
      const b = await backend()
      for (const g of plan.grupos) {
        for (const c of g.changes) await b.saveCursoAsignatura(c.id, { cursoId: g.course.id, asignaturaId: c.asignaturaId, anio, docenteUid: c.docenteUid })
        // cada docente lee el plantel del curso: se actualiza la lista de docentes sin perder recursadas
        const p = plantelCurso(g.course.id, anio, { enrollments, accounts, courses, subjects, links: linksAfter(links, g.course.id, anio, g.changes) })
        await b.savePlantel(anio, g.course.id, p.alumnos, p.extras)
      }
      registrar('materia.docente', `${plan.ok} materias asignadas desde una lista`, `${plan.grupos.length} cursos`)
      setNote({ tone: 'success', text: `Listo: ${plan.ok} materias asignadas.` }); setPlan(null); setText(''); reload()
    } catch { setNote({ tone: 'error', text: `${FAIL} Puede que se haya aplicado una parte: volvé a revisar la lista.` }); reload() }
    setBusy(false)
  }
  return (
    <details className="card att-more">
      <summary><strong>Cargar asignaciones desde una lista</strong></summary>
      <div className="fields">
        <p className="qpts">Una línea por materia: <code>email ; curso ; materia</code>. Por ejemplo <code>docente@ejemplo.com ; 1A ; Matemática</code>. El email es el de la invitación del docente, que ya tiene que haber ingresado. También podés pegar columnas de una planilla. La lista no se guarda en ningún lado. Solo suma: no saca materias ya asignadas ni pisa las de otro docente.</p>
        <label className="field"><span>Lista</span>
          <textarea rows={8} value={text} spellCheck={false} onChange={(e) => { setText(e.target.value); setPlan(null) }} />
        </label>
        <div><button type="button" className="btn small" disabled={busy} onClick={revisar}>Revisar la lista</button></div>
        {plan && (
          <>
            <p className="qpts">{plan.ok} para asignar · {plan.ya} ya estaban · {plan.errores} con error (esas no se aplican).</p>
            <div className="ptable-wrap" tabIndex={0} role="region" aria-label="Revisión de la lista">
              <table className="ptable">
                <thead><tr><th scope="col">Línea</th><th scope="col">Docente (email)</th><th scope="col">Curso</th><th scope="col">Materia</th><th scope="col">Resultado</th></tr></thead>
                <tbody>
                  {plan.items.map((i) => (
                    <tr key={i.linea}><th scope="row">{i.linea}</th><td>{i.email}</td><td>{i.cursoNombre || i.curso}</td><td>{i.asignatura || i.materia}</td><td>{i.estado === 'ok' ? '✓ ' : i.estado === 'ya' ? '= ' : '✗ '}{i.msg}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            {plan.ok > 0 && <div><button type="button" className="btn small" disabled={busy} onClick={aplicar}>{busy ? 'Asignando…' : `Asignar ${plan.ok} materias`}</button></div>}
          </>
        )}
        {note && <Notice tone={note.tone}>{note.text}</Notice>}
      </div>
    </details>
  )
}
