import { CURSOS_JUEGO, juegoDelCurso, cursoConJuego, cursoJuegoNuevo, genero, SUELO_BOSQUE, SUELO_CUEVA, SUELO_PANTANO, SUELO_VOLCAN, SUELO_NIEVE } from '../src/juego/cursos'
import { objetosGanados, ponerObjeto, migrarObjetos, OBJETOS, PIEZAS, MAX_PUESTOS, MIN_EXAMEN, MIN_FUEGO } from '../src/juego/objetos'
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import { estados, nivel, exerciseCount, newlyOpened, puntajeJuego, guardianDe, vidaGuardian, vidaJefe, poseGuardian, sonidoDuelo, mostrarEntradaJefe, mostrarCartelJefe, cartelJefe, escalaCine, cofresRepaso, lugarCofre, GUARDIANES, JEFE, POSE, MIN_APROBADO, T, COLS } from '../src/juego/mapa'
import { EFECTOS, programar } from '../src/juego/sonido'
import { PISTAS, pistaDe } from '../src/juego/pistas'
import { COURSES } from '../src/intensificacion/data/courses'

// Los archivos pueden tener saltos de línea de Windows (\r\n): las pruebas de código fuente los normalizan.
const leerFuente = (ruta) => fs.readFileSync(ruta, 'utf8').replace(/\r\n/g, '\n')

describe('modo aventura', () => {
  it('la puerta actual es la primera sin superar', () => {
    const r = estados([true, true, false, false])
    expect(r.states).toEqual(['done', 'done', 'current', 'locked'])
    expect(r.finished).toBe(false)
  })
  it('con todo superado, termina en la última puerta', () => {
    const r = estados([true, true])
    expect(r.finished).toBe(true)
    expect(r.current).toBe(1)
  })
  it('hay una puerta por desafío, numeradas de abajo hacia arriba', () => {
    const lv = nivel(5)
    expect(Object.keys(lv.gateAt)).toHaveLength(5)
    const rows = Object.keys(lv.gateAt).map(Number).sort((a, b) => b - a)
    expect(rows.map((r) => lv.gateAt[r])).toEqual([0, 1, 2, 3, 4])
    rows.forEach((r) => expect(lv.grid[r].split('G')).toHaveLength(2))
  })
  it('se puede llegar a la meta pasando por todas las puertas', () => {
    const lv = nivel(6)
    const sc = Math.floor(lv.start.x / T), sr = Math.floor(lv.start.y / T)
    expect(lv.grid[sr][sc]).toBe('.')
    const seen = new Set([`${sc},${sr}`]), q = [[sc, sr]]
    while (q.length) {
      const [c, r] = q.shift()
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = c + dc, nr = r + dr, ch = lv.grid[nr]?.[nc]
        if (nc < 0 || nc >= COLS || !ch || ch === '#' || seen.has(`${nc},${nr}`)) continue
        seen.add(`${nc},${nr}`); q.push([nc, nr])
      }
    }
    expect(seen.has('5,1')).toBe(true)
  })
  it('una puerta se abre solo cuando todos los ítems del ejercicio están comprobados bien', () => {
    const practica = COURSES[0].sections.A.terms[0].activities.find((a) => a.mode === 'practica')
    const e = practica.exercises[0]
    const solve = (items) => ({
      values: Object.fromEntries(items.flatMap((i) => i.fields.map((f) => [f.key, f.answer]))),
      checked: Object.fromEntries(items.map((i) => [i.id, true])),
    })
    expect(exerciseCount(e, {})).toEqual({ ok: 0, total: e.items.length })
    expect(exerciseCount(e, solve(e.items.slice(0, 1))).ok).toBe(1)
    expect(exerciseCount(e, solve(e.items.slice(0, 1))).ok).toBeLessThan(e.items.length)
    const all = exerciseCount(e, solve(e.items))
    expect(all.ok).toBe(all.total)
  })
  it('las hojas de dibujos existen y tienen el tamaño que espera el juego', () => {
    const size = (f) => { const b = fs.readFileSync(`public/juego/${f}`); return [b.readUInt32BE(16), b.readUInt32BE(20)] }
    expect(size('heroe.png')).toEqual([432, 144]) // 9×3 celdas de 48
    expect(size('escenario.png')).toEqual([224, 112]) // 4×2 celdas de 56
    expect(size('objetos.png')).toEqual([160, 80]) // 4×2 celdas de 40
  })
  it('detecta puertas recién abiertas y calcula el puntaje sobre 100 con mínimo 60', () => {
    expect(newlyOpened([true, false, false], [true, true, false])).toEqual([1])
    const practica = COURSES[0].sections.A.terms[0].activities.find((a) => a.mode === 'practica')
    const allIds = practica.exercises.flatMap((e) => e.items.map((i) => i.id))
    const first = Object.fromEntries(allIds.map((id, idx) => [id, idx < Math.ceil(allIds.length * 0.8)]))
    const res = puntajeJuego(practica, { first }, { id: 'ex1' }, { status: 'done', score: 8, pct: 80 })
    expect(res.practica).toBeGreaterThanOrEqual(MIN_APROBADO)
    expect(res.final).toBeGreaterThanOrEqual(MIN_APROBADO)
    expect(res.aprobado).toBe(true)
  })
  it('con el puntaje del examen oculto no hay resultado final todavía', () => {
    const practica = COURSES[0].sections.A.terms[0].activities.find((a) => a.mode === 'practica')
    const first = Object.fromEntries(practica.exercises.flatMap((e) => e.items.map((i) => [i.id, true])))
    const res = puntajeJuego(practica, { first }, { id: 'ex1' }, { status: 'done', pct: 40, hidden: true })
    expect(res).toMatchObject({ pendiente: true, examen: null, final: null, aprobado: false })
    const visto = puntajeJuego(practica, { first }, { id: 'ex1' }, { status: 'done', pct: 40, hidden: false })
    expect(visto).toMatchObject({ pendiente: false, examen: 40, final: 70, aprobado: false }) // el promedio alcanza, pero el jefe sigue vivo
    const ex = (pct) => puntajeJuego(practica, { first }, { id: 'ex1' }, { status: 'done', pct, hidden: false })
    expect(ex(59)).toMatchObject({ final: 80, aprobado: false }) // práctica perfecta + 59 en el examen: no aprueba
    expect(ex(60)).toMatchObject({ final: 80, aprobado: true })
    expect(puntajeJuego(practica, { first }, null, null)).toMatchObject({ aprobado: true }) // sin examen en el cuatrimestre, cuenta la práctica
  })
  it('el mínimo del juego es 60 y la capa usa el mismo', () => {
    expect(MIN_APROBADO).toBe(60)
    expect(MIN_EXAMEN).toBe(MIN_APROBADO)
  })
  it('el cartel del jefe sale una sola vez, al ver el puntaje, y dice si lo venció', () => {
    const espera = { retirado: false, esperando: true }
    const visto = { retirado: true, esperando: false }
    expect(mostrarCartelJefe(espera, visto, true)).toBe(true) // entregó y tocó «Ver mi puntaje»
    expect(mostrarCartelJefe(visto, visto, true)).toBe(false) // al reabrir un examen ya visto no vuelve a salir
    expect(mostrarCartelJefe(espera, visto, false)).toBe(false) // solo el jefe, no los guardianes de la práctica
    expect(cartelJefe(59)).toEqual({ vence: false, nota: 59, capa: false, fuego: false })
    expect(cartelJefe(60)).toMatchObject({ vence: true, capa: true, fuego: false })
    expect(cartelJefe(MIN_FUEGO - 1).fuego).toBe(false)
    expect(cartelJefe(MIN_FUEGO)).toMatchObject({ vence: true, capa: true, fuego: true })
  })
  it('el jefe solo se desvanece del mapa si se lo venció (no por resistir)', () => {
    const src = leerFuente('src/juego/Juego.jsx')
    expect(src).toContain('fade: s.vence ? 0 : 1')
    expect(src).toContain('g.fade = stops[i].vence ?')
    expect(src).not.toMatch(/fade[^\n]*retirado/)
  })
  describe('datos por curso (cursos.js)', () => {
    const png = (f) => { const b = fs.readFileSync(`public/juego/${f}`); return [b.readUInt32BE(16), b.readUInt32BE(20)] }
    it('1.º pasa a plataforma lateral HD (Bosque) conservando sus guardianes y los cursos sin láminas no tienen juego', () => {
      expect(juegoDelCurso('1')).toMatchObject({
        nombre: 'Bosque',
        escenario: 'escenario-1.png',
        villanos: 'villanos-1.png',
        heroe: 'heroe-hd.png',
        salto: 'heroe-salto.png',
        escala: 3,
        ambiente: 'bosque',
        estilo: 'lateral',
        suelo: SUELO_BOSQUE,
      })
      expect(png('escenario-1.png')).toEqual([672, 336]) // 4×2 celdas de 168×168
      expect(png('villanos-1.png')).toEqual([1296, 1152]) // 6×6 celdas de 216×192 (Caballero Oscuro en fila 3)
      expect(png('heroe-salto.png')).toEqual([576, 144]) // 4×1 celdas de 144×144
      expect(GUARDIANES).toBe(CURSOS_JUEGO[1].guardianes)
      expect(JEFE).toBe(CURSOS_JUEGO[1].jefe)
      expect(SUELO_BOSQUE.pasto).toEqual(['#86c06c', '#7fb866', '#8ac671']) // el suelo del bosque no cambió
      expect(cursoConJuego('1')).toBe(true)
      expect(cursoConJuego(1)).toBe(true)
      expect(cursoConJuego('6')).toBe(true)
      expect(cursoConJuego('4')).toBe(false)
      expect(cursoConJuego('constructor')).toBe(false)
    })
    it('cada curso con juego tiene sus hojas con el tamaño que espera el juego y guardianes de sobra', () => {
      for (const [id, cfg] of Object.entries(CURSOS_JUEGO)) {
        const curso = COURSES.find((c) => c.id === id)
        expect(curso, `el curso ${id} existe`).toBeTruthy()
        const k = cfg.escala || 1
        expect(png(cfg.escenario)).toEqual([224 * k, 112 * k]) // 4×2 objetos de 56×k
        if (cfg.heroe) expect(png(cfg.heroe)).toEqual([432 * k, 144 * k]) // 9×3 celdas de 48×k
        if (cfg.salto) expect(png(cfg.salto)).toEqual([192 * k, 48 * k]) // 4×1 celdas de 48×k
        const [ancho, alto] = png(cfg.villanos)
        expect(ancho).toBe(432 * k) // 6 poses de 72×k
        const filas = [...cfg.guardianes, cfg.jefe].map((g) => g.fila)
        expect(new Set(filas).size).toBe(filas.length)
        expect(Math.max(...filas)).toBeLessThan(alto / (64 * k))
        // con tantos guardianes como puertas de práctica del cuatrimestre más largo, no se repite ninguno
        const puertas = Math.max(...Object.values(curso.sections).flatMap((s) => s.terms.map((t) => t.activities.find((a) => a.mode === 'practica')?.exercises.length || 0)))
        expect(cfg.guardianes.length, `curso ${id}: puertas ${puertas}`).toBeGreaterThanOrEqual(puertas)
        for (const col of [...cfg.suelo.pasto, cfg.suelo.mancha, cfg.suelo.camino, cfg.suelo.caminoOsc, cfg.suelo.caminoClaro, ...cfg.suelo.destellos]) expect(col).toMatch(/^#[0-9a-f]{6}$/i)
        expect(cfg.suelo.pasto).toHaveLength(3)
        expect(cfg.suelo.destellos).toHaveLength(2)
      }
    })
    it('el suelo de la cueva es distinto al del bosque y guardianDe usa los guardianes del curso', () => {
      expect(juegoDelCurso('2').suelo).toBe(SUELO_CUEVA)
      expect(SUELO_CUEVA.pasto).not.toEqual(SUELO_BOSQUE.pasto)
      const cfg = { guardianes: [{ id: 'a', fila: 0 }, { id: 'b', fila: 1 }], jefe: { id: 'j', fila: 2 } }
      expect(guardianDe(0, 3, true, cfg).id).toBe('a')
      expect(guardianDe(2, 3, true, cfg).id).toBe('j')
      expect(guardianDe(2, 3, false, cfg).id).toBe('a') // sin jefe, los comunes se repiten
      expect(guardianDe(0, 5, true)).toBe(GUARDIANES[0]) // sin cfg: los de 1.º
    })
    it('2.º (Cueva de cristales) corre en plataforma lateral HD 3x con sus propios guardianes y el Rey Minotauro', () => {
      const c = juegoDelCurso('2')
      expect(c).toMatchObject({
        nombre: 'Cueva de cristales',
        escenario: 'escenario-2.png',
        villanos: 'villanos-2.png',
        heroe: 'heroe-hd.png',
        salto: 'heroe-salto.png',
        escala: 3,
        ambiente: 'cueva',
        estilo: 'lateral',
        suelo: SUELO_CUEVA,
      })
      expect(c.provisional).toBeUndefined()
      expect(c.guardianes.map((g) => g.nombre)).toEqual(['Murciélago', 'Araña', 'Esqueleto minero', 'Escorpión de cristal', 'Trol'])
      expect(c.jefe).toMatchObject({ nombre: 'Rey Minotauro', fila: 5 })
      expect(png('escenario-2.png')).toEqual([672, 336]) // 4×2 celdas de 168×168
      expect(png('villanos-2.png')).toEqual([1296, 1152]) // 6 personajes × 6 poses de 216×192
      const ids = [...c.guardianes, c.jefe].map((g) => g.id)
      expect(new Set(ids).size).toBe(ids.length)
      const de1 = new Set([...CURSOS_JUEGO[1].guardianes, CURSOS_JUEGO[1].jefe].map((g) => g.nombre))
      for (const g of [...c.guardianes, c.jefe]) expect(de1.has(g.nombre)).toBe(false) // no se repite ninguno de 1.º
    })
    it('3.º (Pantano encantado) corre en plataforma lateral HD 3x con 6 guardianes comunes, la Hidra y su propio ambiente', () => {
      const c = juegoDelCurso('3')
      expect(c).toMatchObject({
        nombre: 'Pantano encantado',
        escenario: 'escenario-3.png',
        villanos: 'villanos-3.png',
        heroe: 'heroe-hd.png',
        salto: 'heroe-salto.png',
        escala: 3,
        ambiente: 'pantano',
        estilo: 'lateral',
        suelo: SUELO_PANTANO,
      })
      expect(c.guardianes.map((g) => g.nombre)).toEqual(['Rana venenosa', 'Cocodrilo', 'Bruja del pantano', 'Hongo gigante', 'Planta carnívora', 'Hombre de barro'])
      expect(c.jefe).toMatchObject({ nombre: 'Hidra', fila: 6, f: true })
      expect(png('escenario-3.png')).toEqual([672, 336]) // 4×2 celdas de 168×168
      expect(png('villanos-3.png')).toEqual([1296, 1344]) // 7 personajes × 6 poses de 216×192
      expect(SUELO_PANTANO.pasto).not.toEqual(SUELO_CUEVA.pasto)
      expect(genero(c.jefe, 'vencido')).toBe('vencida')
    })
    it('5.º (Volcán) corre en plataforma lateral HD 3x con 6 guardianes comunes, el Dragón rojo y su propio ambiente (A y B comparten)', () => {
      const c = juegoDelCurso('5')
      expect(c).toMatchObject({
        nombre: 'Volcán',
        escenario: 'escenario-5.png',
        villanos: 'villanos-5.png',
        heroe: 'heroe-hd.png',
        salto: 'heroe-salto.png',
        escala: 3,
        ambiente: 'volcan',
        estilo: 'lateral',
        suelo: SUELO_VOLCAN,
      })
      expect(c.guardianes.map((g) => g.nombre)).toEqual(['Diablillo', 'Elemental de fuego', 'Salamandra de lava', 'Cíclope', 'Gárgola', 'Ave de fuego'])
      expect(c.jefe).toMatchObject({ nombre: 'Dragón rojo', fila: 6 })
      expect(png('escenario-5.png')).toEqual([672, 336]) // 4×2 celdas de 168×168
      expect(png('villanos-5.png')).toEqual([1296, 1344]) // 7 personajes × 6 poses de 216×192
      expect(SUELO_VOLCAN.pasto).not.toEqual(SUELO_PANTANO.pasto)
      expect(['A', 'B'].every((s) => COURSES.find((x) => x.id === '5').sections[s])).toBe(true) // una sola entrada sirve a las dos secciones
      expect(genero(c.guardianes[2], 'el')).toBe('la') // la Salamandra
      expect(genero(c.jefe, 'vencido')).toBe('vencido')
    })
    it('6.º (Torre helada) corre en alta definición 3x ilustrada con 9 guardianes, el Rey Lich y ambiente de nieve', () => {
      const c = juegoDelCurso('6')
      expect(c).toMatchObject({
        nombre: 'Torre helada',
        escenario: 'escenario-6.png',
        villanos: 'villanos-6.png',
        heroe: 'heroe-hd.png',
        escala: 3,
        ambiente: 'nieve',
        suelo: SUELO_NIEVE,
      })
      expect(c.guardianes.map((g) => g.nombre)).toEqual([
        'Yeti', 'Lobo de hielo', 'Fantasma helado', 'Elemental de escarcha', 'Guerrero oso polar',
        'Búho nival', 'Mago de hielo', 'Caballero de hielo', 'Serpiente de escarcha',
      ])
      expect(c.jefe).toMatchObject({ nombre: 'Rey Lich', fila: 9 })
      expect(genero(c.guardianes[8], 'el')).toBe('la') // la Serpiente de escarcha
      expect(png('heroe-hd.png')).toEqual([1296, 432]) // 9×3 celdas de 144×144
      expect(png('heroe-salto.png')).toEqual([576, 144]) // 4×1 celdas de 144×144
      expect(png('escenario-6.png')).toEqual([672, 336]) // 4×2 celdas de 168×168
      expect(png('villanos-6.png')).toEqual([1296, 1920]) // 6×10 celdas de 216×192
      expect(Object.values(CURSOS_JUEGO).every((x) => x.escala === 3 && x.estilo === 'lateral')).toBe(true) // los 5 cursos con juego corren en HD lateral
      expect(leerFuente('src/juego/sprites.js')).toContain('export function drawAmbiente')
      expect(leerFuente('src/juego/aventura.css')).toContain('.juego-canvas.hd')
    })
    it('las frases concuerdan en género: «la Araña», «la Momia», pero «el Golem»', () => {
      const araña = juegoDelCurso('2').guardianes[1], momia = GUARDIANES.find((g) => g.id === 'momia'), golem = GUARDIANES.find((g) => g.id === 'golem')
      expect(araña.f && momia.f).toBe(true)
      expect(golem.f).toBeUndefined()
      expect([genero(araña, 'el'), genero(araña, 'El'), genero(araña, 'al'), genero(araña, 'Al'), genero(araña, 'del'), genero(araña, 'lo'), genero(araña, 'vencido')]).toEqual(['la', 'La', 'a la', 'A la', 'de la', 'la', 'vencida'])
      expect([genero(golem, 'el'), genero(golem, 'El'), genero(golem, 'al'), genero(golem, 'Al'), genero(golem, 'del'), genero(golem, 'lo'), genero(golem, 'vencido')]).toEqual(['el', 'El', 'al', 'Al', 'del', 'lo', 'vencido'])
      for (const f of ['Juego', 'Duelo', 'ResultadoJefe']) expect(leerFuente(`src/juego/${f}.jsx`)).not.toMatch(/\b(el|El|al|Al|del) \$\{[^}]*nombre\}/) // ningún artículo fijo delante del nombre
    })
    it('la ruta del juego se habilita por curso (no está fija en 1.º) y el juego pide el arte de su curso', () => {
      const ruta = leerFuente('src/intensificacion/Intensificacion.jsx')
      expect(ruta).toContain('cursoConJuego(course.id)')
      expect(ruta).not.toContain("course.id === '1') return (")
      const juego = leerFuente('src/juego/Juego.jsx')
      expect(juego).toContain('loadArt(course.id)')
      expect(juego).toContain('guardianDe(i, stops.length, !!examen, cfgCurso)')
      expect(leerFuente('src/juego/sprites.js')).toContain('const porCurso = new Map()')
    })
  })
  it('modo cine: escala entera si queda cerca del máximo y exacta si no; nunca pasa de la pantalla', () => {
    expect(escalaCine(1280, 672, 480, 288)).toBeCloseTo(2.333, 2) // 2 dejaría más de un 10 % sin usar: se usa el máximo exacto
    expect(escalaCine(960, 576, 480, 288)).toBe(2) // calza justo
    expect(escalaCine(1000, 600, 352, 288)).toBe(2) // 2,08: el entero 2 está a menos del 10 %
    expect(escalaCine(300, 200, 352, 288)).toBeCloseTo(0.694, 2) // más chico que el dibujo: se achica entero
    expect(escalaCine(0, 0, 352, 288)).toBe(1) // sin medir todavía
    for (const [w, h] of [[844, 340], [390, 700], [1920, 1000], [1280, 672]]) {
      const e = escalaCine(w, h, 480, 288)
      expect(480 * e).toBeLessThanOrEqual(w + 0.001)
      expect(288 * e).toBeLessThanOrEqual(h + 0.001)
    }
  })
  it('los prompts de 5.º y 6.º están completos: 19 láminas, sin corchetes sin reemplazar y los comunes sin corona', () => {
    const md = leerFuente('PROMPTS_LAMINAS_5_Y_6.md')
    const bloques = [...md.matchAll(/```\n([\s\S]*?)\n```/g)].map((m) => m[1])
    expect(bloques).toHaveLength(19) // 5.º: escenario + 6 + jefe = 8 · 6.º: escenario + 9 + jefe = 11
    for (const b of bloques) expect(b).not.toMatch(/\[[A-ZÑ ]{3,}\]/)
    expect(md).toContain('--guardianes 6')
    expect(md).toContain('--guardianes 9')
    const comunes = bloques.filter((b) => b.includes('Regular enemy'))
    expect(comunes).toHaveLength(15) // 6 + 9
    for (const b of comunes) expect(b).toContain('no crown')
    expect(bloques.filter((b) => b.includes('Boss enemy'))).toHaveLength(2)
    expect(bloques.filter((b) => b.includes('Pixel art asset sheet'))).toHaveLength(2) // un escenario por curso
  })
  it('modo cine: dentro de un ejercicio no se bloquea el scroll (la barra y el panel «Mapa» son sticky)', () => {
    const src = leerFuente('src/juego/Juego.jsx')
    expect(src).toContain("if (!open) root.classList.add('cine-activo')")
    expect(src).not.toMatch(/\n\s*root\.classList\.add\('cine-activo'\)/) // nunca sin la condición
    const css = leerFuente('src/juego/aventura.css')
    expect(css).toContain('html.cine-activo, html.cine-activo body { overflow: hidden; }') // el bloqueo existe, pero solo para el mapa
    expect(leerFuente('src/juego/aventura.css')).toMatch(/\.duelo \{ position: sticky/)
  })
  it('reintentarExamen se define antes del return de los desafíos (si no, abrir el jefe rompe la página)', () => {
    const src = leerFuente('src/juego/Juego.jsx')
    expect(src.indexOf('const reintentarExamen')).toBeGreaterThan(0)
    expect(src.indexOf('const reintentarExamen')).toBeLessThan(src.indexOf('  if (open) {\n'))
  })
  it('reiniciar el juego: se define antes del return de los desafíos, pide confirmación y limpia práctica, examen, cofres y entrada del jefe', () => {
    const src = leerFuente('src/juego/Juego.jsx')
    const f = src.indexOf('const reiniciarJuego')
    expect(f).toBeGreaterThan(0)
    expect(f).toBeLessThan(src.indexOf('  if (open) {\n'))
    const cuerpo = src.slice(f, src.indexOf('  if (open) {\n'))
    for (const parte of ['activityKey(p)', 'activityKey(e)', 'COFRES + practica.id', "'juego-jefe:'", "activityChanged(practica.id, 'v1')", "activityChanged(examen.id, 'v2')", 'pos.current = null']) expect(cuerpo).toContain(parte)
    expect(cuerpo).toContain('if (todo) localStorage.removeItem(OBJ') // los objetos solo se borran desde el modo prueba
    expect(src).toContain("setReiniciar('juego')") // botón para todos, con diálogo
  })
  it('modo cine: botón accesible, salida con Esc y con el navegador, y debajo de los carteles', () => {
    const src = leerFuente('src/juego/Juego.jsx')
    expect(src).toContain('aria-pressed={cine}')
    expect(src).toContain("addEventListener('fullscreenchange'")
    expect(src).toContain("e.key === 'Escape'")
    expect(src).toContain('webkitRequestFullscreen') // iPad
    const css = leerFuente('src/juego/aventura.css')
    const z = (sel) => Number(new RegExp(`${sel.replace(/\./g, '\\.')}[^{]*\\{[^}]*z-index:\\s*(\\d+)`).exec(css)?.[1])
    expect(z('.juego-stage.cine')).toBeLessThan(z('.cofre-fondo'))
    expect(z('.cofre-fondo')).toBeLessThan(z('.jefe-entrada'))
    expect(z('.jefe-entrada')).toBe(z('.jefe-res')) // el cartel del jefe queda por encima del mapa en cine
  })
  it('el mosaico de Modo aventura lleva la etiqueta «Nuevo» en la solapa del curso solo para los niveles laterales creados', () => {
    for (const id of ['1', '2', '3', '5', '6']) expect(cursoJuegoNuevo(id)).toBe(true)
    for (const id of ['4', 'constructor']) expect(cursoJuegoNuevo(id)).toBe(false)
    const src = fs.readFileSync('src/intensificacion/Intensificacion.jsx', 'utf8')
    expect(src).toContain('cursoJuegoNuevo(course.id)')
    expect(src).toContain('Modo aventura <span className="av-chip av-chip-new">Nuevo</span>')
    expect(src).toContain('Jugar<Arrow')
    expect(src).toContain("slug === 'juego'")
    expect(src).toContain('lazy(')
  })

  it('la entrada del jefe dura lo bastante como para leerse (10 s)', () => {
    const src = fs.readFileSync('src/juego/EntradaJefe.jsx', 'utf8')
    expect(src).toContain('const DURACION = 10000')
  })
  it('la hoja de guardianes tiene 6 poses por 6 personajes', () => {
    const b = fs.readFileSync('public/juego/villanos.png')
    expect([b.readUInt32BE(16), b.readUInt32BE(20)]).toEqual([432, 384]) // 6×6 celdas de 72×64
    const filas = [...GUARDIANES, JEFE].map((g) => g.fila)
    expect(new Set(filas).size).toBe(filas.length) // cada guardián tiene su propia fila
    expect(Math.max(...filas)).toBe(384 / 64 - 1)
  })
  it('cada puerta tiene un guardián; el jefe cuida la del examen', () => {
    const g = Array.from({ length: 7 }, (_, i) => guardianDe(i, 7, true))
    expect(g.slice(0, 5)).toEqual(GUARDIANES)
    expect(g[5]).toBe(GUARDIANES[0]) // recién con la 6.ª puerta se repite uno
    expect(g[6]).toBe(JEFE)
    expect(guardianDe(6, 7, false)).toBe(GUARDIANES[1])
    // una práctica de 4 ejercicios + el jefe no repite ninguno
    const p = Array.from({ length: 5 }, (_, i) => guardianDe(i, 5, true).id)
    expect(new Set(p).size).toBe(5)
  })
  it('la vida del guardián es lo que falta para abrir la puerta y nunca sale de rango', () => {
    expect(vidaGuardian(0, 5)).toEqual({ max: 5, left: 5, pct: 1 })
    expect(vidaGuardian(2, 5)).toMatchObject({ left: 3, pct: 0.6 })
    expect(vidaGuardian(5, 5).left).toBe(0)
    expect(vidaGuardian(9, 5).left).toBe(0)
    expect(vidaGuardian(0, 0)).toEqual({ max: 0, left: 0, pct: 1 })
  })
  it('la pose del guardián sigue el duelo', () => {
    expect(poseGuardian({ vencido: true, golpeado: true })).toBe(POSE.VENCIDO)
    expect(poseGuardian({ golpeado: true })).toBe(POSE.GOLPE)
    expect(poseGuardian({ pct: 0.2 })).toBe(POSE.ATURDIDO)
    expect(poseGuardian({ pct: 1, t: 0 })).toBe(POSE.A)
    expect(poseGuardian({ pct: 1, t: 0.5 })).toBe(POSE.B)
    expect(poseGuardian({ pct: 1, amenaza: true, t: 0 })).toBe(POSE.ATAQUE)
    expect(poseGuardian({ pct: 0, t: 0.5 })).toBe(POSE.ATURDIDO) // con 0 de vida pero sin entregar sigue aturdido
  })

  it('el jefe no cae por entregar en blanco ni antes de ver el puntaje', () => {
    expect(vidaJefe({ status: 'progress', done: 3, total: 10 })).toMatchObject({ left: 10, pct: 1, vencido: false, retirado: false }) // escribir no lo debilita
    expect(vidaJefe({ status: 'none', done: 0, total: 10 })).toMatchObject({ left: 10, vencido: false })
    expect(vidaJefe({ status: 'done', done: 10, total: 10, pct: 0, hidden: true })).toMatchObject({ left: 10, esperando: true, vencido: false })
    expect(vidaJefe({ status: 'done', done: 10, total: 10, pct: 0, hidden: false })).toMatchObject({ left: 10, vencido: false, retirado: true })
    expect(vidaJefe({ status: 'done', done: 10, total: 10, pct: 59, hidden: false })).toMatchObject({ left: 4, vencido: false, retirado: true }) // 59 no alcanza
    expect(vidaJefe({ status: 'done', done: 10, total: 10, pct: 60, hidden: false })).toMatchObject({ left: 0, vencido: true, retirado: true }) // 60 lo vence
    expect(vidaJefe({ status: 'done', done: 10, total: 10, pct: 70, hidden: false })).toMatchObject({ left: 0, vencido: true })
    expect(vidaJefe({ status: 'done', done: 10, total: 10, pct: 100, hidden: false })).toMatchObject({ left: 0, vencido: true })
  })

  it('suena golpe al acertar y victoria al vencer; no hay sonido de error', () => {
    const base = { ok: 1, vence: false, retirado: false }
    expect(sonidoDuelo(base, { ...base, ok: 2 }, false)).toBe('golpe')
    expect(sonidoDuelo(base, { ...base, ok: 0 }, false)).toBe(null)
    expect(sonidoDuelo(base, { ok: 3, vence: true, retirado: true }, false)).toBe('victoria')
    expect(Object.keys(EFECTOS)).toEqual(['golpe', 'puerta', 'victoria', 'cofre', 'jefe', 'puertaJefe', 'paso', 'paso2', 'salto', 'aterriza', 'chasquido'])
  })
  it('en el examen, completar un ítem no suena (todavía no se sabe si está bien)', () => {
    const base = { ok: 1, vence: false, retirado: false }
    expect(sonidoDuelo(base, { ...base, ok: 2 }, true)).toBe(null)
    expect(sonidoDuelo(base, { ok: 4, vence: false, retirado: true }, true)).toBe('jefe')
    expect(sonidoDuelo(base, { ok: 8, vence: true, retirado: true }, true)).toBe('victoria')
  })
  it('cada efecto programa todas sus notas y termina en menos de 2 segundos', () => {
    for (const [nombre, notas] of Object.entries(EFECTOS)) {
      let n = 0
      const param = { setValueAtTime() {}, exponentialRampToValueAtTime() {} }
      const nodo = () => ({ gain: param, frequency: param, connect() {}, start() { n++ }, stop(t) { expect(t).toBeLessThan(2) } })
      programar({ currentTime: 0, sampleRate: 8000, createGain: nodo, createOscillator: nodo, createBufferSource: nodo, createBuffer: (c, len) => ({ getChannelData: () => new Float32Array(len) }) }, nombre)
      expect(n).toBe(notas.length)
    }
  })

  it('el sabio tiene una pista para cada ítem de las prácticas de 1.º', () => {
    for (const term of COURSES[0].sections.A.terms) {
      const p = term.activities.find((a) => a.mode === 'practica')
      const ids = p.exercises.flatMap((e) => e.items.map((i) => i.id))
      expect(Object.keys(PISTAS[p.id]).sort()).toEqual([...ids].sort())
      ids.forEach((id) => expect(pistaDe(p.id, id).length).toBeGreaterThan(20))
    }
  })
  it('no hay pistas para los exámenes', () => {
    for (const term of COURSES[0].sections.A.terms) {
      for (const a of term.activities.filter((x) => x.mode === 'examen')) expect(PISTAS[a.id]).toBeUndefined()
    }
    expect(fs.readFileSync('src/intensificacion/engine/Activity.jsx', 'utf8')).toContain('!exam && extra')
  })

  it('la entrada del jefe sale una vez, solo en el examen y antes de entregar', () => {
    const nuevo = { ok: 0, vence: false, esperando: false, retirado: false }
    expect(mostrarEntradaJefe({ exam: true, medicion: nuevo, visto: false })).toBe(true)
    expect(mostrarEntradaJefe({ exam: true, medicion: nuevo, visto: true })).toBe(false)
    expect(mostrarEntradaJefe({ exam: false, medicion: nuevo, visto: false })).toBe(false)
    expect(mostrarEntradaJefe({ exam: true, medicion: { ...nuevo, esperando: true }, visto: false })).toBe(false)
    expect(mostrarEntradaJefe({ exam: true, medicion: { ...nuevo, retirado: true }, visto: false })).toBe(false)
    expect(mostrarEntradaJefe({ exam: true, medicion: { ...nuevo, vence: true }, visto: false })).toBe(false)
  })

  it('el cofre de repaso junta los ítems que salieron mal al 1.er intento', () => {
    const practica = { exercises: [
      { n: 1, title: 'A', items: [{ id: '1a', fields: [{ key: 'x' }] }, { id: '1b', fields: [{ key: 'y' }] }] },
      { n: 2, title: 'B', items: [{ id: '2', fields: [{ key: 'z' }] }] },
    ] }
    const cofres = cofresRepaso(practica, { first: { '1a': true, '1b': false, '2': true } })
    expect(cofres).toEqual([{ i: 0, n: 1, titulo: 'A', items: ['1b'] }])
    expect(cofresRepaso(practica, { first: { '1a': true, '1b': true, '2': true } })).toEqual([])
    expect(cofresRepaso(null, {})).toEqual([])
  })

  it('cada cofre queda sobre el piso, arriba de su puerta, alternando los lados', () => {
    const lv = nivel(4)
    const lugares = [0, 1, 2, 3].map((i) => lugarCofre(lv, i))
    lugares.forEach((l, i) => {
      expect(l).not.toBe(null)
      expect(lv.grid[l.r][l.c]).toBe('.')
      const filaPuerta = Number(Object.keys(lv.gateAt).find((r) => lv.gateAt[r] === i))
      expect(l.r).toBe(filaPuerta - 2)
    })
    expect(lugares[0].c).toBeLessThan(5)
    expect(lugares[1].c).toBeGreaterThan(5)
    expect(lugarCofre(lv, 99)).toBe(null)
  })

  it('los objetos se ganan por avance (los anteojos ya no existen)', () => {
    const base = { puertas: [false, false, false, false], examen: null }
    expect(objetosGanados(base)).toEqual([])
    expect(objetosGanados({ ...base, puertas: [true, false, false, false] })).toEqual(['aura'])
    expect(objetosGanados({ ...base, puertas: [true, true, false, false] })).toEqual(['aura']) // 2 de 4 no alcanza para el escudo
    expect(objetosGanados({ ...base, puertas: [true, true, true, false] })).toEqual(['aura', 'escudo']) // 3 de 4 = dos tercios
    expect(OBJETOS.map((o) => o.id)).not.toContain('anteojos')
    const fin = { ...base, puertas: [true, true, true, true] }
    expect(objetosGanados(fin)).toEqual(['aura', 'escudo', 'hacha'])
    expect(objetosGanados({ ...fin, examen: 59 })).not.toContain('capa')
    expect(objetosGanados({ ...fin, examen: 60 })).toContain('capa')
    expect(objetosGanados({ ...fin, examen: 89 })).not.toContain('espadafuego')
    expect(objetosGanados({ ...fin, examen: 90 })).toEqual(expect.arrayContaining(['capa', 'espadafuego']))
    expect(OBJETOS.map((o) => o.id)).not.toContain('corona')
    expect(objetosGanados({ puertas: [true] })).toEqual(['aura', 'escudo', 'hacha'])
    expect(objetosGanados({ puertas: [] })).toEqual([])
  })

  it('un objeto reemplaza al que ocupa su lugar, se llevan 3 como máximo y todos tienen dibujo en las tres vistas', () => {
    expect(ponerObjeto(['aura', 'capa'], 'espadafuego').sort()).toEqual(['aura', 'capa', 'espadafuego'])
    expect(ponerObjeto(['aura'], 'escudo').sort()).toEqual(['aura', 'escudo'])
    expect(ponerObjeto(['aura'], 'no-existe')).toEqual(['aura'])
    expect(ponerObjeto(['aura', 'escudo', 'hacha'], 'capa')).toBe(null) // ya lleva 3
    expect(ponerObjeto(['aura', 'escudo', 'hacha'], 'espadafuego').sort()).toEqual(['aura', 'escudo', 'espadafuego']) // reemplaza al hacha
    expect(MAX_PUESTOS).toBe(3)
    OBJETOS.filter((o) => o.id !== 'aura').forEach((o) => ['f', 'b', 's'].forEach((v) => expect(PIEZAS[o.id][v]).toBeTruthy())) // el aura se dibuja por código, sin piezas
    expect(PIEZAS.casco).toBeUndefined()
  })

  it('lo guardado con la versión anterior se adapta: la gorra pasa a casco y la bufanda se retira', () => {
    expect(migrarObjetos({ ganados: ['gorra', 'bufanda', 'capa'], puestos: ['gorra', 'bufanda', 'capa'] }))
      .toEqual({ ganados: ['aura', 'capa'], puestos: ['aura', 'capa'] })
    // lo que alguien tenía guardado con los anteojos: se descartan sin romper nada
    expect(migrarObjetos({ ganados: ['aura', 'anteojos'], puestos: ['anteojos', 'casco'] })).toEqual({ ganados: ['aura'], puestos: ['aura'] })
    expect(migrarObjetos({ ganados: ['corona'], puestos: ['corona'] })).toEqual({ ganados: ['espadafuego'], puestos: ['espadafuego'] })
    expect(migrarObjetos({ ganados: ['espada', 'corona'], puestos: ['espada', 'corona'] }).puestos).toEqual(['espadafuego'])
    expect(migrarObjetos({ ganados: ['espada'], puestos: ['espada'] })).toEqual({ ganados: ['hacha'], puestos: ['hacha'] }) // la espada común pasó a ser el hacha
    expect(OBJETOS.map((o) => o.id)).not.toContain('espada')
    expect(migrarObjetos(null)).toEqual({ ganados: [], puestos: [] })
    expect(migrarObjetos({ ganados: 'x', puestos: ['aura', 'escudo', 'hacha', 'capa'] }).puestos).toHaveLength(3)
  })
})

describe('caída del vencido', () => {
  it('se lo ve parado antes de quedar en el piso', async () => {
    const { poseCaida, POSE, FIN_CAIDA } = await import('../src/juego/mapa')
    expect([0, 900, 1500, FIN_CAIDA].map(poseCaida)).toEqual([POSE.A, POSE.GOLPE, POSE.ATURDIDO, POSE.VENCIDO])
  })
})

describe('modo prueba del docente', () => {
  it('las respuestas que completa se corrigen como correctas en todos los exámenes', async () => {
    const { examenResuelto } = await import('../src/juego/mapa')
    const { isItemOk } = await import('../src/intensificacion/engine/check')
    const mal = []
    COURSES.forEach((c) => Object.values(c.sections).forEach((s) => s.terms.forEach((t) => t.activities.filter((a) => a.mode === 'examen').forEach((a) => {
      const { values } = examenResuelto(a)
      a.exercises.forEach((e) => e.items.forEach((i) => { if (!isItemOk(i, values)) mal.push(`${c.id} ${a.id} ${i.id}`) }))
    }))))
    expect(mal).toEqual([])
  })
})
