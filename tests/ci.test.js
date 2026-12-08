// Pruebas automáticas en GitHub Actions: verifica que cada subida corra lógica, compilación y reglas del emulador.
import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'

const file = new URL('../.github/workflows/ci.yml', import.meta.url)

describe('GitHub Actions (CI)', () => {
  it('existe el workflow y corre con permisos de solo lectura en push y pull_request', () => {
    expect(existsSync(file)).toBe(true)
    const yml = readFileSync(file, 'utf8')
    expect(yml).toMatch(/on:\s*\r?\n\s*push:/)
    expect(yml).toMatch(/pull_request:/)
    expect(yml).toMatch(/permissions:\s*\r?\n\s*contents:\s*read/)
  })
  it('instala Java 21 y Node 22 y ejecuta npm test, npm run build y npm run test:reglas', () => {
    const yml = readFileSync(file, 'utf8')
    expect(yml).toContain('node-version: 22')
    expect(yml).toContain("java-version: '21'")
    for (const cmd of ['npm ci', 'node scripts/check-config.mjs', 'npm test', 'npm run build', 'npm run test:reglas']) {
      expect(yml).toContain(`run: ${cmd}`)
    }
  })
})
