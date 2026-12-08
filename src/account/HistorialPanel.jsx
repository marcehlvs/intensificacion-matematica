// Ajustes → Historial (solo el administrador): los últimos cambios en la estructura, los roles del personal y el
// boletín, con quién y cuándo. Solo lectura. Qué se guarda y qué no, en historialLogic.js.
import { useState } from 'react'
import { useLoad, Status } from './common'
import { textoEntrada, filtrarHistorial } from './historialLogic'

const PAGE = 200

export default function HistorialPanel() {
  const [n, setN] = useState(PAGE)
  const { data, error, reload } = useLoad('listHistorial', n)
  const [query, setQuery] = useState('')
  if (!data) return <Status error={error} reload={reload} />
  const list = filtrarHistorial(data, query)
  return (
    <>
      <p className="qpts">Cambios en cursos, materias, docentes de cada materia, roles del personal y boletines, con quién los hizo y cuándo. No guarda notas, faltas ni nombres de alumnos o familias. Nadie lo puede editar ni borrar.</p>
      <div className="fields">
        <label className="field"><span>Buscar</span>
          <input type="search" placeholder="Quién, curso, materia o acción" value={query} autoComplete="off" onChange={(e) => setQuery(e.target.value)} />
        </label>
      </div>
      {data.length === 0 ? <p className="qpts">Todavía no hay cambios registrados. Se anotan desde ahora: lo hecho antes no figura.</p>
        : list.length === 0 ? <p className="qpts">Ningún cambio coincide con la búsqueda.</p> : (
          <ul className="slist historial">
            {list.map((e) => {
              const t = textoEntrada(e)
              return (
                <li key={e.id}>
                  <span><strong>{t.what}</strong>{t.detail ? <><br /><span className="qpts">{t.detail}</span></> : null}<br /><span className="person-meta">{t.who}</span></span>
                  <span className="qpts end">{t.when}</span>
                </li>
              )
            })}
          </ul>
        )}
      {data.length >= n && <button type="button" className="btn ghost small" onClick={() => setN(n + PAGE)}>Ver más</button>}
    </>
  )
}
