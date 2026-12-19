// Video · 2.º año · 2.º cuatrimestre (Ecuaciones · Inecuaciones · Función lineal · Estadística · Triángulos).
// Ejercicios inventados: no son de ninguna práctica ni examen. Todo número que se dibuja sale de las cuentas de abajo (calc.mjs).
import { resolverLineal, despejarDesigualdad, cumple, lineal, tablaFrecuencias } from '../calc.mjs'

const exigir = (ok, msg) => { if (!ok) throw new Error('Cuenta que no cierra: ' + msg) }
const dec = (x) => String(x).replace('.', ',')
const menos = (n) => (n < 0 ? `−${-n}` : String(n))

// Ecuaciones: 2(x + 3) − 5 = x + 9
const E = { k: 2, m: 3, r: 5, d: 9 }
E.eq = { a: E.k, b: E.k * E.m - E.r, c: 1, d: E.d }
E.x = resolverLineal(E.eq)
E.ladoIzq = E.k * (E.x + E.m) - E.r
exigir(E.ladoIzq === E.x + E.d, 'ecuación: no verifica al reemplazar')

// Inecuaciones: 5 − 2x > 11
const I = { b: 5, a: -2, d: 11, signo: '>' }
I.r = despejarDesigualdad(I)
exigir(cumple(I.signo, I.b + I.a * (I.r.x - 1), 11) === cumple(I.r.signo, I.r.x - 1, I.r.x) && cumple(I.signo, I.b + I.a * (I.r.x - 1), 11), 'inecuación: un valor de la solución no cumple')
exigir(!cumple(I.signo, I.b + I.a * I.r.x, 11), 'inecuación: el extremo no debe entrar')
exigir(!cumple(I.signo, I.b + I.a * (I.r.x + 1), 11), 'inecuación: un valor fuera de la solución cumple')

// Función lineal: y = 4x − 8
const F = { m: 4, b: -8 }
F.r = lineal(F.m, F.b)
exigir(F.r.en(F.r.raiz) === 0 && F.r.en(0) === F.b, 'función lineal')

// Estadística: goles en 10 partidos (valores 0, 1 y 2)
const S = { valores: [0, 1, 2], f: [2, 5, 3] }
S.t = tablaFrecuencias(S.f)
exigir(S.t.total === 10 && S.t.filas.at(-1).F === S.t.total && Math.abs(S.t.filas.reduce((s, x) => s + x.fr, 0) - 1) < 1e-9 && S.t.filas.reduce((s, x) => s + x.pct, 0) === 100, 'tabla de frecuencias')

export const EXTRA = { E, I, F, S }

export default {
  id: '2do-cuatrimestre-2',
  curso: '2',
  cuatrimestre: 2,
  titulo: '2.º año · 2.º cuatrimestre: los 5 temas en 97 segundos',
  gancho: ['2.º año · 2.º cuatrimestre:', '5 temas, 5 reglas para recordar.'],
  temas: [
    {
      nombre: 'Ecuaciones',
      regla: 'Despejá x: pasá lo que suma o resta al otro lado.',
      ojo: 'Ojo: verificá reemplazando en la ecuación original.',
      filas: [
        [`${E.k}(x + ${E.m}) − ${E.r} = x + ${E.d}`],
        [`${E.eq.a}x + ${E.eq.b} = x + ${E.d}`],
        [`x = ${E.x}`],
        [`Verifico: ${E.k} · ${E.x + E.m} − ${E.r} = ${E.ladoIzq} = ${E.x} + ${E.d}`],
        ['S = {', { h: [String(E.x)] }, '}'],
      ],
    },
    {
      nombre: 'Inecuaciones',
      regla: 'Igual que una ecuación, pero al dividir por un negativo se invierte el signo.',
      ojo: 'Ojo: con > o <, el extremo no entra: paréntesis.',
      filas: [
        [`${I.b} − 2x > ${I.d}`],
        [`−2x > ${I.d - I.b}`],
        [`x ${I.r.signo} ${menos(I.r.x)}   (se invierte el signo)`],
        ['S = ', { h: ['(−', { inf: true }, ` ; ${menos(I.r.x)})`] }],
      ],
    },
    {
      nombre: 'Función lineal',
      regla: 'y = mx + b: m es la pendiente, b la ordenada al origen.',
      ojo: 'Ojo: para la raíz, y = 0; para la ordenada, x = 0.',
      resaltarTodas: true,
      filas: [
        [`y = ${F.m}x − ${-F.b}`],
        [`Pendiente: ${F.m}.   Ordenada al origen: `, { h: [menos(F.r.ordenada)] }],
        [`Raíz: y = 0, entonces ${F.m}x = ${-F.b}`],
        ['x = ', { h: [String(F.r.raiz)] }],
      ],
    },
    {
      nombre: 'Estadística',
      regla: 'f: cuántas veces se repite cada dato. F: acumulada.',
      ojo: 'Ojo: fr = f : total y f % = fr · 100.',
      tabla: {
        pasos: [0, 0, 1, 2, 3], // columnas por paso; el total llega en el último
        cabeza: ['Goles', 'f', 'F', 'fr', 'f %'],
        filas: S.valores.map((v, i) => [String(v), String(S.t.filas[i].f), String(S.t.filas[i].F), dec(S.t.filas[i].fr), dec(S.t.filas[i].pct)]),
        total: ['Total', String(S.t.total), '—', '1', '100'],
      },
    },
    {
      nombre: 'Triángulos',
      regla: 'Baricentro: medianas. Incentro: bisectrices. Circuncentro: mediatrices. Ortocentro: alturas.',
      ojo: null,
      resaltarTodas: true,
      filas: [
        ['Inscripta: centro en el incentro.'],
        ['Radio: del incentro ', { h: ['al lado'] }, ' (perpendicular).'],
        ['Circunscripta: centro en el circuncentro.'],
        ['Radio: del circuncentro ', { h: ['a un vértice'] }, '.'],
      ],
    },
  ],
  cierre: { frase: ['Entendé la regla,', 'después calculá.'], invitacion: 'Ahora practicá en tu curso.' },
}
