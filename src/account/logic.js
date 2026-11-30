// Reglas del registro (sin Firebase, para poder probarlas).
import { COURSE_NAMES } from '../intensificacion/data/groups'

// Dirección del curso y sección del perfil. Si no hay perfil o ese curso no tiene material, la lista de cursos.
export function courseHash(profile) {
  const c = COURSE_NAMES.find((x) => x.id === profile?.course)
  return c?.sections.includes(profile.section) ? `#/intensificacion/${c.id}/${profile.section}` : '#/intensificacion'
}

export const VISIT_GAP_MS = 30 * 60 * 1000

// Es un ingreso nuevo si pasaron 30 minutos sin actividad: recargar la página no suma.
export const isNewVisit = (last, now) => !last || now - last >= VISIT_GAP_MS

// CSV para planilla. Un texto que empieza con = + - @ se antepone con ' para que no se ejecute como fórmula.
const cell = (v) => {
  let s = String(v ?? '')
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return `"${s.replace(/"/g, '""')}"`
}
export const toCsv = (rows) => rows.map((r) => r.map(cell).join(';')).join('\r\n')

export const fmtDate = (d) => (d ? d.toLocaleString('es-AR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—')

// Valida el archivo de material privado antes de subirlo.
export function readPrivateFile(text) {
  const data = JSON.parse(text)
  const ok = data?.version === 1 && Array.isArray(data.exams) && data.exams.length > 0
    && data.exams.every((e) => ['id', 'label', 'course', 'term', 'json'].every((k) => typeof e[k] === 'string' && e[k])
      // «audience»: los cursos que lo ven cuando el docente lo habilita, por ejemplo ['5-A', '5-B'].
      && Array.isArray(e.audience) && e.audience.length > 0 && e.audience.every((g) => /^[0-9]-[AB]$/.test(g)))
  if (!ok) throw new Error('formato')
  return data.exams
}

// Navegadores internos de otras apps (Instagram, Facebook, etc.): Google suele rechazar el ingreso desde ahí.
export const isInAppBrowser = (ua = '') => /FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|TikTok|musical_ly|Snapchat|; wv\)/i.test(ua)
  // En iPhone y iPad, una vista web embebida no se identifica como «Safari».
  || (/iPhone|iPad|iPod/.test(ua) && /AppleWebKit/.test(ua) && !/Safari/.test(ua))

// Busca sin distinguir mayúsculas ni tildes; cada palabra puede estar en cualquier orden.
const plain = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
export const matchesSearch = (student, text) => {
  const where = plain(`${student.name} ${student.email}`)
  return plain(text).split(/\s+/).every((word) => where.includes(word))
}
