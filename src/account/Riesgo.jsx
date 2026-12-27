// Tabla de alumnos en riesgo del curso (solo lectura). La lógica y los límites están en riesgoLogic.js.
import Indicadores from '../shared/Indicadores'
import { fraccion } from './faltasLogic'

const MOTIVO = { faltas: 'Faltas', materias: 'Materias' }

export function RiesgoTabla({ rows, resumen, limites }) {
  const items = [
    { valor: `${resumen.enRiesgo}/${resumen.alumnos}`, rotulo: 'alumnos en riesgo', tono: resumen.enRiesgo ? 'no' : 'ok' },
    { valor: resumen.porFaltas, rotulo: `con más de ${limites.faltas} faltas`, tono: resumen.porFaltas ? 'warn' : '' },
    { valor: resumen.porMaterias, rotulo: `con más de ${limites.materias} materias`, tono: resumen.porMaterias ? 'warn' : '' },
  ]
  return (
    <>
      <Indicadores titulo="Resumen de riesgo del curso" items={items} />
      <p className="qpts">Riesgo: más de {limites.faltas} faltas en el ciclo, o más de {limites.materias} materias desaprobadas entre las del ciclo (cursada sin aprobar y sin recuperar) y las pendientes de años anteriores que recursa.</p>
      {rows.length === 0 ? <p className="qpts">No hay alumnos inscriptos.</p> : (
        <div className="ptable-wrap" tabIndex={0} role="region" aria-label="Alumnos en riesgo">
          <table className="ptable">
            <thead><tr><th scope="col">Alumno</th><th scope="col">Faltas</th><th scope="col">Materias del ciclo</th><th scope="col">Pendientes</th><th scope="col">Total materias</th><th scope="col">Estado</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.uid} className={r.enRiesgo ? 'is-review' : ''}>
                  <th scope="row">{r.nombre}</th>
                  <td>{fraccion(r.faltas)}</td>
                  <td>{r.desaprobadas}</td>
                  <td>{r.pendientes}</td>
                  <td><strong>{r.materias}</strong></td>
                  <td>{r.enRiesgo ? <span className="status-chip warn">! En riesgo: {r.motivos.map((m) => MOTIVO[m]).join(' y ').toLowerCase()}</span> : <span className="status-chip ok">✓ Sin riesgo</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
