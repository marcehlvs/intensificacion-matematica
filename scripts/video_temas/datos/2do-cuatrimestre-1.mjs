// Video · 2.º año · 1.er cuatrimestre. Ejercicios inventados (no son de ninguna práctica ni examen).
// Nodos de expresión (ver matematica.js): texto | { r } raíz | { f: [num, den] } fracción | { p: [base, exp] } potencia | { h: nodos } resaltado.
// Todo número que se dibuja sale de las cuentas de abajo; si una cuenta no cierra, el archivo falla al cargar.
import { mcm, mcd, miles } from '../calc.mjs'

const exigir = (ok, msg) => { if (!ok) throw new Error('Cuenta que no cierra: ' + msg) }
const ent = (n) => (n < 0 ? `−${-n}` : String(n))
const par = (n) => (n < 0 ? `(${ent(n)})` : ent(n))

// Enteros: 6 · (−3) + 20 : (−5)
const E = { a: 6, b: -3, c: 20, d: -5 }
E.p1 = E.a * E.b; E.p2 = E.c / E.d; E.res = E.p1 + E.p2
exigir(Number.isInteger(E.p2) && E.res === -22, 'enteros')

// Racionales: 3/4 − 1/6 + 1/3
const Q = { f: [[3, 4], [-1, 6], [1, 3]] }
Q.den = Q.f.reduce((m, [, d]) => mcm(m, d), 1)
Q.nums = Q.f.map(([n, d]) => n * (Q.den / d)); Q.num = Q.nums.reduce((s, x) => s + x, 0)
exigir(mcd(Math.abs(Q.num), Q.den) === 1 && Math.abs(Q.num / Q.den - (3 / 4 - 1 / 6 + 1 / 3)) < 1e-12, 'racionales')
const termFrac = (n, d, primero) => [primero ? (n < 0 ? '−' : '') : n < 0 ? ' − ' : ' + ', { f: [String(Math.abs(n)), String(d)] }]

// Sumas algebraicas: 12 − (5 − 9) + (−3), quitando paréntesis
const S = { a: 12, b: 5, c: 9, d: -3 }
S.sinPar = [S.a, -S.b, +S.c, S.d]; S.res = S.sinPar.reduce((s, x) => s + x, 0)
exigir(S.res === S.a - (S.b - S.c) + S.d && S.res === 13, 'sumas algebraicas')
const signado = (xs) => xs.map((x, i) => (i === 0 ? ent(x) : x < 0 ? ` − ${-x}` : ` + ${x}`)).join('')

// Expresiones algebraicas: 3x · (x − 2) + 4x²  →  7x² − 6x
const X = { k: 3, m: -2, q: 4 }
X.c2 = X.k + X.q; X.c1 = X.k * X.m
for (const x of [1, 2, 3, 5, 7]) exigir(X.k * x * (x + X.m) + X.q * x * x === X.c2 * x * x + X.c1 * x, 'expresión reducida')

// Notación científica: 45 300 000
const N = { n: 45300000 }
N.digitos = String(N.n).length; N.exp = N.digitos - 1; N.coef = String(N.n / 10 ** N.exp).replace('.', ',')
exigir(Math.abs(Number(N.coef.replace(',', '.')) * 10 ** N.exp - N.n) < 1e-6 && N.exp === 7, 'notación científica')

export const EXTRA = { E, Q, S, X, N }
const x2 = { p: ['x', '2'] }

export default {
  id: '2do-cuatrimestre-1',
  curso: '2',
  cuatrimestre: 1,
  titulo: '2.º año · 1.er cuatrimestre: los 5 temas en 80 segundos',
  gancho: ['2.º año · 1.er cuatrimestre:', `${5} temas, ${5} reglas para recordar.`],
  temas: [
    {
      nombre: 'Enteros',
      regla: 'Al multiplicar o dividir: signos iguales dan +, distintos dan −.',
      ojo: null,
      filas: [
        [`${E.a} · ${par(E.b)} + ${E.c} : ${par(E.d)}`],
        [`= ${ent(E.p1)} + ${par(E.p2)}`],
        ['= ', { h: [ent(E.res)] }],
      ],
    },
    {
      nombre: 'Racionales',
      regla: 'Igualá denominadores con el M.C.M. y sumá numeradores.',
      ojo: 'Ojo: el denominador común no se suma.',
      filas: [
        Q.f.flatMap(([n, d], i) => termFrac(n, d, i === 0)),
        ['= ', ...Q.f.flatMap((_, i) => termFrac(Q.nums[i], Q.den, i === 0))],
        ['= ', { h: [{ f: [String(Q.num), String(Q.den)] }] }],
      ],
    },
    {
      nombre: 'Sumas algebraicas',
      regla: 'Un menos delante del paréntesis cambia todos los signos de adentro.',
      ojo: 'Ojo: el − cambia también el 9, no solo el 5.',
      filas: [
        [`${S.a} − (${S.b} − ${S.c}) + ${par(S.d)}`],
        [`= ${signado(S.sinPar)}`],
        ['= ', { h: [ent(S.res)] }],
      ],
    },
    {
      nombre: 'Expresiones algebraicas',
      regla: 'Multiplicá cada término y sumá solo los términos semejantes.',
      ojo: 'Ojo: x · x es x², no 2x.',
      filas: [
        [`${X.k}x · (x − ${-X.m}) + ${X.q}`, x2],
        [`= ${X.k}`, x2, ` − ${-X.c1}x + ${X.q}`, x2],
        ['= ', { h: [`${X.c2}`, x2, ` − ${-X.c1}x`] }],
      ],
    },
    {
      nombre: 'Notación científica',
      regla: 'Un número entre 1 y 10, multiplicado por una potencia de 10.',
      ojo: null,
      filas: [
        [miles(N.n)],
        [`La coma se corre ${N.exp} lugares`],
        ['= ', { h: [`${N.coef} · `, { p: ['10', String(N.exp)] }] }],
      ],
    },
  ],
  cierre: { frase: ['Cuidá los signos', 'y revisá cada paso.'], invitacion: 'Ahora practicá en tu curso.' },
}
