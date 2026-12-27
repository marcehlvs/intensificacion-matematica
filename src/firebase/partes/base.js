// Conexión con Firebase y ayudas compartidas.
import { initializeApp } from 'firebase/app'
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check'
import { getAuth } from 'firebase/auth'
import { getFirestore, doc, collection, getDoc, getDocs, setDoc, serverTimestamp } from 'firebase/firestore'
import { firebaseConfig, recaptchaSiteKey } from '../config'
import { appCheckOptions } from '../appCheckLogic'

export const app = initializeApp(firebaseConfig)
// App Check (reCAPTCHA Enterprise): queda apagado hasta cargar la clave pública en config.js (ver docs/FIREBASE.md, sección 7).
if (typeof window !== 'undefined') {
  const ac = appCheckOptions({
    siteKey: recaptchaSiteKey,
    envKey: import.meta.env?.VITE_RECAPTCHA_SITE_KEY,
    hostname: window.location?.hostname,
    isDev: !!import.meta.env?.DEV,
  })
  if (ac.enabled) {
    if (ac.debug && !globalThis.FIREBASE_APPCHECK_DEBUG_TOKEN) globalThis.FIREBASE_APPCHECK_DEBUG_TOKEN = true
    initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(ac.siteKey), isTokenAutoRefreshEnabled: true })
  }
}
export const auth = getAuth(app)
auth.languageCode = 'es'
export const db = getFirestore(app)
export const toDate = (t) => t?.toDate?.() ?? null
export const userRef = (uid) => doc(db, 'users', uid)
export const crearAlumnoSinCuenta = (id, { name, course, section }) =>
  setDoc(userRef(id), { name, email: '', course, section, estado: 'aprobado', manual: true, visits: 0, pdfClicks: 0, createdAt: serverTimestamp() })
export const newEvent = (uid) => doc(collection(db, 'users', uid, 'events'))
export const event = (type, activity = '', label = '') => ({ type, activity: activity.slice(0, 60), label: label.slice(0, 160), at: serverTimestamp() })
// Estructura de la escuela (paso 2): cursos, materias, qué docente dicta cada una en cada curso e inscripciones.
// Las escriben el docente y el directivo; los ids tienen que coincidir con las reglas (ver estructuraLogic.js).
export const listAll = async (name) => (await getDocs(collection(db, name))).docs.map((d) => ({ id: d.id, ...d.data() }))
// Lee varios documentos por su id. Para preceptores y docentes, uno que todavía no existe responde «permiso denegado»
// (las reglas miran sus datos): eso cuenta como «no hay». Cualquier otro error se informa.
export async function getExisting(col, ids) {
  const done = await Promise.allSettled(ids.map((id) => getDoc(doc(db, col, id))))
  const bad = done.find((r) => r.status === 'rejected' && r.reason?.code !== 'permission-denied')
  if (bad) throw bad.reason
  return done.filter((r) => r.status === 'fulfilled' && r.value.exists()).map((r) => r.value)
}
export const byId = (docs) => Object.fromEntries(docs.map((d) => [d.id, d.data()]))
