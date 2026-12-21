// Códigos de ingreso (QR del cuaderno de comunicaciones): se carga la lista del curso, se crean los códigos y se imprime
// la hoja con un QR por alumno y por familia. Esta pantalla no protege nada por sí sola: lo controlan las reglas.
import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import Notice from '../shared/Notice'
import Dialog from '../shared/Dialog'
import { useLoad, Status } from './common'
import { backend, useAccount, anioActivo } from './store'
import { courseLabel, currentYear } from './estructuraLogic'
import { printPanel } from './printPanel'
import { parseListaCurso, buildCodigos, groupOfCourse, ingresoUrl, paginarTarjetas, tarjetasDelCurso, resumenCodigos, sugerirHermanos, agruparHermanos, decodificarCsv, PLANTILLA_CSV } from './codigosLogic'

const EJEMPLO = 'Pegá la columna de nombres\nAna Pérez\nLuis Pérez\nMaría Gómez'
const bajarPlantilla = () => {
  const url = URL.createObjectURL(new Blob([PLANTILLA_CSV], { type: 'text/csv;charset=utf-8' }))
  Object.assign(document.createElement('a'), { href: url, download: 'plantilla-curso.csv' }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
const base = () => `${window.location.origin}${window.location.pathname}`

function Hoja({ tarjetas, titulo }) {
  const [qr, setQr] = useState(null)
  useEffect(() => {
    let alive = true
    Promise.all(tarjetas.map((t) => QRCode.toDataURL(ingresoUrl(base(), t.codigo), { margin: 1, width: 240, errorCorrectionLevel: 'M' })))
      .then((urls) => alive && setQr(urls)).catch(() => alive && setQr('error'))
    return () => { alive = false }
  }, [tarjetas])
  if (qr === 'error') return <Notice tone="error">No se pudieron dibujar los QR. Volvé a intentar.</Notice>
  if (!qr) return <p role="status">Dibujando los QR…</p>
  const hojas = paginarTarjetas(tarjetas.map((t, i) => ({ ...t, img: qr[i] })), 8)
  return (
    <>
      <button type="button" className="btn no-print" onClick={() => printPanel(titulo)}>Imprimir o guardar como PDF</button>
      <div className="qr-hojas">
        {hojas.map((h, n) => (
          <div className="qr-hoja" key={n}>
            {h.map((t) => (
              <figure className="qr-card" key={t.codigo}>
                <img src={t.img} width="120" height="120" alt={`QR de ingreso de ${t.nombre}`} />
                <figcaption>
                  <strong>{t.nombre}</strong>
                  <span>{t.tipo === 'familia' ? `Familia · hijos: ${t.hijos.join(', ')}` : 'Alumno'}</span>
                  <span>Escaneá el QR e ingresá con tu Google o tu email.</span>
                </figcaption>
              </figure>
            ))}
          </div>
        ))}
      </div>
    </>
  )
}

export default function CodigosPanel() {
  const { user } = useAccount()
  const cursos = useLoad('listCursos')
  const codigos = useLoad('listCodigos')
  const [cid, setCid] = useState('')
  const [anio, setAnio] = useState(anioActivo())
  const [text, setText] = useState('')
  const [juntos, setJuntos] = useState([])
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState(null)
  const [sheet, setSheet] = useState(false)
  const [del, setDel] = useState(null)
  const bad = [cursos, codigos].find((r) => !r.data)
  if (bad) return <Status error={bad.error} reload={() => { cursos.reload(); codigos.reload() }} />
  const valid = cursos.data.filter((c) => c.activo !== false && groupOfCourse(c.id)).sort((a, b) => a.anio - b.anio || a.seccion.localeCompare(b.seccion))
  if (!valid.length) return <Notice tone="info">Todavía no hay cursos que admitan ingreso por código (1.º, 2.º, 3.º, 5.º o 6.º, sección A o B). Se arman en Estructura.</Notice>
  const curso = valid.find((c) => c.id === cid) || valid[0]
  const parsed = parseListaCurso(text)
  const yearOk = /^20\d{2}$/.test(anio)
  const resumen = resumenCodigos(codigos.data, curso.id, anio)
  const tarjetas = tarjetasDelCurso(codigos.data, curso.id, anio)
  const existentes = new Set(resumen.alumnos.map((a) => a.nombre.toLowerCase()))
  const nuevos = parsed.rows.filter((r) => !existentes.has(r.nombre.toLowerCase()))
  const onFile = async (e) => { const f = e.target.files?.[0]; if (f) { setText(decodificarCsv(await f.arrayBuffer())); setJuntos([]); setNote(null) } e.target.value = '' }
  const sugeridos = sugerirHermanos(nuevos, parsed.apellidos)
  const create = async () => {
    setBusy(true); setNote(null)
    const built = buildCodigos({ rows: agruparHermanos(nuevos, sugeridos, juntos), cursoId: curso.id, anio, creadoPor: user.uid })
    if (built.error) { setNote({ tone: 'error', text: built.error }); setBusy(false); return }
    try {
      await (await backend()).saveCodigos(built.codigos)
      setNote({ tone: 'success', text: `Se crearon ${built.codigos.length} códigos (${nuevos.length} de alumnos y ${built.codigos.length - nuevos.length} de familias). Imprimí la hoja abajo.` })
      setText(''); setJuntos([]); codigos.reload(); setSheet(true)
    } catch { setNote({ tone: 'error', text: 'No se pudieron guardar los códigos. Revisá la conexión y que las reglas estén publicadas.' }) }
    setBusy(false)
  }
  // Copia el enlace que lleva el QR: sirve para probar con otra cuenta sin imprimir. Es lo mismo que entregar el código.
  const copy = async (c) => {
    const url = ingresoUrl(base(), c.id)
    try { await navigator.clipboard.writeText(url); setNote({ tone: 'success', text: `Se copió el enlace de ${c.nombre}. Abrilo con la cuenta que va a ingresar (no con la tuya).` }) }
    catch { setNote({ tone: 'info', text: `No se pudo copiar solo. Copialo a mano: ${url}` }) }
  }
  const remove = async () => {
    const { id } = del; setDel(null)
    try { await (await backend()).deleteCodigo(id); setNote({ tone: 'success', text: 'Se borró el código.' }); codigos.reload() } catch { setNote({ tone: 'error', text: 'No se pudo borrar.' }) }
  }
  return (
    <>
      <div className="no-print">
        <p className="qpts">Cargá la lista del curso con los nombres y apellidos reales. Cada alumno y cada familia recibe un código en un QR para el cuaderno de comunicaciones: <strong>no vence y se usa una sola vez</strong>. El alumno entra aprobado a su curso; la familia queda pendiente hasta que la apruebes.</p>
        <label className="field"><span>Curso</span>
          <select value={curso.id} onChange={(e) => { setCid(e.target.value); setSheet(false) }}>{valid.map((c) => <option key={c.id} value={c.id}>{courseLabel(c)}</option>)}</select>
        </label>
        <label className="field"><span>Ciclo lectivo</span>
          <input type="number" min="2020" max="2100" value={anio} onChange={(e) => { setAnio(e.target.value); setSheet(false) }} />
        </label>
        <label className="field"><span>Lista del curso (un alumno por línea)</span>
          <textarea rows="7" value={text} onChange={(e) => { setText(e.target.value); setJuntos([]) }} placeholder={EJEMPLO} />
        </label>
        <p className="qpts"><button type="button" className="link" onClick={bajarPlantilla}>Descargar plantilla</button>. Para hermanos, poné el mismo número en «Grupo familiar» (hasta 4). También podés <label className="link">elegir un archivo CSV<input type="file" accept=".csv,.txt,text/csv,text/plain" onChange={onFile} hidden /></label>.</p>
        {parsed.errors.length > 0 && <Notice tone="warn">{parsed.errors.length} {parsed.errors.length === 1 ? 'línea no se puede cargar' : 'líneas no se pueden cargar'}: {parsed.errors.slice(0, 3).map((e) => `«${e.line}» (${e.reason})`).join(' · ')}</Notice>}
        {parsed.rows.length > nuevos.length && <Notice tone="info">{parsed.rows.length - nuevos.length} de la lista ya tienen código en este curso y se omiten.</Notice>}
        {sugeridos.length > 0 && (
          <fieldset>
            <legend>Hay alumnos con el mismo apellido. Marcá solo los que son hermanos para que compartan el código de familia.</legend>
            {sugeridos.map((s) => (
              <label className="hermanos" key={s.clave}>
                <input type="checkbox" checked={juntos.includes(s.clave)} onChange={(e) => setJuntos(e.target.checked ? [...juntos, s.clave] : juntos.filter((k) => k !== s.clave))} />
                {s.nombres.join(' y ')}
              </label>
            ))}
          </fieldset>
        )}
        <button type="button" className="btn" disabled={busy || !yearOk || nuevos.length === 0} onClick={create}>{busy ? 'Creando…' : `Crear códigos (${nuevos.length} ${nuevos.length === 1 ? 'alumno' : 'alumnos'})`}</button>
        {note && <Notice tone={note.tone}>{note.text}</Notice>}
        <h2 className="h3 codigos-estado">Estado del curso</h2>
        {resumen.alumnos.length === 0 ? <p className="qpts">Todavía no hay códigos para este curso y ciclo.</p> : (
          <>
            <p className="qpts">Alumnos que ya ingresaron: {resumen.alumnosIngresaron} de {resumen.alumnos.length}. Familias: {resumen.familiasIngresaron} de {resumen.familias.length}.</p>
            <ul className="slist">
              {[...resumen.alumnos].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map((a) => (
                <li key={a.id}>
                  <span>{a.nombre}</span>
                  <span className="qpts">{a.usado ? 'Ya ingresó' : <>Sin usar · <button type="button" className="link" onClick={() => copy(a)} aria-label={`Copiar el enlace de ${a.nombre}`}>Copiar enlace</button> · <button type="button" className="link" onClick={() => setDel(a)} aria-label={`Borrar el código de ${a.nombre}`}>Borrar</button></>}</span>
                </li>
              ))}
            </ul>
            <h3 className="h3">Familias</h3>
            <ul className="slist">
              {[...resumen.familias].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map((f) => (
                <li key={f.id}>
                  <span>{f.nombre}</span>
                  <span className="qpts">{f.usado ? 'Ya ingresó (ver Aprobar familias)' : <>Sin usar · <button type="button" className="link" onClick={() => copy(f)} aria-label={`Copiar el enlace de ${f.nombre}`}>Copiar enlace</button></>}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        <button type="button" className="btn ghost" disabled={tarjetas.length === 0} onClick={() => setSheet((v) => !v)}>{sheet ? 'Ocultar la hoja' : `Ver la hoja de QR (${tarjetas.length} sin usar)`}</button>
        <p className="qpts">Si se pierde un cuaderno antes de que el alumno ingrese, borrá su código y cargá al alumno de nuevo para emitir otro.</p>
      </div>
      {sheet && tarjetas.length > 0 && <Hoja tarjetas={tarjetas} titulo={`Códigos ${courseLabel(curso)} ${anio}`} />}
      {del && (
        <Dialog title="¿Borrar el código?" confirmLabel="Sí, borrar" onCancel={() => setDel(null)} onConfirm={remove}>
          {del.nombre} ya no va a poder ingresar con el QR impreso. Si borrás el de un alumno, el de su familia deja de poder usarse: hay que crear uno nuevo.
        </Dialog>
      )}
    </>
  )
}
