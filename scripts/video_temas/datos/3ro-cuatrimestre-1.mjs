// Video · 3.er año · 1.er cuatrimestre. Ejercicios inventados (no son de ninguna práctica ni examen).
// Nodos de expresión (ver matematica.js): texto | { r: nodos } raíz | { f: [num, den] } fracción | { p: [base, exp] } potencia | { h: nodos } resaltado.
// Todo número que se dibuja sale de las cuentas de abajo; si una cuenta no cierra, el archivo falla al cargar.
const exigir = (ok, msg) => { if (!ok) throw new Error('Cuenta que no cierra: ' + msg) }
const p2 = (b) => ({ p: [b, '2'] })

// Cálculos combinados: 3² − (12 − 4) : 2 + √25
const C = { b: 3, a: 12, c: 4, d: 2, r: 25 }
C.pot = C.b ** 2; C.par = C.a - C.c; C.div = C.par / C.d; C.raiz = Math.sqrt(C.r); C.res = C.pot - C.div + C.raiz
exigir(Number.isInteger(C.div) && Number.isInteger(C.raiz) && C.res === 3 ** 2 - (12 - 4) / 2 + Math.sqrt(25) && C.res === 10, 'cálculos combinados')

// Ecuaciones: 3(x − 2) + 5 = 2x + 9  →  x = 10 (se verifica reemplazando)
const E = { k: 3, m: 2, s: 5, a: 2, b: 9 }
E.lado = E.s - E.k * E.m           // 3x − 1
E.x = E.b - E.lado                 // (2x + 9) − (−1) con x a la izquierda: x = 9 + 1
E.x = (E.b - E.lado) / (E.k - E.a)
exigir(E.x === 10 && E.k * (E.x - E.m) + E.s === E.a * E.x + E.b, 'ecuación (verificación)')

// Perímetro y área: trapecio rectángulo de bases 11 y 6, altura 12 y lado oblicuo 13 (cm)
const R = { B: 11, b: 6, h: 12, lado: 13 }
R.dif = R.B - R.b
R.per = R.B + R.b + R.h + R.lado; R.suma = R.B + R.b; R.area = (R.suma * R.h) / 2
exigir(R.dif ** 2 + R.h ** 2 === R.lado ** 2, 'trapecio rectángulo: el lado oblicuo es la hipotenusa (5, 12, 13)')
exigir(R.per === 42 && R.area === 102 && Number.isInteger(R.area), 'perímetro y área')

// Productos especiales: (x + 4)² = x² + 8x + 16
const B = { a: 4 }
B.doble = 2 * B.a; B.cuad = B.a ** 2
for (const x of [0, 1, 2, 5, 9]) exigir((x + B.a) ** 2 === x * x + B.doble * x + B.cuad, 'cuadrado del binomio')

// Recta numérica: √20 entre 4 y 5
const I = { n: 20 }
I.lo = Math.floor(Math.sqrt(I.n)); I.hi = I.lo + 1
exigir(I.lo ** 2 < I.n && I.n < I.hi ** 2 && Math.sqrt(I.lo ** 2) === I.lo, 'raíz entre cuadrados perfectos')

export const EXTRA = { C, E, R, B, I }

export default {
  id: '3ro-cuatrimestre-1',
  curso: '3',
  cuatrimestre: 1,
  titulo: '3.er año · 1.er cuatrimestre: los 5 temas en 82 segundos',
  gancho: ['3.er año · 1.er cuatrimestre:', `${5} temas, ${5} reglas para recordar.`],
  temas: [
    {
      nombre: 'Cálculos combinados',
      regla: 'Orden: paréntesis, potencias y raíces, · y :, después + y −.',
      ojo: 'Ojo: primero 8 : 2; recién después se resta.',
      filas: [
        [{ p: [String(C.b), '2'] }, ` − (${C.a} − ${C.c}) : ${C.d} + `, { r: [String(C.r)] }],
        [`= ${C.pot} − ${C.par} : ${C.d} + ${C.raiz}`],
        [`= ${C.pot} − ${C.div} + ${C.raiz} = `, { h: [String(C.res)] }],
      ],
    },
    {
      nombre: 'Ecuaciones',
      regla: 'Lo que suma pasa restando; lo que multiplica pasa dividiendo.',
      ojo: 'Ojo: el 3 multiplica a x y también al −2.',
      filas: [
        [`${E.k}(x − ${E.m}) + ${E.s} = ${E.a}x + ${E.b}`],
        [`${E.k}x − ${-E.lado} = ${E.a}x + ${E.b}`],
        ['x = ', { h: [String(E.x)] }],
      ],
    },
    {
      nombre: 'Perímetro y área',
      regla: 'Perímetro: suma de los lados. Área = (B + b) · h : 2.',
      ojo: 'Ojo: h es la altura, no el lado oblicuo.',
      resaltarTodas: true,
      contexto: `Trapecio rectángulo: B = ${R.B}, b = ${R.b}, h = ${R.h}, oblicuo = ${R.lado}.`,
      filas: [
        [`P = ${R.B} + ${R.b} + ${R.h} + ${R.lado} = `, { h: [`${R.per} cm`] }],
        [`A = (${R.B} + ${R.b}) · ${R.h} : 2`],
        [`A = ${R.suma} · ${R.h} : 2 = `, { h: [`${R.area} cm²`] }],
      ],
    },
    {
      nombre: 'Productos especiales',
      regla: 'Cuadrado de un binomio: (a + b)² = a² + 2ab + b².',
      ojo: 'Ojo: (x + 4)² no es x² + 16.',
      filas: [
        [{ p: [`(x + ${B.a})`, '2'] }],
        ['= ', p2('x'), ` + 2 · x · ${B.a} + `, { p: [String(B.a), '2'] }],
        ['= ', { h: [p2('x'), ` + ${B.doble}x + ${B.cuad}`] }],
      ],
    },
    {
      nombre: 'Recta numérica',
      regla: 'Ubicá la raíz entre los cuadrados perfectos más cercanos.',
      ojo: null,
      filas: [
        [{ r: [String(I.lo ** 2)] }, ' < ', { r: [String(I.n)] }, ' < ', { r: [String(I.hi ** 2)] }],
        [`${I.lo} < `, { r: [String(I.n)] }, ` < ${I.hi}`],
        [{ r: [String(I.n)] }, ' está entre ', { h: [`${I.lo} y ${I.hi}`] }],
      ],
    },
  ],
  cierre: { frase: ['Un paso por vez,', 'y siempre verificá.'], invitacion: 'Ahora practicá en tu curso.' },
}
