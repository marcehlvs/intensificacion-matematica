// Indicadores de los paneles: números ya calculados con datos que cada pantalla carga (no leen nada más de Firestore).
// Cada indicador es { valor, rotulo, tono } y se dibuja con src/shared/Indicadores.jsx.
const fmt = (n) => String(n).replace('.', ',')

// Asistencia del día: estados 'P' | 'A' | 'T' | 'J' de la clase.
export function indicadoresAsistencia(estados = []) {
  const n = { P: 0, A: 0, T: 0, J: 0 }
  estados.forEach((e) => { if (e in n) n[e] += 1 })
  return [
    { valor: n.P, rotulo: n.P === 1 ? 'presente' : 'presentes', tono: 'ok' },
    { valor: n.A, rotulo: n.A === 1 ? 'ausente' : 'ausentes', tono: n.A ? 'no' : '' },
    { valor: n.T, rotulo: 'tarde', tono: n.T ? 'warn' : '' },
    { valor: n.J, rotulo: n.J === 1 ? 'justificado' : 'justificados', tono: '' },
  ]
}

// Faltas de un curso: salida de resumenFaltas (directivoLogic).
export function indicadoresFaltas({ alumnos = 0, conDatos = 0, total = 0, promedio = 0 } = {}) {
  return [
    { valor: `${conDatos}/${alumnos}`, rotulo: 'alumnos con asistencia', tono: '' },
    { valor: fmt(Math.round(total * 4) / 4), rotulo: 'faltas en total', tono: '' },
    { valor: fmt(Math.round(promedio * 4) / 4), rotulo: 'faltas por alumno', tono: '' },
  ]
}

// Valoraciones de un cuatrimestre: salida de conteoValoraciones (directivoLogic).
export function indicadoresValoracion({ TEA = 0, TEP = 0, TED = 0 } = {}) {
  return [
    { valor: TEA, rotulo: 'TEA', tono: 'ok' },
    { valor: TEP, rotulo: 'TEP', tono: TEP ? 'warn' : '' },
    { valor: TED, rotulo: 'TED', tono: TED ? 'no' : '' },
  ]
}
