// Video 1 · 1.º año · 1.er cuatrimestre. Ejercicios inventados (no son de ninguna práctica ni examen).
// Nodos de expresión (ver matematica.js): texto | { r: nodos } raíz | { f: [num, den] } fracción | { p: [base, exp] } potencia | { h: nodos } resaltado.
// Todo número que se dibuja sale de las cuentas de abajo (calc.mjs); si una cuenta no cierra, el archivo falla al cargar.
import { mcd, mcm, factorizar, combinar, valorFactores, dividirFracc } from '../calc.mjs'

const exigir = (ok, msg) => { if (!ok) throw new Error('Cuenta que no cierra: ' + msg) }
// Producto de factores primos como nodos: 2² · 3 · 5
const nodosFactores = (f) => f.flatMap(([p, e], i) => [...(i ? [' · '] : []), e === 1 ? String(p) : { p: [String(p), String(e)] }])

// Potenciación y radicación: √5 · √20 = √(5 · 20) = √100 = 10
const R = { a: 5, b: 20 }
R.prod = R.a * R.b; R.raiz = Math.sqrt(R.prod)
exigir(Number.isInteger(R.raiz) && Math.abs(Math.sqrt(R.a) * Math.sqrt(R.b) - R.raiz) < 1e-9, 'raíz del producto')

// M.C.M. y D.C.M.: 20 y 30
const M = { a: 20, b: 30 }
M.fa = factorizar(M.a); M.fb = factorizar(M.b)
M.fMcm = combinar(M.fa, M.fb, 'mcm'); M.fDcm = combinar(M.fa, M.fb, 'dcm')
M.mcm = valorFactores(M.fMcm); M.dcm = valorFactores(M.fDcm)
exigir(M.mcm === mcm(M.a, M.b) && M.dcm === mcd(M.a, M.b), 'M.C.M. y D.C.M.')

// Racionales: 2/3 : 4/9
const Q = { x: [2, 3], y: [4, 9] }
Q.r = dividirFracc(Q.x, Q.y)
exigir(Q.r.num === 18 && Q.r.den === 12 && Q.r.final[0] * Q.r.den === Q.r.num * Q.r.final[1], 'producto cruzado')
exigir(Q.r.final.join('/') === '3/2', 'fracción simplificada')

// Problemas: 40 figuritas y 56 caramelos, sin que sobre nada
const P = { fig: 40, car: 56 }
P.dcm = mcd(P.fig, P.car); P.xFig = P.fig / P.dcm; P.xCar = P.car / P.dcm
P.ff = factorizar(P.fig); P.fc = factorizar(P.car)
exigir(valorFactores(combinar(P.ff, P.fc, 'dcm')) === P.dcm && P.fig % P.dcm === 0 && P.car % P.dcm === 0, 'reparto')

export const EXTRA = { R, M, Q, P }

export default {
  id: '1ro-cuatrimestre-1',
  curso: '1',
  cuatrimestre: 1,
  titulo: '1.º año · 1.er cuatrimestre: los 4 temas en 66 segundos',
  gancho: ['1.er cuatrimestre:', `${4} temas, ${4} reglas para recordar.`],
  temas: [
    {
      nombre: 'Potenciación y radicación',
      regla: 'La raíz de un producto es el producto de las raíces.',
      ojo: null,
      filas: [
        [{ r: [String(R.a)] }, ' · ', { r: [String(R.b)] }],
        ['= ', { r: [`${R.a} · ${R.b}`] }],
        ['= ', { r: [String(R.prod)] }, ' = ', { h: [String(R.raiz)] }],
      ],
    },
    {
      nombre: 'M.C.M. y D.C.M.',
      regla: 'M.C.M.: comunes y no comunes, mayor exponente. D.C.M.: solo comunes, menor exponente.',
      ojo: 'Ojo: el D.C.M. no incluye los factores que no se repiten.',
      resaltarTodas: true,
      filas: [
        [`${M.a} = `, ...nodosFactores(M.fa), `   y   ${M.b} = `, ...nodosFactores(M.fb)],
        ['M.C.M. = ', ...nodosFactores(M.fMcm), ' = ', { h: [String(M.mcm)] }],
        ['D.C.M. = ', ...nodosFactores(M.fDcm), ' = ', { h: [String(M.dcm)] }],
      ],
    },
    {
      nombre: 'Racionales',
      regla: 'Dividir fracciones es multiplicar por la inversa. Después, simplificá.',
      ojo: 'Ojo: se invierte la segunda fracción, no la primera.',
      filas: [
        [{ f: [String(Q.x[0]), String(Q.x[1])] }, ' : ', { f: [String(Q.y[0]), String(Q.y[1])] }, ' = ', { f: [String(Q.x[0]), String(Q.x[1])] }, ' · ', { f: [String(Q.r.inversa[0]), String(Q.r.inversa[1])] }],
        ['= ', { f: [String(Q.r.num), String(Q.r.den)] }, ' = ', { h: [{ f: [String(Q.r.final[0]), String(Q.r.final[1])] }] }],
      ],
    },
    {
      nombre: 'Problemas',
      regla: 'Repartir sin que sobre nada: usá el D.C.M. y dividí cada cantidad.',
      ojo: null,
      resaltarTodas: true,
      contexto: `${P.fig} figuritas y ${P.car} caramelos`,
      filas: [
        [`D.C.M. de ${P.fig} y ${P.car} = `, ...nodosFactores(combinar(P.ff, P.fc, 'dcm')), ' = ', { h: [String(P.dcm)] }, ' bolsas'],
        [`${P.fig} : ${P.dcm} = `, { h: [String(P.xFig)] }, ` figuritas   ${P.car} : ${P.dcm} = `, { h: [String(P.xCar)] }, ' caramelos'],
      ],
    },
  ],
  cierre: { frase: ['Elegí la regla', 'y después calculá.'], invitacion: 'Ahora practicá en tu curso.' },
}
