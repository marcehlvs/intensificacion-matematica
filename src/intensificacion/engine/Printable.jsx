// Hoja para imprimir o guardar como PDF: consignas y espacio para resolver, sin respuestas.
// Se dibuja fuera de la app y solo se ve al imprimir (ver «@media print» en index.css).
import { createPortal } from 'react-dom'
import Rich from '../../shared/Rich'
import { XYChart } from './Charts'
import { Plane, TriangleFigure, NumberLine, Trapezoid } from './Geometry'
import { fieldsOf } from './check'
import { FunctionGraph } from './Graphs'

const Line = ({ label, unit }) => (
  <p className="p-line"><span><Rich text={label} /></span><i />{unit && <b>{unit}</b>}</p>
)

// En papel no se toca ni se usan botones: se reemplazan esas indicaciones.
const paperText = (text) => text
  .replace(' Tocá dos puntos de la recta en el plano.', '')
  .replace(' Elegí cada recta y tocá dos de sus puntos en el plano.', '')
  .replace(' Tocá la recta y ajustá con los botones − y +.', '')
  .replace(' Ubicá el extremo, elegí el tipo de punto y hacia dónde se sombrea.', '')
  .replace('Elegí el gráfico que corresponde a la función', 'Realizá el gráfico de la función')
  .replace(' (la línea punteada es la asíntota)', ' y marcá la asíntota')
  .replace(/ (Si no corta un eje, usá ∅\. |Si hay dos raíces, separalas con «;»; si no hay, usá ∅\.)/, ' ')
  .replace(' (separados con «;»)', '')
    .replace(' Elegí las opciones y mirá cómo queda la construcción.', '')
  .replace(' Podés tocar el gráfico o usar los botones − y +.', '')
  .replace('escribí cuántos grados le corresponden a cada sector.', 'indicá cuántos grados le corresponden a cada sector y dibujalo.')

function PrintChart({ chart }) {
  if (chart.type !== 'torta') return <div className="p-chart"><XYChart chart={chart} values={{}} disabled onChange={() => {}} /></div>
  return (
    <div className="p-pie">
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <circle cx="100" cy="100" r="90" fill="none" stroke="#000" strokeWidth="1.2" />
        <circle cx="100" cy="100" r="2" />
        <line x1="100" y1="100" x2="100" y2="10" stroke="#000" />
      </svg>
      <div>{chart.points.map((p) => <Line key={p.key} label={`${p.label}:`} unit="°" />)}</div>
    </div>
  )
}

function PrintItem({ item, hint }) {
  const fields = item.table || item.chart || item.plane || item.axis || item.sketch ? [] : fieldsOf(item)
  // Con un solo resultado se deja espacio para resolver y una única línea, sin pistas de cómo llegar.
  const single = fields.length === 1 && !['angle', 'factor'].includes(fields[0].kind)
  const prompt = item.paper || paperText(item.prompt || '')
  const isAngle = fields[0]?.kind === 'angle'
  const isFactor = fields.some((f) => f.kind === 'factor')
  return (
    <div className="p-item">
      {prompt && <p><b>{item.label || item.id})</b> <Rich text={prompt} /></p>}
      {hint && <p className="p-hint"><b>Pista para tu carpeta:</b> <Rich text={hint} /></p>}

      {item.table && (
        <table className="p-table">
          {item.table.head && <thead><tr>{item.table.head.map((h) => <th key={h}>{h}</th>)}</tr></thead>}
          <tbody>
            {item.table.rows.map((row, r) => (
              <tr key={r}>{row.map((c, i) => <td key={i}>{typeof c === 'object' ? '' : c}</td>)}</tr>
            ))}
          </tbody>
        </table>
      )}
      {item.chart && <PrintChart chart={item.chart} />}

      {item.graph && <div className="p-graph"><FunctionGraph graph={item.graph} /></div>}
      {item.sketch && <div className="p-plane"><FunctionGraph graph={{ window: item.sketch.window, curves: [] }} /></div>}
      {item.shape && <div className="p-tri"><Trapezoid shape={item.shape} /></div>}
      {item.plane && <div className="p-plane"><Plane value="" disabled onChange={() => {}} /></div>}
      {item.axis && <div className={`p-axis ${item.axis.kind === 'point' ? 'p-axis-build' : ''}`}><NumberLine field={item.axis} value="" disabled onChange={() => {}} /></div>}
      {item.figure && <div className="p-tri"><TriangleFigure figure={item.figure} choices={[]} /></div>}
      {fields.length > 0 && !isFactor && <div className="p-space" />}
      {item.paperBlank ? null
        : isAngle ? <p className="p-line"><span>Resultado:</span><i /><b>°</b><i /><b>′</b><i /><b>″</b></p>
          : isFactor ? <><div className="p-space" />{fields.map((f) => <Line key={f.key} label={f.aria} />)}</>
            : single ? <Line label="Respuesta:" />
              : fields.map((f) => <Line key={f.key} label={f.kind === 'set' || (f.kind === 'numset' && !f.label) ? 'S =' : /[?=:]$/.test(f.label) ? f.label : `${f.label}:`} />)}
    </div>
  )
}

export default function Printable({ activity, course, term, hintOf }) {
  return createPortal(
    <div className="printable">
     <p className="p-foot">Prof. Juan Marcelo Bejarano · Intensificación en Matemática</p>
     <table className="p-wrap">
      <thead><tr><td><div className="p-gap" /></td></tr></thead>
      <tfoot><tr><td><div className="p-gap" /></td></tr></tfoot>
      <tbody><tr><td><div className="p-body">
      <div className="p-head">
        <h1>Intensificación en Matemática</h1>
        <h2>{course} · {term} · {activity.title}</h2>
      </div>
      <div className="p-student"><Line label="Nombre y apellido:" /><Line label="Fecha:" /></div>
      {(activity.sheet || activity.exercises).map((e) => (
        <section key={e.n}>
          {/* La consigna del ejercicio se mantiene junto a su primer ítem */}
          {e.items.map((item, i) => (
            <div key={item.id} className="p-block">
              {i === 0 && (
                <>
                  <h3>Ejercicio {e.n}. {e.title}</h3>
                  {e.statement && <p><Rich text={e.statement.replace(' con el botón ∅', '').replace(' (usá los botones para los paréntesis y las potencias)', '').replace(/ (Podés escribir|Completá grados|Para escribir)[^]*$/, '')} /></p>}
                  {e.data && <p className="p-data">{e.data}</p>}
                </>
              )}
              <PrintItem item={item} hint={hintOf?.(item.id)} />
            </div>
          ))}
        </section>
      ))}
      </div></td></tr></tbody>
     </table>
    </div>,
    document.body,
  )
}
