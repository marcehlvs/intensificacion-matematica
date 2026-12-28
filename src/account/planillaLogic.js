// Planilla de intensificación (diciembre o febrero) de una materia en un curso. Lógica sin Firebase; los límites coinciden
// con firestore.rules (colección «planillas» y documento config/planillas).
//
// Circuito: el directivo o el preceptor habilitan diciembre o febrero (config/planillas) → el docente completa la planilla
// (borrador) y la envía (completa) → el preceptor del curso la aprueba (aprobada) o la devuelve al docente (borrador).
// Las notificaciones son avisos dentro de la app: el preceptor ve las «completas» de sus cursos y el docente las
// «aprobadas» que todavía no vio.
import { isDay } from '../cursos/asistenciaLogic'

export const RESULTADOS = [
  { id: 'CCA', label: 'CCA', largo: 'Continúa con avances' },
  { id: 'CSA', label: 'CSA', largo: 'Continúa sin avances' },
  { id: '4', label: '4', largo: 'Aprobó (cuatro)' },
]
export const INSTANCIAS = [{ id: 'dic', label: 'Diciembre' }, { id: 'feb', label: 'Febrero' }]
export const ESTADOS = ['borrador', 'completa', 'aprobada']
export const MAX_FILAS = 60
export const MAX_PENDIENTES = 20
export const MAX_TEXTO = 100
export const MAX_MOTIVO = 200

const ids = (list) => list.map((x) => x.id)
export const instanciaLabel = (id) => INSTANCIAS.find((i) => i.id === id)?.label || ''
export const resultadoLabel = (id) => RESULTADOS.find((r) => r.id === id)?.largo || ''
export const planillaId = ({ anio, instancia, cursoId, asignaturaId }) => `${anio}_${instancia}_${cursoId}_${asignaturaId}`

// Temas de cada cuatrimestre del curso de intensificación: «A · B · C» → ['A', 'B', 'C']. «terms» es la lista de
// src/intensificacion/data (id '1' y '2').
export const temasPorCuatrimestre = (terms = []) => Object.fromEntries(
  ['1', '2'].map((id) => [id, String(terms.find((t) => t.id === id)?.topics || '').split('·').map((s) => s.trim()).filter(Boolean)]),
)

// El temario que trae la app es el del docente administrador: solo se usa en sus cursos de Matemática.
// Cualquier otro docente, materia o curso arranca con los contenidos vacíos y los escribe a mano.
export const CURSOS_CON_TEMARIO = ['1A', '2A', '3A', '5A', '5B', '6B']
export const usaTemarioDeLaApp = ({ esAdmin, asignaturaId, curso }) =>
  !!esAdmin && asignaturaId === 'matematica' && CURSOS_CON_TEMARIO.includes(`${curso?.anio}${curso?.seccion}`)

export const limpiarTexto = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_TEXTO)
// Contenidos pendientes: sin repetidos (sin importar mayúsculas), con tope.
export const normalizarPendientes = (list = []) => {
  const vistos = new Set()
  return list.map(limpiarTexto).filter((t) => t && !vistos.has(t.toLowerCase()) && vistos.add(t.toLowerCase())).slice(0, MAX_PENDIENTES)
}

export const filaVacia = ({ uid, nombre }) => ({ uid, nombre: limpiarTexto(nombre), resultado: '', fecha: '', pendientes: [], c1: '', c2: '' })

// Fila nueva de un alumno: los contenidos pendientes se arman con los temas de los cuatrimestres que debe (editables después).
export function filaDeAlumno({ uid, nombre }, { debe1 = false, debe2 = false } = {}, temas = { 1: [], 2: [] }) {
  return { ...filaVacia({ uid, nombre }), pendientes: normalizarPendientes([...(debe1 ? temas[1] || [] : []), ...(debe2 ? temas[2] || [] : [])]) }
}

// Agrega las filas de los alumnos que todavía no están (no toca las ya cargadas) y las ordena por nombre.
export function sumarAlumnos(filas, alumnos) {
  const tiene = new Set(filas.map((f) => f.uid))
  return [...filas, ...alumnos.filter((a) => !tiene.has(a.uid))]
    .slice(0, MAX_FILAS).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
}

// Pone al día las filas con quienes deben: suma a los que faltan y, a quien ya estaba, los temas de un cuatrimestre del que
// todavía no tenía ninguno (así no vuelve a agregar un contenido suelto que el docente quitó). No toca notas ni fechas.
export function completarFilas(filas, deudores, temas = { 1: [], 2: [] }) {
  const porUid = new Map(deudores.map((d) => [d.alumno.uid, d]))
  const puestas = filas.map((f) => {
    const d = porUid.get(f.uid)
    if (!d) return f
    const tiene = new Set(f.pendientes.map((t) => t.toLowerCase()))
    const nuevos = [1, 2].filter((n) => d[`debe${n}`] && !(temas[n] || []).some((t) => tiene.has(limpiarTexto(t).toLowerCase())))
      .flatMap((n) => temas[n] || [])
    const pendientes = normalizarPendientes([...f.pendientes, ...nuevos])
    return pendientes.length === f.pendientes.length ? f : { ...f, pendientes }
  })
  return sumarAlumnos(puestas, deudores.map((d) => filaDeAlumno(d.alumno, d, temas)))
}

// Crea o actualiza el borrador cuando se guardan notas. Respeta las reglas: solo con la instancia habilitada, con
// preceptor asignado y en borrador. Una planilla devuelta no se toca, para no borrar el motivo del preceptor.
export async function sincronizarPlanilla(b, { anio, instancia = 'dic', link, preceptorUid, userUid, deudores, temas }) {
  if (!deudores.length) return 'sin-cambios'
  if (!habilitada(await b.getConfigPlanillas(), anio, instancia)) return 'cerrada'
  if (!preceptorUid) return 'sin-preceptor'
  const datos = { anio, instancia, cursoId: link.cursoId, asignaturaId: link.asignaturaId }
  const id = planillaId(datos)
  const previa = await b.getPlanilla(id, userUid)
  if (previa && (previa.estado !== 'borrador' || previa.motivoDevolucion)) return 'no-editable'
  const filas = completarFilas(previa?.filas || [], deudores, temas)
  if (previa && JSON.stringify(filas) === JSON.stringify(previa.filas)) return 'sin-cambios'
  if (previa) await b.guardarPlanilla(id, filas, 'borrador')
  else await b.crearPlanilla(id, { ...datos, docenteUid: link.docenteUid, preceptorUid, filas })
  return 'actualizada'
}

export function errorFila(f) {
  if (!f || typeof f.uid !== 'string' || !f.uid || f.uid.length > 128) return 'Falta el alumno.'
  const nombre = f.nombre || f.uid
  if (typeof f.nombre !== 'string' || !f.nombre || f.nombre.length > 80) return `${nombre}: el nombre no es válido.`
  if (f.resultado !== '' && !ids(RESULTADOS).includes(f.resultado)) return `${nombre}: la nota tiene que ser CCA, CSA o 4.`
  for (const k of ['c1', 'c2']) if (f[k] !== '' && !ids(RESULTADOS).includes(f[k])) return `${nombre}: el cuatrimestre tiene que ser CCA, CSA o 4.`
  if (f.fecha !== '' && !isDay(f.fecha)) return `${nombre}: la fecha no es válida.`
  if (!Array.isArray(f.pendientes) || f.pendientes.length > MAX_PENDIENTES || f.pendientes.some((t) => typeof t !== 'string' || !t || t.length > MAX_TEXTO)) return `${nombre}: los contenidos pendientes no son válidos.`
  return ''
}

export function errorPlanilla(p) {
  if (!INSTANCIAS.some((i) => i.id === p.instancia)) return 'Elegí diciembre o febrero.'
  if (!Array.isArray(p.filas) || p.filas.length > MAX_FILAS) return `Una planilla admite hasta ${MAX_FILAS} alumnos.`
  if (new Set(p.filas.map((f) => f.uid)).size !== p.filas.length) return 'Hay un alumno repetido.'
  return p.filas.map(errorFila).find(Boolean) || ''
}

// Para enviarla al preceptor tiene que estar completa: cada alumno con su nota y la fecha en que rindió.
export function faltantesParaEnviar(p) {
  const sin = p.filas.filter((f) => !f.resultado || !f.fecha).map((f) => f.nombre)
  return { ok: p.filas.length > 0 && sin.length === 0, vacia: p.filas.length === 0, sin }
}

// Qué puede hacer cada uno según el estado.
export const docentePuedeEditar = (p) => !p || p.estado === 'borrador'
export const preceptorPuedeResolver = (p) => p?.estado === 'completa'
export const estadoLabel = (e) => ({ borrador: 'En preparación', completa: 'Enviada al preceptor', aprobada: 'Aprobada' })[e] || ''

// Avisos dentro de la app.
export const aprobarPendientes = (lista) => lista.filter((p) => p.estado === 'completa')
export const aprobadasSinVer = (lista) => lista.filter((p) => p.estado === 'aprobada' && p.vistaDocente === false)
export const devueltasSinVer = (lista) => lista.filter((p) => p.estado === 'borrador' && !!p.motivoDevolucion)

// Habilitación (config/planillas): una para toda la escuela, por ciclo.
export const habilitada = (config, anio, instancia) => !!config && config.anio === String(anio) && config[instancia] === true

// Exportación: dos tablas en un mismo archivo (Excel abre el CSV con «;»).
export function filasParaExportar(p, { cursoLabel = '', materiaLabel = '' } = {}) {
  const fechaLarga = (d) => (d ? d.split('-').reverse().join('/') : '')
  const nota = (r) => (r ? RESULTADOS.find((x) => x.id === r)?.label || r : '')
  return [
    [`Planilla de intensificación · ${instanciaLabel(p.instancia)} ${p.anio}`],
    [`Curso/Materia: ${[cursoLabel, materiaLabel].filter(Boolean).join(' · ')}`, `Estado: ${estadoLabel(p.estado)}`],
    [],
    ['Nombre y apellido', 'Nota', 'Fecha', instanciaLabel(p.instancia)],
    ...p.filas.map((f) => [f.nombre, nota(f.resultado), fechaLarga(f.fecha), f.resultado ? 'Rindió' : '']),
    [],
    ['Nombre y apellido', 'Contenidos pendientes', '1.er cuatrimestre', '2.º cuatrimestre'],
    ...p.filas.map((f) => [f.nombre, f.pendientes.join(' · '), nota(f.c1), nota(f.c2)]),
  ]
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
// Hoja para imprimir o guardar como PDF (A4, sin nada más de la pantalla). Todo el texto sale escapado.
export function planillaHtml(p, { cursoLabel = '', materiaLabel = '', escuela = '' } = {}) {
  const rows = filasParaExportar(p, { cursoLabel, materiaLabel })
  const iA = rows.findIndex((r) => r[0] === 'Nombre y apellido')
  const iB = rows.findIndex((r, i) => i > iA && r[0] === 'Nombre y apellido')
  const tabla = (desde, hasta) => {
    const [cab, ...cuerpo] = rows.slice(desde, hasta).filter((r) => r.length)
    return `<table><thead><tr>${cab.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${cuerpo.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
  }
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(rows[0][0])}</title><style>
@page{size:A4;margin:14mm}body{font:12px/1.4 system-ui,sans-serif;color:#141a2b}h1{font-size:16px;margin:0 0 2px}p{margin:0 0 4px}
table{width:100%;border-collapse:collapse;margin:10px 0 16px}th,td{border:1px solid #999;padding:4px 6px;text-align:left}th{background:#eef1f8}
.firma{display:flex;gap:40px;margin-top:40px}.firma div{flex:1;border-top:1px solid #333;padding-top:4px;text-align:center}</style></head><body>
${escuela ? `<p>${esc(escuela)}</p>` : ''}<h1>${esc(rows[0][0])}</h1><p>${esc(rows[1][0])}</p><p>${esc(rows[1][1])}</p>
${tabla(iA, iB - 1)}${tabla(iB, rows.length)}
<div class="firma"><div>Docente</div><div>Preceptor</div></div></body></html>`
}

// ---- De la planilla aprobada al boletín ----
// En diciembre y febrero se aprueba con 4 (docenteLogic.js). CCA y CSA quieren decir que todavía no aprobó: no se carga
// nada y la materia sigue pendiente. Para cada cuatrimestre que el alumno debe vale lo que dice la planilla en esa
// columna y, si está vacía, la nota general de la fila. Cada cuatrimestre aprobado va al casillero «dic1»/«dic2» (o
// «feb1»/«feb2»); el boletín ya calcula solo la nota final con ellos. Nunca pisa un casillero que el docente ya cargó.
export const NOTA_APRUEBA = 4
const resultadoDe = (fila, n) => fila[`c${n}`] || fila.resultado || ''

// «estados»: por alumno, lo que debe y lo que ya tiene cargado: { uid: { debe1, debe2, actual: { dic1, dic2, feb1, feb2 } } }.
export function cambiosAlBoletin(p, estados = {}) {
  const aprobar = []
  const pendientes = []
  const yaCargadas = []
  for (const f of p.filas) {
    const st = estados[f.uid]
    if (!st) continue
    const campos = {}
    const sigue = []
    for (const n of [1, 2]) {
      if (!st[`debe${n}`]) continue
      const r = resultadoDe(f, n)
      const campo = `${p.instancia}${n}`
      if (r === '4') {
        if (st.actual?.[campo] != null) yaCargadas.push({ uid: f.uid, nombre: f.nombre, campo })
        else campos[campo] = NOTA_APRUEBA
      } else if (r === 'CCA' || r === 'CSA') sigue.push({ cuatrimestre: n, resultado: r })
    }
    if (Object.keys(campos).length) aprobar.push({ uid: f.uid, nombre: f.nombre, campos })
    if (sigue.length) pendientes.push({ uid: f.uid, nombre: f.nombre, sigue })
  }
  return { aprobar, pendientes, yaCargadas }
}

export const campoLabel = (campo) => `${campo.startsWith('dic') ? 'Diciembre' : 'Febrero'}, ${campo.endsWith('1') ? '1.er' : '2.º'} cuatrimestre`

// Tablero de avance: una fila por materia activa de cada curso, tenga o no planilla.
export const ESTADOS_TABLERO = [
  { id: 'sin', label: 'Sin iniciar', tono: '' }, { id: 'borrador', label: 'En preparación', tono: ' info' },
  { id: 'completa', label: 'Enviada', tono: ' warn' }, { id: 'aprobada', label: 'Aprobada', tono: ' ok' },
]
export function tablero({ anio, instancia, links, planillas }) {
  const estados = new Map(planillas.map((p) => [planillaId(p), p.estado]))
  return links.filter((l) => l.anio === String(anio) && l.activo !== false).map((l) => ({
    cursoId: l.cursoId,
    asignaturaId: l.asignaturaId,
    sinDocente: !l.docenteUid,
    estado: estados.get(planillaId({ anio, instancia, cursoId: l.cursoId, asignaturaId: l.asignaturaId })) || 'sin',
  }))
}

// Aviso al docente: materias con una instancia habilitada y la planilla sin enviar. Las devueltas tienen su propio aviso.
export function porCompletar({ config, anio, links, planillas }) {
  const porId = new Map(planillas.map((p) => [p.id || planillaId(p), p]))
  return INSTANCIAS.filter((i) => habilitada(config, anio, i.id)).flatMap((i) => links.flatMap((l) => {
    const p = porId.get(planillaId({ anio, instancia: i.id, cursoId: l.cursoId, asignaturaId: l.asignaturaId }))
    const pendiente = !p || (p.estado === 'borrador' && !p.motivoDevolucion)
    return pendiente ? [{ instancia: i.id, cursoId: l.cursoId, asignaturaId: l.asignaturaId }] : []
  }))
}
