import { accountsEnabled, useAccount } from '../account/store'
import { HERRAMIENTAS, misCursos } from './data'
import Empty from '../shared/Empty'
import { Compass, Arrow } from '../shared/Icons'

const BASE = '#/cursos'

function Header({ title, sub }) {
  return (
    <header className="hero">
      <h1>{title}</h1>
      <p className="sub">{sub}</p>
    </header>
  )
}

function Curso({ curso }) {
  return (
    <>
      <nav className="crumbs" aria-label="Ruta de navegación">
        <span><a href={BASE}>Mis cursos</a></span>
        <span><b aria-current="page">{curso.title}</b></span>
      </nav>
      <Header title={curso.title} sub="Estamos armando el espacio del curso." />
      <div className="tiles">
        <a className="tile" href={`#/intensificacion/${curso.course}/${curso.section}`}>
          <h2>Intensificación</h2>
          <p>Práctica y exámenes para recuperar contenidos.</p>
          <span className="cta">Entrar<Arrow /></span>
        </a>
        {HERRAMIENTAS.filter((h) => !h.ready).map((h) => (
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

// Rutas: cursos / «curso-sección»
export default function Cursos({ rest = [] }) {
  const cursos = misCursos(useAccount(), accountsEnabled)
  const [id] = rest
  const curso = cursos.find((c) => c.id === id)

  if (id && !curso) {
    return (
      <Empty icon={<Compass />} title="No encontramos ese curso" action={<a className="btn" href={BASE}>Ver mis cursos</a>}>
        El enlace puede estar incompleto o ser de otro curso.
      </Empty>
    )
  }
  if (curso) return <Curso curso={curso} />

  return (
    <>
      <Header title="Mis cursos" sub="Elegí un curso." />
      <div className="tiles">
        {cursos.map((c) => (
          <a key={c.id} className="tile" href={`${BASE}/${c.id}`}>
            <h2>{c.title}</h2>
            <span className="cta">Entrar<Arrow /></span>
          </a>
        ))}
      </div>
    </>
  )
}
