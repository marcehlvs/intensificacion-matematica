// «Tu año en nuestra escuela»: resumen animado y privado del alumno, en historias que avanzan con un toque.
// Usa solo lo que el alumno ya puede leer (progreso propio, mini boletín autorizado, avatar y videos vistos). Cerrado a los
// alumnos hasta que el administrador lo active (config/tuAnio); el docente y la cuenta de prueba lo ven siempre.
import { TITULO_ANIO } from './nombre'
import { useCallback, useEffect, useMemo, useState } from 'react'
import Notice from '../shared/Notice'
import Skeleton from '../shared/Skeleton'
import { backend, useAccount, anioActivo, ponerAlDia } from '../account/store'
import { useMini } from '../account/MisNotas'
import { GROUPS } from '../account/groups'
import { allowedGroups } from '../account/access'
import { termReport, examen2Id, releasedExtras } from '../account/progressData'
import { unpack } from '../firebase/privateMaterial'
import { loadReward, characterOf, stagesOf } from '../avatar/rewards'
import { Art } from '../avatar/AvatarCard'
import { VIDEOS_TEMAS } from '../video/temasData'
import { estaVisto } from '../video/visto'
import { construirHistorias, resumenIntensificacion, tuAnioVisible } from './anioLogic'
import { compartirImagen } from './compartir'

const reducido = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// «80%» → cuenta de 0 a 80 al aparecer; otro texto se muestra tal cual. Sin animación si el alumno la desactivó en su dispositivo.
function Grande({ texto }) {
  const m = /^(\d+)(.*)$/.exec(texto)
  const [n, setN] = useState(() => (m && !reducido() ? 0 : m ? Number(m[1]) : 0))
  useEffect(() => {
    if (!m || reducido()) return undefined
    const meta = Number(m[1])
    const t0 = performance.now()
    let id
    const paso = (t) => { const k = Math.min(1, (t - t0) / 900); setN(Math.round(meta * (1 - (1 - k) ** 3))); if (k < 1) id = requestAnimationFrame(paso) }
    id = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(id)
  }, [texto]) // eslint-disable-line react-hooks/exhaustive-deps
  return <p className="anio-grande">{m ? `${n}${m[2]}` : texto}</p>
}

function Compartir({ historias, nombre, anio }) {
  const opciones = historias.filter((h) => h.compartir)
  const [marcadas, setMarcadas] = useState(() => new Set(opciones.map((h) => h.id)))
  const [conNombre, setConNombre] = useState(false)
  const [estado, setEstado] = useState(null)
  const lineas = opciones.filter((h) => marcadas.has(h.id)).map((h) => h.compartir)
  const alternar = (id) => setMarcadas((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const enviar = async () => {
    setEstado(null)
    try {
      const r = await compartirImagen({ anio, nombre: conNombre ? nombre : '', lineas })
      if (r !== 'cancelado') setEstado({ tone: 'success', text: r === 'compartido' ? 'Listo, la imagen se compartió.' : 'Listo, se descargó la imagen en tu dispositivo.' })
    } catch {
      setEstado({ tone: 'error', text: 'No se pudo armar la imagen. Probá de nuevo.' })
    }
  }
  if (!opciones.length) return null
  return (
    <fieldset className="anio-compartir">
      <legend>Elegí qué mostrar en la imagen</legend>
      {opciones.map((h) => (
        <label key={h.id} className="anio-check"><input type="checkbox" checked={marcadas.has(h.id)} onChange={() => alternar(h.id)} /> <span>{h.compartir}</span></label>
      ))}
      {nombre && <label className="anio-check"><input type="checkbox" checked={conNombre} onChange={(e) => setConNombre(e.target.checked)} /> <span>Mi nombre</span></label>}
      <button type="button" className="btn block" disabled={!lineas.length} onClick={enviar}>Compartir imagen</button>
      <p className="qpts">La imagen se arma en tu dispositivo y lleva solo lo que tildaste.</p>
      {estado && <Notice tone={estado.tone}>{estado.text}</Notice>}
    </fieldset>
  )
}

function Historias({ historias, nombre, anio, reward }) {
  const [i, setI] = useState(0)
  const ultima = historias.length - 1
  const ir = useCallback((d) => setI((v) => Math.min(ultima, Math.max(0, v + d))), [ultima])
  useEffect(() => {
    const tecla = (e) => { if (e.key === 'ArrowRight') ir(1); else if (e.key === 'ArrowLeft') ir(-1) }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [ir])
  const h = historias[i]
  return (
    <div className="anio" data-kind={h.kind}>
      <ol className="anio-barras" aria-label={`Historia ${i + 1} de ${historias.length}`}>
        {historias.map((x, k) => <li key={x.id} className={k < i ? 'hecha' : k === i ? 'actual' : ''} />)}
      </ol>
      <section key={h.id} className="anio-historia" aria-live="polite">
        <h2 className="anio-titulo">{h.titulo}</h2>
        {h.kind === 'avatar' && <div className="anio-avatar"><Art stage={Math.min(8, reward.etapa)} reward={reward} /></div>}
        <Grande texto={h.grande} />
        <p className="anio-detalle">{h.detalle}</p>
        {h.kind === 'cierre' && <Compartir historias={historias} nombre={nombre} anio={anio} />}
      </section>
      <button type="button" className="anio-zona izq" aria-label="Historia anterior" onClick={() => ir(-1)} disabled={i === 0} />
      <button type="button" className="anio-zona der" aria-label="Historia siguiente" onClick={() => ir(1)} disabled={i === ultima} />
      <div className="anio-nav">
        <button type="button" className="btn small ghost" onClick={() => ir(-1)} disabled={i === 0}>Anterior</button>
        <button type="button" className="btn small" onClick={() => ir(1)} disabled={i === ultima}>{i === 0 ? 'Empezar' : 'Siguiente'}</button>
      </div>
    </div>
  )
}

const terminosDe = (profile) => { const p = allowedGroups(profile); return GROUPS.filter((g) => p.has(g.id)).flatMap((g) => g.terms) }
// Etapa más alta ganada por el alumno entre sus actividades (también el Examen 2).
const avatarEtapa = (profile) => Math.max(0, ...terminosDe(profile).flatMap((t) => [...t.activities.map((a) => a.id), examen2Id(t)].map((id) => loadReward(id).best || 0)))

function Resumen({ uid, profile }) {
  const anio = anioActivo()
  const mini = useMini(uid, anio)
  const [progreso, setProgreso] = useState({ data: null, error: false })
  const [intento, setIntento] = useState(0)
  // Anota que lo abrió (lo ve el docente). Si falla, el resumen se muestra igual.
  useEffect(() => { backend().then((b) => b.registrarAperturaAnio(uid, anio)).catch(() => {}) }, [uid, anio])
  // Primero se envía lo pendiente y recién después se lee: las historias salen con todo actualizado.
  // Al volver a la pestaña se vuelve a leer sin perder la historia en la que estaba.
  useEffect(() => {
    let vivo = true
    const leer = async () => {
      const alDia = await ponerAlDia().catch(() => false)
      const b = await backend()
      const data = await b.getProgress(uid)
      // El Examen 2 cuenta solo si el docente lo habilitó.
      const docs = await Promise.all(terminosDe(profile).map((t) => Promise.resolve().then(() => b.getReleased(examen2Id(t))).catch(() => null)))
      const extras = terminosDe(profile).map((t, k) => releasedExtras(docs[k] ? [{ id: examen2Id(t), ...docs[k] }] : [], t, unpack))
      if (vivo) setProgreso({ data, extras, alDia, error: false })
    }
    const fallo = () => vivo && setProgreso((p) => (p.data ? p : { data: null, error: true }))
    setProgreso({ data: null, error: false })
    leer().catch(fallo)
    const volver = () => { if (document.visibilityState === 'visible') leer().catch(fallo) }
    document.addEventListener('visibilitychange', volver)
    return () => { vivo = false; document.removeEventListener('visibilitychange', volver) }
  }, [uid, profile, intento])

  const historias = useMemo(() => {
    if (!progreso.data) return []
    const terms = terminosDe(profile)
    const intensificacion = resumenIntensificacion(terms.map((t, k) => termReport(t, progreso.data, progreso.extras[k])))
    const etapa = avatarEtapa(profile)
    const base = loadReward('')
    const avatar = { nombre: characterOf(base.character).name, etapa, etapas: stagesOf(base).length }
    const videos = VIDEOS_TEMAS.filter((v) => v.visible && estaVisto(v.id)).length
    return construirHistorias({ nombre: (profile.name || '').split(' ')[0], anio, intensificacion, notas: mini.status === 'ok' ? mini.rows : [], avatar, videos })
  }, [progreso.data, progreso.extras, mini.status, mini.rows, profile, anio])

  if (progreso.error) return <><Notice tone="error">No se pudo armar tu resumen. Revisá la conexión e intentá de nuevo.</Notice><button type="button" className="btn" onClick={() => setIntento((v) => v + 1)}>Reintentar</button></>
  if (!progreso.data || mini.status === 'loading') return <Skeleton rows={4} label="Armando tu año…" />
  return (
    <>
      {!progreso.alDia && <Notice tone="info">Puede que falte lo último que resolviste. Revisá la conexión y volvé a entrar.</Notice>}
      <Historias historias={historias} reward={{ ...loadReward(''), etapa: avatarEtapa(profile) }} nombre={(profile.name || '').split(' ')[0]} anio={anio} />
    </>
  )
}

export default function TuAnio() {
  const { user, profile, teacher, tester, tuAnio } = useAccount()
  const cuerpo = !user ? <Notice tone="info">Ingresá con tu cuenta para ver tu año.</Notice>
    : teacher ? <Notice tone="info">Cada alumno ve su propio resumen. Para probarlo, entrá con la cuenta de prueba.</Notice>
      : !tuAnioVisible({ teacher, tester, tuAnio, cuentas: true }) ? <Notice tone="info">{TITULO_ANIO} todavía no está disponible. Cuando se abra, lo vas a ver acá.</Notice>
        : !profile ? <Notice tone="info">Completá tu perfil para ver tu año.</Notice>
          : <Resumen uid={user.uid} profile={profile} />
  return (
    <>
      <header className="hero"><h1>{TITULO_ANIO}</h1></header>
      <div className="narrow">
        {cuerpo}
        {user && !teacher && profile && <p className="qpts">Tu profe puede ver si abriste este resumen y cuándo.</p>}
      </div>
    </>
  )
}
