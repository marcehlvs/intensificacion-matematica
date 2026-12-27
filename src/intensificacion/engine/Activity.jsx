import { useEffect, useMemo, useRef, useState } from 'react'
import Rich from '../../shared/Rich'
import Dialog from '../../shared/Dialog'
import Notice from '../../shared/Notice'
import { storageAvailable } from '../../shared/storage'
import { activityKey } from '../../shared/progress'
import { marcarDia } from '../../shared/racha'
import { applyHidden, isHidden, termIdOf } from '../data/hidden'
import EyeToggle from './EyeToggle'
import Ring, { toneOf } from '../../shared/Ring'
import Dock, { DockSpace, DockProgress } from '../../shared/Dock'
import { XYChart, PieChart } from './Charts'
import { FunctionGraph, Sketches } from './Graphs'
import { Plane, TriangleFigure, NumberLine, Trapezoid } from './Geometry'
import Printable from './Printable'
import { actividadDeRepaso } from './repasoLogic'
import { pistaDe } from '../../juego/pistas'
import { enlaceConsulta } from '../../cursos/puedeConsultar'
import { trackPdf, trackResults, trackScore, useAccount, activityChanged } from '../../account/store'
import { stable } from '../../account/backup'
import Field, { KeyCtx } from './Field'
import AvatarCard from '../../avatar/AvatarCard'
import { addWin, earns, loadReward, saveReward, switchCharacter, progressOf, requiredCount } from '../../avatar/rewards'
import { fieldsOf, isFieldOk, isFilled, isItemOk, isOpen, linesOk, countedItems, isSkipped, show, itemResult, scoreOf } from './check'

const row0 = (item) => item.table.rows[0].length
// En 6.º el examen corregido no muestra la respuesta correcta de cada ítem (el docente sí la ve).
const showsAnswer = (activity, teacher) => teacher || !String(activity.id).startsWith('6A-')
const points = (x) => x.toLocaleString('es-AR', { maximumFractionDigits: 1 })

const load = (key) => {
  try { return JSON.parse(localStorage.getItem(key)) || {} } catch { return {} }
}

// mode 'practica': cada ítem se comprueba por separado. mode 'examen': se corrige todo al final.
// extra (opcional, solo práctica): algo más para mostrar en cada ítem, como la pista del sabio del modo aventura.
export default function Activity({ activity: given, course, term, extra }) {
  const account = useAccount()
  const { teacher } = account // además, vuelve a dibujar cuando cambia la lista de ocultos
  const activity = applyHidden(given) // sin los ejercicios que el docente ocultó
  // Los exámenes cambiaron de casilleros: se guardan aparte de las respuestas de la versión anterior.
  const storageKey = activityKey(activity)
  const [state, setState] = useState(() => ({ values: {}, checked: {}, submitted: false, ...load(storageKey) }))
  const [open, setOpen] = useState({})
  const [ask, setAsk] = useState(null) // 'submit' | 'reset' | null
  const [printKind, setPrintKind] = useState(null) // null | 'all' | 'repaso'
  const printing = printKind !== null
  const canSave = useMemo(storageAvailable, [])
  const [kbOpen, setKbOpen] = useState(null) // { id, keys } del campo con el foco
  const kbFns = useRef({})
  const kbCtx = useMemo(() => ({
    fns: kbFns,
    open: (id, keys) => setKbOpen({ id, keys }),
    close: (id) => setKbOpen((c) => (c && c.id === id ? null : c)),
  }), [])
  const { values, checked, submitted } = state
  const exam = activity.mode === 'examen'
  const [reward, setReward] = useState(() => loadReward(given.id))

  const version = exam ? 'v2' : 'v1'
  useEffect(() => {
    // Solo si cambió de verdad: abrir una actividad no cuenta como cambio.
    if (stable(load(storageKey)) === stable(state)) return
    try { localStorage.setItem(storageKey, JSON.stringify(state)) } catch { return /* sin almacenamiento */ }
    activityChanged(given.id, version)
    // Cuenta para la racha solo si hay algo respondido («Empezar de nuevo» no).
    if (Object.values(state.values).some(isFilled)) marcarDia()
  }, [storageKey, state])

  // En los exámenes, el puntaje y la corrección quedan ocultos hasta que se pide verlos.
  const revealed = exam && submitted && !!state.scoreSeen
  const items = activity.exercises.flatMap((e) => countedItems(e, values))
  const results = () => Object.fromEntries(items.map((i) => [i.id, itemResult(i, values)]))
  const grade = exam && submitted ? scoreOf(activity.exercises, results()) : null
  // Aviso al panel docente. Se puede repetir: en la cuenta queda solo la primera corrección.
  const sendScore = (seen) => trackScore(activity.id, `${course} · ${term} · ${activity.title}`, activity.exercises, results(), seen)
  // Por si no se pudo enviar en su momento (sin conexión) o el examen se corrigió antes de que existiera el puntaje.
  useEffect(() => { if (exam && submitted) sendScore(!!state.scoreSeen) }, [])
  const revealScore = () => { setState((s) => ({ ...s, scoreSeen: true })); sendScore(true) }
  const checkedOk = items.filter((i) => checked[i.id] && isItemOk(i, values)).length
  const pending = activity.exercises.flatMap((e) => countedItems(e, values, 'filled'))
    .filter((i) => !fieldsOf(i).every((f) => isFilled(values[f.key]))).length

  // Avatar: lo ven los alumnos (y el docente) en las prácticas y en los exámenes. En la práctica suma al comprobar cada ítem;
  // en el examen, al corregir. Cada personaje lleva su propio avance en cada actividad.
  const showAvatar = true
  const rewardIds = activity.exercises.flatMap((e) => e.items.map((i) => i.id))
  const rewardTotal = requiredCount(activity.exercises)
  const updateReward = (next) => {
    setReward(next)
    saveReward(given.id, next)
    if (next.won !== reward.won) activityChanged(given.id, version)
  }

  const change = (item, key, v) => setState((s) => (s.submitted ? s : {
    ...s, values: { ...s.values, [key]: v }, checked: { ...s.checked, [item.id]: false },
  }))
  // En la práctica cuenta la primera comprobación de cada ítem; «Empezar de nuevo» abre una ronda nueva.
  const check = (item) => {
    const result = itemResult(item, values, !!state.helped?.[item.id])
    if (!exam && earns({ ok: isItemOk(item, values), sawSteps: !!(state.helped?.[item.id] || state.seen?.[item.id]) })) {
      updateReward(addWin(reward, item.id, rewardIds, rewardTotal))
    }
    if (state.first?.[item.id] === undefined) trackResults(activity.id, { [item.id]: result })
    setState((s) => ({ ...s, checked: { ...s.checked, [item.id]: true }, first: { [item.id]: result, ...s.first } }))
  }
  // En la práctica, abrir el desarrollo antes de la primera comprobación queda guardado, aunque se recargue la página.
  const toggleSteps = (item) => {
    if (!exam && !open[item.id] && state.first?.[item.id] === undefined) setState((s) => ({ ...s, helped: { ...s.helped, [item.id]: true } }))
    if (!exam && !open[item.id]) setState((s) => ({ ...s, seen: { ...s.seen, [item.id]: true } }))
    setOpen((o) => ({ ...o, [item.id]: !o[item.id] }))
  }
  const submit = () => {
    // En el panel cuenta el primer examen corregido; repetirlo sirve para practicar.
    trackResults(activity.id, results(), { firstOnly: true })
    sendScore(false)
    // El avatar suma al corregir: los ítems bien resueltos van al personaje que está en uso.
    const won = items.reduce((r, i) => (isItemOk(i, values) ? addWin(r, i.id, rewardIds, rewardTotal) : r), reward)
    if (won.won !== reward.won) updateReward(won)
    setState((s) => ({ ...s, submitted: true }))
    setKbOpen(null)
    setAsk(null)
    window.scrollTo(0, 0)
  }
  const reset = () => {
    // La ronda nueva reemplaza a la anterior también en los otros dispositivos.
    setState((s) => ({ values: {}, checked: {}, submitted: false, round: (s.round || 0) + 1 }))
    setOpen({})
    setAsk(null)
    window.scrollTo(0, 0)
  }

  const repaso = !exam ? actividadDeRepaso(activity, state) : null

  // El navegador usa el título de la página como nombre sugerido del PDF.
  const download = (kind = 'all') => {
    const hoja = kind === 'repaso' && repaso ? repaso : activity
    const previous = document.title
    document.title = `${course} - ${term} - ${hoja.title}`.replace(/[·:«»]/g, '').replace(/\s+/g, ' ').trim()
    setPrintKind(kind)
    trackPdf(activity.id, `${course} · ${term} · ${hoja.title}`)
    window.addEventListener('afterprint', () => { document.title = previous; setPrintKind(null) }, { once: true })
    // Un instante para que React actualice la hoja imprimible y se vea «Preparando…» antes de abrir el diálogo.
    setTimeout(() => window.print(), 120)
  }
  const pdfButton = (
    <button type="button" className={`btn ghost ${printKind === 'all' ? 'loading' : ''}`} onClick={() => download('all')} disabled={printing} aria-busy={printKind === 'all'}>
      {printKind === 'all' ? 'Preparando…' : <><span aria-hidden="true">⬇</span> Descargar PDF</>}
    </button>
  )
  const repasoButton = repaso && (
    <button type="button" className={`btn ghost ${printKind === 'repaso' ? 'loading' : ''}`} onClick={() => download('repaso')} disabled={printing} aria-busy={printKind === 'repaso'}>
      {printKind === 'repaso' ? 'Preparando…' : <><span aria-hidden="true">📝</span> Hoja de repaso ({repaso.totalRepaso})</>}
    </button>
  )

  const renderItem = (item, exercise) => {
    // Solo en práctica: en los exámenes no se ofrece ayuda.
    const consulta = !exam && enlaceConsulta(account, `${course} · ${activity.title}: ej. ${exercise.n}, ítem ${item.label || item.id}`)
    const skipped = exam && submitted && isSkipped(exercise, item, values)
    const reveal = !skipped && (exam ? revealed : !!checked[item.id])
    const ok = reveal && isItemOk(item, values)
    const markOf = (f) => (reveal ? isFieldOk(f, values[f.key]) : undefined)
    const wrong = reveal ? fieldsOf(item).filter((f) => !isFieldOk(f, values[f.key])) : []
    return (
      <article key={item.id} id={`it-${item.id}`} className="card" aria-label={`Ítem ${item.label || item.id}`}>
        <header className="card-head">
          <span className="qnum">{item.label || item.id}</span>
          {skipped && <span className="pill">No elegido</span>}
          {reveal && <span className={`badge ${ok ? 'good' : 'bad'}`}><span aria-hidden="true">{ok ? '✓' : '!'}</span>{ok ? 'Correcto' : 'A revisar'}</span>}
        </header>
        {item.prompt && <p className="prompt"><Rich text={item.prompt} /></p>}

        {item.figure && <TriangleFigure figure={item.figure} choices={item.fields.map((f) => values[f.key])} />}

        {item.shape && <Trapezoid shape={item.shape} />}
        {item.graph && <FunctionGraph graph={item.graph} />}
        {item.sketch && <Sketches sketch={item.sketch} value={values[item.sketch.key]} disabled={submitted} mark={markOf(item.sketch)} onChange={(v) => change(item, item.sketch.key, v)} />}

        {item.plane && <Plane value={values[item.plane.key]} disabled={submitted} mark={markOf(item.plane)} onChange={(v) => change(item, item.plane.key, v)}
          names={item.plane.names} marks={reveal && item.plane.names ? linesOk(values[item.plane.key], item.plane) : undefined} />}

        {item.axis && <NumberLine field={item.axis} value={values[item.axis.key]} disabled={submitted} mark={markOf(item.axis)} onChange={(v) => change(item, item.axis.key, v)} />}

        {item.fields && (
          <div className="fields">
            {item.fields.filter((f) => isOpen(item, f, values, { exam, submitted })).map((f) => (
              <Field key={f.key} field={f} value={values[f.key]} disabled={submitted} mark={markOf(f)} onChange={(v) => change(item, f.key, v)} />
            ))}
          </div>
        )}

        {item.table && (
          <div className="tablewrap">
            <table className={`dtable ${row0(item) > 4 ? 'wide' : ''}`}>
              {item.table.head && <thead><tr>{item.table.head.map((h) => <th key={h}>{h}</th>)}</tr></thead>}
              <tbody>
                {item.table.rows.map((row, r) => (
                  <tr key={r}>
                    {row.map((cell, c) => (typeof cell === 'object' ? (
                      <td key={c}><Field compact field={cell} value={values[cell.key]} disabled={submitted} mark={markOf(cell)} onChange={(v) => change(item, cell.key, v)} /></td>
                    ) : c === 0 ? <th key={c}>{cell}</th> : <td key={c}>{cell}</td>))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {item.chart && (item.chart.type === 'torta'
          ? <PieChart chart={item.chart} values={values} disabled={submitted} onChange={(k, v) => change(item, k, v)} />
          : <XYChart chart={item.chart} values={values} disabled={submitted} onChange={(k, v) => change(item, k, v)} />)}

        <div className="item-actions">
          {!exam && (
            <button type="button" className="btn small" disabled={!fieldsOf(item).some((f) => isFilled(values[f.key]))}
              onClick={() => check(item)}>Comprobar</button>
          )}
          {(!exam || revealed) && (
            <button type="button" className="link" aria-expanded={!!open[item.id]} onClick={() => toggleSteps(item)}>
              {open[item.id] ? 'Ocultar desarrollo' : 'Ver desarrollo paso a paso'}
            </button>
          )}
          {consulta && <a className="link" href={consulta}>No entiendo esto</a>}
        </div>

        {wrong.length > 0 && (
          <p className="hint" role="status">
            {exam
              ? (showsAnswer(activity, teacher)
                ? <>Respuesta correcta: {wrong.map((f) => `${f.aria || f.label || ''} ${show(f)}`.replace(/\$/g, '').trim()).join(' · ')}</>
                : 'Este ítem no está bien resuelto. Revisalo con tu profesor.')
              : 'Revisá los casilleros marcados en rojo y volvé a comprobar.'}
          </p>
        )}
        {!exam && extra && (
          <div key={state.round || 0}>
            {extra(item, { wrong: reveal && !ok, solved: ok, onHelp: () => setState((s) => ({ ...s, seen: { ...s.seen, [item.id]: true } })) })}
          </div>
        )}
        {!exam && state.helped?.[item.id] && <p className="qpts">Abriste el desarrollo antes de comprobar: este ítem se registra como «con ayuda».</p>}
        {open[item.id] && (!exam || revealed) && (
          <ol className="steps">{item.steps.map((s, i) => <li key={i}><Rich text={s} /></li>)}</ol>
        )}
      </article>
    )
  }

  const examDock = exam && !submitted

  return (
    <KeyCtx.Provider value={kbCtx}>
      <div className="pdfbar">
        <div className="pdfbar-btns">{pdfButton}{repasoButton}</div>
        <p>{repaso ? 'Podés descargar la práctica entera o una hoja de repaso solo con los ítems que te costaron y su pista.' : 'Hoja para resolver en papel. En la ventana que se abre, elegí «Guardar como PDF».'}</p>
      </div>
      <Printable
        activity={printKind === 'repaso' && repaso ? repaso : activity}
        course={course}
        term={term}
        hintOf={printKind === 'repaso' ? (id) => pistaDe(given.id, id) : undefined}
      />

      {exam && submitted && !revealed && (
        <section className="result score-hidden" aria-labelledby="corregido">
          <h2 id="corregido">Examen corregido</h2>
          <p>Tu puntaje está oculto. Cuando quieras, tocá el botón para ver cuánto sacaste y la corrección.</p>
          <button type="button" className="btn" onClick={revealScore}>Ver mi puntaje</button>
        </section>
      )}
      {revealed && (
        <section className="result" aria-labelledby="resultado">
          <div className="result-head">
            <Ring pct={grade.score} size={112} stroke={10} animate tone={toneOf(grade.score)}>{grade.score}</Ring>
            <div>
              <h2 id="resultado" tabIndex={-1} ref={(el) => el?.focus({ preventScroll: true })}>Tu puntaje</h2>
              <p className="big">{grade.score}<small> / 100 puntos</small></p>
              <p className="qpts">{grade.ok} de {grade.total} ítems correctos</p>
            </div>
          </div>
          <p className="pct">Cada ejercicio vale lo mismo. Un ítem suma cuando todos sus casilleros están bien.</p>
          <p className="qpts">En el progreso queda registrado el primer examen que corregís. Podés repetirlo para practicar.</p>
          {grade.score === 100
            ? <Notice tone="success">¡Excelente! Resolviste todos los ítems bien.</Notice>
            : <Notice tone="info">Abrí «Ver desarrollo paso a paso» en los ítems marcados para repasar cómo se resuelven.</Notice>}
          <ul className="breakdown">
            {grade.parts.map((p) => (
              <li key={p.n} className="brow"><span>Ej. {p.n} · {p.title}</span><strong>{points(p.points)} de {points(p.max)} puntos</strong></li>
            ))}
          </ul>
        </section>
      )}
      {!canSave && <Notice tone="warn">Tu navegador no permite guardar el avance: si cerrás la página, vas a perder lo que resolviste.</Notice>}

      {showAvatar && (
        <AvatarCard progress={progressOf(reward, rewardIds, rewardTotal)} typing={!!kbOpen} reward={reward}
          onChange={(change) => updateReward(change.character && change.character !== reward.character
            ? { ...switchCharacter(given.id, reward, change.character), ...change }
            : { ...reward, ...change })} />
      )}

      {!(exam && submitted) && (
        <div className="tally" role="group" aria-label="Avance">
          <div className="brow">
            <span>{exam ? 'Ítems completos' : 'Ítems correctos comprobados'}</span>
            <strong>{exam ? items.length - pending : checkedOk}/{items.length}</strong>
          </div>
          <div className="bar small" role="progressbar" aria-valuemin={0} aria-valuemax={items.length}
            aria-valuenow={exam ? items.length - pending : checkedOk} aria-label="Avance de la actividad">
            <div className="fill" style={{ width: `${((exam ? items.length - pending : checkedOk) / items.length) * 100}%` }} />
          </div>
        </div>
      )}

      {/* El docente ve también los ocultos (plegados), para poder volver a mostrarlos. */}
      {(teacher ? given : activity).exercises.map((e) => {
        const off = teacher && isHidden(termIdOf(given.id), e.n)
        const heading = <h2><span>Ejercicio {e.n}</span> {e.title}</h2>
        return (
          <section key={e.n} className="section">
            {teacher ? <div className="ex-head">{heading}<EyeToggle activity={given} n={e.n} /></div> : heading}
            {off ? <p className="qpts">Oculto: los alumnos no lo ven, no sale en el PDF y no cuenta en las métricas.</p> : (
              <>
                {e.statement && <div className="card statement"><p className="prompt"><Rich text={e.statement} /></p>{e.data && <p className="rawdata">{e.data}</p>}</div>}
                {e.items.map((item) => renderItem(item, e))}
              </>
            )}
          </section>
        )
      })}

      <div className="footer">
        {exam && !submitted && (
          <button type="button" className="btn" onClick={() => (pending ? setAsk('submit') : submit())}>Corregir examen</button>
        )}
        <button type="button" className="btn ghost" onClick={() => setAsk('reset')}>Empezar de nuevo</button>
        {pdfButton}
        {repasoButton}
      </div>

      {ask && (
        <Dialog
          title={ask === 'submit' ? '¿Corregir igual?' : '¿Empezar de nuevo?'}
          confirmLabel={ask === 'submit' ? 'Corregir' : 'Sí, borrar'}
          onCancel={() => setAsk(null)}
          onConfirm={ask === 'submit' ? submit : reset}
        >
          {ask === 'submit'
            ? `Tenés ${pending} ${pending === 1 ? 'ítem incompleto' : 'ítems incompletos'}.`
            : 'Se borrarán las respuestas de esta actividad, en todos tus dispositivos.'}
        </Dialog>
      )}

      <DockSpace tall />
      {kbOpen ? (
        <Dock label="Teclado de símbolos" lift className="keydock">
          <div className="keys big" role="group" aria-label="Símbolos">
            {kbOpen.keys.map((key) => (
              <button key={key.show} type="button" className={key.show.length > 3 ? 'key word' : 'key'} aria-label={`Agregar ${key.name}`} title={key.name}
                onMouseDown={(e) => e.preventDefault()}
                onClick={(e) => { e.preventDefault(); kbFns.current[kbOpen.id]?.(key) }}>{key.show}</button>
            ))}
          </div>
        </Dock>
      ) : examDock && (
        <Dock label="Avance y corrección">
          <div className="dock-bar">
            <div className="grow"><DockProgress count={items.length - pending} total={items.length} label="ítems completos" /></div>
            <button type="button" className="btn" onClick={() => (pending ? setAsk('submit') : submit())}>Corregir</button>
          </div>
        </Dock>
      )}
    </KeyCtx.Provider>
  )
}
