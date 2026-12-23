// Estado de la cuenta, compartido por la barra, las actividades y las pantallas.
import { useSyncExternalStore } from 'react'
import { firebaseConfig } from '../firebase/config'
import { isNewVisit } from './logic'
import { GROUP_IDS } from './access'
import { setStorageScope, userKey } from '../shared/storage'
import { loadPrefs, savePrefs, replacePrefs, cleanPref, defaultPref, setPrefListener } from '../avatar/rewards'
import { syncOne, localActivities, versionOf, readLocal, wiped, cleanKey } from './backup'
import { isEnabled } from './roles'
import { codeFromHash, claimStatus, YA_TIENE_CUENTA } from './codigosLogic'
import { waitsApproval } from './aprobacion'
import { normalizeCiclo } from './cicloLogic'
import { DEFAULT_HIDDEN, hiddenKeys, setHiddenKeys } from '../intensificacion/data/hidden'

export const accountsEnabled = !!firebaseConfig

let state = { status: accountsEnabled ? 'loading' : 'off', user: null, profile: null, role: null, teacher: false, tester: false, saveError: false, backupError: false, scores: null, scoresError: false, version: 0, avatarAsk: false, hidden: hiddenKeys(), aventura: false, tuAnio: false, ciclo: normalizeCiclo(null), ingreso: null, codigoPendiente: false }
const listeners = new Set()
const set = (patch) => { state = { ...state, ...patch }; listeners.forEach((l) => l()) }
// Año con el que abren por defecto las pantallas escolares: el ciclo activo (config/ciclo) o, sin documento, el del calendario.
export const anioActivo = () => state.ciclo.actual
export const getAccount = () => state // lectura puntual (pruebas y código fuera de React)
export const useAccount = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => state)

let backendPromise = null
export const backend = () => (backendPromise ||= import('../firebase/backend'))

const lastKey = (uid) => `cuenta:ultima-actividad:${uid}`
const readLast = (uid) => { try { return Number(localStorage.getItem(lastKey(uid))) || 0 } catch { return 0 } }
const writeLast = (uid) => { try { localStorage.setItem(lastKey(uid), String(Date.now())) } catch { /* sin almacenamiento */ } }

// Puede usar la app: el docente, o un alumno con email verificado y datos completos.
export const canEnter = ({ status, user, profile, teacher, role }) => status === 'ready' && !!user && (teacher || (user.verified && (!!profile || !!role)))

// Solo se registra a alumnos aprobados con cuenta y datos completos; nunca al docente ni a quien espera aprobación o está de baja.
const tracked = () => (canEnter(state) && !state.teacher && !state.role && !waitsApproval(state) ? state.user.uid : null)

function touch() {
  const uid = tracked()
  if (!uid) return
  const fresh = isNewVisit(readLast(uid), Date.now())
  writeLast(uid)
  if (fresh) backend().then((b) => b.recordVisit(uid)).catch(() => { /* sin conexión: no frena la práctica */ })
}

export function trackPdf(activity, label) {
  const uid = tracked()
  if (!uid) return
  touch()
  backend().then((b) => b.recordPdf(uid, activity, label)).catch(() => { /* igual se puede imprimir */ })
}

// ---------- Envíos pendientes: resultados y puntajes que todavía no llegaron a la cuenta ----------
// Se anotan en el navegador antes de enviarlos y se borran recién cuando la cuenta los recibió. Si no hay conexión
// o se cierra la página, quedan guardados y se reenvían al volver a ingresar, a la pestaña o a la conexión.
// En la cuenta solo cuenta la primera corrección (las reglas y el backend lo cuidan), así que reenviar no repite nada.
const pendingKey = (uid) => `cuenta:pendiente:${uid}`
const readPending = (uid) => { try { return JSON.parse(localStorage.getItem(pendingKey(uid))) || {} } catch { return {} } }
const writePending = (uid, q) => {
  try { Object.keys(q).length ? localStorage.setItem(pendingKey(uid), JSON.stringify(q)) : localStorage.removeItem(pendingKey(uid)) } catch { /* sin almacenamiento: se envía igual, sin copia */ }
}

function enqueue(uid, entry) {
  const q = readPending(uid)
  const key = entry.kind === 'score' ? `score:${entry.id}` : `results:${entry.id}:${entry.options?.firstOnly ? 'first' : 'item'}`
  const old = q[key]
  q[key] = entry.kind === 'score'
    ? { ...entry, seen: !!(entry.seen || old?.seen) }
    : { ...entry, items: { ...old?.items, ...entry.items } }
  writePending(uid, q)
  return { key, entry: q[key] }
}

async function deliver(uid, key, entry) {
  const b = await backend()
  if (entry.kind === 'score') await b.saveScore(uid, entry.id, entry)
  else await b.recordResults(uid, entry.id, entry.items, entry.options)
  const q = readPending(uid)
  if (JSON.stringify(q[key]) === JSON.stringify(entry)) { delete q[key]; writePending(uid, q) } // si cambió mientras se enviaba, sigue pendiente
}

const sent = () => state.saveError && set({ saveError: false })
const failed = () => set({ saveError: true })

// Reenvía todo lo pendiente de este alumno.
async function sendPending(uid, teacher) {
  if (teacher) return // al docente no se le registra nada
  const q = readPending(uid)
  const keys = Object.keys(q)
  if (!keys.length) return
  const results = await Promise.allSettled(keys.map((k) => deliver(uid, k, q[k])))
  results.some((r) => r.status === 'rejected') ? failed() : sent()
}

export function trackResults(activity, items, options) {
  const uid = tracked()
  if (!uid || !Object.keys(items).length) return
  touch()
  const { key, entry } = enqueue(uid, { kind: 'results', id: activity, items, options })
  deliver(uid, key, entry).then(sent).catch(failed)
}

// Cuenta con la que se puede usar la app (alumno aprobado o docente): la que guarda su avance y su personaje.
const accountUid = () => (canEnter(state) && !waitsApproval(state) ? state.user.uid : null)
const bump = () => set({ version: state.version + 1 }) // vuelve a dibujar las actividades con lo que llegó

// Puntaje de un examen corregido (solo alumnos). «seen»: ya pidió verlo. Es el aviso que llega al panel.
export function trackScore(activity, label, exercises, items, seen) {
  const uid = tracked()
  if (!uid || !Object.keys(items).length) return
  // Solo lo que hace falta para calcular el puntaje (así la copia pendiente pesa poco).
  const slim = exercises.map(({ n, title, choose, items: list }) => ({ n, title, choose, items: list.map(({ id }) => ({ id })) }))
  const { key, entry } = enqueue(uid, { kind: 'score', id: activity, label, exercises: slim, items, seen })
  deliver(uid, key, entry).then(sent).catch(failed)
}

// El docente recibe los puntajes al momento, mientras tiene la app abierta.
let stopScores = null
function watchScores(teacher) {
  stopScores?.()
  stopScores = null
  set({ scores: null, scoresError: false })
  if (!teacher) return
  const uid = state.user?.uid
  backend().then((b) => {
    if (state.user?.uid !== uid) return
    stopScores?.()
    stopScores = b.watchScores((scores) => set({ scores, scoresError: false }), () => set({ scoresError: true }))
  }).catch(() => set({ scoresError: true }))
}
export const retryScores = () => watchScores(state.teacher)

// ---------- Respuestas y avance del avatar: se guardan en la cuenta para seguir en otro dispositivo ----------
const timers = new Map() // idDeActividad -> { timer, run }

async function backupOne(uid, id, v, transact) {
  const b = await backend()
  const result = await syncOne(localStorage, uid, id, v, transact || ((decide) => b.transactBackup(uid, id, decide)))
  if (result.again) schedule(uid, id, v)
  return result
}

function schedule(uid, id, v, wait = 1500) {
  clearTimeout(timers.get(id)?.timer)
  const run = () => {
    clearTimeout(timers.get(id)?.timer)
    timers.delete(id)
    backupOne(uid, id, v)
      .then((r) => { if (state.backupError) set({ backupError: false }); if (r.changed) bump() })
      .catch(() => set({ backupError: true })) // queda marcado como pendiente y se reintenta
  }
  timers.set(id, { run, timer: setTimeout(run, wait) })
}

// Lo llama la actividad cada vez que cambian las respuestas o el avatar gana algo.
export function activityChanged(id, v) {
  const uid = accountUid()
  if (!uid) return
  try { localStorage.removeItem(cleanKey(uid, id)) } catch { return }
  schedule(uid, id, v)
}

const flush = () => [...timers.values()].forEach((t) => t.run())

// Trae lo de la cuenta y sube lo pendiente. Devuelve true si cambió algo en este navegador.
async function syncBackups(uid) {
  try {
    const cloud = await (await backend()).listBackups(uid)
    const local = localActivities(localStorage, uid)
    const results = await Promise.allSettled([...new Set([...Object.keys(local), ...Object.keys(cloud)])].map((id) => {
      // Sin cambios acá y ya leído de la cuenta: no hace falta otra consulta.
      const read = localStorage.getItem(cleanKey(uid, id)) && cloud[id]
      return backupOne(uid, id, versionOf(local, cloud, id), read ? async (decide) => { decide(cloud[id]) } : undefined)
    }))
    set({ backupError: results.some((r) => r.status === 'rejected') })
    return results.some((r) => r.value?.changed)
  } catch {
    set({ backupError: true })
    return false
  }
}

// Personaje y avance. Se usa al ingresar, al volver a la pestaña y al recuperar la conexión.
let syncing = null, syncingUid = null
function syncAccount(uid, teacher) {
  if (syncing && syncingUid === uid) return syncing
  syncingUid = uid
  const run = Promise.all([syncAvatar(uid, teacher), syncBackups(uid), sendPending(uid, teacher).catch(() => failed())])
    .then((changed) => { if (changed.some(Boolean) && state.user?.uid === uid) bump() })
    .finally(() => { if (syncing === run) syncing = null })
  syncing = run
  return run
}
// Espera la sincronización antes de mostrar las actividades, pero sin trabar la app si la conexión es mala.
const syncAndWait = (uid, teacher) => Promise.race([syncAccount(uid, teacher), new Promise((ok) => setTimeout(ok, 6000))])

// Envía lo pendiente y trae lo de la cuenta antes de armar un resumen («Tu año»). Devuelve false si algo quedó sin sincronizar.
export async function ponerAlDia() {
  const uid = accountUid()
  if (!uid) return true
  flush()
  await syncAndWait(uid, state.teacher)
  return !state.backupError && !Object.keys(readPending(uid)).length
}

// «Reiniciar todo el progreso (prueba)»: deja vacío lo de la cuenta, para que no reaparezca.
export async function wipeBackups() {
  const uid = accountUid()
  if (!uid) return
  timers.forEach((t) => clearTimeout(t.timer))
  timers.clear()
  await syncing
  const b = await backend()
  const cloud = await b.listBackups(uid)
  const local = localActivities(localStorage, uid)
  await Promise.all([...new Set([...Object.keys(local), ...Object.keys(cloud)])].map((id) => {
    const v = versionOf(local, cloud, id)
    return b.transactBackup(uid, id, (now) => wiped(v, now, readLocal(localStorage, uid, id, v)))
  }))
}

// ---------- Personaje del avatar: se elige al ingresar y se guarda en la cuenta ----------
// Siempre queda también en el navegador («avatar:pref»): sin conexión o si falla la cuenta, sigue andando.
// «avatar:sync» marca que lo último que se eligió no llegó a la cuenta; en el próximo ingreso se vuelve a intentar.
const syncKey = () => userKey('avatar:sync')
const setPending = (on) => { try { on ? localStorage.setItem(syncKey(), '1') : localStorage.removeItem(syncKey()) } catch { /* sin almacenamiento */ } }
const isPending = () => { try { return !!localStorage.getItem(syncKey()) } catch { return false } }

function pushAvatar() {
  const uid = accountUid()
  const pref = cleanPref(loadPrefs())
  if (!uid || !pref.character) return
  setPending(true)
  backend().then((b) => b.saveAvatarPref(uid, pref)).then(() => setPending(false)).catch(() => { /* queda pendiente */ })
}
setPrefListener(pushAvatar)

// Trae la elección de la cuenta (o sube la del navegador) y ve si hay que ofrecerla (solo a alumnos).
// Devuelve true si cambió la de este navegador.
async function syncAvatar(uid, teacher) {
  const before = JSON.stringify(cleanPref(loadPrefs()))
  try {
    const b = await backend()
    const cloud = cleanPref(await b.getAvatarPref(uid))
    if (state.user?.uid !== uid) return false
    if (cloud.character && !isPending()) replacePrefs(cloud)
    else if (cleanPref(loadPrefs()).character) { await b.saveAvatarPref(uid, cleanPref(loadPrefs())); setPending(false) }
  } catch { /* sin conexión: sigue con el navegador */ }
  const prefs = loadPrefs()
  if (!teacher && state.user?.uid === uid && !prefs.character && !prefs.asked) set({ avatarAsk: true })
  return before !== JSON.stringify(cleanPref(prefs))
}

// characterId: el personaje elegido; sin nada es «Elegir después» (no se vuelve a ofrecer).
export function chooseAvatar(characterId) {
  savePrefs({ ...(characterId ? defaultPref(characterId) : {}), asked: true })
  set({ avatarAsk: false })
  if (characterId) pushAvatar()
}

// Ejercicios ocultos por el docente. Sin lista guardada rige la inicial del código; sin conexión queda la que había.
export async function refreshHidden() {
  try {
    const list = await (await backend()).getHidden()
    setHiddenKeys(list ?? DEFAULT_HIDDEN)
    set({ hidden: hiddenKeys() })
  } catch { /* sin conexión o sin permiso: se mantiene la lista actual */ }
}

export async function saveHidden(list) {
  await (await backend()).saveHidden(list)
  setHiddenKeys(list)
  set({ hidden: hiddenKeys() })
}

// Modo aventura abierto a los alumnos. Sin documento, sin conexión o sin permiso queda cerrado (nunca se abre por error).
export async function refreshAventura() {
  try { set({ aventura: await (await backend()).getAventura() }) } catch { set({ aventura: false }) }
}

export async function saveAventura(activo) {
  await (await backend()).saveAventura(activo)
  set({ aventura: activo === true })
}

// «Tu año en nuestra escuela» abierto a los alumnos. Igual que el modo aventura: sin documento, sin conexión o sin permiso queda cerrado.
export async function refreshTuAnio() {
  try { set({ tuAnio: await (await backend()).getTuAnio() }) } catch { set({ tuAnio: false }) }
}

export async function saveTuAnio(activo) {
  await (await backend()).saveTuAnio(activo)
  set({ tuAnio: activo === true })
}

// Ciclo lectivo activo y años archivados en solo lectura. Sin documento rige el año del calendario del dispositivo.
export async function refreshCiclo() {
  try {
    const b = await backend()
    if ('getCiclo' in b) set({ ciclo: normalizeCiclo(await b.getCiclo()) })
  } catch { /* sin conexión: queda el ciclo actual en memoria */ }
}

export async function saveCiclo(next) {
  const clean = normalizeCiclo(next)
  await (await backend()).saveCiclo(clean)
  set({ ciclo: clean })
}

// Ingreso por código (QR del cuaderno): «#/ingreso/CÓDIGO» guarda el código en este dispositivo hasta que la persona
// inicia sesión con Google o email verificado; entonces loadAccount lo reclama. El código solo se reclama si la
// cuenta todavía no tiene perfil ni rol.
const CODE_KEY = 'ingreso:codigo'
const readCode = () => { try { return localStorage.getItem(CODE_KEY) } catch { return null } }
const writeCode = (c) => { try { c ? localStorage.setItem(CODE_KEY, c) : localStorage.removeItem(CODE_KEY) } catch { /* sin almacenamiento */ } }
export function captureIngresoCode(hash) {
  const c = codeFromHash(hash)
  if (!c) return false
  writeCode(c)
  set({ codigoPendiente: true, ingreso: null })
  // Con la sesión ya abierta no hay un ingreso nuevo que lo procese: se vuelve a cargar la cuenta para reclamarlo (cuenta nueva)
  // o para avisar que la cuenta ya está registrada, en vez de dejar el código guardado hasta la próxima visita.
  if (state.user) loadAccount(state.user)
  return true
}
const ingresoMessage = (e) => ({
  'no-existe': claimStatus(null).message,
  usado: claimStatus({ usado: true }).message,
  'hijos-pendientes': claimStatus({ tipo: 'familia', hijosCodigos: [''] }, [{}]).message,
  'ya-tiene-cuenta': YA_TIENE_CUENTA,
  'ciclo-cerrado': 'Este código corresponde a un ciclo lectivo ya cerrado.',
}[e?.reason] || 'No se pudo usar el código. Revisá la conexión y volvé a abrir el QR.')

// Cada ingreso o cierre de sesión tiene su número: si mientras carga una cuenta se cierra sesión o entra otra,
// la carga vieja se descarta y no pisa el estado nuevo.
let loadId = 0
export async function loadAccount(user) {
  const mine = ++loadId
  const stale = () => mine !== loadId
  setStorageScope(user?.uid)
  if (!user) watchScores(false)
  if (!user) return set({ status: 'ready', user: null, profile: null, role: null, teacher: false, tester: false, avatarAsk: false, backupError: false, saveError: false })
  set({ status: 'loading', user })
  try {
    const b = await backend()
    const teacher = await b.isTeacher(user.uid)
    if (stale()) return
    let profile = teacher || !user.verified ? null : await b.getProfile(user.uid)
    if (stale()) return
    // Cuenta de prueba: un alumno que además puede cambiar de curso. Si falla la consulta, es un alumno común.
    const tester = !teacher && user.verified ? await Promise.resolve().then(() => b.isTester(user.uid)).catch(() => false) : false
    if (stale()) return
    // Rol de la escuela (preceptor, etc.): solo cuenta si el rol está habilitado en la app (src/account/roles.js).
    let rol = !teacher && user.verified ? await Promise.resolve().then(() => b.getMyRole(user.uid)).catch(() => null) : null
    // Sin rol y con una invitación cargada por la escuela para este email verificado: se reclama ahora (crea el rol y, en
    // una familia, el vínculo con los hijos). Sin invitación no pasa nada; si falla, entra como alumno.
    if (!teacher && user.verified && !rol) rol = await Promise.resolve().then(() => b.claimInvitation(user.uid, user.email)).catch(() => null)
    // Código del cuaderno: solo si la cuenta es nueva (sin perfil ni rol). Alumno: queda aprobado y con su curso; familia:
    // queda pendiente hasta que el directivo o el docente la aprueban.
    let ingreso = null
    const code = readCode()
    if (!teacher && user.verified && !profile && !rol && code) {
      try {
        const done = await b.claimCode(user.uid, user.email, code)
        writeCode(null)
        if (done.tipo === 'alumno') profile = await b.getProfile(user.uid)
        else rol = await b.getMyRole(user.uid)
        ingreso = { ok: true, tipo: done.tipo, nombre: done.nombre }
      } catch (e) {
        if (e?.reason && e.reason !== 'hijos-pendientes') writeCode(null) // un código inexistente o usado no se reintenta
        ingreso = { ok: false, message: ingresoMessage(e) }
      }
    } else if (!teacher && user.verified && profile && !rol && code && 'reclamarCicloNuevo' in b) {
      try {
        const done = await b.reclamarCicloNuevo(user.uid, profile, code)
        writeCode(null)
        if (done) {
          profile = await b.getProfile(user.uid)
          ingreso = { ok: true, tipo: 'alumno', nombre: done.nombre, renovado: true, anio: done.anio }
        } else {
          ingreso = { ok: false, message: YA_TIENE_CUENTA }
        }
      } catch (e) {
        if (e?.reason) writeCode(null)
        ingreso = { ok: false, message: ingresoMessage(e) }
      }
    } else if (code && (teacher || profile || rol)) {
      // La cuenta ya existe: el código se descarta, pero se avisa en vez de dejar a la persona sin saber qué pasó.
      writeCode(null)
      ingreso = { ok: false, message: YA_TIENE_CUENTA }
    }
    const role = rol && rol !== 'alumno' && (rol === 'baja' || isEnabled(rol)) ? rol : null
    if (stale()) return
    await Promise.all([refreshHidden(), refreshAventura(), refreshTuAnio(), refreshCiclo()])
    if (stale()) return
    // Antes de mostrar las actividades llega lo resuelto en otros dispositivos.
    set({ user })
    if (teacher || (user.verified && profile && !waitsApproval({ profile, teacher }))) await syncAndWait(user.uid, teacher)
    if (stale()) return
    set({ status: 'ready', user, profile, role, teacher, tester: tester && !role, ingreso, codigoPendiente: !!readCode() })
    watchScores(teacher)
    touch()
  } catch {
    if (!stale()) set({ status: 'error', user })
  }
}

export async function saveProfile(data) {
  const b = await backend()
  const { user, profile } = state
  if (profile) return // nombre y curso los cambia el docente
  else {
    await b.createProfile(user.uid, { ...data, email: user.email })
    writeLast(user.uid)
  }
  set({ profile: profile ? { ...profile, name: data.name } : { ...data, email: user.email, estado: 'pendiente' } })
}

// Cuenta de prueba: pasa a ser alumno de otro curso. El curso queda en su perfil, así que las reglas y todas las
// pantallas la tratan como a un alumno de ese curso. Devuelve la dirección del curso para ir a verlo.
export async function switchTestGroup(id) {
  const { user, profile, tester } = state
  const [course, section] = String(id).split('-')
  if (!tester || !profile || !GROUP_IDS.includes(id)) throw new Error('curso')
  await (await backend()).setTestGroup(user.uid, { course, section })
  set({ profile: { ...profile, course, section } })
  bump()
  return `#/cursos/${id}`
}

let started = false
export function startAccounts() {
  if (!accountsEnabled || started) return
  started = true
  backend().then((b) => b.onUser(loadAccount)).catch(() => set({ status: 'error' }))
  let seen = 0
  const activity = () => { if (Date.now() - seen > 60000) { seen = Date.now(); touch() } }
  window.addEventListener('pointerdown', activity)
  window.addEventListener('keydown', activity)
  const resync = () => { const uid = accountUid(); if (uid) syncAccount(uid, state.teacher) }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return flush() // al salir se sube lo pendiente
    touch()
    resync()
  })
  window.addEventListener('online', resync)
}
