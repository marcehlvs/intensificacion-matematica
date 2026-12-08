// Firebase App Check (reCAPTCHA Enterprise): apagado sin clave, activo con clave y con modo debug solo en desarrollo local.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { appCheckOptions } from '../src/firebase/appCheckLogic'
import { recaptchaSiteKey } from '../src/firebase/config'

describe('Firebase App Check', () => {
  it('queda apagado mientras no haya clave configurada', () => {
    expect(appCheckOptions({})).toEqual({ enabled: false, siteKey: '', debug: false })
    expect(appCheckOptions({ siteKey: '   ', isDev: true, hostname: 'localhost' })).toEqual({ enabled: false, siteKey: '', debug: false })
    expect(typeof recaptchaSiteKey).toBe('string')
  })
  it('con clave en producción se activa sin token de debug', () => {
    expect(appCheckOptions({ siteKey: '6Lc_clave_publica', hostname: 'intensificacion-matematica.web.app', isDev: false }))
      .toEqual({ enabled: true, siteKey: '6Lc_clave_publica', debug: false })
  })
  it('acepta VITE_RECAPTCHA_SITE_KEY como alternativa y activa debug en localhost o modo dev', () => {
    expect(appCheckOptions({ envKey: '6Lc_env', hostname: 'localhost', isDev: false }))
      .toEqual({ enabled: true, siteKey: '6Lc_env', debug: true })
    expect(appCheckOptions({ siteKey: '6Lc_cfg', hostname: '127.0.0.1', isDev: false }).debug).toBe(true)
    expect(appCheckOptions({ siteKey: '6Lc_cfg', hostname: 'otro.dominio', isDev: true }).debug).toBe(true)
  })
  it('backend.js conecta ReCaptchaEnterpriseProvider con refresco automático', () => {
    const src = readFileSync(new URL('../src/firebase/backend.js', import.meta.url), 'utf8')
    expect(src).toContain('initializeAppCheck')
    expect(src).toContain('ReCaptchaEnterpriseProvider')
    expect(src).not.toContain('ReCaptchaV3Provider')
    expect(src).toContain('isTokenAutoRefreshEnabled: true')
  })
})
