// Modo aventura: lo que cambia de un curso a otro (escenario, suelo, guardianes y jefe). Todo lo demás —héroe, objetos, reglas, puntaje—
// es igual para todos. Para sumar un curso: preparar sus láminas con `scripts/preparar_laminas.py` (ver README.md) y agregar una entrada
// en CURSOS_JUEGO. Un curso que no figura acá no tiene modo aventura: su dirección `#/intensificacion/N/…/juego` muestra la página común.
// `estilo: 'lateral'` (1.º, 2.º, 3.º, 5.º y 6.º) cambia el mapa de vista desde arriba por una plataforma de costado (lateral.js); sin él, el mapa es el de siempre.
// Este archivo no importa nada del juego (lo usan mapa.js, sprites.js y la ruta), así no hay ciclos.

// Colores del suelo, que se pinta por código. pasto = piso en tres tonos; mancha = motas del piso; camino = senda central (base, oscuro, claro);
// destellos = el brillito que aparece de vez en cuando (flores en el bosque, cristales en la cueva).
export const SUELO_BOSQUE = { pasto: ['#86c06c', '#7fb866', '#8ac671'], mancha: '#6aa355', camino: '#d8b97f', caminoOsc: '#c19f63', caminoClaro: '#e6cd9c', destellos: ['#ffffff', '#ffd84a'] }
// Sacados del mapa de referencia de la cueva (azul grisáceo oscuro, senda marrón).
export const SUELO_CUEVA = { pasto: ['#344358', '#394a5e', '#2f3d52'], mancha: '#29364b', camino: '#76614c', caminoOsc: '#594537', caminoClaro: '#947e63', destellos: ['#bfe9ff', '#a98cff'] }
// Pantano encantado (3.º): verde oliva oscuro, un poco más claro que el follaje de los árboles para que se separen; senda de barro.
export const SUELO_PANTANO = { pasto: ['#3d5a45', '#41604a', '#385540'], mancha: '#2f4a38', camino: '#6e5a3c', caminoOsc: '#574630', caminoClaro: '#8a7350', destellos: ['#f3ffb0', '#ffe680'] }
// Volcán (5.º): ceniza gris violácea, más clara que el basalto y las rejas (que son casi negros) para que se destaquen; senda de roca enfriada
// con brasas.
// Nieve (6.º): blanco azulado con senda gris clara.
export const SUELO_NIEVE = { pasto: ['#dce8f2', '#e4eef6', '#d4e2ee'], mancha: '#c3d5e6', camino: '#b9c0c9', caminoOsc: '#a2aab6', caminoClaro: '#d0d6de', destellos: ['#ffffff', '#7fc8f0'] }
export const SUELO_VOLCAN = { pasto: ['#4d4a52', '#524f58', '#48454e'], mancha: '#3a373f', camino: '#6d4f40', caminoOsc: '#523a30', caminoClaro: '#a0603a', destellos: ['#ffb347', '#ff6a2b'] }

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

// Pantano encantado (3.º): seis comunes (la práctica más larga tiene 6 ejercicios) y el jefe en la fila 6.
const GUARDIANES_3 = [
  { id: 'rana', nombre: 'Rana venenosa', fila: 0, f: true },
  { id: 'cocodrilo', nombre: 'Cocodrilo', fila: 1 },
  { id: 'bruja', nombre: 'Bruja del pantano', fila: 2, f: true },
  { id: 'hongo', nombre: 'Hongo gigante', fila: 3 },
  { id: 'planta', nombre: 'Planta carnívora', fila: 4, f: true },
  { id: 'barro', nombre: 'Hombre de barro', fila: 5 },
]
const JEFE_3 = { id: 'jefe', nombre: 'Hidra', fila: 6, f: true }

// Volcán (5.º, secciones A y B): seis comunes y el jefe en la fila 6.
const GUARDIANES_5 = [
  { id: 'diablillo', nombre: 'Diablillo', fila: 0 },
  { id: 'elemental', nombre: 'Elemental de fuego', fila: 1 },
  { id: 'salamandra', nombre: 'Salamandra de lava', fila: 2, f: true },
  { id: 'ciclope', nombre: 'Cíclope', fila: 3 },
  { id: 'gargola', nombre: 'Gárgola', fila: 4, f: true },
  { id: 'ave', nombre: 'Ave de fuego', fila: 5, f: true },
]
const JEFE_5 = { id: 'jefe', nombre: 'Dragón rojo', fila: 6 }

// Torre helada (6.º): nueve comunes y el jefe en la fila 9.
const GUARDIANES_6 = [
  { id: 'yeti', nombre: 'Yeti', fila: 0 },
  { id: 'lobohielo', nombre: 'Lobo de hielo', fila: 1 },
  { id: 'fantasma', nombre: 'Fantasma helado', fila: 2 },
  { id: 'escarcha', nombre: 'Elemental de escarcha', fila: 3 },
  { id: 'oso', nombre: 'Guerrero oso polar', fila: 4 },
  { id: 'buho', nombre: 'Búho nival', fila: 5 },
  { id: 'mago', nombre: 'Mago de hielo', fila: 6 },
  { id: 'caballero', nombre: 'Caballero de hielo', fila: 7 },
  { id: 'serpiente', nombre: 'Serpiente de escarcha', fila: 8, f: true },
]
const JEFE_6 = { id: 'jefe', nombre: 'Rey Lich', fila: 9 }

// Género gramatical del nombre, para que las frases digan «la Araña» y no «el Araña». Un guardián con `f: true` es femenino.
const FORMAS = { el: ['el', 'la'], El: ['El', 'La'], al: ['al', 'a la'], Al: ['Al', 'A la'], del: ['del', 'de la'], lo: ['lo', 'la'], vencido: ['vencido', 'vencida'] }
export const genero = (guardian, forma) => FORMAS[forma][guardian?.f ? 1 : 0]

// escenario: hoja de 4×2 objetos de 56 px (árbol/obstáculo, arbusto, roca, muro, puerta cerrada, puerta abierta, farol, cartel).
// villanos: hoja de guardianes. Debe haber al menos tantos guardianes comunes como puertas de práctica del cuatrimestre más largo del curso.
export const CURSOS_JUEGO = {
  1: { nombre: 'Bosque', escenario: 'escenario-1.png', villanos: 'villanos-1.png', heroe: 'heroe-hd.png', salto: 'heroe-salto.png', escala: 3, ambiente: 'bosque', estilo: 'lateral', suelo: SUELO_BOSQUE, guardianes: GUARDIANES_1, jefe: JEFE_1 },
  2: { nombre: 'Cueva de cristales', escenario: 'escenario-2.png', villanos: 'villanos-2.png', heroe: 'heroe-hd.png', salto: 'heroe-salto.png', escala: 3, ambiente: 'cueva', estilo: 'lateral', suelo: SUELO_CUEVA, guardianes: GUARDIANES_2, jefe: JEFE_2 },
  5: { nombre: 'Volcán', escenario: 'escenario-5.png', villanos: 'villanos-5.png', heroe: 'heroe-hd.png', salto: 'heroe-salto.png', escala: 3, ambiente: 'volcan', estilo: 'lateral', suelo: SUELO_VOLCAN, guardianes: GUARDIANES_5, jefe: JEFE_5 },
  6: { nombre: 'Torre helada', escenario: 'escenario-6.png', villanos: 'villanos-6.png', heroe: 'heroe-hd.png', salto: 'heroe-salto.png', escala: 3, ambiente: 'nieve', estilo: 'lateral', suelo: SUELO_NIEVE, guardianes: GUARDIANES_6, jefe: JEFE_6 },
  3: { nombre: 'Pantano encantado', escenario: 'escenario-3.png', villanos: 'villanos-3.png', heroe: 'heroe-hd.png', salto: 'heroe-salto.png', escala: 3, ambiente: 'pantano', estilo: 'lateral', suelo: SUELO_PANTANO, guardianes: GUARDIANES_3, jefe: JEFE_3 },
}

export const juegoDelCurso = (cursoId) => (Object.prototype.hasOwnProperty.call(CURSOS_JUEGO, String(cursoId)) ? CURSOS_JUEGO[String(cursoId)] : null)
export const cursoConJuego = (cursoId) => juegoDelCurso(cursoId) !== null
export const cursoJuegoNuevo = (cursoId) => juegoDelCurso(cursoId)?.estilo === 'lateral'

// ¿Quién ve el modo aventura? Los alumnos, solo si el administrador lo activó (Ajustes → Intensificación → Modo aventura, que
// guarda config/aventura). El docente y la cuenta de prueba lo ven siempre, para probarlo antes de abrirlo. Sin cuentas
// (la app sin Firebase) no hay nadie a quien ocultárselo.
export const aventuraVisible = ({ teacher = false, tester = false, aventura = false, cuentas = true } = {}) =>
  !cuentas || teacher === true || tester === true || aventura === true
