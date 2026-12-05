// Solo docente: los alumnos registrados del curso y, a pedido, la lista de prueba (no se guarda en ningún lado).
import { useState } from 'react'
import { useLoad, Status, downloadCsv } from '../account/common'
import { taskGroup, byName } from './entregas'
import { ALUMNOS_PRUEBA } from './prueba'

// Los alumnos ficticios de la lista de prueba no tienen cuenta ni datos: no tienen ficha.
const fake = (s) => s.uid.startsWith('prueba-')

export default function Alumnos({ curso }) {
  const { data, error, reload } = useLoad('listStudents')
  const [demo, setDemo] = useState(false)
  if (!data) return <Status error={error} reload={reload} />
  const list = [...data, ...(demo ? ALUMNOS_PRUEBA : [])].filter((s) => taskGroup(s) === curso.id).sort(byName)
  const download = () => downloadCsv(`alumnos-${curso.id}.csv`, [['Nombre', 'Email', 'Tipo'], ...list.map((s) => [s.name, s.email, s.prueba ? 'prueba' : 'registrado'])])
  return (
    <div className="narrow">
      <label className="check"><input type="checkbox" checked={demo} onChange={(e) => setDemo(e.target.checked)} /> Mostrar alumnos de prueba</label>
      <p className="qpts">{list.length} en la lista. Tocá un nombre para ver su ficha (solo lectura). Los ficticios no se guardan y solo los ves vos.</p>
      <ul className="slist">
        {list.map((s) => (
          <li key={s.uid}>
            <span>{fake(s) ? s.name : <a href={`#/cursos/${curso.id}/alumnos/${s.uid}`}>{s.name}</a>}{s.prueba ? ' (prueba)' : ''}</span>
            <span className="qpts">{s.email}</span>
          </li>
        ))}
      </ul>
      <button type="button" className="btn ghost" disabled={!list.length} onClick={download}>Descargar lista (CSV)</button>
    </div>
  )
}
