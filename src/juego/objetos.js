// Objetos del personaje del mapa: se ganan jugando y se pueden poner o sacar. Solo afectan al dibujo del héroe del juego.
// Cada pieza es un rectángulo [x, y, ancho, alto, color] en la celda de 40×40 del héroe.
// Vistas: f = de frente, b = de espaldas, s = de costado (mira a la izquierda; la derecha es el espejo).
// «atras» se dibuja antes del héroe y «sobre» después. Las piezas con cabeza:true suben 1 px en los pasos de costado.
export const MIN_EXAMEN = 60 // mismo mínimo que usa el juego para aprobar (MIN_APROBADO en mapa.js; un test lo vigila)
export const MIN_FUEGO = 90 // premio mayor: la espada de fuego
export const MAX_PUESTOS = 3 // más que eso lo disfraza demasiado

const AZ = '#2f5fd0', AZD = '#1d3a8a', BL = '#ffffff', M = '#141a2b'
const G = '#ffc531', GD = '#b97a00', RJ = '#c4263f', RJD = '#8f1f33', FO = '#e0a526'
const AC = '#d9e2ef', ACD = '#8a98b0', MA = '#8a5a2b', MAD = '#5b3a1a'

const HACHA_F = [[11, 10, 2, 24, MA], [11, 10, 1, 24, MAD], [10, 9, 4, 10, ACD], [2, 9, 8, 2, AC], [3, 11, 7, 1, AC], [4, 12, 6, 4, AC], [3, 16, 7, 1, AC], [2, 17, 8, 2, AC], [2, 9, 1, 2, ACD], [2, 17, 1, 2, ACD], [5, 13, 2, 2, '#f4f8ff'], [10, 34, 4, 1, G]]
const FR1 = '#ff5a1f', FR2 = '#ffd23f', FR3 = '#d62d20'
const ESPADA_FUEGO_F = [[10, 10, 4, 18, FR3], [11, 11, 2, 16, FR2], [11, 9, 2, 1, FR2], [9, 8, 2, 5, FR1], [9, 6, 1, 3, FR3], [13, 7, 2, 6, FR1], [14, 5, 1, 3, FR3], [11, 4, 2, 5, FR2], [12, 2, 1, 3, FR1], [8, 14, 1, 4, FR1], [14, 16, 1, 4, FR3], [7, 28, 8, 2, G], [7, 30, 8, 1, GD], [11, 30, 2, 4, MA], [10, 34, 4, 1, G]]

export const PIEZAS = {
  // Casco moderno de cara abierta: cubre la cabeza y las orejas, deja ver el rostro.
  casco: {
    cabeza: true,
    f: { sobre: [[17, 5, 8, 1, AZ], [15, 6, 12, 1, AZ], [13, 7, 15, 3, AZ], [13, 10, 15, 1, AZD], [19, 5, 3, 5, BL], [13, 11, 2, 7, AZ], [26, 11, 2, 7, AZ], [14, 18, 1, 3, M], [26, 18, 1, 3, M]] },
    b: { sobre: [[17, 5, 8, 1, AZ], [15, 6, 12, 1, AZ], [13, 7, 15, 7, AZ], [13, 14, 15, 1, AZD], [19, 5, 3, 9, BL]] },
    s: { sobre: [[16, 5, 7, 1, AZ], [14, 6, 11, 1, AZ], [13, 7, 13, 3, AZ], [11, 10, 5, 1, AZD], [18, 5, 2, 5, BL], [19, 10, 7, 8, AZ], [22, 18, 1, 3, M]] },
  },
  // Escudo en el brazo izquierdo del personaje (a la derecha de la pantalla, de frente).
  escudo: {
    f: { sobre: [[27, 25, 7, 9, AZD], [28, 26, 5, 7, AZ], [30, 27, 1, 5, G], [29, 29, 3, 1, G], [28, 34, 5, 1, AZD], [29, 35, 3, 1, AZD]] },
    b: { sobre: [[6, 25, 7, 9, MAD], [7, 26, 5, 7, MA], [8, 28, 3, 1, MAD], [7, 34, 5, 1, MAD], [8, 35, 3, 1, MAD]] },
    s: { sobre: [[15, 24, 6, 9, AZD], [16, 25, 4, 7, AZ], [17, 26, 1, 5, G], [16, 28, 3, 1, G], [16, 33, 4, 1, AZD], [17, 34, 2, 1, AZD]] },
  },
  // Hacha de guerra en la mano derecha del personaje (a la izquierda de la pantalla, de frente). De espaldas es el espejo.
  hacha: {
    f: { sobre: HACHA_F },
    b: { sobre: HACHA_F.map(([x, y, w, h, c]) => [40 - x - w, y, w, h, c]) },
    s: { sobre: [[5, 27, 10, 2, MA], [5, 28, 10, 1, MAD], [1, 22, 4, 10, AC], [0, 24, 1, 6, AC], [1, 22, 4, 1, ACD], [1, 31, 4, 1, ACD], [2, 24, 1, 4, '#f4f8ff'], [5, 26, 1, 4, ACD]] },
  },
  // Premio mayor: espada grande con llamas (ocupa el lugar del hacha). De espaldas es el espejo de la de frente.
  espadafuego: {
    f: { sobre: ESPADA_FUEGO_F },
    b: { sobre: ESPADA_FUEGO_F.map(([x, y, w, h, c]) => [40 - x - w, y, w, h, c]) },
    s: { sobre: [[1, 26, 13, 4, FR3], [1, 27, 13, 2, FR2], [0, 27, 1, 2, FR2], [2, 22, 2, 4, FR1], [5, 21, 2, 5, FR2], [8, 23, 2, 3, FR1], [11, 22, 2, 4, FR3], [4, 30, 2, 2, FR1], [9, 30, 2, 2, FR3], [14, 24, 1, 8, G], [15, 27, 3, 2, MA]] },
  },
  // Capa roja con forro dorado.
  capa: {
    f: { atras: [[11, 22, 3, 13, RJ], [27, 22, 3, 13, RJ], [13, 22, 1, 13, FO], [27, 22, 1, 13, FO], [11, 34, 3, 1, RJD], [27, 34, 3, 1, RJD]], sobre: [[18, 21, 5, 2, G]] },
    b: { sobre: [[12, 21, 17, 14, RJ], [16, 22, 1, 13, RJD], [21, 22, 1, 13, RJD], [25, 22, 1, 13, RJD], [12, 35, 17, 2, FO]] },
    s: { atras: [[22, 21, 8, 15, RJ], [27, 24, 3, 12, RJD], [22, 35, 8, 1, FO]], sobre: [[17, 21, 3, 2, G]] },
  },
}

// Qué se necesita para ganar cada objeto (lo muestra el armario) y en qué lugar del cuerpo va.
export const OBJETOS = [
  { id: 'casco', nombre: 'Casco', slot: 'cabeza', como: 'Abrí la primera puerta.' },
  { id: 'escudo', nombre: 'Escudo', slot: 'escudo', como: 'Superá dos tercios de las puertas de la práctica.' },
  { id: 'hacha', nombre: 'Hacha de guerra', slot: 'arma', como: 'Abrí todas las puertas de la práctica.' },
  { id: 'capa', nombre: 'Capa', slot: 'espalda', como: `Vencé al jefe: Examen 1 con ${MIN_EXAMEN}/100 o más.` },
  { id: 'espadafuego', nombre: 'Espada de fuego', slot: 'arma', como: `Premio mayor: sacate ${MIN_FUEGO}/100 o más en el Examen 1.` },
]

// Objetos que corresponden hoy. puertas: [true/false] de las puertas de la práctica (sin el jefe);
// examen: puntaje 0-100 o null.
export function objetosGanados({ puertas = [], examen = null }) {
  const total = puertas.length, hechas = puertas.filter(Boolean).length
  const g = []
  if (hechas >= 1) g.push('casco')
  if (total > 0 && hechas >= Math.ceil((total * 2) / 3)) g.push('escudo')
  if (total > 0 && hechas === total) g.push('hacha')
  if (examen !== null && examen >= MIN_EXAMEN) g.push('capa')
  if (examen !== null && examen >= MIN_FUEGO) g.push('espadafuego')
  return g
}

// Se pone un objeto: si otro ocupa el mismo lugar del cuerpo, se lo saca. Devuelve null si ya se llevan MAX_PUESTOS.
export function ponerObjeto(puestos, id) {
  const slot = OBJETOS.find((o) => o.id === id)?.slot
  if (!slot) return puestos
  const libres = puestos.filter((p) => p !== id && OBJETOS.find((o) => o.id === p)?.slot !== slot)
  return libres.length >= MAX_PUESTOS ? null : [...libres, id]
}

// Lo guardado por una versión anterior: la gorra pasó a ser el casco, la corona pasó a ser la espada de fuego y la espada común, el hacha; la bufanda y los anteojos se retiraron (se descartan solos).
export function migrarObjetos(guardado) {
  const ids = new Set(OBJETOS.map((o) => o.id))
  const viejo = { gorra: 'casco', corona: 'espadafuego', espada: 'hacha' } // la corona pasó a ser la espada de fuego y la espada común, el hacha (mismo puntaje)
  const limpio = (lista) => [...new Set((Array.isArray(lista) ? lista : []).map((id) => viejo[id] || id).filter((id) => ids.has(id)))]
  // un solo objeto por lugar del cuerpo: si quedaron el hacha y la espada de fuego, gana la última
  const porLugar = (lista) => { const m = new Map(); lista.forEach((id) => m.set(OBJETOS.find((o) => o.id === id).slot, id)); return [...m.values()] }
  return { ganados: limpio(guardado?.ganados), puestos: porLugar(limpio(guardado?.puestos)).slice(0, MAX_PUESTOS) }
}
