// Asistencia compacta (preceptor y docente de materia): un alumno por renglón con botones P · A · T · J (un toque en vez
// de un desplegable), el aviso de fin de semana o feriado del Calendario escolar y la barra fija de «Guardar».
// Usa el mismo control `.seg` que la Asistencia de Mis cursos, en versión chica (`.seg-mini`).
import { useId } from 'react'
import Notice from '../shared/Notice'
import Dock, { DockSpace } from '../shared/Dock'
import { useLoad } from './common'
import { dayKind } from '../cursos/calendarioLogic'

// Botones de un estado (radio). La letra se ve; el nombre completo lo leen el lector de pantalla y el «title».
export function Estados({ name, label, opciones, value, onChange }) {
  return (
    <div className="seg seg-mini" role="radiogroup" aria-label={label}>
      {opciones.map(([id, texto]) => (
        <label key={id} className={`st-${id}`} title={texto}>
          <input type="radio" name={name} value={id} aria-label={texto} checked={value === id} onChange={() => onChange(id)} />
          <span aria-hidden="true">{id}</span>
        </label>
      ))}
    </div>
  )
}

// Un renglón: nombre (con la falta del día si suma), los botones y, si corresponde, el motivo a lo ancho.
// «grupos»: [{ id, rotulo, opciones, value, onChange }]; con más de uno (día con Educación Física) cada uno lleva su rótulo.
export function FilaAsistencia({ nombre, falta, grupos, motivo }) {
  const id = useId()
  return (
    <li className={`att-line${falta ? ' falta' : ''}`}>
      <span className="att-name">
        <span id={id}>{nombre}</span>
        {falta && <span className="att-chip att-A">{falta}</span>}
      </span>
      <span className="att-opts">
        {grupos.map((g) => (
          <span key={g.id} className="att-sub">
            {grupos.length > 1 && <span className="att-sub-label" aria-hidden="true">{g.rotulo}</span>}
            <Estados name={`${id}-${g.id}`} label={grupos.length > 1 ? `${g.rotulo}: ${nombre}` : nombre} opciones={g.opciones} value={g.value} onChange={g.onChange} />
          </span>
        ))}
      </span>
      {motivo && (
        <label className="field att-why">
          <span>Motivo <span className="sr-only">de {nombre} </span>(obligatorio en justificado)</span>
          <input type="text" maxLength={200} value={motivo.value} onChange={(e) => motivo.onChange(e.target.value)} />
        </label>
      )}
    </li>
  )
}

// Aviso si el día es sábado o feriado según el Calendario escolar (lo lee cualquier cuenta verificada).
export function AvisoDia({ fecha }) {
  const anio = fecha.slice(0, 4)
  const { data } = useLoad('getCalendar', anio)
  if (!data || data.year !== anio) return null
  const k = dayKind(fecha, data)
  return k.kind === 'weekend' || k.kind === 'holiday' ? <Notice tone="warn">{k.text} Podés cargarla igual si hubo clase.</Notice> : null
}

// Barra fija al pie con el resumen (o el resultado de guardar) y el botón. Reserva su lugar al final de la página.
export function BarraGuardar({ resumen, note, busy, onSave, label = 'Guardar', regionLabel = 'Guardar asistencia', visible = true }) {
  // Sin nada para guardar ni para avisar, la barra no ocupa la pantalla.
  if (!visible && !note) return null
  return (
    <>
      <DockSpace />
      <Dock label={regionLabel} className="compacta">
        <div className="dock-bar">
          <span className={`grow dock-msg${note ? ` ${note.tone}` : ''}`} role="status">{note ? note.text : resumen}</span>
          <button type="button" className={`btn${busy ? ' loading' : ''}`} disabled={busy} onClick={onSave}>{label}</button>
        </div>
      </Dock>
    </>
  )
}
