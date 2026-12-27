import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { VideoDelCuatrimestre } from '../src/video/TemasVideos.jsx'
import { VIDEOS_TEMAS } from '../src/video/temasData.js'

// Se prueban con todos los videos encendidos, sin tocar las banderas reales.
const lista = VIDEOS_TEMAS.map((v) => ({ ...v, visible: true }))
const html = (curso, cuatrimestre) => renderToStaticMarkup(createElement(VideoDelCuatrimestre, { curso, cuatrimestre, lista }))
const botones = (s) => s.split('class="tv-term-btn"').length - 1

describe('botones de video de cada cuatrimestre', () => {
  it('muestra un botón por video, con el nombre del tema', () => {
    expect(botones(html('5', '2'))).toBe(4)
    expect(botones(html('6', '1'))).toBe(5)
    expect(botones(html('6', '2'))).toBe(7)
    expect(html('6', '2')).toContain('Ver el video: Asíntotas')
    expect(html('6', '2')).toContain('Ver el video: Derivadas')
    expect(html('6', '2')).toContain('Ver el video: Optimización')
  })
  it('con un solo video conserva el texto de siempre', () => {
    const s = html('1', '1')
    expect(botones(s)).toBe(1)
    expect(s).toContain('Ver el video de este cuatrimestre')
  })
})
