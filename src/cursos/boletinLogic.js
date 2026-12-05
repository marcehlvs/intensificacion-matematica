// Boletín en el formato del RITE (Registro Institucional de Trayectorias Educativas, nivel secundario).
// Arma, en texto ya listo para imprimir, lo que lleva la hoja de un alumno. Sin Firebase, para poder probarlo.
import { absences, term, fmtAbs } from './asistenciaLogic'
import { termRange, termDays } from './calendarioLogic'
import { termGrade, finalGrade, fmtGrade } from './notasLogic'
import { pendingRows } from './pendientesLogic'

const GLYPHS = { 0.25: '¼', 0.5: '½', 0.75: '¾' }
// Las faltas se imprimen como fracción: 3.25 → «3 ¼». Si no cae en un cuarto, el decimal con coma.
export function fmtFraction(n) {
  const whole = Math.trunc(n)
  const rest = Math.round((n - whole) * 100) / 100
  if (rest === 0) return String(whole)
  const glyph = GLYPHS[rest]
  if (!glyph) return fmtAbs(n)
  return whole === 0 ? glyph : `${whole} ${glyph}`
}

const blank = (n) => (n == null ? '' : fmtGrade(n))

// Días hábiles: los del calendario escolar (lunes a viernes entre el inicio y el fin del cuatrimestre, sin feriados), no los días
// en que se tomó asistencia. Si el cuatrimestre no tiene fechas cargadas, quedan en blanco en vez de poner un número que
// no diría nada. Las inasistencias salen de la asistencia del alumno dentro de ese rango; sin fechas cargadas, marzo a junio y
// julio a diciembre.
export function boletinOf({ year, student, curso, doc, records, school = {}, calendar = null, pending = [] }) {
  const inYear = records.filter((r) => r.date.startsWith(`${year}-`))
  const per = (n) => {
    const r = termRange(calendar, n)
    return r ? inYear.filter((x) => x.date >= r.from && x.date <= r.to) : inYear.filter((x) => term(x.date) === n)
  }
  const shows = (n) => !!termRange(calendar, n) || per(n).length > 0
  const d1 = termDays(calendar, 1)
  const d2 = termDays(calendar, 2)
  const anyAbs = shows(1) || shows(2)
  return {
    year,
    name: student.name,
    school: school.school || '',
    district: school.district || '',
    shift: school.shift || '',
    level: `${curso.course}°`,
    section: curso.section,
    row: {
      tipo: doc.tipo || '',
      subject: 'Matemática',
      val1: doc.t1.prelim || '',
      cal1: blank(termGrade(doc.t1)),
      val2: doc.t2.prelim || '',
      cal2: blank(termGrade(doc.t2)),
      dic: blank(doc.dic),
      feb: blank(doc.feb),
      final: blank(finalGrade(doc)),
      obs1: doc.obs1 || '',
      obs2: doc.obs2 || '',
    },
    pending: pendingRows(pending),
    days: { t1: d1 == null ? '' : String(d1), t2: d2 == null ? '' : String(d2), total: d1 == null && d2 == null ? '' : String((d1 || 0) + (d2 || 0)) },
    absences: {
      t1: shows(1) ? fmtFraction(absences(per(1))) : '',
      t2: shows(2) ? fmtFraction(absences(per(2))) : '',
      total: anyAbs ? fmtFraction(absences([...per(1), ...per(2)])) : '',
    },
  }
}
