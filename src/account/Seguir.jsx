// Portada del alumno: racha y próxima actividad. Usa solo el avance que ya está en el dispositivo (sin lecturas).
import { COURSES } from '../intensificacion/data/courses'
import { activityProgress } from '../shared/progress'
import { contarRacha, leerDias } from '../shared/racha'
import { taskGroup } from '../cursos/entregas'
import { proximaActividad } from './seguirLogic'

export default function Seguir({ profile }) {
  const [courseId, sectionId] = taskGroup(profile).split('-')
  const section = COURSES.find((c) => c.id === courseId)?.sections[sectionId]
  if (!section) return null
  const next = proximaActividad(section, activityProgress)
  const racha = contarRacha(leerDias())
  const texto = !racha.dias ? 'Respondé un ejercicio hoy y empezá tu racha.'
    : racha.hoy ? '¡Ya practicaste hoy!' : 'Practicá hoy para no cortarla.'
  return (
    <section className="card seguir" aria-label="Para seguir">
      <p className="racha"><strong>{racha.dias}</strong> {racha.dias === 1 ? 'día seguido' : 'días seguidos'}<span className="qpts">{texto}</span></p>
      {next ? (
        <a className="btn" href={`#/intensificacion/${courseId}/${sectionId}/${next.term.id}/${next.activity.slug}`}>
          {next.p.status === 'progress' ? 'Continuar' : 'Empezar'}: {next.activity.title} · {next.term.title}
        </a>
      ) : <p className="qpts">Completaste todas las actividades de tu curso.</p>}
    </section>
  )
}
