// Video · 5.º año · 2.º cuatrimestre · Logaritmos: definición, propiedades y una ecuación resuelta con ellas.
// Ejercicios inventados: no son de ninguna práctica ni examen. Todo número que se dibuja sale de las cuentas de abajo.
const exigir = (ok, msg) => { if (!ok) throw new Error('Cuenta que no cierra: ' + msg) }
const lg = (b, x) => Math.round((Math.log(x) / Math.log(b)) * 1e9) / 1e9
const sub = (b) => ({ b: ['log', String(b)] })
const pot = (b, e) => ({ p: [String(b), String(e)] })

// Definición: log_b a = c significa b^c = a
const D = [[2, 8, 3], [3, 81, 4], [10, 1000, 3]]
D.forEach(([b, a, c]) => exigir(lg(b, a) === c && b ** c === a, `definición log${b} ${a}`))

// Propiedades, comprobadas con números (b = 2, a = 8, c = 4, n = 3)
const P = { b: 2, a: 8, c: 4, n: 3 }
exigir(lg(P.b, P.a * P.c) === lg(P.b, P.a) + lg(P.b, P.c), 'producto')
exigir(lg(P.b, P.a / P.c) === lg(P.b, P.a) - lg(P.b, P.c), 'cociente')
exigir(lg(P.b, P.a ** P.n) === P.n * lg(P.b, P.a), 'potencia')
exigir(lg(P.b, P.b) === 1 && lg(P.b, 1) === 0, 'log de la base y de 1')

// Ecuación: log₂ x + log₂ (x − 2) = 3  →  x · (x − 2) = 2³ = 8  →  x² − 2x − 8 = 0
const E = { b: 2, d: 2, r: 3 }
E.rhs = E.b ** E.r; E.p = -E.d; E.q = -E.rhs                      // x² − 2x − 8 = 0
E.disc = E.p * E.p - 4 * E.q; E.raiz = Math.sqrt(E.disc)
E.x1 = (-E.p + E.raiz) / 2; E.x2 = (-E.p - E.raiz) / 2
E.valida = [E.x1, E.x2].filter((x) => x > E.d)                       // dominio: x > 0 y x − 2 > 0, o sea x > 2
exigir(Number.isInteger(E.raiz) && E.x1 === 4 && E.x2 === -2 && E.valida.length === 1 && E.valida[0] === 4, 'ecuación: raíces y dominio')
exigir(lg(E.b, 4) + lg(E.b, 4 - E.d) === E.r, 'ecuación: verificación en x = 4')

export const EXTRA = { D, P, E }

export default {
  id: '5to-cuatrimestre-2-logaritmos',
  curso: '5', cuatrimestre: 2, grupo: 'Logaritmos',
  titulo: '5.º año · Logaritmos: definición, propiedades y una ecuación',
  gancho: ['5.º año · Logaritmos:', 'propiedades y una ecuación.'],
  temas: [
    {
      nombre: 'Definición',
      regla: 'El logaritmo es el exponente al que elevás la base.',
      ojo: null,
      filas: [
        [sub(2), ` 8 = 3 porque `, pot(2, 3), ' = 8'],
        [sub(3), ` 81 = 4 porque `, pot(3, 4), ' = 81'],
        ['log 1000 = ', { h: ['3'] }, ' porque ', pot(10, 3), ' = 1000'],
      ],
    },
    {
      nombre: 'Propiedades',
      regla: 'Producto, cociente y potencia: suma, resta y producto.',
      ojo: 'Ojo: log(a + b) no es log a + log b.',
      filas: [
        [sub('b'), ' (a · c) = ', sub('b'), ' a + ', sub('b'), ' c'],
        [sub('b'), ' (a : c) = ', sub('b'), ' a − ', sub('b'), ' c'],
        [sub('b'), ' (', pot('a', 'n'), ') = n · ', sub('b'), ' a'],
        [sub('b'), ' b = 1 ; ', sub('b'), ' 1 = 0'],
      ],
    },
    {
      nombre: 'Ecuación logarítmica',
      regla: 'Juntá logaritmos, pasá a exponencial y verificá.',
      ojo: 'Ojo: x = −2 no sirve: el argumento sería negativo.',
      filas: [
        [sub(E.b), ` x + `, sub(E.b), ` (x − ${E.d}) = ${E.r}`],
        [sub(E.b), ` [x · (x − ${E.d})] = ${E.r}`],
        [`x · (x − ${E.d}) = `, pot(E.b, E.r), ` = ${E.rhs}`],
        [pot('x', 2), ` − ${-E.p}x − ${-E.q} = 0: x = ${E.x1} o x = −${-E.x2}`],
        [`Dominio: x > ${E.d}. Solo `, { h: [`x = ${E.valida[0]}`] }],
      ],
    },
  ],
  cierre: { frase: ['Propiedades primero,', 'después verificá el dominio.'], invitacion: 'Ahora practicá en tu curso.' },
}
