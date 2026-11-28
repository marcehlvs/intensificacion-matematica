// Cada cuenta guarda lo suyo: en una computadora compartida no se mezclan las respuestas.
let scope = ''
export const setStorageScope = (uid) => { scope = uid || '' }
export const userKey = (key) => (scope ? `${key}@${scope}` : key)

// Borra del navegador todo lo guardado con ese prefijo para la cuenta actual (y solo para ella).
// Devuelve cuántas claves borró.
export function clearUserKeys(prefix) {
  try {
    const mine = (k) => k.startsWith(prefix) && (scope ? k.endsWith(`@${scope}`) : !k.includes('@'))
    const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter((k) => k && mine(k))
    keys.forEach((k) => localStorage.removeItem(k))
    return keys.length
  } catch {
    return 0
  }
}

// ¿Se puede guardar en el navegador? (falla en modo privado o con el almacenamiento bloqueado)
export function storageAvailable() {
  try {
    const k = '__test__'
    localStorage.setItem(k, '1')
    localStorage.removeItem(k)
    return true
  } catch {
    return false
  }
}
