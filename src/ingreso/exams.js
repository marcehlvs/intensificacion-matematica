// Configuración de los exámenes de ingreso. Para sumar o quitar uno, se edita solo esta lista.
import { SECTIONS, QUESTIONS } from './examData'
import { SECTIONS2, QUESTIONS2 } from './examData2'
import { SECTIONS3, QUESTIONS3 } from './examData3'

const PAPER = 'Para resolver en 2 horas con papel y lápiz. Marcá cada resultado y corregí al final.'

export const EXAMS = [
  { id: 'examen', label: 'Examen 1', title: 'Examen modelo de ingreso', minutes: 90, sections: SECTIONS, questions: QUESTIONS,
    help: 'El examen modelo. Respondé todo y corregí al final; después ves el desarrollo de cada pregunta.' },
  { id: 'examen2', label: 'Examen 2', title: 'Examen de ingreso N.º 2', minutes: 120, isNew: true, sections: SECTIONS2, questions: QUESTIONS2, help: PAPER },
  { id: 'examen3', label: 'Examen 3', title: 'Examen de ingreso N.º 3', minutes: 120, isNew: true, sections: SECTIONS3, questions: QUESTIONS3, help: PAPER },
]

export const examById = (id) => EXAMS.find((e) => e.id === id) || EXAMS[0]

// Devuelve las respuestas sin las del examen indicado: las de los otros exámenes se conservan.
export function withoutExam(answers, questions) {
  const ids = new Set(questions.map((q) => String(q.id)))
  return Object.fromEntries(Object.entries(answers).filter(([id]) => !ids.has(id)))
}
