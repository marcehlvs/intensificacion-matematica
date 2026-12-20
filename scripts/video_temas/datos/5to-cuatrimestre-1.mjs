// Video · 5.º año · 1.er cuatrimestre (Ecuaciones con módulo · Función módulo · Ecuaciones exponenciales).
// El sitio agrupa los dos primeros en «Módulo: ecuaciones y funciones»; acá van en dos bloques para poder mostrar un ejemplo de cada uno.
// Ejercicios inventados: no son de ninguna práctica ni examen. Todo número que se dibuja sale de las cuentas de abajo.
const exigir = (ok, msg) => { if (!ok) throw new Error('Cuenta que no cierra: ' + msg) }
const m = (n) => (n < 0 ? `−${-n}` : String(n))

// Ecuación con módulo, por definición y por casos: |x + 3| = 8
const M = { c: 3, k: 8 }
M.cond = -M.c                                   // x + 3 ≥ 0  ⇔  x ≥ −3
M.x1 = M.k - M.c; M.x2 = -M.k - M.c             // caso +: x + 3 = 8 · caso −: −(x + 3) = 8
exigir(M.x1 >= M.cond && M.x2 < M.cond, 'cada solución cumple la condición de su caso')
exigir([M.x1, M.x2].every((x) => Math.abs(x + M.c) === M.k) && M.x1 === 5 && M.x2 === -11, 'ecuación con módulo (verificación)')

// Función módulo por partes: f(x) = 2|(2x − 1) − 3| + 1
const F = { a: 2, m: 2, p: 1, q: 3, b: 1 }
F.corte = (F.p + F.q) / F.m                      // (2x − 1) − 3 ≥ 0  ⇔  x ≥ 2
F.k1 = F.a * F.m; F.t1 = -F.a * (F.p + F.q) + F.b   // rama x ≥ 2: 4x − 7
F.k2 = -F.a * F.m; F.t2 = F.a * (F.p + F.q) + F.b   // rama x < 2: −4x + 9
const f = (x) => F.a * Math.abs((F.m * x - F.p) - F.q) + F.b
for (const x of [-5, -1, 0, 1, 1.5, 2, 3, 4.5, 7]) exigir(f(x) === (x >= F.corte ? F.k1 * x + F.t1 : F.k2 * x + F.t2), 'función por partes en x = ' + x)
exigir(F.corte === 2 && [F.k1, F.t1, F.k2, F.t2].join() === '4,-7,-4,9' && F.k1 * F.corte + F.t1 === F.k2 * F.corte + F.t2, 'función módulo: ramas y empalme')

// Ecuación exponencial: 3^(x+1) + 3^x = 36
const E = { base: 3, total: 36 }
E.factor = E.base + 1; E.potencia = E.total / E.factor
const xReal = Math.log(E.potencia) / Math.log(E.base); E.x = Math.round(xReal)
exigir(Number.isInteger(E.potencia) && Math.abs(xReal - E.x) < 1e-9 && E.x === 2 && E.base ** (2 + 1) + E.base ** 2 === E.total, 'ecuación exponencial (verificación)')

export const EXTRA = { M, F, E }
const pot = (b, e) => ({ p: [String(b), e] })

export default {
  id: '5to-cuatrimestre-1',
  curso: '5',
  cuatrimestre: 1,
  titulo: '5.º año · 1.er cuatrimestre: los 3 temas en 59 segundos',
  gancho: ['5.º año · 1.er cuatrimestre:', '3 temas, 3 reglas para recordar.'],
  temas: [
    {
      nombre: 'Ecuaciones con módulo',
      regla: '|A| se resuelve en dos casos: A ≥ 0 y A < 0.',
      ojo: 'Ojo: la solución debe cumplir la condición del caso.',
      filas: [
        [`|x + ${M.c}| = ${M.k}`],
        [`Si x ≥ −${M.c}: x + ${M.c} = ${M.k}, x = ${M.x1} (cumple)`],
        [`Si x < −${M.c}: −(x + ${M.c}) = ${M.k}, x = ${m(M.x2)} (cumple)`],
        ['S = {', { h: [`${m(M.x2)} ; ${M.x1}`] }, '}'],
      ],
    },
    {
      nombre: 'Función módulo',
      regla: 'Escribila por partes según el signo de lo de adentro.',
      ojo: 'Ojo: el cambio de signo no afecta al +1 de afuera.',
      filas: [
        [`f(x) = ${F.a}|(${F.m}x − ${F.p}) − ${F.q}| + ${F.b}`],
        [`x ≥ ${F.corte}: ${F.a}(${F.m}x − ${F.p + F.q}) + ${F.b} = ${F.k1}x − ${-F.t1}`],
        [`x < ${F.corte}: −${F.a}(${F.m}x − ${F.p + F.q}) + ${F.b} = ${m(F.k2)}x + ${F.t2}`],
        ['f(x) = ', { h: [`${F.k1}x − ${-F.t1} si x ≥ ${F.corte} ; ${m(F.k2)}x + ${F.t2} si x < ${F.corte}`] }],
      ],
    },
    {
      nombre: 'Ecuaciones exponenciales',
      regla: 'Factor común de la menor potencia; después igualá bases.',
      ojo: 'Ojo: sumar 1 al exponente multiplica la potencia por 3.',
      filas: [
        [pot(E.base, 'x + 1'), ' + ', pot(E.base, 'x'), ` = ${E.total}`],
        [pot(E.base, 'x'), ` · (${E.base} + 1) = ${E.total}`],
        [pot(E.base, 'x'), ` = ${E.potencia} = `, pot(E.base, '2')],
        ['x = ', { h: [String(E.x)] }],
      ],
    },
  ],
  cierre: { frase: ['Resolvé en casos', 'y verificá siempre.'], invitacion: 'Ahora practicá en tu curso.' },
}
