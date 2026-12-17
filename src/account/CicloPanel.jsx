// Ajustes → Archivo → Ciclo lectivo: abrir un ciclo nuevo, dejar el anterior en solo lectura, limpiar los QR viejos sin usar
// y pasar a los alumnos al curso siguiente. No borra ni mueve nada de un año cerrado: el archivo queda para consultar y respaldar.
import { useMemo, useState } from 'react'
import Notice from '../shared/Notice'
import Dialog from '../shared/Dialog'
import { useLoad, Status } from './common'
import { backend, useAccount, saveCiclo } from './store'
import { courseLabel } from './estructuraLogic'
import {
  cambiarAnioActual, reabrirAnio, isYear, planPromocion, codigosViejos, resumenOmitidos, MOTIVOS_OMITIDO,
} from './cicloLogic'

const MSG_ERROR = 'No se pudo completar. Revisá la conexión y que las reglas de Firestore estén publicadas (npm run deploy).'

export default function CicloPanel() {
  const { ciclo } = useAccount()
  const [nuevo, setNuevo] = useState(String(Number(ciclo.actual) + 1))
  const [cerrarAnterior, setCerrarAnterior] = useState(true)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState(null)
  const [ask, setAsk] = useState(null)

  const cursos = useLoad('listCursos')
  const inscripciones = useLoad('listInscripciones')
  const cuentas = useLoad('listStudents')
  const codigos = useLoad('listCodigos')

  const [origen, setOrigen] = useState(String(Number(ciclo.actual) - 1))
  const [destino, setDestino] = useState(ciclo.actual)
  const [actualizarPerfil, setActualizarPerfil] = useState(true)

  const run = async (fn, okText) => {
    setAsk(null); setBusy(true); setNote(null)
    try { setNote({ tone: 'success', text: await fn() || okText }) } catch { setNote({ tone: 'error', text: MSG_ERROR }) }
    setBusy(false)
  }

  const cambio = useMemo(() => cambiarAnioActual(ciclo, nuevo, { cerrarAnterior }), [ciclo, nuevo, cerrarAnterior])
  const viejos = useMemo(() => (codigos.data ? codigosViejos(codigos.data, ciclo) : []), [codigos.data, ciclo])
  const plan = useMemo(() => (cursos.data && inscripciones.data
    ? planPromocion({ origen, destino, cursos: cursos.data, inscripciones: inscripciones.data, cuentas: cuentas.data || [] })
    : null), [origen, destino, cursos.data, inscripciones.data, cuentas.data])
  const omitidos = plan ? resumenOmitidos(plan.omitidos) : {}
  const etiqueta = (id) => { const c = cursos.data?.find((x) => x.id === id); return c ? courseLabel(c) : id }
  const porCurso = useMemo(() => {
    const m = {}
    plan?.items.forEach((it) => { const k = `${etiqueta(it.desdeId)} → ${etiqueta(it.cursoId)}`; m[k] = (m[k] || 0) + 1 })
    return Object.entries(m)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, cursos.data])

  const aplicarCiclo = () => run(async () => {
    await saveCiclo(cambio.ciclo)
    return `Listo: el ciclo activo es ${cambio.ciclo.actual}${cambio.ciclo.cerrados.length ? ` y quedan en solo lectura: ${cambio.ciclo.cerrados.join(', ')}` : ''}.`
  })
  const reabrir = (y) => run(async () => { await saveCiclo(reabrirAnio(ciclo, y).ciclo); return `El ciclo ${y} volvió a estar abierto para escribir.` })
  const limpiarQr = () => run(async () => {
    const n = await (await backend()).deleteCodigos(viejos.map((c) => c.id)); codigos.reload()
    return `Se borraron ${n} ${n === 1 ? 'código sin usar' : 'códigos sin usar'}.`
  })
  const promover = () => run(async () => {
    const n = await (await backend()).promoverAlumnos(plan.items, destino, { actualizarPerfil }); inscripciones.reload()
    return `Se inscribieron ${n} ${n === 1 ? 'alumno' : 'alumnos'} en ${destino}. ${origen} no se modificó.`
  })

  const cargando = cursos.error || inscripciones.error
  const yearBad = !isYear(nuevo)

  return (
    <>
      <p className="qpts">
        Cada año guarda sus propias notas, asistencias, periodos, inscripciones y boletines. Un año cerrado queda <strong>solo para consultar y descargar</strong>:
        nadie puede crear, editar ni borrar nada de ese año, ni por accidente. Los QR sin usar de un año cerrado dejan de servir.
      </p>

      <article className="card fields">
        <h3 className="h3">Ciclo activo: {ciclo.actual}</h3>
        <p className="qpts" role="status">
          {ciclo.cerrados.length ? <>En solo lectura: {ciclo.cerrados.map((y) => (
            <span key={y}> <strong>{y}</strong> <button type="button" className="btn small ghost" disabled={busy} onClick={() => setAsk({ tipo: 'reabrir', y })}>Reabrir</button></span>
          ))}</> : 'Ningún año está cerrado todavía.'}
        </p>
        <label className="field"><span>Abrir el ciclo</span>
          <input type="text" inputMode="numeric" maxLength={4} value={nuevo} onChange={(e) => setNuevo(e.target.value)} />
        </label>
        <label className="check"><input type="checkbox" checked={cerrarAnterior} onChange={(e) => setCerrarAnterior(e.target.checked)} /> Dejar {ciclo.actual} en solo lectura</label>
        {!yearBad && nuevo === ciclo.actual && <Notice tone="info">Ese ya es el ciclo activo.</Notice>}
        {yearBad && <Notice tone="error">Escribí un año de cuatro cifras, por ejemplo {Number(ciclo.actual) + 1}.</Notice>}
        {!yearBad && !cambio.ok && <Notice tone="error">{cambio.error}</Notice>}
        <div>
          <button type="button" className="btn small" disabled={busy || yearBad || !cambio.ok || nuevo === ciclo.actual} onClick={() => setAsk({ tipo: 'ciclo' })}>Abrir ciclo {isYear(nuevo) ? nuevo : ''}</button>
        </div>
      </article>

      <article className="card fields">
        <h3 className="h3">Pasar alumnos al curso siguiente</h3>
        <p className="qpts">Inscribe a cada alumno en el curso del año siguiente (1.º «A» → 2.º «A»), sin imprimir QR nuevos. No toca el año de origen y se puede repetir: quien ya está inscripto se saltea.</p>
        <div className="row-actions">
          <label className="field"><span>Desde</span><input type="text" inputMode="numeric" maxLength={4} value={origen} onChange={(e) => setOrigen(e.target.value)} /></label>
          <label className="field"><span>Hacia</span><input type="text" inputMode="numeric" maxLength={4} value={destino} onChange={(e) => setDestino(e.target.value)} /></label>
        </div>
        <label className="check"><input type="checkbox" checked={actualizarPerfil} onChange={(e) => setActualizarPerfil(e.target.checked)} /> También actualizar el curso y la sección del perfil del alumno</label>
        {cargando ? <Status error reload={() => { cursos.reload(); inscripciones.reload() }} /> : !plan ? <p role="status">Leyendo cursos e inscripciones…</p>
          : !plan.ok ? <Notice tone="error">{plan.error}</Notice>
          : isYear(destino) && ciclo.cerrados.includes(destino) ? <Notice tone="error">El año {destino} está en solo lectura: no se puede inscribir a nadie.</Notice>
          : (
            <>
              <p className="qpts" role="status"><strong>{plan.items.length}</strong> {plan.items.length === 1 ? 'alumno para pasar' : 'alumnos para pasar'}{plan.omitidos.length ? ` · ${plan.omitidos.length} no se pasan solos` : ''}.</p>
              {porCurso.length > 0 && <ul className="qpts">{porCurso.map(([k, n]) => <li key={k}>{k}: {n}</li>)}</ul>}
              {Object.entries(omitidos).length > 0 && <ul className="qpts">{Object.entries(omitidos).map(([m, n]) => <li key={m}>{n} · {MOTIVOS_OMITIDO[m]}</li>)}</ul>}
              <div><button type="button" className="btn small" disabled={busy || !plan.items.length} onClick={() => setAsk({ tipo: 'promover' })}>Pasar {plan.items.length} {plan.items.length === 1 ? 'alumno' : 'alumnos'} a {destino}</button></div>
            </>
          )}
      </article>

      <article className="card fields">
        <h3 className="h3">QR viejos sin usar</h3>
        {codigos.error ? <Status error reload={codigos.reload} /> : !codigos.data ? <p role="status">Leyendo códigos…</p> : (
          <>
            <p className="qpts" role="status"><strong>{viejos.length}</strong> {viejos.length === 1 ? 'código de alumno sin usar' : 'códigos de alumno sin usar'} de ciclos cerrados o anteriores a {ciclo.actual}. Los ya usados y los de familias no se tocan.</p>
            <div><button type="button" className="btn small ghost" disabled={busy || !viejos.length} onClick={() => setAsk({ tipo: 'qr' })}>Borrar {viejos.length} {viejos.length === 1 ? 'código' : 'códigos'}</button></div>
          </>
        )}
      </article>

      {note && <Notice tone={note.tone}>{note.text}</Notice>}

      {ask?.tipo === 'ciclo' && (
        <Dialog title={`¿Abrir el ciclo ${nuevo}?`} confirmLabel="Sí, abrir" onCancel={() => setAsk(null)} onConfirm={aplicarCiclo}>
          Las pantallas de la escuela van a abrir en {nuevo}.{cerrarAnterior ? ` ${ciclo.actual} queda en solo lectura: nadie podrá cargar ni cambiar notas, asistencias ni inscripciones de ese año, y sus QR sin usar dejan de servir.` : ''} Podés reabrir un año si hace falta corregir algo.
        </Dialog>
      )}
      {ask?.tipo === 'reabrir' && (
        <Dialog title={`¿Reabrir ${ask.y}?`} confirmLabel="Sí, reabrir" onCancel={() => setAsk(null)} onConfirm={() => reabrir(ask.y)}>
          Se va a poder escribir de nuevo en {ask.y}. Volvé a cerrarlo cuando termines de corregir.
        </Dialog>
      )}
      {ask?.tipo === 'promover' && (
        <Dialog title="¿Pasar a los alumnos de curso?" confirmLabel="Sí, pasar" onCancel={() => setAsk(null)} onConfirm={promover}>
          Se van a inscribir {plan.items.length} alumnos en {destino}{actualizarPerfil ? ' y se cambia su curso en el perfil' : ''}. El historial de {origen} queda como está.
        </Dialog>
      )}
      {ask?.tipo === 'qr' && (
        <Dialog title="¿Borrar los QR viejos?" confirmLabel="Sí, borrar" danger onCancel={() => setAsk(null)} onConfirm={limpiarQr}>
          Se borran {viejos.length} códigos de alumno que nadie usó. Si hace falta uno, se emite de nuevo desde Códigos de ingreso.
        </Dialog>
      )}
    </>
  )
}
