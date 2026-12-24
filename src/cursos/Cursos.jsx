import { useEffect, useState } from 'react'
import { accountsEnabled, useAccount, backend } from '../account/store'
import Consultas from './Consultas'
import Trabajos from './Trabajos'
import Alumnos from './Alumnos'
import Avisos from './Avisos'
import Calendario from './Calendario'
import Material from './Material'
import Pendientes from './Pendientes'
import VerComo from './VerComo'
import ParaVos, { useParaVos, contadores } from './ParaVos'
import Actividades from './Actividades'
import { pendingByGroup } from './consultasLogic'
import { toolsFor, misCursos } from './data'

const SCREENS = { consultas: Consultas, trabajos: Trabajos, alumnos: Alumnos, avisos: Avisos, calendario: Calendario, material: Material, pendientes: Pendientes, actividades: Actividades }
import Empty from '../shared/Empty'
import { Compass, Arrow } from '../shared/Icons'
import Novedades from '../video/Novedades'

const BASE = '#/cursos'

function Header({ title, sub }) {
  return (
    <header className="hero">
      <h1>{title}</h1>
      <p className="sub">{sub}</p>
    </header>
  )
}

// Docente: cuántas consultas faltan responder en cada curso.
function usePending(teacher) {
  const [pending, setPending] = useState({})
  useEffect(() => {
    let alive = true
    if (teacher) backend().then((b) => b.listQuestions('')).then((l) => alive && setPending(pendingByGroup(l))).catch(() => { /* se ve al entrar al curso */ })
    return () => { alive = false }
  }, [teacher])
  return pending
}

const crumb = (label, href) => <span key={label}>{href ? <a href={href}>{label}</a> : <b aria-current="page">{label}</b>}</span>

// Alumno: lo nuevo se carga una vez y sirve para «Para vos» y para los contadores de las tarjetas.
function CursoAlumno(props) {
  const info = useParaVos(props.curso.id, toolsFor(false, props.tester).map((h) => h.id))
  return <Curso {...props} info={info} />
}

function Curso({ curso, teacher, tester, info }) {
  const tools = toolsFor(teacher, tester)
  const nuevo = contadores(info)
  // Las herramientas con datos necesitan las cuentas configuradas.
  const ready = (h) => h.ready && accountsEnabled
  return (
    <>
      <nav className="crumbs" aria-label="Ruta de navegación">
        {crumb('Mis cursos', BASE)}
        {crumb(curso.title)}
      </nav>
      <Header title={curso.title} sub={teacher ? 'Las herramientas de este curso.' : 'Todo lo de tu curso está acá.'} />
      <ParaVos info={info} base={`${BASE}/${curso.id}`} />
      <div className="tiles compact">
        <a className="tile" href={`#/intensificacion/${curso.course}/${curso.section}`}>
          <h2>Intensificación</h2>
          <p>Práctica y exámenes para recuperar contenidos.</p>
          <span className="cta">Entrar<Arrow /></span>
        </a>
        {tools.filter(ready).map((h) => (
          <a key={h.id} className="tile" href={`${BASE}/${curso.id}/${h.id}`}>
            <h2>{h.title}</h2>
            <p>{h.description}</p>
            {nuevo[h.id] && <p className="status"><span className="status-chip">{nuevo[h.id]}</span></p>}
            <span className="cta">Entrar<Arrow /></span>
          </a>
        ))}
        {tools.filter((h) => !ready(h)).map((h) => (
          <div key={h.id} className="tile locked">
            <h2>{h.title}</h2>
            <p>{h.description}</p>
            <p className="status"><span className="status-chip">Próximamente</span></p>
          </div>
        ))}
      </div>
    </>
  )
}

// Rutas: cursos / «curso-sección» / herramienta
function CursosContenido({ rest = [] }) {
  const account = useAccount()
  const cursos = misCursos(account, accountsEnabled)
  const [id, tool, extra] = rest
  const pending = usePending(account.teacher && !id)
  const curso = cursos.find((c) => c.id === id)

  if (id && !curso) {
    return (
      <Empty icon={<Compass />} title="No encontramos ese curso" action={<a className="btn" href={BASE}>Ver mis cursos</a>}>
        El enlace puede estar incompleto o ser de otro curso.
      </Empty>
    )
  }
  const found = toolsFor(account.teacher, account.tester).find((h) => h.id === tool && h.ready)
  if (curso && found && accountsEnabled) {
    const Screen = SCREENS[found.id]
    // «Ver como»: la ficha de un alumno (solo el docente), dentro de Alumnos.
    const sheet = account.teacher && found.id === 'alumnos' && extra
    return (
      <>
        <nav className="crumbs" aria-label="Ruta de navegación">
          {crumb('Mis cursos', BASE)}
          {crumb(curso.title, `${BASE}/${curso.id}`)}
          {sheet ? crumb(found.title, `${BASE}/${curso.id}/${found.id}`) : crumb(found.title)}
          {sheet && crumb('Ficha')}
        </nav>
        <Header title={sheet ? 'Ficha del alumno' : found.title} sub={curso.title} />
        {sheet ? <VerComo key={extra} uid={extra} /> : <Screen key={`${curso.id}-${found.id}-${extra || ''}`} curso={curso} extra={extra} />}
      </>
    )
  }
  if (curso) {
    const Vista = !account.teacher && accountsEnabled ? CursoAlumno : Curso
    return <Vista key={curso.id} curso={curso} teacher={account.teacher} tester={account.tester} />
  }

  return (
    <>
      <Header title="Mis cursos" sub="Elegí un curso." />
      <div className="tiles">
        {cursos.map((c) => (
          <a key={c.id} className="tile" href={`${BASE}/${c.id}`}>
            <h2>{c.title}</h2>
            {pending[c.id] > 0 && <p className="status"><span className="status-chip">{pending[c.id]} {pending[c.id] === 1 ? 'consulta sin responder' : 'consultas sin responder'}</span></p>}
            <span className="cta">Entrar<Arrow /></span>
          </a>
        ))}
      </div>
    </>
  )
}

// El video de novedades acompaña a toda la sección: aparece cada vez que se entra a Mis cursos (lista, curso o herramienta).
export default function Cursos(props) {
  return (
    <>
      <CursosContenido {...props} />
      <Novedades />
    </>
  )
}
