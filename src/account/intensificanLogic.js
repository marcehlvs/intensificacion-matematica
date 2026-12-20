// Quién intensifica Matemática, para ordenar Progreso y Notas del panel docente. Es la unión de dos listas:
//  - los alumnos que el docente habilitó («intensifica» en su perfil), y
//  - los que deben Matemática en el boletín (nota de un cuatrimestre por debajo de 7).
// Todo es lógica pura: la pantalla le pasa los datos ya leídos.
import { debe1, debe2 } from './docenteLogic'
import { subjectId } from './estructuraLogic'
import { intensifies } from './access'
import { instanciaLabel, estadoLabel, resultadoLabel } from './planillaLogic'

export const QUIENES = [
  { id: 'intensifican', label: 'Intensifican' },
  { id: 'curso', label: 'Todo el curso' },
  { id: 'sin', label: 'Sin ingresar' },
]
export const QUIENES_POR_DEFECTO = 'intensifican'

export const MATEMATICA_ID = subjectId('Matemática', 'secundaria')

// Deuda de Matemática de un curso: { [uid]: { d1, d2 } }. «finales» son los documentos de notasFinales del curso;
// «terms» los dos cuatrimestres del ciclo, en orden. Sin nota cargada no se sabe si debe: no cuenta.
export function deudaDeCurso(finales = [], terms = [], asignaturaId = MATEMATICA_ID) {
  const [t1, t2] = terms
  const nota = (uid, periodo) => {
    if (!periodo) return null
    const d = finales.find((f) => f.uid === uid && f.periodoId === periodo.id && f.asignaturaId === asignaturaId)
    return d?.nota ?? null
  }
  const out = {}
  const uids = [...new Set(finales.filter((f) => f.asignaturaId === asignaturaId).map((f) => f.uid))]
  for (const uid of uids) {
    const c1 = nota(uid, t1)
    const c2 = nota(uid, t2)
    const d1 = c1 != null && debe1(c1)
    const d2 = c2 != null && debe2(c2)
    if (d1 || d2) out[uid] = { d1, d2 }
  }
  return out
}

// Une la deuda de varios cursos que comparten grupo (por ejemplo, 1.º A mañana y tarde).
export const unirDeudas = (lista = []) => lista.reduce((acc, d) => {
  for (const [uid, v] of Object.entries(d || {})) acc[uid] = { d1: !!(acc[uid]?.d1 || v.d1), d2: !!(acc[uid]?.d2 || v.d2) }
  return acc
}, {})

export const textoDeuda = (d) => (!d ? '' : d.d1 && d.d2 ? 'Debe los dos cuatrimestres' : d.d1 ? 'Debe el 1.er cuatrimestre' : d.d2 ? 'Debe el 2.º cuatrimestre' : '')

// ¿Intensifica el grupo? «deudaGrupo»: { [uid]: { d1, d2 } } de ese grupo.
export const intensificaGrupo = (s, grupoId, deudaGrupo = {}) => intensifies(s, grupoId) || !!deudaGrupo[s.uid]

// ¿Intensifica algo, en cualquier grupo? Para Notas, que no está dividida por grupo. «deudas»: { [grupoId]: deudaGrupo }.
export const intensificaAlgo = (s, deudas = {}) => (Array.isArray(s.intensifica) && s.intensifica.length > 0) || Object.values(deudas).some((d) => !!d?.[s.uid])
export const deudaDeAlumno = (uid, deudas = {}) => unirDeudas(Object.values(deudas).map((d) => (d?.[uid] ? { [uid]: d[uid] } : {})))[uid] || null

// Alumnos del grupo según el filtro «Quiénes». «enCurso»: los del curso (y los que practican desde otro) para «Todo el curso».
export function filtrarAlumnos(quienes, { alumnos, grupoId, deudaGrupo, enCurso }) {
  const intensifican = alumnos.filter((s) => intensificaGrupo(s, grupoId, deudaGrupo))
  if (quienes === 'curso') return alumnos.filter(enCurso)
  if (quienes === 'sin') return intensifican.filter((s) => !s.lastVisitAt)
  return intensifican
}

// Promedio entero del avance de una lista de filas { report: { advance } }; null si no hay.
export const promedioAvance = (filas = []) => {
  const con = filas.filter((f) => typeof f.report?.advance === 'number')
  return con.length ? Math.round(con.reduce((n, f) => n + f.report.advance, 0) / con.length) : null
}

// Estado de las planillas de Matemática de un grupo en el ciclo: { dic, feb } con el estado o null si no se empezó.
export function estadoPlanillas(planillas = [], { anio, cursoIds = [], asignaturaId = MATEMATICA_ID } = {}) {
  const propias = planillas.filter((p) => p.anio === String(anio) && p.asignaturaId === asignaturaId && cursoIds.includes(p.cursoId))
  const de = (inst) => {
    const ps = propias.filter((p) => p.instancia === inst)
    if (!ps.length) return null
    return ps.every((p) => p.estado === 'aprobada') ? 'aprobada' : ps.some((p) => p.estado === 'completa') ? 'completa' : 'borrador'
  }
  return { dic: de('dic'), feb: de('feb') }
}

export const textoPlanillas = (estados) => ['dic', 'feb']
  .map((i) => `${instanciaLabel(i)}: ${estados?.[i] ? estadoLabel(estados[i]).toLowerCase() : 'sin iniciar'}`).join(' · ')

// Resultado de un alumno en las planillas de Matemática: lo más reciente primero (febrero antes que diciembre).
export function resultadoPlanilla(uid, planillas = [], { anio, asignaturaId = MATEMATICA_ID } = {}) {
  const orden = ['feb', 'dic']
  const propias = planillas.filter((p) => p.anio === String(anio) && p.asignaturaId === asignaturaId)
    .sort((a, b) => orden.indexOf(a.instancia) - orden.indexOf(b.instancia))
  for (const p of propias) {
    const fila = (p.filas || []).find((f) => f.uid === uid)
    if (fila?.resultado) return { instancia: p.instancia, resultado: fila.resultado, estado: p.estado, fecha: fila.fecha || '' }
  }
  return null
}

export const textoResultado = (r) => (!r ? '' : `${instanciaLabel(r.instancia)}: ${resultadoLabel(r.resultado)}${r.estado === 'aprobada' ? '' : ' (todavía sin aprobar)'}`)
