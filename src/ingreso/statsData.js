// Cálculo de estadísticas (sin almacenamiento, para poder probarlo).
// Cada examen se cuenta por separado: el «Ejercicio 2» no trata el mismo tema en todos.

// Registros viejos de «simulacro» y «práctica» usaban las preguntas del Examen 1.
const examOf = (src) => (src === 'simulacro' || src === 'practica' ? 'examen' : src)

export function statsFor(log, examId, sections) {
  const per = Object.fromEntries(sections.map((s) => [s.id, { n: 0, ok: 0 }]))
  let total = 0, ok = 0
  log.forEach((r) => {
    if (examOf(r.src) !== examId || !per[r.sec]) return
    per[r.sec].n++
    total++
    if (r.ok) { per[r.sec].ok++; ok++ }
  })
  return { per, total, ok }
}

// Ejercicios con al menos 3 respuestas y menos de 75% de aciertos, del más flojo al menos flojo (máx. 3)
export const weakSections = (per) => Object.entries(per)
  .filter(([, v]) => v.n >= 3 && v.ok / v.n < 0.75)
  .sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n)
  .slice(0, 3)
  .map(([k]) => Number(k))
