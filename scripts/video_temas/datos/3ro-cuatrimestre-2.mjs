// Video · 3.er año · 2.º cuatrimestre (Inecuaciones · Radicales · Sistemas · Ecuación de la recta · Estadística).
// Ejercicios inventados: no son de ninguna práctica ni examen. Todo número que se dibuja sale de las cuentas de abajo (calc.mjs).
import { desigualdadLineal, simplificarRaiz, sistema2, rectaPor, agrupada } from '../calc.mjs'

const exigir = (ok, msg) => { if (!ok) throw new Error('Cuenta que no cierra: ' + msg) }
const m = (n) => (n < 0 ? `−${-n}` : String(n))
const rz = (n) => ({ r: [String(n)] })

// Inecuaciones: 2 − 3(x − 1) < 5x − 11
const I = { k: 3, m1: 1, s: 2, c: 5, d: -11, signo: '<' }
I.a = -I.k; I.b = I.s + I.k * I.m1 // 2 − 3x + 3 = 5 − 3x
I.r = desigualdadLineal({ a: I.a, b: I.b, c: I.c, d: I.d, signo: I.signo })
const cumpleI = (x) => I.s - I.k * (x - I.m1) < I.c * x + I.d
exigir(I.r.A === -8 && I.r.B === -16 && I.r.x === 2 && I.r.signo === '>', 'inecuación')
exigir(cumpleI(3) && cumpleI(10) && !cumpleI(2) && !cumpleI(0), 'inecuación: el extremo no entra y los de afuera no cumplen')

// Radicales: √28 + 3√63 − √175
const R = { a: 28, b: 63, c: 175, k: 3 }
R.sa = simplificarRaiz(R.a); R.sb = simplificarRaiz(R.b); R.sc = simplificarRaiz(R.c)
R.t1 = R.sa.k; R.t2 = R.k * R.sb.k; R.t3 = R.sc.k; R.rad = R.sa.r
R.coef = R.t1 + R.t2 - R.t3
exigir(R.sa.r === 7 && R.sb.r === 7 && R.sc.r === 7 && R.coef === 6, 'radicales: mismo radicando')
exigir(Math.abs(Math.sqrt(R.a) + R.k * Math.sqrt(R.b) - Math.sqrt(R.c) - R.coef * Math.sqrt(7)) < 1e-9, 'radicales: valor')

// Sistemas por igualación: 3x + y = 7 ; x − y = 1
const S = { e1: [3, 1, 7], e2: [1, -1, 1] }
S.sol = sistema2(S.e1, S.e2)
exigir(S.sol.x === 2 && S.sol.y === 1, 'sistema')
// y = 7 − 3x ; y = x − 1  →  7 − 3x = x − 1  →  −4x = −8
exigir(7 - 3 * S.sol.x === S.sol.x - 1 && S.sol.y === S.sol.x - 1 && 3 * S.sol.x + S.sol.y === 7, 'sistema: igualación')

// Ecuación de la recta por (2 ; −1) y (4 ; 5)
const L = { p1: [2, -1], p2: [4, 5] }
L.r = rectaPor(L.p1, L.p2)
exigir(L.r.m === 3 && L.r.b === -7 && L.r.m * L.p2[0] + L.r.b === L.p2[1], 'recta')

// Estadística: minutos de lectura de 20 estudiantes
const E = { limites: [0, 20, 40, 60], f: [4, 8, 8] }
E.g = agrupada(E.limites, E.f)
E.menosDe40 = E.g.F[1]; E.pct40omas = (E.f[2] * 100) / E.g.n
exigir(E.g.n === 20 && E.g.suma === 680 && E.g.media === 34 && E.g.mediana === 35 && E.g.media < E.g.mediana, 'estadística: media y mediana')
exigir(E.menosDe40 === 12 && E.pct40omas === 40, 'estadística: respuestas')

export const EXTRA = { I, R, S, L, E }
const intervalo = (a, b) => `[${a} ; ${b})`

export default {
  id: '3ro-cuatrimestre-2',
  curso: '3',
  cuatrimestre: 2,
  titulo: '3.er año · 2.º cuatrimestre: los 5 temas en 102 segundos',
  gancho: ['3.er año · 2.º cuatrimestre:', '5 temas, 5 reglas para recordar.'],
  temas: [
    {
      nombre: 'Inecuaciones',
      regla: 'Se resuelve como una ecuación; al dividir por un negativo se invierte el signo.',
      ojo: 'Ojo: con menor o igual, el extremo entra: corchete.',
      filas: [
        [`${I.s} − ${I.k}(x − ${I.m1}) ${I.signo} ${I.c}x − ${-I.d}`],
        [`${I.b} − ${I.k}x ${I.signo} ${I.c}x − ${-I.d}`],
        [`${m(I.r.A)}x ${I.signo} ${m(I.r.B)}, entonces x ${I.r.signo} ${I.r.x}`],
        ['S = ', { h: [`(${I.r.x} ; +`, { inf: true }, ')'] }],
      ],
    },
    {
      nombre: 'Radicales',
      regla: 'Extraé del radicando el factor cuadrado y sumá los radicales semejantes.',
      ojo: 'Ojo: solo se suman radicales con el mismo radicando.',
      filas: [
        [rz(R.a), ` + ${R.k}`, rz(R.b), ' − ', rz(R.c)],
        [`${R.t1}`, rz(R.rad), ` + ${R.t2}`, rz(R.rad), ` − ${R.t3}`, rz(R.rad)],
        [`(${R.t1} + ${R.t2} − ${R.t3})`, rz(R.rad), ' = ', { h: [String(R.coef), rz(R.rad)] }],
      ],
    },
    {
      nombre: 'Sistemas',
      regla: 'Despejá la misma incógnita en las dos ecuaciones e igualá.',
      ojo: 'Ojo: con x hallada, reemplazala para hallar y.',
      resaltarTodas: true,
      filas: [
        [`${S.e1[0]}x + y = ${S.e1[2]}   y   x − y = ${S.e2[2]}`],
        [`y = ${S.e1[2]} − ${S.e1[0]}x   e   y = x − ${S.e2[2]}`],
        [`${S.e1[2]} − ${S.e1[0]}x = x − ${S.e2[2]}, entonces x = `, { h: [String(S.sol.x)] }],
        [`y = ${S.sol.x} − ${S.e2[2]} = `, { h: [String(S.sol.y)] }],
      ],
    },
    {
      nombre: 'Ecuación de la recta',
      regla: 'y = mx + b. Paralelas: misma pendiente. Perpendiculares: pendientes inversas y opuestas.',
      ojo: 'Ojo: restá las y y las x en el mismo orden.',
      contexto: `Recta por (${L.p1[0]} ; ${m(L.p1[1])}) y (${L.p2[0]} ; ${L.p2[1]}).`,
      filas: [
        [`m = (${L.p2[1]} − (${m(L.p1[1])})) : (${L.p2[0]} − ${L.p1[0]}) = ${L.r.m}`],
        [`${m(L.p1[1])} = ${L.r.m} · ${L.p1[0]} + b, entonces b = ${m(L.r.b)}`],
        ['y = ', { h: [`${L.r.m}x − ${-L.r.b}`] }],
      ],
    },
    {
      nombre: 'Estadística',
      regla: 'Marca: punto medio. Media: suma de (marca · f) : n.',
      ojo: 'Ojo: la media se divide por n = 20, no por 3 intervalos.',
      tabla: {
        pasos: [0, 0, 1, 2], // intervalo y f, después F, después la marca; el total llega al final
        cabeza: ['Minutos', 'f', 'F', 'Marca'],
        filas: E.f.map((x, i) => [intervalo(E.limites[i], E.limites[i + 1]), String(x), String(E.g.F[i]), String(E.g.marcas[i])]),
        total: ['Total', String(E.g.n), '—', '—'],
      },
      despues: [
        [`Menos de 40 min: F = `, { h: [String(E.menosDe40)] }, ' estudiantes'],
        [`40 min o más: ${E.f[2]} de ${E.g.n} = `, { h: [`${E.pct40omas} %`] }],
        [`Media ${E.g.suma} : ${E.g.n} = `, { h: [String(E.g.media)] }, '; mediana ', { h: [String(E.g.mediana)] }],
        ['La media es ', { h: ['menor'] }, ' que la mediana'],
      ],
    },
  ],
  cierre: { frase: ['Resolvé con orden', 'y revisá el resultado.'], invitacion: 'Ahora practicá en tu curso.' },
}
