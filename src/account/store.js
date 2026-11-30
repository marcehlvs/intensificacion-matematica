// Estado de la cuenta, compartido por la barra, las actividades y las pantallas.
import { useSyncExternalStore } from 'react'
import { firebaseConfig } from '../firebase/config'
import { isNewVisit } from './logic'
import { setStorageScope, userKey } from '../shared/storage'
import { loadPrefs, savePrefs, replacePrefs, cleanPref, defaultPref, setPrefListener } from '../avatar/rewards'
import { DEFAULT_HIDDEN, hiddenKeys, setHiddenKeys } from '../intensificacion/data/hidden'

export const accountsEnabled = !!firebaseConfig

let state = { status: accountsEnabled ? 'loading' : 'off', user: null, profile: null, teacher: false, saveError: false, avatarAsk: false, hidden: hiddenKeys() }
const listeners = new Set()
const set = (patch) => { state = { ...state, ...patch }; listeners.forEach((l) => l()) }
export const useAccount = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => state)

let backendPromise = null
export const backend = () => (backendPromise ||= import('../firebase/backend'))

const lastKey = (uid) => `cuenta:ultima-actividad:${uid}`
const readLast = (uid) => { try { return Number(localStorage.getItem(lastKey(uid))) || 0 } catch { return 0 } }
const writeLast = (uid) => { try { localStorage.setItem(lastKey(uid), String(Date.now())) } catch { /* sin almacenamiento */ } }

// Puede usar la app: el docente, o un alumno con email verificado y datos completos.
export const canEnter = ({ status, user, profile, teacher }) => status === 'ready' && !!user && (teacher || (user.verified && !!profile))

// Solo se registra a alumnos con cuenta y datos completos; nunca al docente.
const tracked = () => (canEnter(state) && !state.teacher ? state.user.uid : null)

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

export function trackResults(activity, items, options) {
  const uid = tracked()
  if (!uid || !Object.keys(items).length) return
  touch()
  backend().then((b) => b.recordResults(uid, activity, items, options))
    .then(() => state.saveError && set({ saveError: false }))
    .catch(() => set({ saveError: true }))
}

// ---------- Personaje del avatar: se elige al ingresar y se guarda en la cuenta ----------
// Siempre queda también en el navegador («avatar:pref»): sin conexión o si falla la cuenta, sigue andando.
// «avatar:sync» marca que lo último que se eligió no llegó a la cuenta; en el próximo ingreso se vuelve a intentar.
const syncKey = () => userKey('avatar:sync')
const setPending = (on) => { try { on ? localStorage.setItem(syncKey(), '1') : localStorage.removeItem(syncKey()) } catch { /* sin almacenamiento */ } }
const isPending = () => { try { return !!localStorage.getItem(syncKey()) } catch { return false } }

function pushAvatar() {
  const uid = tracked()
  const pref = cleanPref(loadPrefs())
  if (!uid || !pref.character) return
  setPending(true)
  backend().then((b) => b.saveAvatarPref(uid, pref)).then(() => setPending(false)).catch(() => { /* queda pendiente */ })
}
setPrefListener(pushAvatar)

let avatarSyncedFor = null
// Una vez por cuenta y por sesión: trae la elección de la cuenta (o sube la del navegador) y ve si hay que ofrecerla.
async function syncAvatar() {
  const uid = tracked()
  if (!uid || avatarSyncedFor === uid) return
  avatarSyncedFor = uid
  try {
    const b = await backend()
    const cloud = cleanPref(await b.getAvatarPref(uid))
    if (cloud.character && !isPending()) replacePrefs(cloud)
    else if (cleanPref(loadPrefs()).character) { await b.saveAvatarPref(uid, cleanPref(loadPrefs())); setPending(false) }
  } catch { /* sin conexión: sigue con el navegador */ }
  const prefs = loadPrefs()
  if (state.user?.uid === uid && !prefs.character && !prefs.asked) set({ avatarAsk: true })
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

export async function loadAccount(user) {
  setStorageScope(user?.uid)
  if (!user) { avatarSyncedFor = null; return set({ status: 'ready', user: null, profile: null, teacher: false, avatarAsk: false }) }
  set({ status: 'loading', user })
  try {
    const b = await backend()
    const teacher = await b.isTeacher(user.uid)
    const profile = teacher || !user.verified ? null : await b.getProfile(user.uid)
    await refreshHidden()
    set({ status: 'ready', user, profile, teacher })
    touch()
    syncAvatar()
  } catch {
    set({ status: 'error', user })
  }
}

export async function saveProfile(data) {
  const b = await backend()
  const { user, profile } = state
  if (profile) await b.updateProfile(user.uid, data)
  else {
    await b.createProfile(user.uid, { ...data, email: user.email })
    writeLast(user.uid)
  }
  set({ profile: { ...profile, ...data, email: user.email } })
  syncAvatar()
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
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') touch() })
}
