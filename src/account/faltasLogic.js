// Faltas del boletín (las del preceptor). Port de `AsistenciaCalculadora` y `Curso.TieneEducacionFisica` del proyecto
// en C# (marcehlvs/proyecto-pagos-administracion, rama notas-boletin). Sin Firebase: es lo que prueban los tests.
//
// Un registro es un día de un alumno: { fecha: 'AAAA-MM-DD', clase: 'P'|'A'|'T'|'J', ef: null|'P'|'A'|'J' }.
// «ef» es la asistencia a Educación Física (contra turno) y solo se carga si ese día el curso la tiene.
// Reglas (confirmadas con el docente, igual que en el C#):
// - Día SIN Educación Física: clase ausente = 1 falta; tarde = 1/4.
// - Día CON Educación Física: la falta se reparte mitad y mitad. Clase: ausente = 1/2, tarde = 1/4.
//   Educación Física: ausente = 1/2; tarde NO suma (decidido).
// - Justificado cuenta igual que ausente (21/12/2026): solo agrega el motivo. Presente nunca suma.
// Ejemplos: falta solo a EF y viene a la escuela = 1/2; falta a EF y llega tarde = 1/4 + 1/2 = 3/4.

export const ESTADOS = [['P', 'Presente'], ['A', 'Ausente'], ['T', 'Tarde'], ['J', 'Justificado']]
export const ESTADOS_EF = [['P', 'Presente'], ['A', 'Ausente'], ['J', 'Justificado']]

// Días de la semana de Educación Física: 1 = lunes … 6 = sábado (el domingo no cuenta).
export const DIAS = [[1, 'Lunes'], [2, 'Martes'], [3, 'Miércoles'], [4, 'Jueves'], [5, 'Viernes'], [6, 'Sábado']]
export const dayOfWeek = (fecha) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(fecha || ''))
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay() : -1 // 0 = domingo
}
// La asistencia se toma de lunes a viernes.
export const esDiaHabil = (fecha) => { const d = dayOfWeek(fecha); return d >= 1 && d <= 5 }
// Fecha con la que abre la pantalla: hoy, o el viernes anterior si es fin de semana.
export function ultimoDiaHabil(hoy = new Date()) {
  const d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() - 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
// ¿Este día tiene Educación Física en el curso? (`Curso.TieneEducacionFisica`)
export const tieneEF = (fecha, diasEF = []) => { const d = dayOfWeek(fecha); return d >= 1 && d <= 6 && diasEF.includes(d) }
export const cleanDiasEF = (list) => [...new Set((list || []).map(Number))].filter((d) => Number.isInteger(d) && d >= 1 && d <= 6).sort((a, b) => a - b)

// `AsistenciaCalculadora.CalcularFraccionFalta`. materia: 'clase' o 'ef'.
export function fraccionFalta(materia, estado, diaTieneEF) {
  if (estado === 'P' || !estado) return 0
  if (estado === 'J') estado = 'A'
  if (materia === 'ef') return estado === 'A' ? 0.5 : 0
  if (!diaTieneEF) return estado === 'A' ? 1 : estado === 'T' ? 0.25 : 0
  return estado === 'A' ? 0.5 : estado === 'T' ? 0.25 : 0
}

// Faltas de un día (clase + EF).
export const faltasDelDia = (r, diasEF = []) => fraccionFalta('clase', r.clase, tieneEF(r.fecha, diasEF)) + fraccionFalta('ef', r.ef, tieneEF(r.fecha, diasEF))

// `CalcularTotalFaltas`: suma de todos los días registrados de un alumno.
export const totalFaltas = (registros, diasEF = []) => registros.reduce((sum, r) => sum + faltasDelDia(r, diasEF), 0)

// `CalcularDiasRegistrados` y `CalcularPresentismo` (100 − promedio de falta por día registrado, entre 0 y 100).
export const diasRegistrados = (registros) => new Set(registros.map((r) => r.fecha)).size
export function presentismo(registros, diasEF = []) {
  const dias = diasRegistrados(registros)
  if (!dias) return 100
  return Math.round(Math.min(100, Math.max(0, (1 - totalFaltas(registros, diasEF) / dias) * 100)) * 10) / 10
}

// `FormatearComoFraccion`: 3.25 → «3¼», 0.5 → «½», 2 → «2». Si no es múltiplo de 1/4 vuelve el decimal con coma.
export function fraccion(valor) {
  const entero = Math.trunc(valor)
  const resto = Math.round((valor - entero) * 100) / 100
  const glifo = { 0: '', 0.25: '¼', 0.5: '½', 0.75: '¾' }[resto]
  if (glifo === undefined) return String(Math.round(valor * 100) / 100).replace('.', ',')
  if (entero === 0 && resto !== 0) return glifo
  return `${entero}${glifo}`
}

// Id del registro de un día: «curso_fecha_alumno» (igual que exigen las reglas de `asistenciaBoletin`).
export const faltaId = (cursoId, fecha, uid) => `${cursoId}_${fecha}_${uid}`

// Devuelve el texto del problema o '' si el registro es válido.
export function checkFalta(r) {
  if (!/^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(String(r.fecha || ''))) return 'La fecha va como AAAA-MM-DD.'
  if (!esDiaHabil(r.fecha)) return 'La asistencia se toma de lunes a viernes.'
  if (!ESTADOS.some(([id]) => id === r.clase)) return 'Elegí el estado de la clase.'
  if (r.ef != null && !ESTADOS_EF.some(([id]) => id === r.ef)) return 'Educación Física: presente, ausente o justificado.'
  if ((r.clase === 'J' || r.ef === 'J') && !String(r.reason || '').trim()) return 'Un justificado necesita el motivo.'
  if (String(r.reason || '').length > 200) return 'El motivo es demasiado largo (máximo 200).'
  return ''
}

// Resumen del día para la barra de «Guardar»: «2 ausentes · 1 tarde» (solo lo que no es presente).
const NOMBRES_ESTADO = { A: ['ausente', 'ausentes'], T: ['tarde', 'tardes'], J: ['justificado', 'justificados'] }
export function resumenEstados(estados) {
  const n = { A: 0, T: 0, J: 0 }
  estados.forEach((e) => { if (e in n) n[e] += 1 })
  const partes = Object.entries(n).filter(([, c]) => c).map(([k, c]) => `${c} ${NOMBRES_ESTADO[k][c === 1 ? 0 : 1]}`)
  return partes.length ? partes.join(' · ') : 'Todos presentes'
}

// Días con alguna falta o tarde de un alumno, del más reciente al más viejo (lo que ven el alumno y su familia).
export const detalleFaltas = (registros, diasEFPorCurso = {}) => registros
  .map((r) => ({ ...r, valor: faltasDelDia(r, diasEFPorCurso[r.cursoId] || []) }))
  .filter((r) => r.clase !== 'P' || (r.ef != null && r.ef !== 'P'))
  .sort((a, b) => b.fecha.localeCompare(a.fecha))
