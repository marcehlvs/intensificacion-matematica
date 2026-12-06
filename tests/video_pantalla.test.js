// Pantalla completa de los videos: abre donde se puede y no falla donde no.
import { describe, it, expect, vi } from 'vitest'
import { enterFullscreen } from '../src/video/pantalla'

describe('enterFullscreen', () => {
  it('abre el cuadro en pantalla completa', async () => {
    const box = { requestFullscreen: vi.fn().mockResolvedValue() }
    expect(await enterFullscreen(box, null)).toBe(true)
    expect(box.requestFullscreen).toHaveBeenCalledOnce()
  })
  it('en iPhone usa el reproductor del propio video', async () => {
    const video = { webkitEnterFullscreen: vi.fn() }
    expect(await enterFullscreen({}, video)).toBe(true)
    expect(video.webkitEnterFullscreen).toHaveBeenCalledOnce()
  })
  it('si el navegador no puede, devuelve false sin romper', async () => {
    expect(await enterFullscreen({}, {})).toBe(false)
    expect(await enterFullscreen(null, null)).toBe(false)
  })
  it('si el navegador lo rechaza, devuelve false', async () => {
    const box = { requestFullscreen: vi.fn().mockRejectedValue(new Error('no')) }
    expect(await enterFullscreen(box, null)).toBe(false)
  })
})
