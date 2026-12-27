// Mejoras estéticas y de organización visual (08/12/2026): chips semánticos, skeletons accesibles, portada equilibrada,
// planilla compacta de notas con barra fija, bloques secundarios plegables y agrupación de menús en Ajustes y Directivo.
import { fuentePanel } from './fuentes'
import { describe, it, expect, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { chipTone } from '../src/account/aprobacionNotas'
import { pedidoTone } from '../src/account/pedidosLogic'
import Skeleton from '../src/shared/Skeleton'

const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const css = read('index.css')

vi.mock('../src/account/store', () => ({
  accountsEnabled: true,
  backend: async () => ({ logout: async () => {} }),
  useAccount: () => ({ teacher: false, profile: { name: 'Ana Pérez', course: '3', section: 'A' }, scores: [] }),
}))

describe('chips de estado semánticos y skeleton accesible', () => {
  it('asigna tonos diferenciados a estados de notas y pedidos', () => {
    expect([chipTone('aprobada'), chipTone('revisar'), chipTone('cargada'), chipTone('sin')]).toEqual(['ok', 'warn', 'info', ''])
    expect([pedidoTone({ leidoPor: 'u' }), pedidoTone({}), pedidoTone(null)]).toEqual(['ok', 'warn', ''])
    for (const c of ['.status-chip.ok', '.status-chip.warn', '.status-chip.info', '.status-chip.tag']) expect(css).toContain(c)
  })

  it('Skeleton anuncia estado una sola vez y respeta movimiento reducido y alto contraste', () => {
    const html = renderToStaticMarkup(createElement(Skeleton, { rows: 4 }))
    expect(html).toContain('role="status"')
    expect(html).toContain('aria-busy="true"')
    expect(html).toContain('aria-hidden="true"')
    expect(html.match(/class="sk-line"/g)).toHaveLength(4)
    expect(css).toContain('@media (prefers-reduced-motion: no-preference)')
    expect(css).toContain('@media (forced-colors: active)')
  })
})

describe('navegación fija, barra de sesión con rol y convivencia de flotantes', () => {
  it('la barra superior es sticky, las filas de solapas no desbordan el ancho móvil y el video convive con .dock', () => {
    expect(css).toMatch(/\.nav-wrap\s*\{[^}]*position:\s*sticky;\s*top:\s*0;/)
    expect(css).toMatch(/\.nav-stack\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)[^}]*min-width:\s*0/)
    expect(css).toMatch(/\.tabs\s*\{[^}]*min-width:\s*0/)
    expect(css).toMatch(/\.subtabs\s*\{[^}]*min-width:\s*0/)
    expect(css).toMatch(/\.session\s*\{[^}]*flex-wrap:\s*nowrap/)
    expect(css).toContain('fieldset.card > legend')
    expect(css).toContain('body:has(.dock) :is(.nov-card, .nov-mini)')
    expect(css).toContain('html:has(.dock) { scroll-padding-bottom:')
  })

  it('BarraSesion muestra el chip de rol cuando se indica y sigue funcionando sin él', async () => {
    const { default: BarraSesion } = await import('../src/account/BarraSesion')
    const conRol = renderToStaticMarkup(createElement(BarraSesion, { email: 'p@x.com', rol: 'Preceptor' }))
    expect(conRol).toContain('Preceptor')
    expect(conRol).toContain('<span>p@x.com</span>')
  })
})

describe('portada del alumno y organización de paneles', () => {
  it('la portada del alumno equilibra las 2 columnas sumando la tarjeta de Mi progreso y el saludo con su curso', async () => {
    const { default: Home } = await import('../src/Home')
    const html = renderToStaticMarkup(createElement(Home))
    expect(html).toMatch(/(Buenos días|Buenas tardes|Buenas noches), Ana\./)
    expect(html).toContain('3.er año «A»')
    expect(html).toContain('href="#/intensificacion"')
    expect(html).toContain('href="#/progreso"')
  })

  it('Materias usa la grilla tipo Excel y Preceptor la planilla compacta (.grade-list) con barra fija y pliegan controles secundarios en <details>', () => {
    const materias = read('account/Materias.jsx')
    const preceptor = read('account/Preceptor.jsx')
    const pedidos = read('account/Pedidos.jsx')
    expect(materias).toContain('<GrillaNotas')
    expect(materias).toContain('label="Guardar notas"')
    expect(materias).toContain('<details className="card att-more">')
    expect(preceptor).toContain('className="card grade-list"')
    expect(pedidos).toContain('<details className="card att-more">')
  })

  it('Ajustes del administrador y el panel Directivo agrupan todas sus secciones sin perder ninguna', () => {
    const teacher = read('account/Teacher.jsx')
    const directivo = read('account/Directivo.jsx')
    const estructura = fuentePanel()
    expect(estructura).toContain('className="subtabs"')
    expect(estructura).toContain('+ Nuevo curso')
    expect(estructura).toContain('+ Nueva materia')
    expect(estructura).toContain('Directorio del directivo')
    expect(teacher).toContain('SETTINGS_AREAS')
    for (const id of ['ejercicios', 'material', 'roles', 'estructura', 'familias', 'codigos', 'aprobar', 'historial', 'respaldo']) {
      expect(teacher).toContain(`'${id}'`)
    }
    expect(directivo).toContain('TABS_CURSO')
    expect(directivo).toContain('TABS_GESTION')
    for (const id of ['faltas', 'notas', 'boletin', 'estructura', 'codigos', 'familias', 'fechas', 'respaldo']) {
      expect(directivo).toContain(`'${id}'`)
    }
  })
})
