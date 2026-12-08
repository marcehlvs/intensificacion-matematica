// Configuración de Firebase App Check (reCAPTCHA Enterprise), sin dependencias del SDK para poder probarla en Node.
// Solo se enciende si hay una clave pública configurada (en config.js o en VITE_RECAPTCHA_SITE_KEY).

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])

export function appCheckOptions({ siteKey = '', envKey = '', hostname = '', isDev = false } = {}) {
  const key = String(siteKey || envKey || '').trim()
  if (!key) return { enabled: false, siteKey: '', debug: false }
  const debug = Boolean(isDev || LOCAL_HOSTS.has(String(hostname || '').toLowerCase()))
  return { enabled: true, siteKey: key, debug }
}
