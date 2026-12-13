// Modo aventura: lo que cambia de un curso a otro (escenario, suelo, guardianes y jefe). Todo lo demás —héroe, objetos, reglas, puntaje—
// es igual para todos. Para sumar un curso: preparar sus láminas con `scripts/preparar_laminas.py` (ver JUEGO.md) y agregar una entrada
// en CURSOS_JUEGO. Un curso que no figura acá no tiene modo aventura: su dirección `#/intensificacion/N/…/juego` muestra la página común.
// Este archivo no importa nada del juego (lo usan mapa.js, sprites.js y la ruta), así no hay ciclos.

// Colores del suelo, que se pinta por código. pasto = piso en tres tonos; mancha = motas del piso; camino = senda central (base, oscuro, claro);
// destellos = el brillito que aparece de vez en cuando (flores en el bosque, cristales en la cueva).
export const SUELO_BOSQUE = { pasto: ['#86c06c', '#7fb866', '#8ac671'], mancha: '#6aa355', camino: '#d8b97f', caminoOsc: '#c19f63', caminoClaro: '#e6cd9c', destellos: ['#ffffff', '#ffd84a'] }
// Sacados del mapa de referencia de la cueva (azul grisáceo oscuro, senda marrón).
export const SUELO_CUEVA = { pasto: ['#344358', '#394a5e', '#2f3d52'], mancha: '#29364b', camino: '#76614c', caminoOsc: '#594537', caminoClaro: '#947e63', destellos: ['#bfe9ff', '#a98cff'] }

// Hoja de guardianes: una fila por personaje y 6 poses (parado A y B, ataque, golpeado, aturdido, vencido).
// 1.º conserva su hoja original, donde el jefe está en la fila 3; los cursos nuevos usan filas 0…n-1 para los comunes y n para el jefe.
const GUARDIANES_1 = [
  { id: 'viscoso', nombre: 'Viscoso', fila: 0 },
  { id: 'hechicero', nombre: 'Hechicero', fila: 1 },
  { id: 'golem', nombre: 'Golem', fila: 2 },
  { id: 'lobo', nombre: 'Hombre lobo', fila: 4 },
  { id: 'momia', nombre: 'Momia', fila: 5, f: true },
]
const JEFE_1 = { id: 'jefe', nombre: 'Caballero Oscuro', fila: 3 }

// Cueva de cristales (2.º): una fila por puerta en el orden del recorrido; el jefe, en la fila 5.
const GUARDIANES_2 = [
  { id: 'murcielago', nombre: 'Murciélago', fila: 0 },
  { id: 'arana', nombre: 'Araña', fila: 1, f: true },
  { id: 'esqueleto', nombre: 'Esqueleto minero', fila: 2 },
  { id: 'escorpion', nombre: 'Escorpión de cristal', fila: 3 },
  { id: 'trol', nombre: 'Trol', fila: 4 },
]
const JEFE_2 = { id: 'jefe', nombre: 'Rey Minotauro', fila: 5 }

// Género gramatical del nombre, para que las frases digan «la Araña» y no «el Araña». Un guardián con `f: true` es femenino.
const FORMAS = { el: ['el', 'la'], El: ['El', 'La'], al: ['al', 'a la'], Al: ['Al', 'A la'], del: ['del', 'de la'], lo: ['lo', 'la'], vencido: ['vencido', 'vencida'] }
export const genero = (guardian, forma) => FORMAS[forma][guardian?.f ? 1 : 0]

// escenario: hoja de 4×2 objetos de 56 px (árbol/obstáculo, arbusto, roca, muro, puerta cerrada, puerta abierta, farol, cartel).
// villanos: hoja de guardianes. Debe haber al menos tantos guardianes comunes como puertas de práctica del cuatrimestre más largo del curso.
export const CURSOS_JUEGO = {
  1: { nombre: 'Bosque', escenario: 'escenario.png', villanos: 'villanos.png', suelo: SUELO_BOSQUE, guardianes: GUARDIANES_1, jefe: JEFE_1 },
  2: { nombre: 'Cueva de cristales', escenario: 'escenario-2.png', villanos: 'villanos-2.png', suelo: SUELO_CUEVA, guardianes: GUARDIANES_2, jefe: JEFE_2 },
}

export const juegoDelCurso = (cursoId) => (Object.prototype.hasOwnProperty.call(CURSOS_JUEGO, String(cursoId)) ? CURSOS_JUEGO[String(cursoId)] : null)
export const cursoConJuego = (cursoId) => juegoDelCurso(cursoId) !== null
