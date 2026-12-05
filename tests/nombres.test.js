import { describe, it, expect } from 'vitest'
import { readdirSync } from 'node:fs'
import { join, parse } from 'node:path'

// Windows y macOS no distinguen mayúsculas: «Asistencia.jsx» y «asistencia.js» chocan y el build falla
// con «"default" is not exported». Por eso dos archivos no pueden llamarse igual si solo cambian las mayúsculas.
const files = (dir) => readdirSync(dir, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]))

describe('nombres de archivos', () => {
  it('no hay dos archivos que solo se diferencien en mayúsculas o en la extensión', () => {
    const seen = {}
    for (const f of [...files('src'), ...files('tests')]) {
      const { dir, name } = parse(f)
      ;(seen[join(dir, name).toLowerCase()] ||= []).push(f)
    }
    expect(Object.values(seen).filter((l) => l.length > 1)).toEqual([])
  })
})
