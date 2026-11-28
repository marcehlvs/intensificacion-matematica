// No publica si falta pegar la configuración de Firebase.
const { firebaseConfig } = await import('../src/firebase/config.js')
if (!firebaseConfig?.apiKey || !firebaseConfig?.projectId) {
  console.error('Falta completar src/firebase/config.js (ver docs/FIREBASE.md). No se publicó nada.')
  process.exit(1)
}
