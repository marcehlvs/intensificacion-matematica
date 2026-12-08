// Pruebas de las reglas de Firestore con el emulador (no entran en «npm test»). Ver docs/ROLES.md.
// hookTimeout: el emulador de Firestore tarda en arrancar el entorno (beforeAll), sobre todo en Windows; con los 10 s por defecto
// cursos.reglas.js se cortaba y dejaba sus 67 pruebas sin correr.
import { defineConfig } from 'vitest/config'

export default defineConfig({ test: { include: ['tests-reglas/**/*.reglas.js'], testTimeout: 20000, hookTimeout: 60000, fileParallelism: false } })
