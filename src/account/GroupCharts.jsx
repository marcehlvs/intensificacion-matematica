// Gráficos y medidas de un curso en un cuatrimestre. Todos los valores quedan escritos: no dependen del color.
import Notice from '../shared/Notice'
import { WEAK_BELOW, MIN_ITEMS, extraText } from './progressData'
import { topicStats, byDifficulty, groupMeasures, studentLevels, histogram, errorShares } from './stats'

const FEW_STUDENTS = 5
const num = (v, unit = '%') => (v === null ? '—' : `${v.toLocaleString('es-AR', { maximumFractionDigits: 1 })}${unit}`)
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`

function Donut({ slices, total, center, caption }) {
  const R = 60, C = 2 * Math.PI * R
  const visible = slices.filter((s) => s.value > 0)
  let start = 0
  return (
    <div className="donut">
      <svg viewBox="0 0 160 160" role="img" aria-label={`${caption}: ${visible.map((s) => `${s.label}, ${s.value}`).join('; ')}`}>
        {visible.map((s) => {
          const length = (s.value / total) * C, gap = visible.length > 1 ? 2 : 0
          const circle = (
            <circle key={s.id} className={`slice ${s.id}`} cx="80" cy="80" r={R} strokeDasharray={`${Math.max(length - gap, 0.5)} ${C}`} strokeDashoffset={-start} transform="rotate(-90 80 80)">
              <title>{`${s.label}: ${s.value} (${num((s.value / total) * 100)})`}</title>
            </circle>
          )
          start += length
          return circle
        })}
        <text x="80" y="78" className="donut-total">{total}</text>
        <text x="80" y="98" className="donut-unit">{center}</text>
      </svg>
      <ul className="legend">
        {slices.map((s) => (
          <li key={s.id}><i className={`gkey ${s.id}`} aria-hidden="true" /><span>{s.label}</span><strong>{s.value} · {num((s.value / total) * 100)}</strong></li>
        ))}
      </ul>
    </div>
  )
}

function TopicBars({ stats }) {
  return (
    <ol className="tbars">
      {byDifficulty(stats).map((t) => (
        <li key={t.n}>
          <div className="brow"><span>{t.title}</span><strong>{t.done ? num(t.pct) : '—'}</strong></div>
          <div className="track" aria-hidden="true">
            <span className={`mark-bar ${t.level}`} style={{ width: `${t.pct || 0}%` }} />
            <span className="limit" style={{ left: `${WEAK_BELOW}%` }} />
          </div>
          <span className="qpts">
            {t.done ? `${t.ok} de ${t.done} bien · ${plural(t.students, 'alumno', 'alumnos')}` : extraText(t) ? 'Sin respuestas propias' : 'Sin resolver todavía'}
            {extraText(t) && ` · ${extraText(t)}`}
            {t.level === 'reforzar' && <b className="weak"> · Reforzar</b>}
            {t.level === 'pocos' && t.done > 0 && ' · Pocos datos'}
          </span>
        </li>
      ))}
    </ol>
  )
}

function Histogram({ bins }) {
  const max = Math.max(1, ...bins.map((b) => b.value))
  return (
    <ol className="histo" aria-label="Cantidad de alumnos por intervalo de porcentaje de aciertos">
      {bins.map((b) => (
        <li key={b.from} aria-label={`De ${b.from} a ${b.to} por ciento: ${plural(b.value, 'alumno', 'alumnos')}`}>
          <div className="col"><strong>{b.value}</strong><span style={{ height: `${(b.value / max) * 100}%` }} /></div>
          <small>{b.label}</small>
        </li>
      ))}
    </ol>
  )
}

export default function GroupCharts({ topics, reports }) {
  const stats = topicStats(topics, reports)
  const recorded = stats.reduce((s, t) => s + t.done + t.helped + t.blank, 0)
  if (!recorded) return <Notice tone="info">Los gráficos aparecen cuando haya resultados de este cuatrimestre para la opción elegida.</Notice>

  const measured = byDifficulty(stats).filter((t) => t.level !== 'pocos')
  const hardest = measured[0], easiest = measured[measured.length - 1]
  const g = groupMeasures(reports)
  const levels = studentLevels(reports)
  const errors = errorShares(stats)
  const totalErrors = errors.reduce((s, e) => s + e.value, 0)

  return (
    <div className="gpanel">
      {g.n < FEW_STUDENTS && <Notice tone="warn">{g.n === 0 ? `Ningún alumno respondió todavía ${MIN_ITEMS} ítems o más sin ayuda.` : `Hay datos suficientes de ${plural(g.n, 'alumno', 'alumnos')}.`} Con menos de {FEW_STUDENTS}, tomá los resultados como orientativos.</Notice>}

      {measured.length > 1 && hardest.pct !== easiest.pct && (
        <dl className="highlights">
          <div className="card"><dt>Donde hay más dificultad</dt><dd><strong>{hardest.title}</strong><span>{num(hardest.pct)} de aciertos</span></dd></div>
          <div className="card"><dt>Donde les va mejor</dt><dd><strong>{easiest.title}</strong><span>{num(easiest.pct)} de aciertos</span></dd></div>
        </dl>
      )}

      <section className="card gcard gwide">
        <h3 className="h3">Aciertos por tema</h3>
        <p className="qpts">De mayor a menor dificultad. La línea marca el {WEAK_BELOW}%. El porcentaje usa lo respondido sin ayuda. Muchos ítems sin responder o con ayuda también pueden indicar dificultad.</p>
        <TopicBars stats={stats} />
      </section>

      <section className="card gcard">
        <h3 className="h3">¿Dónde se concentran los errores?</h3>
        <p className="qpts">Reparto de los errores entre temas. Un tema muy practicado puede juntar más errores aunque no sea el más difícil.</p>
        {totalErrors ? <Donut slices={errors} total={totalErrors} center={totalErrors === 1 ? 'error' : 'errores'} caption="Errores por tema" /> : <p className="prompt">No hay errores registrados.</p>}
      </section>

      <section className="card gcard">
        <h3 className="h3">Situación de los alumnos</h3>
        <p className="qpts">Según sus aciertos en todo el cuatrimestre.</p>
        <Donut slices={levels} total={reports.length} center={reports.length === 1 ? 'alumno' : 'alumnos'} caption="Alumnos según su situación" />
      </section>

      <section className="card gcard gwide">
        <h3 className="h3">Posición y dispersión del grupo</h3>
        <p className="qpts">Variable: porcentaje de aciertos de cada alumno. Entran quienes respondieron {MIN_ITEMS} ítems o más sin ayuda (n = {g.n}).</p>
        <dl className="measures">
          <div><dt>Media</dt><dd>{num(g.mean)}</dd></div>
          <div><dt>Mediana</dt><dd>{num(g.median)}</dd></div>
          <div><dt>Desvío estándar</dt><dd>{num(g.sd, ' puntos')}</dd></div>
          <div><dt>Coef. de variación</dt><dd>{num(g.cv)}</dd></div>
          <div><dt>Mínimo y máximo</dt><dd>{g.n ? `${num(g.min)} – ${num(g.max)}` : '—'}</dd></div>
        </dl>
        {g.n > 0 && <><h4 className="h4">Alumnos por intervalo de aciertos (%)</h4><Histogram bins={histogram(reports)} /></>}
      </section>

      <section className="card gcard gwide">
        <h3 className="h3">Detalle por tema</h3>
        <div className="ptable-wrap" tabIndex={0} role="region" aria-label="Medidas por tema">
          <table className="ptable">
            <thead><tr><th scope="col">Tema</th><th scope="col">Aciertos del grupo</th><th scope="col">Media</th><th scope="col">Mediana</th><th scope="col">Desvío (puntos)</th><th scope="col">n</th><th scope="col">A reforzar</th><th scope="col">Con ayuda</th><th scope="col">Sin responder</th></tr></thead>
            <tbody>
              {byDifficulty(stats).map((t) => (
                <tr key={t.n}><th scope="row">{t.title}</th><td>{t.done ? num(t.pct) : '—'}</td><td>{num(t.measures.mean)}</td><td>{num(t.measures.median)}</td><td>{num(t.measures.sd, '')}</td><td>{t.measures.n}</td><td>{t.toReinforce}</td><td>{t.helped}</td><td>{t.blank}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="qpts">Media, mediana y desvío usan el porcentaje de cada alumno con {MIN_ITEMS} ítems o más en el tema (n). «Aciertos del grupo» suma todos los ítems respondidos sin ayuda, por eso puede no coincidir con la media.</p>
      </section>
    </div>
  )
}
