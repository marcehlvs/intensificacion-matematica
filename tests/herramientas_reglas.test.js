// Consultas y entregas: el alumno solo escribe si el docente abrió la herramienta (config/herramientas).
// Es una revisión del texto de las reglas, para que nadie quite el candado sin darse cuenta; el comportamiento
// real lo prueba `npm run test:reglas` con el emulador (tests-reglas/cursos.reglas.js).
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
// Texto de una colección: desde su «match» hasta el siguiente.
const block = (name) => {
  const start = rules.indexOf(`match /${name}/{id}`)
  expect(start).toBeGreaterThan(-1)
  const next = rules.indexOf('\n    match /', start + 10)
  return rules.slice(start, next === -1 ? rules.length : next)
}

describe('candado de las herramientas que escribe el alumno', () => {
  it('toolOpen mira config/herramientas y, si no existe, queda cerrado', () => {
    expect(rules).toMatch(/function toolOpen\(name\)[\s\S]*exists\(\/databases\/\$\(database\)\/documents\/config\/herramientas\)[\s\S]*get\(name, false\) == true/)
  })
  it('crear una consulta exige la herramienta abierta (o ser la cuenta de prueba)', () => {
    expect(block('consultas')).toContain("(isTester(request.resource.data.uid) || toolOpen('consultas'))")
  })
  it('crear y cambiar una entrega exige la herramienta abierta (o ser la cuenta de prueba)', () => {
    const entregas = block('entregas')
    expect(entregas).toContain("(isTester(request.resource.data.uid) || toolOpen('entregas'))")
    expect(entregas).toContain("(isTester(resource.data.uid) || toolOpen('entregas'))")
  })
  it('solo el docente cambia config/herramientas y con valores booleanos', () => {
    expect(rules).toMatch(/isTeacher\(\) && id == 'herramientas'[\s\S]*hasOnly\(\['consultas', 'entregas', 'lecturas', 'boletinEscuela', 'miniBoletin', 'updatedAt'\]\)(?:[\s\S]*is bool){5}/)
  })
  it('las pruebas con el emulador cubren cada colección de Mis cursos', () => {
    const emulador = readFileSync(new URL('../tests-reglas/cursos.reglas.js', import.meta.url), 'utf8')
    for (const name of ['consultas', 'trabajos', 'entregas', 'asistencia', 'calificaciones', 'pendientes', 'avisos', 'material', 'calendario', 'privado', 'padron', 'users'])
      expect(emulador).toContain(`'${name}/`)
  })
})
