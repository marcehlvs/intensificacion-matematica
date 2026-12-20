// Video · 5.º año · 2.º cuatrimestre · Combinatoria y probabilidad: tres preguntas para elegir la fórmula.
// Ejercicios inventados: no son de ninguna práctica ni examen. Todo número que se dibuja sale de las cuentas de abajo.
const exigir = (ok, msg) => { if (!ok) throw new Error('Cuenta que no cierra: ' + msg) }
const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1))
const pot = (b, e) => ({ p: [String(b), String(e)] })
const permutaciones = (s) => (s.length <= 1 ? [s] : [...s].flatMap((ch, i) => permutaciones(s.slice(0, i) + s.slice(i + 1)).map((r) => ch + r)))

// Permutaciones con repetición: anagramas de PAPA = 4! : (2! · 2!)
const A = { palabra: 'PAPA', n: 4, reps: [2, 2] }
A.num = fact(A.n); A.den = A.reps.reduce((t, r) => t * fact(r), 1); A.res = A.num / A.den
exigir(A.res === 6 && new Set(permutaciones(A.palabra)).size === A.res, 'anagramas de PAPA (conteo directo)')

// Variaciones: claves de 3 cifras distintas con los dígitos 1 a 6 = 6! : (6 − 3)!
const V = { n: 6, k: 3 }
V.res = fact(V.n) / fact(V.n - V.k)
exigir(V.res === 120 && V.res === 6 * 5 * 4, 'variaciones')

// Combinaciones y probabilidad: 3 de 6 personas (4 mujeres y 2 varones)
const C = { n: 6, k: 3, mu: 4 }
const comb = (n, k) => fact(n) / (fact(k) * fact(n - k))
C.posibles = comb(C.n, C.k); C.favorables = comb(C.mu, C.k)
C.mcd = (function g(a, b) { return b ? g(b, a % b) : a })(C.favorables, C.posibles)
C.simpN = C.favorables / C.mcd; C.simpD = C.posibles / C.mcd; C.p = C.favorables / C.posibles
exigir(C.posibles === 20 && C.favorables === 4 && C.simpN === 1 && C.simpD === 5 && C.p === 0.2, 'combinaciones y probabilidad')

export const EXTRA = { A, V, C }

export default {
  id: '5to-cuatrimestre-2-combinatoria',
  curso: '5', cuatrimestre: 2, grupo: 'Combinatoria y probabilidad',
  titulo: '5.º año · Combinatoria y probabilidad',
  gancho: ['5.º año · Combinatoria:', 'tres preguntas, una fórmula.'],
  temas: [
    {
      nombre: 'Elegí la fórmula',
      regla: 'Preguntate: ¿entran todos? ¿importa el orden? ¿se repite?',
      ojo: 'Ojo: si el orden no importa, es combinación.',
      filas: [
        ['Entran todos: P = n!'],
        ['Todos, con repetidos: P = n! : (a! · b!)'],
        ['Orden, sin repetir: V = n! : (n − k)!'],
        ['Orden, con repetición: VR = ', pot('n', 'k')],
        ['Sin orden: C = n! : (k! · (n − k)!)'],
      ],
    },
    {
      nombre: 'Permutaciones con repetición',
      regla: 'Si algunos se repiten, dividí por sus factoriales.',
      ojo: null,
      contexto: `Anagramas de ${A.palabra}: ${A.n} letras, la P y la A se repiten`,
      filas: [
        [`P = ${A.n}! : (${A.reps[0]}! · ${A.reps[1]}!)`],
        [`= ${A.num} : (${fact(A.reps[0])} · ${fact(A.reps[1])}) = ${A.num} : ${A.den}`],
        ['= ', { h: [String(A.res)] }],
      ],
    },
    {
      nombre: 'Variaciones',
      regla: 'Importa el orden y no se repite: V = n! : (n − k)!',
      ojo: 'Ojo: en V cada orden cuenta como una opción distinta.',
      contexto: `Claves de ${V.k} cifras distintas con los dígitos del 1 al ${V.n}`,
      filas: [
        [`V = ${V.n}! : (${V.n} − ${V.k})!`],
        [`= ${fact(V.n)} : ${fact(V.n - V.k)} = `, { h: [String(V.res)] }],
      ],
    },
    {
      nombre: 'Combinaciones y probabilidad',
      regla: 'Probabilidad: casos favorables : casos posibles.',
      ojo: null,
      contexto: `Elegís ${C.k} de ${C.n} personas: ${C.mu} mujeres y ${C.n - C.mu} varones`,
      filas: [
        [`Posibles: ${C.n}! : (${C.k}! · ${C.n - C.k}!) = ${C.posibles}`],
        [`Favorables: ${C.mu}! : (${C.k}! · ${C.mu - C.k}!) = ${C.favorables}`],
        ['P = ', { f: [String(C.favorables), String(C.posibles)] }, ' = ', { f: [String(C.simpN), String(C.simpD)] }, ' = ', { h: [String(C.p).replace('.', ',')] }],
      ],
    },
  ],
  cierre: { frase: ['Primero las tres preguntas,', 'después la fórmula.'], invitacion: 'Ahora practicá en tu curso.' },
}
