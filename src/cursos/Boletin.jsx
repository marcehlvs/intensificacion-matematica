// Hoja de boletín en el formato del RITE (Registro Institucional de Trayectorias Educativas, nivel secundario) e
// impresión en portal fuera de la app. La usan el boletín oficial del curso (BoletinCurso) y la copia publicada que ven
// alumno y familia (BoletinPublicado).
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { printBoletin } from './printBoletin'

const Field = ({ label, value }) => <p><b>{label}:</b> {value || <span className="bol-blank" />}</p>

export function BoletinSheet({ b }) {
  const rows = b.rows || [{ ...b.row, subject: b.row.subject }]
  const cell = (v) => <td>{v}</td>
  return (
    <section className="bol bol-page" aria-label={`Boletín de ${b.name}, ciclo lectivo ${b.year}`}>
      <h1>REGISTRO INSTITUCIONAL DE TRAYECTORIAS EDUCATIVAS</h1>
      <h2>NIVEL DE EDUCACIÓN SECUNDARIA</h2>
      <div className="bol-row"><div className="bol-2"><Field label="ESCUELA" value={b.school} /></div><div><Field label="DISTRITO" value={b.district} /></div></div>
      <div className="bol-row"><div><Field label="CICLO LECTIVO" value={b.year} /></div><div><Field label="AÑO" value={b.level} /></div><div><Field label="SECCIÓN" value={b.section} /></div></div>
      <div className="bol-row"><div className="bol-2"><Field label="ESTUDIANTE" value={b.name} /></div><div><Field label="DNI" value="" /></div><div><Field label="TURNO" value={b.shift} /></div></div>
      <hr />
      <table>
        <colgroup>{[5, 18, 5, 8, 8, 8, 8, 8, 8, 8, 16].map((w, i) => <col key={i} style={{ width: `${w}%` }} />)}</colgroup>
        <thead>
          <tr>
            <th scope="col">TIPO<br />(C-R)</th><th scope="col" className="l">MATERIAS</th><th scope="col">AÑO</th>
            <th scope="col">1º VALORACIÓN<br />PRELIMINAR</th><th scope="col">CALIF.<br />1º CUATR.</th>
            <th scope="col">2º VALORACIÓN<br />PRELIMINAR</th><th scope="col">CALIF.<br />2º CUATR.</th>
            <th scope="col">INTENSIF.<br />DICIEMBRE</th><th scope="col">INTENSIF.<br />FEBRERO</th>
            <th scope="col">CALIF.<br />FINAL</th><th scope="col" className="l">OBSERVACIONES</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, idx) => (
            <tr key={`${r.tipo || ''}-${r.year || ''}-${r.subject}-${idx}`}>
              {cell(r.tipo)}<td className="l">{r.subject}</td>{cell(r.year || b.level.replace('°', ''))}
              {cell(r.val1)}{cell(r.cal1)}{cell(r.val2)}{cell(r.cal2)}{cell(r.dic)}{cell(r.feb)}{cell(r.final)}
              <td className="l obs">{(r.obs1 || r.obs2 || !b.rows) && <>1°C: {r.obs1}<br />2°C: {r.obs2}</>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="bol-note">NOTAS: 1) TIPO indica «C» (primera vez) o «R» (recursada). 2) VALORACIÓN PRELIMINAR: TEA/TEP/TED. 3) CALIFICACIÓN FINAL: cursada con 7; intensificación de diciembre y febrero con 4.</p>
      {b.pending.length > 0 && (
        <>
          <h3>MATERIAS PENDIENTES DE APROBACIÓN</h3>
          <table>
            <colgroup>{[28, 15, 17, 40].map((w, i) => <col key={i} style={{ width: `${w}%` }} />)}</colgroup>
            <thead><tr><th scope="col" className="l">MATERIA</th><th scope="col">ESTADO</th><th scope="col">FECHA DE APROBACIÓN</th><th scope="col" className="l">OBSERVACIÓN</th></tr></thead>
            <tbody>{b.pending.map((p) => <tr key={p.subject}><td className="l">{p.subject}</td><td>{p.state}</td><td>{p.date}</td><td className="l obs">{p.note}</td></tr>)}</tbody>
          </table>
        </>
      )}
      <table className="bol-att">
        <colgroup><col style={{ width: '40%' }} /><col style={{ width: '20%' }} /><col style={{ width: '20%' }} /><col style={{ width: '20%' }} /></colgroup>
        <thead><tr><td /><th scope="col">1º CUATRIMESTRE</th><th scope="col">2º CUATRIMESTRE</th><th scope="col">TOTAL</th></tr></thead>
        <tbody>
          <tr><th scope="row" className="l">DÍAS HÁBILES</th>{cell(b.days.t1)}{cell(b.days.t2)}{cell(b.days.total)}</tr>
          <tr><th scope="row" className="l">INASISTENCIAS</th>{cell(b.absences.t1)}{cell(b.absences.t2)}{cell(b.absences.total)}</tr>
        </tbody>
      </table>
      <div className="bol-sign"><div>DIRECTORA / DIRECTOR</div><div>ADULTO/A RESPONSABLE</div><div>ESTUDIANTE</div></div>
      <p className="bol-foot">Generado el {new Date().toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })}</p>
    </section>
  )
}

// Dibuja las hojas fuera de la app y abre el diálogo de impresión; se ven solo al imprimir.
export function usePrint() {
  const [job, setJob] = useState(null)
  const ran = useRef(null)
  useEffect(() => {
    if (!job || ran.current === job) return
    ran.current = job
    printBoletin(job.title, () => setJob(null))
  }, [job])
  const portal = job && createPortal(<div className="boletin-print">{job.items.map((b, i) => <BoletinSheet key={i} b={b} />)}</div>, document.body)
  return [(title, items) => setJob({ title, items }), portal]
}
