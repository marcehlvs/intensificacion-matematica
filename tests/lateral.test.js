import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import { nivelLateral, limiteX, puertaCerca, lugarCofreLateral, avanzar, combinarToques, cuadroSalto, temaLateral, propsLateral, respiracion, marcasOrientacion, sacudida, sacudidaJefe, DURACION_DESTELLO, SEGW, VW } from '../src/juego/lateral'
import { juegoDelCurso } from '../src/juego/cursos'

const nuevo = (x = 90) => ({ x, jy: 0, vy: 0, dir: 'right' })

describe('modo aventura lateral (1.º, 2.º, 3.º, 5.º y 6.º)', () => {
  it('los 5 cursos con juego (1.º, 2.º, 3.º, 5.º y 6.º) usan el estilo lateral en HD con hoja de salto', () => {
    for (const id of ['1', '2', '3', '5', '6']) {
      expect(juegoDelCurso(id).estilo).toBe('lateral')
      expect(juegoDelCurso(id).escala).toBe(3)
      expect(juegoDelCurso(id).salto).toBe('heroe-salto.png')
    }
  })

  it('el salto recorre en orden los 4 cuadros de heroe-salto.png (impulso, subida, caída y aterrizaje) y vuelve a null', () => {
    const lv = nivelLateral(3), p = nuevo(), dones = [true, true, true]
    expect(cuadroSalto(p)).toBeNull()
    avanzar(p, { salto: true, pulso: true }, 0.016, lv, dones)
    const vistos = [cuadroSalto(p)]
    for (let i = 0; i < 80; i++) {
      const s = avanzar(p, {}, 0.016, lv, dones)
      if (s === 'aterrizaje') p.sq = 0.16
      const c = cuadroSalto(p)
      if (c !== vistos[vistos.length - 1]) vistos.push(c)
      p.sq = Math.max(0, (p.sq || 0) - 0.016)
    }
    expect(vistos).toEqual([0, 1, 2, 3, null])
  })

  it('cada ambiente lateral tiene su propia paleta y rasgos (Bosque, Cueva, Pantano, Volcán y Torre helada)', () => {
    const bosque = temaLateral('bosque'), cueva = temaLateral('cueva'), pantano = temaLateral('pantano'), volcan = temaLateral('volcan'), nieve = temaLateral('nieve')
    expect(bosque).toMatchObject({ id: 'bosque', rayos: true, ruina: true, cueva: false, pantano: false, fin: '¡Recorriste todo el bosque!' })
    expect(cueva).toMatchObject({ id: 'cueva', nubes: null, rayos: false, ruina: false, cueva: true, pantano: false, fin: '¡Recorriste toda la cueva!' })
    expect(pantano).toMatchObject({ id: 'pantano', rayos: false, ruina: true, cueva: false, pantano: true, volcan: false, fin: '¡Recorriste todo el pantano!' })
    expect(volcan).toMatchObject({ id: 'volcan', rayos: false, ruina: false, cueva: false, pantano: false, volcan: true, fin: '¡Recorriste todo el volcán!' })
    expect(nieve).toMatchObject({ id: 'nieve', rayos: false, ruina: false, cueva: false, pantano: false, fin: '¡Recorriste toda la torre!' })
    expect(new Set([bosque.cielo[0], cueva.cielo[0], pantano.cielo[0], volcan.cielo[0], nieve.cielo[0]]).size).toBe(5)
    expect(temaLateral('desconocido')).toBe(nieve)
  })

  it('las puertas van de izquierda a derecha, separadas por SEGW, y la meta queda después de la última', () => {
    const lv = nivelLateral(7)
    expect(lv.gateX).toHaveLength(7)
    lv.gateX.forEach((g, i) => i && expect(g - lv.gateX[i - 1]).toBe(SEGW))
    expect(lv.metaX).toBeGreaterThan(lv.gateX[6])
    expect(lv.ancho).toBeGreaterThan(lv.metaX)
    expect(lv.startX).toBeLessThan(lv.gateX[0])
  })

  it('no se puede pasar de la primera puerta sin superar; con todas abiertas se llega hasta el final', () => {
    const lv = nivelLateral(3)
    expect(limiteX(lv, [false, false, false])).toBeLessThan(lv.gateX[0])
    expect(limiteX(lv, [true, false, false])).toBeGreaterThan(lv.gateX[0])
    expect(limiteX(lv, [true, false, false])).toBeLessThan(lv.gateX[1])
    expect(limiteX(lv, [true, true, true])).toBeGreaterThan(lv.metaX)
    const p = nuevo()
    for (let i = 0; i < 400; i++) avanzar(p, { dx: 1 }, 0.016, lv, [false, false, false])
    expect(p.x).toBeCloseTo(limiteX(lv, [false, false, false]), 5)
    expect(p.dir).toBe('right')
  })

  it('no se sale por la izquierda y mira para donde camina', () => {
    const lv = nivelLateral(3), p = nuevo(30)
    for (let i = 0; i < 100; i++) avanzar(p, { dx: -1 }, 0.016, lv, [true, true, true])
    expect(p.x).toBe(24)
    expect(p.dir).toBe('left')
  })

  it('el desafío se puede abrir solo estando cerca de la puerta que sigue', () => {
    const lv = nivelLateral(3), dones = [true, false, false]
    expect(puertaCerca(lv, dones, lv.startX)).toBe(-1)
    expect(puertaCerca(lv, dones, limiteX(lv, dones))).toBe(1) // la que sigue: nunca una bloqueada más adelante
    expect(puertaCerca(lv, [true, true, true], lv.gateX[2])).toBe(-1)
  })

  it('si una puerta se vuelve a cerrar con el héroe ya del otro lado, lo devuelve deslizando (no queda trabado)', () => {
    const lv = nivelLateral(3), p = nuevo(lv.gateX[0] + 120)
    for (let i = 0; i < 100; i++) avanzar(p, {}, 0.016, lv, [false, false, false])
    expect(p.x).toBeCloseTo(limiteX(lv, [false, false, false]), 5)
  })

  it('el salto sube, vuelve al piso y no se puede repetir en el aire', () => {
    const lv = nivelLateral(3), p = nuevo(), dones = [true, true, true]
    avanzar(p, { salto: true }, 0.016, lv, dones)
    expect(p.jy).toBeGreaterThan(0)
    let max = 0, picos = 0
    for (let i = 0; i < 80; i++) { const vy = p.vy; avanzar(p, { salto: true }, 0.016, lv, dones); max = Math.max(max, p.jy); if (vy > 0 && p.vy <= 0) picos++ }
    expect(max).toBeGreaterThan(30)
    expect(max).toBeLessThan(70)
    expect(picos).toBeLessThanOrEqual(2) // al aterrizar con la tecla apretada vuelve a saltar, pero no hay salto doble
    const q = nuevo(); avanzar(q, { salto: true }, 0.016, lv, dones); const vy1 = q.vy; avanzar(q, { salto: true }, 0.016, lv, dones)
    expect(q.vy).toBeLessThan(vy1) // en el aire solo actúa la gravedad
  })

  it('avanzar avisa el despegue y el aterrizaje (para el sonido, el polvo y el aplastón)', () => {
    const lv = nivelLateral(3), p = nuevo(), dones = [true, true, true]
    expect(avanzar(p, {}, 0.016, lv, dones)).toBe('')
    expect(avanzar(p, { salto: true, pulso: true }, 0.016, lv, dones)).toBe('salto')
    const sucesos = []
    for (let i = 0; i < 80; i++) { const s = avanzar(p, {}, 0.016, lv, dones); if (s) sucesos.push(s) }
    expect(sucesos).toEqual(['aterrizaje'])
    expect(p.jy).toBe(0)
  })

  it('el salto apretado un poco antes de caer sale igual al aterrizar, pero no si se apretó mucho antes', () => {
    const lv = nivelLateral(3), dones = [true, true, true]
    const subir = (p) => { avanzar(p, { salto: true, pulso: true }, 0.016, lv, dones) }
    const hastaCasiCaer = (p) => { let g = 0; while (!(p.vy < 0 && p.jy < 6) && g++ < 400) avanzar(p, {}, 0.016, lv, dones) }
    const a = nuevo(); subir(a); hastaCasiCaer(a)
    avanzar(a, { pulso: true }, 0.016, lv, dones) // apretó justo antes de tocar el piso
    let salto = false
    for (let i = 0; i < 10 && !salto; i++) salto = avanzar(a, {}, 0.016, lv, dones) === 'salto'
    expect(salto).toBe(true)
    const b = nuevo(); subir(b)
    for (let i = 0; i < 6; i++) avanzar(b, {}, 0.016, lv, dones)
    avanzar(b, { pulso: true }, 0.016, lv, dones) // apretó demasiado pronto: pasan más de BUFER segundos antes de caer
    let g = 0, vuelve = false
    while (b.jy > 0 && g++ < 400) avanzar(b, {}, 0.016, lv, dones)
    for (let i = 0; i < 5; i++) vuelve ||= avanzar(b, {}, 0.016, lv, dones) === 'salto'
    expect(vuelve).toBe(false)
  })

  it('los guardianes respiran suave (cada uno con su fase) y el sacudón solo se siente al principio del golpe', () => {
    for (let t = 0; t < 6; t += 0.1) { const r = respiracion(t, 2); expect(r.sy).toBeGreaterThan(0.97); expect(r.sy).toBeLessThan(1.03) }
    expect(respiracion(1, 0).sy).not.toBe(respiracion(1, 1).sy)
    expect(sacudida(0, 1)).toEqual({ dx: 0, dy: 0 })
    expect(sacudida(0.5, 1)).toEqual({ dx: 0, dy: 0 }) // ya pasó el tramo fuerte
    let max = 0
    for (let t = 0; t < 1; t += 0.01) { const a = sacudida(1, t); max = Math.max(max, Math.abs(a.dx), Math.abs(a.dy)) }
    expect(max).toBeGreaterThan(1)
    expect(max).toBeLessThanOrEqual(2.4) // nunca marea
  })

  it('al abrirse la puerta del jefe tiembla un instante y el destello dura más que el de una puerta común', () => {
    expect(sacudidaJefe(0, 1)).toEqual({ dx: 0, dy: 0 })
    expect(sacudidaJefe(0.5, 1)).toEqual({ dx: 0, dy: 0 })
    let max = 0
    for (let t = 0; t < 1; t += 0.01) { const a = sacudidaJefe(1, t); max = Math.max(max, Math.abs(a.dx)) }
    expect(max).toBeGreaterThan(2)
    expect(max).toBeLessThan(4)
    expect(DURACION_DESTELLO.jefe).toBeGreaterThan(DURACION_DESTELLO.puerta)
  })

  it('la barrita de orientación pone las puertas en orden, entre la salida y la meta, y sigue al héroe', () => {
    const lv = nivelLateral(5)
    const m = marcasOrientacion(lv, lv.startX)
    expect(m.heroe).toBe(0)
    expect(m.meta).toBe(1)
    expect(m.puertas).toHaveLength(5)
    m.puertas.forEach((f, i) => { expect(f).toBeGreaterThan(0); expect(f).toBeLessThan(1); if (i) expect(f).toBeGreaterThan(m.puertas[i - 1]) })
    expect(marcasOrientacion(lv, lv.metaX).heroe).toBe(1)
    expect(marcasOrientacion(lv, -50).heroe).toBe(0) // nunca se sale del riel
    expect(marcasOrientacion(lv, lv.ancho + 100).heroe).toBe(1)
    const mid = marcasOrientacion(lv, (lv.startX + lv.metaX) / 2).heroe
    expect(mid).toBeCloseTo(0.5, 5)
  })

  it('el cofre de repaso queda del otro lado de su puerta, en el piso, y el paisaje deja libres puertas, cofres y salida', () => {
    const lv = nivelLateral(7)
    const c = lugarCofreLateral(lv, 2)
    expect(c.cx).toBeGreaterThan(lv.gateX[2])
    expect(c.cx).toBeLessThan(lv.gateX[3])
    expect(lugarCofreLateral(lv, 99)).toBeNull()
    for (const q of propsLateral(lv).filter((q) => q.x !== lv.startX + 70)) {
      lv.gateX.forEach((g) => { expect(Math.abs(q.x - g)).toBeGreaterThan(80); expect(Math.abs(q.x - (g + 96))).toBeGreaterThan(30) })
      expect(Math.abs(q.x - lv.metaX)).toBeGreaterThan(55)
    }
    expect(propsLateral(lv)).toEqual(propsLateral(lv)) // siempre el mismo paisaje
  })

  it('Juego.jsx usa el ciclo lateral solo con estilo lateral y mantiene el campo de visión ancho', () => {
    const src = fs.readFileSync('src/juego/Juego.jsx', 'utf8')
    expect(src).toContain("estilo === 'lateral'")
    expect(src).toContain('iniciarLateral(')
    expect(VW).toBe(480)
  })

  it('en el celular permite saltar en diagonal hacia adelante y hacia atrás (con flechas propias o dos dedos) y en horizontal ocupa la pantalla', () => {
    const lv = nivelLateral(3), dones = [true, true, true]
    // Salto diagonal hacia adelante [1, -1] y hacia atrás [-1, -1]
    const adelante = nuevo(120)
    expect(avanzar(adelante, { dx: 1, salto: true, pulso: true }, 0.016, lv, dones)).toBe('salto')
    expect(adelante.x).toBeGreaterThan(120)
    expect(adelante.jy).toBeGreaterThan(0)
    expect(adelante.dir).toBe('right')

    const atras = nuevo(120)
    expect(avanzar(atras, { dx: -1, salto: true, pulso: true }, 0.016, lv, dones)).toBe('salto')
    expect(atras.x).toBeLessThan(120)
    expect(atras.jy).toBeGreaterThan(0)
    expect(atras.dir).toBe('left')

    // combinarToques: un solo botón diagonal o dos dedos simultáneos (▶ + ▲) sin perder la carrera al soltar el salto
    expect(combinarToques(new Map([[1, [1, -1]]]))).toEqual([1, -1])
    expect(combinarToques(new Map([[1, [-1, -1]]]))).toEqual([-1, -1])
    const dosDedos = new Map([[1, [1, 0]], [2, [0, -1]]])
    expect(combinarToques(dosDedos)).toEqual([1, -1])
    dosDedos.delete(2)
    expect(combinarToques(dosDedos)).toEqual([1, 0])
    dosDedos.clear()
    expect(combinarToques(dosDedos)).toEqual([0, 0])

    // Botones diagonales y modo horizontal automático en celular
    const jsx = fs.readFileSync('src/juego/Juego.jsx', 'utf8')
    const css = fs.readFileSync('src/juego/aventura.css', 'utf8')
    expect(jsx).toContain("hold('upleft', 'Saltar hacia atrás', [-1, -1])")
    expect(jsx).toContain("hold('upright', 'Saltar hacia adelante', [1, -1])")
    expect(jsx).toContain('(pointer: coarse) and (orientation: landscape) and (max-height: 560px)')
    expect(css).toContain('.dpad.upleft')
    expect(css).toContain('.dpad.upright')
    expect(css).toContain('@media (pointer: coarse) and (orientation: landscape) and (max-height: 560px)')
  })
})
