// Algunas pruebas revisan el código como texto. Estos dos módulos están repartidos en partes: acá se leen juntas.
import { readFileSync } from 'node:fs'

const leer = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8')
const unir = (...rutas) => rutas.map(leer).join('\n')

export const fuenteBackend = () => unir(...['base', 'cuentas', 'estructura', 'notas', 'escuela', 'alumno', 'aula', 'panel', 'familia'].map((p) => `firebase/partes/${p}.js`), 'firebase/backend.js')
export const fuentePanel = () => unir(...['comun.js', 'Cursos.jsx', 'Inscripciones.jsx', 'Profesores.jsx'].map((p) => `account/estructura/${p}`), 'account/EstructuraPanel.jsx')
