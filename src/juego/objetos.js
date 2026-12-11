// Objetos del personaje del mapa: se ganan jugando y se pueden poner o sacar. Solo afectan al dibujo del héroe del juego.
// Cada pieza es un rectángulo [x, y, ancho, alto, color] en la celda de 40×40 del héroe.
// Vistas: f = de frente, b = de espaldas, s = de costado (mira a la izquierda; la derecha es el espejo).
// «atras» se dibuja antes del héroe y «sobre» después. Las piezas con cabeza:true suben 1 px en los pasos de costado.
export const MIN_EXAMEN = 70 // mismo mínimo que usa el juego para aprobar
export const MIN_CORONA = 90
export const MAX_PUESTOS = 3 // más que eso lo disfraza demasiado

const AZ = '#2f5fd0', AZD = '#1d3a8a', BL = '#ffffff', L = '#bfe6ff', M = '#141a2b'
const G = '#ffc531', GD = '#b97a00', RJ = '#c4263f', RJD = '#8f1f33', FO = '#e0a526'
const AC = '#d9e2ef', ACD = '#8a98b0', MA = '#8a5a2b', MAD = '#5b3a1a'

// Marco de un lente: contorno oscuro y vidrio claro.
const lente = (x, y, w, h) => [[x - 1, y - 1, w + 2, h + 2, M], [x, y, w, h, L]]

export const PIEZAS = {
  // Casco moderno de cara abierta: cubre la cabeza y las orejas, deja ver el rostro.
  casco: {
    cabeza: true,
    f: { sobre: [[17, 5, 8, 1, AZ], [15, 6, 12, 1, AZ], [13, 7, 15, 3, AZ], [13, 10, 15, 1, AZD], [19, 5, 3, 5, BL], [13, 11, 2, 7, AZ], [26, 11, 2, 7, AZ], [14, 18, 1, 3, M], [26, 18, 1, 3, M]] },
    b: { sobre: [[17, 5, 8, 1, AZ], [15, 6, 12, 1, AZ], [13, 7, 15, 7, AZ], [13, 14, 15, 1, AZD], [19, 5, 3, 9, BL]] },
    s: { sobre: [[16, 5, 7, 1, AZ], [14, 6, 11, 1, AZ], [13, 7, 13, 3, AZ], [11, 10, 5, 1, AZD], [18, 5, 2, 5, BL], [19, 10, 7, 8, AZ], [22, 18, 1, 3, M]] },
  },
  corona: {
    cabeza: true,
    f: { sobre: [[15, 5, 11, 2, G], [15, 3, 2, 2, G], [19, 2, 3, 3, G], [24, 3, 2, 2, G], [15, 6, 11, 1, GD], [20, 5, 1, 1, RJ]] },
    b: { sobre: [[15, 5, 11, 2, G], [15, 3, 2, 2, G], [19, 2, 3, 3, G], [24, 3, 2, 2, G], [15, 6, 11, 1, GD]] },
    s: { sobre: [[15, 5, 9, 2, G], [15, 3, 2, 2, G], [18, 2, 3, 3, G], [22, 3, 2, 2, G], [15, 6, 9, 1, GD]] },
  },
  anteojos: {
    cabeza: true,
    f: { sobre: [...lente(16, 15, 4, 3), ...lente(21, 15, 4, 3), [20, 15, 1, 1, M]] },
    b: { sobre: [] },
    s: { sobre: [...lente(13, 15, 4, 3), [18, 14, 6, 1, M]] },
  },
  // Escudo en el brazo izquierdo del personaje (a la derecha de la pantalla, de frente).
  escudo: {
    f: { sobre: [[27, 25, 7, 9, AZD], [28, 26, 5, 7, AZ], [30, 27, 1, 5, G], [29, 29, 3, 1, G], [28, 34, 5, 1, AZD], [29, 35, 3, 1, AZD]] },
    b: { sobre: [[6, 25, 7, 9, MAD], [7, 26, 5, 7, MA], [8, 28, 3, 1, MAD], [7, 34, 5, 1, MAD], [8, 35, 3, 1, MAD]] },
    s: { sobre: [[15, 24, 6, 9, AZD], [16, 25, 4, 7, AZ], [17, 26, 1, 5, G], [16, 28, 3, 1, G], [16, 33, 4, 1, AZD], [17, 34, 2, 1, AZD]] },
  },
  // Espada en la mano derecha del personaje (a la izquierda de la pantalla, de frente).
  espada: {
    f: { sobre: [[11, 14, 2, 14, AC], [11, 14, 1, 14, ACD], [11, 13, 2, 1, AC], [9, 28, 6, 1, G], [11, 29, 2, 3, MA], [11, 32, 2, 1, G]] },
    b: { sobre: [[27, 14, 2, 14, AC], [28, 14, 1, 14, ACD], [27, 13, 2, 1, AC], [25, 28, 6, 1, G], [27, 29, 2, 3, MA], [27, 32, 2, 1, G]] },
    s: { sobre: [[3, 27, 11, 2, AC], [3, 28, 11, 1, ACD], [14, 25, 1, 6, G]] },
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
  { id: 'anteojos', nombre: 'Anteojos de sabio', slot: 'cara', como: 'Superá 2 puertas y abrí los cofres de repaso que te aparezcan.' },
  { id: 'escudo', nombre: 'Escudo', slot: 'escudo', como: 'Superá dos tercios de las puertas de la práctica.' },
  { id: 'espada', nombre: 'Espada', slot: 'espada', como: 'Abrí todas las puertas de la práctica.' },
  { id: 'capa', nombre: 'Capa', slot: 'espalda', como: `Vencé al jefe: Examen 1 con ${MIN_EXAMEN}/100 o más.` },
  { id: 'corona', nombre: 'Corona', slot: 'cabeza', como: `Sacate ${MIN_CORONA}/100 o más en el Examen 1.` },
]

// Objetos que corresponden hoy. puertas: [true/false] de las puertas de la práctica (sin el jefe);
// cofres: los de repaso de las puertas superadas; abiertos: n de los cofres ya abiertos; examen: puntaje 0-100 o null.
export function objetosGanados({ puertas = [], cofres = [], abiertos = [], examen = null }) {
  const total = puertas.length, hechas = puertas.filter(Boolean).length
  const cofresPendientes = cofres.some((c) => puertas[c.i] && !abiertos.includes(String(c.n)))
  const g = []
  if (hechas >= 1) g.push('casco')
  if (total > 0 && hechas >= Math.min(2, total) && !cofresPendientes) g.push('anteojos')
  if (total > 0 && hechas >= Math.ceil((total * 2) / 3)) g.push('escudo')
  if (total > 0 && hechas === total) g.push('espada')
  if (examen !== null && examen >= MIN_EXAMEN) g.push('capa')
  if (examen !== null && examen >= MIN_CORONA) g.push('corona')
  return g
}

// Se pone un objeto: si otro ocupa el mismo lugar del cuerpo, se lo saca. Devuelve null si ya se llevan MAX_PUESTOS.
export function ponerObjeto(puestos, id) {
  const slot = OBJETOS.find((o) => o.id === id)?.slot
  if (!slot) return puestos
  const libres = puestos.filter((p) => p !== id && OBJETOS.find((o) => o.id === p)?.slot !== slot)
  return libres.length >= MAX_PUESTOS ? null : [...libres, id]
}

// Lo guardado por una versión anterior: la gorra pasó a ser el casco y la bufanda se retiró.
export function migrarObjetos(guardado) {
  const ids = new Set(OBJETOS.map((o) => o.id))
  const limpio = (lista) => [...new Set((Array.isArray(lista) ? lista : []).map((id) => (id === 'gorra' ? 'casco' : id)).filter((id) => ids.has(id)))]
  return { ganados: limpio(guardado?.ganados), puestos: limpio(guardado?.puestos).slice(0, MAX_PUESTOS) }
}
