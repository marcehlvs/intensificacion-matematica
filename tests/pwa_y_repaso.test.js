import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import { actividadDeRepaso } from '../src/intensificacion/engine/repasoLogic'
import { COURSES } from '../src/intensificacion/data/courses'

const pngSize = (ruta) => {
  const b = fs.readFileSync(ruta)
  return [b.readUInt32BE(16), b.readUInt32BE(20)]
}

describe('hoja imprimible de repaso para la carpeta', () => {
  const practica1 = COURSES[0].sections.A.terms[0].activities.find((a) => a.mode === 'practica')
  const examen1 = COURSES[0].sections.A.terms[0].activities.find((a) => a.mode === 'examen')

  it('no arma hoja de repaso en exámenes ni cuando todos los ítems comprobados salieron bien al 1.er intento', () => {
    expect(actividadDeRepaso(null, {})).toBeNull()
    expect(actividadDeRepaso(examen1, { first: { '1a': false } })).toBeNull()
    expect(actividadDeRepaso(practica1, {})).toBeNull()
    expect(actividadDeRepaso(practica1, { first: { '1a': true, '1b': true } })).toBeNull()
  })

  it('selecciona solo los ítems fallados o con ayuda al 1.er intento, conserva sus ejercicios y limpia sheet', () => {
    const conSheet = { ...practica1, sheet: practica1.exercises }
    const repaso = actividadDeRepaso(conSheet, {
      first: { '1a': true, '1b': false, '3a': 'helped', '4': true },
    })
    expect(repaso).not.toBeNull()
    expect(repaso.totalRepaso).toBe(2)
    expect(repaso.sheet).toBeUndefined()
    expect(repaso.title).toContain('Hoja de repaso')
    expect(repaso.exercises.map((e) => e.n)).toEqual([1, 3])
    expect(repaso.exercises[0].items.map((i) => i.id)).toEqual(['1b'])
    expect(repaso.exercises[1].items.map((i) => i.id)).toEqual(['3a'])
  })

  it('Printable y Activity conectan la hoja de repaso con las pistas del Sabio', () => {
    const act = fs.readFileSync('src/intensificacion/engine/Activity.jsx', 'utf8')
    const prn = fs.readFileSync('src/intensificacion/engine/Printable.jsx', 'utf8')
    expect(act).toContain('actividadDeRepaso(activity, state)')
    expect(act).toContain('Hoja de repaso (')
    expect(act).toContain('pistaDe(given.id, id)')
    expect(prn).toContain('Pista para tu carpeta:')
  })
})

describe('soporte PWA instalable y práctica sin conexión', () => {
  it('incluye manifiesto válido, íconos en tamaños estándar y metadatos móviles en index.html', () => {
    const manifest = JSON.parse(fs.readFileSync('public/manifest.webmanifest', 'utf8'))
    expect(manifest.display).toBe('standalone')
    expect(manifest.lang).toBe('es-AR')
    expect(manifest.start_url).toBe('./')
    expect(pngSize('public/icono-maskable-512.png')).toEqual([512, 512])
    expect(pngSize('public/icono-192.png')).toEqual([192, 192])
    expect(pngSize('public/icono-512.png')).toEqual([512, 512])

    const html = fs.readFileSync('index.html', 'utf8')
    expect(html).toContain('href="./manifest.webmanifest"')
    expect(html).toContain('href="./icono-192.png"')
    expect(html).toContain('name="theme-color"')
  })

  it('el Service Worker se registra solo en producción y nunca intercepta Firebase, Auth ni videos', () => {
    const main = fs.readFileSync('src/main.jsx', 'utf8')
    expect(main).toContain("import.meta.env.PROD && 'serviceWorker' in navigator")
    expect(main).toContain("register('./sw.js')")

    const sw = fs.readFileSync('public/sw.js', 'utf8')
    expect(sw).toContain("req.method !== 'GET'")
    expect(sw).toContain("req.headers.has('range')")
    expect(sw).toContain('url.origin !== base.origin')
    expect(sw).toContain("url.pathname.startsWith('/__/')")
    expect(sw).toContain("rel.endsWith('.mp4')")
    expect(sw).toContain("req.mode === 'navigate'")
  })
})
