// Plan de estudios de la secundaria (fotos del 17/12/2026): materias de cada año, A (mañana) y B (tarde). Lógica sin Firebase.
// Un solo nombre por materia (la clave del catálogo sale del nombre: subjectId). Para corregir un nombre, se cambia
// en NOMBRES: no hace falta tocar los planes. Las abreviaturas de las fotos se escribieron completas.
import { courseId, subjectId, courseSubjectId } from './estructuraLogic'

const NOMBRES = {
  arte: 'Arte', artistica: 'Artística', biologia: 'Biología', cnat: 'Ciencias Naturales', csoc: 'Ciencias Sociales',
  ciudadania: 'Construcción de Ciudadanía', comcult: 'Comunicación, Cultura y Sociedad', derecho: 'Derecho', edfisica: 'Educación Física',
  economia: 'Economía Política', filosofia: 'Filosofía', fisicoquimica: 'Físico-Química', geografia: 'Geografía',
  gestion: 'Gestión de las Organizaciones', historia: 'Historia', ingles: 'Inglés', intfisica: 'Introducción a la Física',
  intquimica: 'Introducción a la Química', literatura: 'Literatura', matematica: 'Matemática', micromacro: 'Micro y Macroeconomía',
  nticx: 'NTICx', politica: 'Política y Ciudadanía', plenguaje: 'Prácticas del Lenguaje', proyecto: 'Proyecto de las Organizaciones',
  proyinv: 'Proyecto de Investigación', psicologia: 'Psicología', salud: 'Salud y Adolescencia', sic1: 'Sistemas de Información Contable I',
  sic2: 'Sistemas de Información Contable II', sociologia: 'Sociología', teoria: 'Teoría de las Organizaciones', trabajo: 'Trabajo y Ciudadanía',
}

const BASICO = ['artistica', 'cnat', 'csoc', 'ingles', 'plenguaje', 'ciudadania', 'matematica']
const SEGUNDO = ['fisicoquimica', 'artistica', 'plenguaje', 'biologia', 'ingles', 'geografia', 'historia', 'matematica', 'ciudadania']
// Por año: [materias de A (mañana), materias de B (tarde)]. Educación Física (contraturno, los 12 cursos) se suma al final de cada una.
const PLAN = {
  1: [BASICO, BASICO],
  2: [SEGUNDO, SEGUNDO],
  3: [SEGUNDO, SEGUNDO],
  4: [
    ['ingles', 'biologia', 'nticx', 'historia', 'teoria', 'geografia', 'literatura', 'salud', 'matematica', 'sic1', 'intfisica'],
    ['historia', 'biologia', 'matematica', 'salud', 'intfisica', 'ingles', 'geografia', 'literatura', 'psicologia', 'nticx'],
  ],
  5: [
    ['literatura', 'sic2', 'matematica', 'ingles', 'historia', 'intquimica', 'geografia', 'politica', 'gestion', 'derecho', 'micromacro'],
    ['intquimica', 'ingles', 'geografia', 'comcult', 'economia', 'politica', 'sociologia', 'matematica', 'literatura', 'historia'],
  ],
  6: [
    ['arte', 'literatura', 'ingles', 'matematica', 'economia', 'proyecto', 'trabajo', 'filosofia'],
    ['geografia', 'matematica', 'ingles', 'historia', 'trabajo', 'arte', 'literatura', 'filosofia', 'proyinv'],
  ],
}

// Días de Educación Física de cada curso (1 = lunes … 6 = sábado), de la grilla de contraturno: [A, B] por año.
// De ahí salen las faltas del boletín. Solo días: la grilla no se usa para nada más.
const DIAS_EF = { 1: [[1, 5], [3, 5]], 2: [[1, 5], [3, 5]], 3: [[2, 4], [3, 5]], 4: [[1, 5], [2, 4]], 5: [[1, 5], [2, 4]], 6: [[2, 4], [2, 4]] }

// Los 12 cursos con sus materias: [{ id, nivel, anio, seccion, turno, materias: [{ id, nombre }] }]
export const planCursos = () => Object.entries(PLAN).flatMap(([anio, [a, b]]) => [
  { seccion: 'A', turno: 'manana', claves: a }, { seccion: 'B', turno: 'tarde', claves: b },
].map(({ seccion, turno, claves }, i) => {
  const c = { nivel: 'secundaria', anio: Number(anio), seccion, turno }
  return { ...c, id: courseId(c), diasEF: DIAS_EF[anio][i], materias: [...claves, 'edfisica'].map((k) => ({ id: subjectId(NOMBRES[k], 'secundaria'), nombre: NOMBRES[k] })) }
}))

// Qué falta crear para tener el plan completo. No pisa nada: un curso, una materia o un vínculo que ya existe (aunque esté
// de baja) se deja como está, con su docente, preceptor y días de Educación Física ya cargados. No suma materias a cursos de baja.
export function planOps({ courses = [], subjects = [], links = [], anio }) {
  const plan = planCursos()
  const cursos = plan.filter((p) => !courses.some((c) => c.id === p.id)).map(({ materias, diasEF, ...c }) => c)
  // Días de Educación Física: solo a cursos nuevos o que no los tienen cargados (nunca se pisan los ya cargados) y no de baja.
  const dias = plan.filter((p) => { const c = courses.find((x) => x.id === p.id); return !c || (c.activo !== false && !(c.diasEF || []).length) }).map((p) => ({ id: p.id, diasEF: p.diasEF }))
  const have = new Map(subjects.map((s) => [s.id, s]))
  const asignaturas = []
  for (const m of plan.flatMap((p) => p.materias)) {
    if (!have.has(m.id) && !asignaturas.some((x) => x.id === m.id)) asignaturas.push({ id: m.id, nombre: m.nombre, nivel: 'secundaria' })
  }
  const vinculos = []
  let yaEstaban = 0
  for (const p of plan) {
    const curso = courses.find((c) => c.id === p.id)
    if (curso?.activo === false) continue
    for (const m of p.materias) {
      if (have.get(m.id)?.activo === false) continue
      const id = courseSubjectId(p.id, m.id)
      if (links.some((l) => l.id === id)) { yaEstaban += 1; continue }
      vinculos.push({ id, cursoId: p.id, asignaturaId: m.id, anio: String(anio), docenteUid: null })
    }
  }
  return { cursos, asignaturas, vinculos, dias, yaEstaban }
}
