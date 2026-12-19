// Video · 2.º año · 1.er cuatrimestre (Enteros · Racionales · Sumas algebraicas · Expresiones algebraicas · Notación científica).
// Ejercicios inventados: no son de ninguna práctica ni examen. Todo número que se dibuja sale de las cuentas de abajo (calc.mjs).
import { racional, sumaR, prodR, divR, potR, mcm, multPoli, evalPoli, distributiva, cientifica, conPuntos } from '../calc.mjs'

const exigir = (ok, msg) => { if (!ok) throw new Error('Cuenta que no cierra: ' + msg) }
const m = (n) => (n < 0 ? `−${-n}` : String(n)) // signo menos tipográfico
const fr = ([n, d]) => ({ f: [m(n), String(d)] })
// Polinomio en x como nodos: [[coef, grado], ...] → 2x³ + 7x² − 4x
const xp = (g) => (g === 0 ? [] : g === 1 ? ['x'] : [{ p: ['x', String(g)] }])
const poli = (ts) => ts.flatMap(([c, g], i) => [i ? (c < 0 ? ' − ' : ' + ') : (c < 0 ? '−' : ''), ...(Math.abs(c) === 1 && g > 0 ? [] : [String(Math.abs(c))]), ...xp(g)])

// Enteros: (−3)² − 2³ · 2 + 12 : (−4)
const A = { a: -3, b: 2, c: 12, d: -4 }
A.p1 = A.a ** 2; A.p2 = A.b ** 3; A.q = A.c / A.d; A.prod = A.p2 * 2; A.total = A.p1 - A.prod + A.q
exigir(Number.isInteger(A.q) && A.total === -10 && -(3 ** 2) !== A.a ** 2, 'enteros')

// Racionales: 2⁻² + 0,5 : 3
const Q = {}
Q.pot = potR([2, 1], -2); Q.dec = racional(5, 10); Q.cociente = divR(Q.dec, [3, 1])
const den = mcm(Q.pot[1], Q.cociente[1])
Q.a = [Q.pot[0] * (den / Q.pot[1]), den]; Q.b = [Q.cociente[0] * (den / Q.cociente[1]), den]
Q.total = sumaR(Q.pot, Q.cociente)
exigir(Q.pot.join() === '1,4' && Q.cociente.join() === '1,6' && Q.total.join() === '5,12' && Q.a[0] + Q.b[0] === 5 && Math.abs(2 ** -2 + 0.5 / 3 - 5 / 12) < 1e-12, 'racionales')

// Sumas algebraicas: 15 − (m + 4) − (6 − 10) = 9
const S = { a: 15, b: 4, c: 6, d: 10, e: 9 }
S.k = S.a - S.b - S.c + S.d // lo que queda sin m
S.m = S.k - S.e
exigir(S.a - (S.m + S.b) - (S.c - S.d) === S.e, 'sumas algebraicas: no verifica al reemplazar')

// Expresiones algebraicas: (2x² − x) · (x + 4)
const P = { p: { 2: 2, 1: -1 }, q: { 1: 1, 0: 4 } }
P.terminos = distributiva(P.p, P.q)
P.r = multPoli(P.p, P.q)
P.reducido = Object.entries(P.r).filter(([, c]) => c !== 0).sort((x, y) => y[0] - x[0]).map(([g, c]) => [c, +g])
exigir([-2, -1, 0, 1, 2, 3, 5].every((x) => evalPoli(P.r, x) === (2 * x * x - x) * (x + 4)) && P.reducido.join(';') === '2,3;7,2;-4,1', 'polinomios')

// Notación científica: una galaxia a 3.200.000 años luz
const N = { n: 3200000 }
N.sci = cientifica(N.n)
exigir(N.sci.coef === '3,2' && N.sci.exp === 6 && 3.2 * 10 ** 6 === N.n && String(N.n).length - 1 === N.sci.exp, 'notación científica')

export const EXTRA = { A, Q, S, P, N }

export default {
  id: '2do-cuatrimestre-1',
  curso: '2',
  cuatrimestre: 1,
  titulo: '2.º año · 1.er cuatrimestre: los 5 temas en 82 segundos',
  gancho: ['2.º año · 1.er cuatrimestre:', '5 temas, 5 reglas para recordar.'],
  temas: [
    {
      nombre: 'Enteros',
      regla: 'Primero potencias y raíces; después · y :; al final, + y −.',
      ojo: `Ojo: −3² = −9, pero (−3)² = ${A.p1}.`,
      filas: [
        [{ p: [`(${m(A.a)})`, '2'] }, ' − ', { p: [String(A.b), '3'] }, ` · 2 + ${A.c} : (${m(A.d)})`],
        [`${A.p1} − ${A.p2} · 2 + (${m(A.q)})`],
        [`${A.p1} − ${A.prod} − ${-A.q} = `, { h: [m(A.total)] }],
      ],
    },
    {
      nombre: 'Racionales',
      regla: 'Decimales a fracción. Exponente negativo: invertí la base.',
      ojo: 'Ojo: 2 elevado a −2 es 1/4, no −4.',
      filas: [
        [{ p: ['2', '−2'] }, ' + 0,5 : 3'],
        [fr(Q.pot), ' + ', fr(Q.dec), ' · ', fr([1, 3]), ' = ', fr(Q.pot), ' + ', fr(Q.cociente)],
        ['= ', fr(Q.a), ' + ', fr(Q.b), ' = ', { h: [fr(Q.total)] }],
      ],
    },
    {
      nombre: 'Sumas algebraicas',
      regla: 'Un signo − delante del paréntesis cambia el signo de todo lo de adentro.',
      ojo: `Ojo: −(${S.c} − ${S.d}) = −${S.c} + ${S.d}: cambian los dos signos.`,
      filas: [
        [`${S.a} − (m + ${S.b}) − (${S.c} − ${S.d}) = ${S.e}`],
        [`${S.a} − m − ${S.b} − ${S.c} + ${S.d} = ${S.e}`],
        [`${S.k} − m = ${S.e}`],
        ['m = ', { h: [String(S.m)] }],
      ],
    },
    {
      nombre: 'Expresiones algebraicas',
      regla: 'Distributiva: multiplicá cada término por cada término. Después, reducí.',
      ojo: `Ojo: sumá solo términos semejantes: ${P.terminos[1][0]}x² − x² = ${P.r[2]}x².`,
      filas: [
        ['(', ...poli([[2, 2], [-1, 1]]), ') · (', ...poli([[1, 1], [4, 0]]), ')'],
        poli(P.terminos),
        ['= ', { h: poli(P.reducido) }],
      ],
    },
    {
      nombre: 'Notación científica',
      regla: 'Un número entre 1 y 10 por una potencia de 10.',
      ojo: 'Ojo: el exponente es la cantidad de lugares que corrés la coma.',
      contexto: `Una galaxia está a ${conPuntos(N.n)} años luz.`,
      filas: [
        [`${conPuntos(N.n)} = ${N.sci.coef} · ${conPuntos(10 ** N.sci.exp)}`],
        ['= ', { h: [`${N.sci.coef} · `, { p: ['10', String(N.sci.exp)] }] }],
      ],
    },
  ],
  cierre: { frase: ['Entendé la regla,', 'después calculá.'], invitacion: 'Ahora practicá en tu curso.' },
}
