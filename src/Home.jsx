import { lazy, Suspense } from 'react'
import { sectionsFor } from './sections'
import { toolsFor } from './cursos/data'
import { accountsEnabled, useAccount } from './account/store'
import { groupName } from './account/common'
import { saludoHora } from './account/rolTema'

// Aparte: trae el contenido de los cursos, que no tiene que pesar en la primera carga.
const Seguir = lazy(() => import('./account/Seguir'))

const svg = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }

const ICONS = {
  // Libro abierto: los cursos
  cursos: (
    <svg {...svg}><path d="M12 6c-2-1.5-5-2-8-1v13c3-1 6-.5 8 1 2-1.5 5-2 8-1V5c-3-1-6-.5-8 1z" /><path d="M12 6v13" /></svg>
  ),
  // Ejes con una curva que sube: recuperar y avanzar
  intensificacion: (
    <svg {...svg}><path d="M4 4v16h16" /><path d="M8 15l4-4 3 3 5-6" /></svg>
  ),
  // Barras de avance por tema: mi progreso
  progreso: (
    <svg {...svg}><path d="M4 20h16" /><rect x="6" y="11" width="3" height="6" rx="1" /><rect x="11" y="7" width="3" height="10" rx="1" /><rect x="16" y="4" width="3" height="13" rx="1" /></svg>
  ),
}
const FALLBACK = <svg {...svg}><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 8h6M9 12h6M9 16h4" /></svg>

const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || ''

export default function Home() {
  const account = useAccount()
  const { teacher, profile, scores } = account
  const sections = sectionsFor(account, toolsFor(false).some((h) => h.ready))
  const isStudent = accountsEnabled && !teacher && !!profile
  const unread = teacher ? (scores || []).filter((s) => !s.read).length : 0
  const cards = isStudent && !sections.some((s) => s.path === 'progreso')
    ? [...sections, { path: 'progreso', label: 'Mi progreso', description: 'Mirá cuánto avanzaste en cada tema y qué conviene reforzar.' }]
    : sections
  const visibles = cards.filter((s) => !s.hidden)
  const cursoAlumno = isStudent && profile.course && profile.section ? groupName(profile) : ''
  const saludo = isStudent && firstName(profile.name) ? `${saludoHora(new Date().getHours())}, ${firstName(profile.name)}. Elegí a dónde querés entrar.` : 'Elegí a dónde querés entrar.'
  return (
    <>
      <header className="hero big">
        <p className="eyebrow">Prof. Juan Marcelo Bejarano{cursoAlumno ? <> · <span className="status-chip tag">{cursoAlumno}</span></> : null}</p>
        <h1>Matemática</h1>
        <p className="sub">{saludo}</p>
      </header>
      {accountsEnabled && !isStudent && (
        <p className="home-link">
          <a className="btn ghost" href={teacher ? '#/docente' : '#/progreso'}>
            {teacher ? (unread ? `Abrir el panel docente (${unread})` : 'Abrir el panel docente') : 'Ver mi progreso'}
          </a>
        </p>
      )}
      {cursoAlumno && <Suspense fallback={null}><Seguir profile={profile} /></Suspense>}
      <div className="tiles">
        {visibles.map((s) => (
          <a key={s.path} className="tile" href={`#/${s.href || s.path}`}>
            <span className="ico" aria-hidden="true">{ICONS[s.path] || FALLBACK}</span>
            <h2>{s.label}</h2>
            <p>{s.description}</p>
            <span className="cta">
              Entrar
              <svg {...svg} aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </span>
          </a>
        ))}
      </div>
    </>
  )
}
