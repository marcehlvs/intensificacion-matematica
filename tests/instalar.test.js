import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import { esIOS } from '../src/shared/instalar'

describe('instalación de la app y carga inicial', () => {
  it('detecta iPhone, iPad con Safari de escritorio y no confunde Android ni Mac sin pantalla táctil', () => {
    expect(esIOS('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', 5)).toBe(true)
    expect(esIOS('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe(true)
    expect(esIOS('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBe(false)
    expect(esIOS('Mozilla/5.0 (Linux; Android 14; Pixel 8)', 5)).toBe(false)
  })
  it('index.html trae un cargando propio, con tema oscuro, y el manifiesto tiene id', () => {
    const html = fs.readFileSync('index.html', 'utf8')
    expect(html).toMatch(/<div id="root">[\s\S]*class="pre"[\s\S]*Cargando…/)
    expect(html).toContain('tema-matematica')
    expect(html).toContain('prefers-color-scheme: dark')
    expect(JSON.parse(fs.readFileSync('public/manifest.webmanifest', 'utf8')).id).toBe('./')
  })
})
