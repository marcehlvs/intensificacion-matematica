// Video · 5.º año · 2.º cuatrimestre · Funciones exponencial y logarítmica: estudio sencillo con gráfico.
// Ejercicios inventados: no son de ninguna práctica ni examen. Todo número que se dibuja sale de las cuentas de abajo.
const exigir = (ok, msg) => { if (!ok) throw new Error('Cuenta que no cierra: ' + msg) }
const sub = (b) => ({ b: ['log', String(b)] })
const pot = (b, e) => ({ p: [String(b), String(e)] })
const neg = (n) => (n < 0 ? `−${-n}` : String(n))

// Exponencial: f(x) = 2^x − 4
const X = { b: 2, k: -4 }
const fx = (x) => X.b ** x + X.k
X.raiz = Math.log(-X.k) / Math.log(X.b); X.y0 = fx(0); X.asintota = X.k; X.imagenDesde = X.k
exigir(Math.abs(X.raiz - 2) < 1e-12 && fx(2) === 0 && X.y0 === -3 && X.b > 1, 'exponencial: raíz y ordenada')
exigir(fx(-10) > X.k && fx(-10) - X.k < 0.01 && [-3, 0, 1, 2, 3].every((x, i, a) => i === 0 || fx(x) > fx(a[i - 1])), 'exponencial: asíntota y crecimiento')
X.raiz = Math.round(X.raiz)
exigir([-3, 0, 1.9].every((x) => fx(x) < 0) && [2.1, 3, 4].every((x) => fx(x) > 0), 'exponencial: signo')

// Logarítmica: f(x) = log₂ (x − 1)
const L = { b: 2, h: 1 }
const fl = (x) => Math.log(x - L.h) / Math.log(L.b)
L.raiz = L.h + 1
exigir(fl(L.raiz) === 0 && fl(1.5) < 0 && fl(3) > 0 && fl(8) > fl(4) && L.b > 1, 'logarítmica: raíz, signo y crecimiento')
exigir(!Number.isFinite(fl(0)) && !Number.isFinite(fl(1)) && fl(1.000001) < -15, 'logarítmica: dominio y asíntota vertical')

export const EXTRA = { X, L }

const gx = { fn: fx, x: [-3, 4], y: [-6, 8], asintota: { v: 'y', valor: X.asintota, etiqueta: `y = ${neg(X.asintota)}` } }
const gl = { fn: fl, x: [-1, 8], y: [-4, 4], asintota: { v: 'x', valor: L.h, etiqueta: `x = ${L.h}` } }

export default {
  id: '5to-cuatrimestre-2-funciones',
  curso: '5', cuatrimestre: 2, grupo: 'Función exponencial',
  titulo: '5.º año · Funciones exponencial y logarítmica',
  gancho: ['5.º año · Funciones:', 'exponencial y logarítmica.'],
  temas: [
    {
      nombre: 'Exponencial: dominio e imagen',
      regla: 'Sumar k a la exponencial mueve la asíntota a y = k.',
      ojo: null,
      grafico: { ...gx, curva: 0, asintota: { ...gx.asintota, paso: 2 } },
      filas: [
        [`f(x) = `, pot(X.b, 'x'), ` − ${-X.k}`],
        ['Dominio: ℝ'],
        [`Asíntota: y = ${neg(X.asintota)}`],
        [`Imagen: (${neg(X.imagenDesde)} ; ∞)`],
        [`Creciente (base ${X.b} > 1)`],
      ],
    },
    {
      nombre: 'Exponencial: ejes y signo',
      regla: 'Raíz: resolvé f(x) = 0. Ordenada: calculá f(0).',
      ojo: 'Ojo: la raíz es un valor de x; la ordenada, de y.',
      grafico: { ...gx, curvaYa: true, puntos: [
        { x: X.raiz, y: 0, etiqueta: `(${X.raiz} ; 0)`, paso: 1, dx: -6, dy: -44 },
        { x: 0, y: X.y0, etiqueta: `(0 ; ${neg(X.y0)})`, paso: 2, dx: 24, dy: 4, centro: false },
      ] },
      filas: [
        [`f(x) = `, pot(X.b, 'x'), ` − ${-X.k}`],
        [pot(X.b, 'x'), ` − ${-X.k} = 0: x = `, { h: [String(X.raiz)] }],
        [`f(0) = `, pot(X.b, 0), ` − ${-X.k} = `, { h: [neg(X.y0)] }],
        [`Positiva si x > ${X.raiz}`],
      ],
    },
    {
      nombre: 'Logarítmica: dominio e imagen',
      regla: 'Con base mayor que 1 crece; el argumento debe ser positivo.',
      ojo: null,
      grafico: { ...gl, curva: 0, asintota: { ...gl.asintota, paso: 2 } },
      filas: [
        [`f(x) = `, sub(L.b), ` (x − ${L.h})`],
        [`Dominio: x − ${L.h} > 0, x > ${L.h}`],
        [`Asíntota: x = ${L.h}`],
        ['Imagen: ℝ'],
        [`Creciente (base ${L.b} > 1)`],
      ],
    },
    {
      nombre: 'Logarítmica: ejes y signo',
      regla: 'Raíz: f(x) = 0. Ordenada: f(0), si 0 está en el dominio.',
      ojo: 'Ojo: x = 0 no está en el dominio: no hay ordenada.',
      grafico: { ...gl, curvaYa: true, puntos: [{ x: L.raiz, y: 0, etiqueta: `(${L.raiz} ; 0)`, paso: 1, dx: 22, dy: -38, centro: false }] },
      filas: [
        [`f(x) = `, sub(L.b), ` (x − ${L.h})`],
        [`x − ${L.h} = 1: x = `, { h: [String(L.raiz)] }],
        ['Ordenada: no existe'],
        [`Positiva si x > ${L.raiz}`],
      ],
    },
  ],
  cierre: { frase: ['Graficá con los puntos clave:', 'asíntota, raíz y ordenada.'], invitacion: 'Ahora practicá en tu curso.' },
}
