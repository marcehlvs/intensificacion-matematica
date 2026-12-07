// Crea las cuentas de prueba (alumno, docente de materia, preceptor, directivo y familia) y un curso armado para probarlas.
// Se corre UNA vez, en tu computadora, con una clave de servicio de Firebase (nunca la subas al repositorio):
//   1. Firebase → Configuración del proyecto → Cuentas de servicio → «Generar nueva clave privada» (guardala fuera del repo).
//   2. npm install --no-save firebase-admin
//   3. GOOGLE_APPLICATION_CREDENTIALS=/ruta/clave.json PRUEBA_CLAVE='una-clave-de-6-o-mas' node scripts/sembrar-pruebas.mjs
// Es repetible: si una cuenta ya existe, la reutiliza y vuelve a escribir los datos de prueba. No toca alumnos reales.
import { PRUEBAS, buildSeed, AT } from './pruebasData.mjs'

const password = process.env.PRUEBA_CLAVE
if (!password || password.length < 6) { console.error('Falta PRUEBA_CLAVE (mínimo 6 caracteres): es la contraseña de las cuatro cuentas de prueba.'); process.exit(1) }

const { initializeApp, applicationDefault } = await import('firebase-admin/app')
const { getAuth } = await import('firebase-admin/auth')
const { getFirestore, FieldValue } = await import('firebase-admin/firestore')
initializeApp({ credential: applicationDefault() })
const auth = getAuth()
const db = getFirestore()

const uids = {}
for (const p of PRUEBAS) {
  try {
    const u = await auth.getUserByEmail(p.email)
    await auth.updateUser(u.uid, { password, emailVerified: true, displayName: p.nombre })
    uids[p.clave] = u.uid
  } catch (e) {
    if (e.code !== 'auth/user-not-found') throw e
    uids[p.clave] = (await auth.createUser({ email: p.email, password, emailVerified: true, displayName: p.nombre })).uid
  }
}

const fix = (v) => (v === AT ? FieldValue.serverTimestamp() : Array.isArray(v) ? v.map(fix) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fix(x)])) : v)
for (const { path, data } of buildSeed(uids)) await db.doc(path).set(fix(data))

console.log('Listo. Cuentas de prueba (contraseña: la que pusiste en PRUEBA_CLAVE):')
for (const p of PRUEBAS) console.log(`  ${p.clave.padEnd(10)} ${p.email}`)
