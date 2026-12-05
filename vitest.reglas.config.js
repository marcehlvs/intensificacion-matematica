// Pruebas de las reglas de Firestore con el emulador (no entran en «npm test»). Ver docs/ROLES.md.
import { defineConfig } from 'vitest/config'

export default defineConfig({ test: { include: ['tests-reglas/**/*.reglas.js'], testTimeout: 20000, fileParallelism: false } })
