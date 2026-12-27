import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import Skeleton from '../shared/Skeleton'
import { COURSES } from './data/courses'
import Activity from './engine/Activity'
import Empty from '../shared/Empty'
import { Compass, Arrow } from '../shared/Icons'
import Ring, { toneOf } from '../shared/Ring'
import Notice from '../shared/Notice'
import { loadPrefs, savePrefs } from '../avatar/rewards'
import { activityProgress, courseProgress, resetAllProgress } from '../shared/progress'
import Dialog from '../shared/Dialog'
import { DockSpace } from '../shared/Dock'
import ComoFuncionaTarjeta from '../video/ComoFuncionaTarjeta'
import AventuraTarjeta from '../video/AventuraTarjeta'
import TemasVideos, { VideoDelCuatrimestre } from '../video/TemasVideos'
import { useLoad, Status as LoadStatus } from '../account/common'
import { useAccount, wipeBackups, accountsEnabled } from '../account/store'
import { examen2Id } from '../account/progressData'
import { applyHidden } from './data/hidden'
import { activityKey } from '../shared/progress'
import { estadoAventura } from '../juego/tarjeta'
import { unpack } from '../firebase/privateMaterial'
import { allowedGroups, groupId, rutaMiCurso } from '../account/access'
import { cursoConJuego, cursoJuegoNuevo, juegoDelCurso, aventuraVisible } from '../juego/cursos' // solo datos (sin dibujo ni lógica): no suma peso

const Juego = lazy(() => import('../juego/Juego'))

const BASE = '#/intensificacion'

// Estado de una actividad: sin empezar, en curso («12 de 21») o terminada (corregida con X %).
function Status({ p }) {
  if (p.status === 'none') return <p className="status"><span className="status-chip">Sin empezar</span></p>
  const graded = p.status === 'done' && p.exam
  const text = graded ? (p.hidden ? 'Puntaje oculto' : `${p.pct} / 100`) : `${p.done} de ${p.total}`
  const chip = p.status === 'done' ? (p.exam ? 'Corregida' : 'Completa') : 'En curso'
  return (
    <p className={`status ${p.status}`}>
      <span className="status-chip">{chip}</span>
      <span>{text}</span>
      <span className="bar small" role="progressbar" aria-label="Avance de la actividad" aria-valuemin={0} aria-valuemax={p.total} aria-valuenow={p.done}>
        <span className={`fill ${graded && !p.hidden ? toneOf(p.pct) : ''}`} style={{ width: `${p.total ? (p.done / p.total) * 100 : 0}%` }} />
      </span>
    </p>
  )
}

// Tarjeta del modo aventura: avance en puertas, como en el mapa.
function EstadoAventura({ term }) {
  const practica = applyHidden(term.activities.find((a) => a.mode === 'practica'))
  const examen = term.activities.find((a) => a.mode === 'examen')
  let state = {}
  try { state = JSON.parse(localStorage.getItem(activityKey(practica))) || {} } catch { /* sin almacenamiento */ }
  const e = estadoAventura(practica, state, examen ? activityProgress(examen) : null)
  return (
    <p className={`status ${e.tono}`}>
      <span className="status-chip">{e.chip}</span>
      {e.texto && <span>{e.texto}</span>}
      {e.tono !== 'none' && (
        <span className="bar small" role="progressbar" aria-label="Puertas abiertas" aria-valuemin={0} aria-valuemax={e.total} aria-valuenow={e.abiertas}>
          <span className="fill" style={{ width: `${(e.abiertas / e.total) * 100}%` }} />
        </span>
      )}
    </p>
  )
}

// Solo para el docente, mientras prueba el material: borra su propio avance, en el navegador y en su cuenta.
// (El progreso de los alumnos en Firebase no se toca.)
function ResetProgress({ onDone }) {
  const [ask, setAsk] = useState(false)
  const [erased, setErased] = useState(null) // cuántas cosas borró la última vez
  const [failed, setFailed] = useState(false)
  const confirm = async () => {
    setAsk(false)
    setFailed(false)
    try { await wipeBackups() } catch { setErased(null); return setFailed(true) }
    const pref = loadPrefs() // el personaje elegido se conserva
    setErased(resetAllProgress())
    savePrefs(pref)
    onDone()
  }
  return (
    <>
      {failed && <Notice tone="error">No se pudo reiniciar. Revisá la conexión: no se borró nada en este navegador.</Notice>}
      {erased !== null && (
        <Notice tone={erased ? 'success' : 'info'}>
          {erased ? 'Listo: se reiniciaron tu avance y el del avatar.' : 'No había nada guardado para borrar en este navegador.'}
        </Notice>
      )}
      <p className="backlink">
        <button type="button" className="btn ghost small" onClick={() => setAsk(true)}>Reiniciar todo el progreso (prueba)</button>
      </p>
      {ask && (
        <Dialog title="¿Reiniciar todo el progreso?" confirmLabel="Sí, borrar todo" onCancel={() => setAsk(false)} onConfirm={confirm}>
          Se borrarán tus respuestas, el avance de todas las actividades y lo ganado por tu avatar, en este navegador y en tu cuenta (todos tus dispositivos). Lo que ya registraron los alumnos no se modifica.
        </Dialog>
      )}
    </>
  )
}

// Tarjeta del video: en la lista de cursos y en la página del curso. No va dentro de las actividades, para no tapar
// los ejercicios ni la barra de abajo. El espacio de más evita que cubra lo último de la página.
const Video = () => <><DockSpace /><ComoFuncionaTarjeta /></>
// En un curso con modo aventura a la vista, la tarjeta muestra ese video (una sola tarjeta flotante a la vez).
const VideoAventura = () => <><DockSpace /><AventuraTarjeta /></>

function Crumbs({ trail }) {
  return (
    <nav className="crumbs" aria-label="Ruta de navegación">
      {trail.map(([label, href], i) => (
        <span key={label}>{href ? <a href={href}>{label}</a> : <b aria-current="page">{label}</b>}</span>
      ))}
    </nav>
  )
}

const Header = ({ title, sub, eyebrow }) => (
  <header className="hero">
    {eyebrow && <p className="eyebrow">{eyebrow}</p>}
    <h1>{title}</h1>
    {sub && <p className="sub">{sub}</p>}
  </header>
)

// Examen 2: no viaja con la página. Firebase lo entrega solo si el docente lo habilitó para este curso.
// `data`: null mientras carga, false si no está disponible, o el documento.
function useExamen2(term) {
  const { teacher } = useAccount()
  const { data, error, reload } = useLoad('getReleased', examen2Id(term))
  const activity = useMemo(() => (data ? unpack(data.json) : null), [data])
  return { teacher, data, error, reload, activity }
}

function Examen2Tile({ base, term }) {
  const { teacher, data, error, activity } = useExamen2(term)
  if (data === null && !error) return null
  if (!data) {
    return (
      <div className="tile locked" aria-disabled="true">
        <h3>Examen 2</h3>
        <p>{error ? 'No se pudo comprobar si está disponible. Revisá la conexión.' : 'Todavía no está habilitado. Lo habilita tu docente.'}</p>
      </div>
    )
  }
  const prog = activityProgress(activity)
  return (
    <a className="tile" href={`${base}/${term.id}/examen-2`}>
      <h3>Examen 2</h3>
      <p>{teacher && !data.released ? 'Solo lo ves vos: todavía no está habilitado para los alumnos.' : 'Se corrige todo al final.'}</p>
      <Status p={prog} />
      <span className="cta">{prog.status === 'none' ? 'Empezar' : prog.status === 'done' ? 'Repasar' : 'Continuar'}<Arrow /></span>
    </a>
  )
}

function ActivityView({ course, sectionId, term, activity }) {
  const back = `${BASE}/${course.id}/${sectionId}`
  return (
    <>
      <Crumbs trail={[['Cursos', BASE], [`${course.title} ${sectionId}`, back], [`${term.title}: ${activity.title}`]]} />
      <Header title={activity.title}
        eyebrow={`${course.title} «${sectionId}» · ${term.title}`}
        sub={activity.mode === 'examen' ? 'Resolvé todo y corregí al final.' : 'Comprobá cada ítem a medida que avanzás.'} />
      <Activity key={activity.id} activity={activity} course={`${course.title} «${sectionId}»`} term={term.title} />
      <p className="backlink"><a href={back}>← Volver a {course.title} «{sectionId}»</a></p>
    </>
  )
}

function Examen2Page({ course, sectionId, term }) {
  const { data, error, reload, activity } = useExamen2(term)
  const back = `${BASE}/${course.id}/${sectionId}`
  if (error) return <LoadStatus error reload={reload} />
  if (data === null) return <Skeleton rows={4} />
  if (!activity) {
    return (
      <Empty icon={<Compass />} title="El Examen 2 todavía no está habilitado" action={<a className="btn" href={back}>Volver a {course.title} «{sectionId}»</a>}>
        Cuando tu docente lo habilite, lo vas a ver en este cuatrimestre.
      </Empty>
    )
  }
  return <ActivityView course={course} sectionId={sectionId} term={term} activity={activity} />
}

// Rutas: intensificacion / curso / sección / cuatrimestre / actividad
export default function Intensificacion({ rest = [] }) {
  const [courseId, requested, termId, slug] = rest
  const [, refresh] = useState(0) // fuerza recalcular el avance después de reiniciar
  // Los enlaces viejos a «6.º A» llevan a «6.º B».
  const sectionId = courseId === '6' && requested === 'A' ? 'B' : requested
  // Un alumno con su perfil completo ve su curso y sección, más los cursos que el docente le habilitó para
  // intensificar (se cambian desde el panel docente, no desde la cuenta del alumno). El docente ve todo.
  const { teacher, tester, profile, aventura } = useAccount()
  const mine = !teacher && profile ? profile : null
  // Modo aventura: el alumno lo ve solo si el administrador lo activó (Ajustes → Intensificación → Modo aventura).
  const verAventura = aventuraVisible({ teacher, tester, aventura, cuentas: accountsEnabled })
  const allowed = mine ? allowedGroups(mine) : null
  const sectionsOf = (c) => {
    const names = Object.keys(c.sections)
    return allowed ? names.filter((n) => allowed.has(`${c.id}-${n}`)) : names
  }
  const visible = mine ? COURSES.filter((c) => sectionsOf(c).length) : COURSES
  const course = visible.find((c) => c.id === courseId)
  const section = course && sectionsOf(course).includes(sectionId) ? course.sections[sectionId] : undefined
  const term = section?.terms.find((t) => t.id === termId)
  const activity = term?.activities.find((a) => a.slug === slug)
  // «Mi curso»: un alumno con un solo grupo de material entra directo a su curso, sin pasar por la lista de cursos.
  const grupos = mine ? visible.flatMap((c) => sectionsOf(c).map((n) => `${c.id}-${n}`)) : []
  const miCurso = rutaMiCurso(grupos, BASE)
  const alMiCurso = !!miCurso && !courseId
  useEffect(() => { if (alMiCurso) window.location.replace(miCurso) }, [alMiCurso, miCurso])
  if (alMiCurso) return null

  // Error: la dirección no existe (enlace viejo o mal escrito).
  if (courseId && !(activity || section)) {
    const other = mine && COURSES.some((c) => c.id === courseId)
    return (
      <Empty icon={<Compass />} title={other ? 'Ese material es de otro curso' : 'No encontramos esa página'}
        action={<a className="btn" href={BASE}>Ver mi material</a>}>
        {other ? 'Ves el material de tu curso y el de las materias que tu docente te habilitó. Si necesitás recuperar otra materia, pedile a tu docente que te la habilite.' : 'El enlace puede estar incompleto o el material todavía no está cargado.'}
      </Empty>
    )
  }

  if (section && term && slug === 'examen-2') return <Examen2Page course={course} sectionId={sectionId} term={term} />

  // Modo aventura: ruta #/intensificacion/1/A/1/juego; el mosaico «Nuevo» está en la página de la sección.
  // Se habilita curso por curso: solo los que figuran en src/juego/cursos.js.
  if (section && term && slug === 'juego' && verAventura && cursoConJuego(course.id)) return (
      <Suspense fallback={<p className="juego-msg">Cargando modo aventura…</p>}>
        <Juego course={course} sectionId={sectionId} term={term} />
      </Suspense>
    )

  if (activity) return <ActivityView course={course} sectionId={sectionId} term={term} activity={activity} />

  if (section) {
    const juego = verAventura && cursoJuegoNuevo(course.id) ? juegoDelCurso(course.id) : null
    return (
      <>
        <Crumbs trail={mine && miCurso ? [['Inicio', '#/'], [`${course.title} ${sectionId}`]] : [[mine ? 'Mis cursos' : 'Cursos', BASE], [`${course.title} ${sectionId}`]]} />
        <Header eyebrow={mine ? (`${course.id}-${sectionId}` === groupId(mine) ? 'Mi curso' : 'Materia que intensificás') : undefined}
          title={`${course.title} «${sectionId}»`} sub="Intensificación: elegí el cuatrimestre que necesitás recuperar." />
        <TemasVideos curso={course.id} />
        {section.terms.map((t) => {
          const practica = juego ? t.activities.find((a) => a.mode === 'practica') : null
          return (
            <section key={t.id} className="section" aria-labelledby={`term-${t.id}`}>
              <h2 id={`term-${t.id}`}>{t.title}<em>{t.topics}</em></h2>
              <VideoDelCuatrimestre curso={course.id} cuatrimestre={t.id} />
              <div className="tiles tight">
                {t.activities.map((a) => {
                  const prog = activityProgress(a)
                  return (
                    <a key={a.slug} className="tile" href={`${BASE}/${course.id}/${sectionId}/${t.id}/${a.slug}`}>
                      <h3>{a.title}</h3>
                      <p>{a.description}</p>
                      <Status p={prog} />
                      <span className="cta">{prog.status === 'none' ? 'Empezar' : prog.status === 'done' ? 'Repasar' : 'Continuar'}<Arrow /></span>
                    </a>
                  )
                })}
                <Examen2Tile base={`${BASE}/${course.id}/${sectionId}`} term={t} />
                {practica && (
                  <a className="tile tile-juego" href={`${BASE}/${course.id}/${sectionId}/${t.id}/juego`}>
                    <h3>Modo aventura <span className="av-chip av-chip-new">Nuevo</span></h3>
                    <p>Recorré {juego.nombre.toLowerCase()} superando la práctica y el Examen 1. Lo que resolvés en la práctica ya cuenta.</p>
                    <EstadoAventura term={t} />
                    <span className="cta">Jugar<Arrow /></span>
                  </a>
                )}
              </div>
            </section>
          )
        })}
        {teacher && <ResetProgress onDone={() => refresh((n) => n + 1)} />}
        {juego ? <VideoAventura /> : <Video />}
      </>
    )
  }

  return (
    <>
      <Header eyebrow="Intensificación" title="Intensificación en Matemática"
        sub="Recuperá los contenidos adeudados y acreditá los cuatrimestres pendientes." />
      <div className="courses">
        {visible.map((c) => {
          const names = sectionsOf(c)
          const cp = names.length ? courseProgress(c) : null
          return (
            <article key={c.id} className={`course ${names.length ? '' : 'soon'}`} aria-label={c.title}>
              <h2>{c.title}</h2>
              {mine && names.some((n) => `${c.id}-${n}` !== groupId(mine)) && <span className="pill">Materia que intensificás</span>}
              {cp && (
                <div className="course-progress">
                  <Ring pct={cp.pct} size={56} stroke={6} label={`Avance del curso: ${cp.pct}%`}>{cp.pct}%</Ring>
                  <span>{cp.started ? `${cp.started} ${cp.started === 1 ? 'empezada' : 'empezadas'}` : 'Sin empezar'}</span>
                </div>
              )}
              {names.length ? (
                <div className="stack">
                  {names.map((s) => (
                    <a key={s} className="btn small" href={`${BASE}/${c.id}/${s}`} aria-label={`${c.title}, sección ${s}`}>Sección {s}</a>
                  ))}
                </div>
              ) : <span className="pill">Próximamente</span>}
            </article>
          )
        })}
      </div>
      {teacher && <ResetProgress onDone={() => refresh((n) => n + 1)} />}
      <Video />
    </>
  )
}
