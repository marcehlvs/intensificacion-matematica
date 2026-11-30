// Avisa por correo cuando un alumno corrige un examen (llega una nota nueva al panel docente).
// Corre en la cuenta de Google del docente, cada pocos minutos, y LEE las notas de Firestore:
// no hay ninguna dirección pública ni nada que cambiar en la app. Ver docs/NOTAS-POR-CORREO.md.

const PROJECT_ID = 'intensificacion-matematica'
const DESTINO = '' // vacío: le llega a la cuenta que instala el script. Se puede poner otro correo.
const CADA_MINUTOS = 10
const POR_PAGINA = 300
const MAX_EN_UN_CORREO = 40

const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`

function pedir_(url, opciones) {
  const res = UrlFetchApp.fetch(url, Object.assign({
    muteHttpExceptions: true,
    contentType: 'application/json',
    headers: { Authorization: `Bearer ${ScriptApp.getOAuthToken()}` },
  }, opciones))
  if (res.getResponseCode() >= 300) throw new Error(`Firestore ${res.getResponseCode()}: ${res.getContentText().slice(0, 300)}`)
  return JSON.parse(res.getContentText())
}

// ---- Lectura y armado (funciones puras, para poder probarlas) ----
const valor_ = (f) => (f ? (f.integerValue ?? f.stringValue ?? f.timestampValue ?? null) : null)

// Un documento de Firestore (REST) -> { uid, actividad, label, score, ok, total, at (ms) }
function nota_(doc) {
  const partes = doc.name.split('/') // .../users/{uid}/notas/{actividad}
  const f = doc.fields || {}
  return {
    uid: partes[partes.length - 3], actividad: partes[partes.length - 1],
    label: valor_(f.label) || partes[partes.length - 1],
    score: Number(valor_(f.score)), ok: Number(valor_(f.ok)), total: Number(valor_(f.total)),
    at: new Date(valor_(f.at)).getTime(),
  }
}

// Solo las posteriores a «desde» (ms), de la más vieja a la más nueva.
const nuevas_ = (notas, desde) => notas.filter((n) => n.at > desde).sort((a, b) => a.at - b.at)

function correo_(lista, nombreDe) {
  const cuantas = lista.length
  const lineas = lista.slice(0, MAX_EN_UN_CORREO).map((n) => `• ${nombreDe(n.uid)} — ${n.label}: ${n.score} de 100 (${n.ok} de ${n.total} ítems)`)
  if (cuantas > MAX_EN_UN_CORREO) lineas.push(`… y ${cuantas - MAX_EN_UN_CORREO} más. Mirá la solapa Notas del panel docente.`)
  return {
    asunto: cuantas === 1 ? 'Nueva nota en Matemática' : `${cuantas} notas nuevas en Matemática`,
    cuerpo: `${lineas.join('\n')}\n\nSon las primeras correcciones. Abrí el panel docente (solapa Notas) para verlas y marcarlas como leídas.`,
  }
}

// ---- Firestore ----
function leerNotas_() {
  const todas = []
  let despues = null
  for (let i = 0; i < 50; i++) { // tope de seguridad: 15.000 notas
    const consulta = {
      from: [{ collectionId: 'notas', allDescendants: true }],
      orderBy: [{ field: { fieldPath: '__name__' }, direction: 'ASCENDING' }],
      limit: POR_PAGINA,
    }
    if (despues) consulta.startAt = { values: [{ referenceValue: despues }], before: false }
    const filas = pedir_(`${BASE}:runQuery`, { method: 'post', payload: JSON.stringify({ structuredQuery: consulta }) })
      .filter((x) => x.document)
    const docs = filas.map((x) => x.document)
    // startAt es inclusivo para el cursor: se descarta el repetido.
    const nuevos = despues ? docs.filter((d) => d.name !== despues) : docs
    nuevos.forEach((d) => todas.push(nota_(d)))
    if (docs.length < POR_PAGINA) break
    despues = docs[docs.length - 1].name
  }
  return todas
}

function nombreAlumno_(uid, cache) {
  if (!(uid in cache)) {
    try {
      const f = pedir_(`${BASE}/users/${uid}`, { method: 'get' }).fields || {}
      const curso = valor_(f.course) && valor_(f.section) ? ` (${valor_(f.course)}.º ${valor_(f.section)})` : ''
      cache[uid] = `${valor_(f.name) || valor_(f.email) || 'Alumno sin nombre'}${curso}`
    } catch (e) { cache[uid] = 'Alumno' }
  }
  return cache[uid]
}

// ---- Lo que corre cada pocos minutos ----
function revisarNotas() {
  const props = PropertiesService.getScriptProperties()
  const notas = leerNotas_()
  const guardado = props.getProperty('desde')
  if (guardado === null) { // primera vez: se toma como punto de partida, sin mandar las notas viejas
    props.setProperty('desde', String(notas.reduce((m, n) => Math.max(m, n.at), Date.now() - 1)))
    return
  }
  const lista = nuevas_(notas, Number(guardado))
  if (!lista.length) return
  const cache = {}
  const { asunto, cuerpo } = correo_(lista, (uid) => nombreAlumno_(uid, cache))
  MailApp.sendEmail(DESTINO || Session.getEffectiveUser().getEmail(), asunto, cuerpo)
  props.setProperty('desde', String(lista[lista.length - 1].at)) // solo si el correo salió
}

// ---- Se corren una sola vez a mano ----
function instalar() {
  ScriptApp.getProjectTriggers().filter((t) => t.getHandlerFunction() === 'revisarNotas').forEach((t) => ScriptApp.deleteTrigger(t))
  ScriptApp.newTrigger('revisarNotas').timeBased().everyMinutes(CADA_MINUTOS).create()
  PropertiesService.getScriptProperties().deleteProperty('desde')
  revisarNotas()
}
function enviarPrueba() {
  MailApp.sendEmail(DESTINO || Session.getEffectiveUser().getEmail(), 'Prueba: avisos de notas', 'Si lo recibís, los avisos de notas por correo están andando.')
}
