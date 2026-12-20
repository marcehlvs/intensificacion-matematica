// Video · 5.º año · 2.º cuatrimestre · Estadística: tabla de frecuencias (Sturges) y medidas de variabilidad.
// Como en el sitio: el desvío es poblacional (se divide por n). Ejercicios inventados, distintos de los de las prácticas.
const exigir = (ok, msg) => { if (!ok) throw new Error('Cuenta que no cierra: ' + msg) }
const dec = (x, d = 1) => (Math.round(x * 10 ** d) / 10 ** d).toString().replace('.', ',')

// Sturges: n = 40 datos, de 12 a 72
const S = { n: 40, min: 12, max: 72 }
S.kReal = 1 + 3.322 * Math.log10(S.n); S.k = Math.round(S.kReal); S.R = S.max - S.min; S.a = S.R / S.k
exigir(S.k === 6 && Math.abs(S.kReal - 6.32) < 0.01 && S.R === 60 && S.a === 10 && Number.isInteger(S.a), 'Sturges, rango y amplitud')

// Variabilidad: 2 ; 4 ; 4 ; 4 ; 5 ; 5 ; 7 ; 9
const V = { datos: [2, 4, 4, 4, 5, 5, 7, 9] }
V.n = V.datos.length; V.suma = V.datos.reduce((a, b) => a + b, 0); V.media = V.suma / V.n
V.sc = V.datos.reduce((a, x) => a + (x - V.media) ** 2, 0); V.varianza = V.sc / V.n; V.desvio = Math.sqrt(V.varianza); V.cv = (V.desvio / V.media) * 100
exigir(V.suma === 40 && V.media === 5 && V.sc === 32 && V.varianza === 4 && V.desvio === 2 && V.cv === 40, 'media, varianza, desvío y CV')

export const EXTRA = { S, V }

export default {
  id: '5to-cuatrimestre-2-estadistica',
  curso: '5', cuatrimestre: 2, grupo: 'Estadística',
  titulo: '5.º año · Estadística: Sturges y variabilidad',
  gancho: ['5.º año · Estadística:', 'frecuencias y variabilidad.'],
  temas: [
    {
      nombre: 'Tabla de frecuencias',
      regla: 'Con n datos, Sturges da la cantidad de clases k.',
      ojo: 'Ojo: redondeá k al entero más cercano.',
      filas: [
        ['k = 1 + 3,322 · log n'],
        ['R = máximo − mínimo'],
        ['a = R : k  (amplitud)'],
      ],
    },
    {
      nombre: 'Ejemplo con Sturges',
      regla: 'Calculá k, el rango y la amplitud, en ese orden.',
      ojo: null,
      contexto: `n = ${S.n} datos, el menor ${S.min} y el mayor ${S.max}`,
      filas: [
        [`k = 1 + 3,322 · log ${S.n} ≈ ${dec(S.kReal)} ≈ ${S.k}`],
        [`R = ${S.max} − ${S.min} = ${S.R}`],
        [`a = ${S.R} : ${S.k} = `, { h: [String(S.a)] }],
      ],
    },
    {
      nombre: 'Medidas de variabilidad',
      regla: 'Media, varianza y desvío: se divide por n.',
      ojo: 'Ojo: el desvío es poblacional: se divide por n.',
      filas: [
        ['Media = suma de datos : n'],
        ['Varianza = promedio de (dato − media)²'],
        ['Desvío = ', { r: ['varianza'] }],
        ['CV = desvío : media · 100'],
      ],
    },
    {
      nombre: 'Ejemplo de variabilidad',
      regla: 'Primero la media; después varianza, desvío y CV.',
      ojo: null,
      contexto: `Datos: ${V.datos.join(' ; ')}`,
      filas: [
        [`Media = ${V.suma} : ${V.n} = ${V.media}`],
        [`Varianza = ${V.sc} : ${V.n} = ${V.varianza}`],
        ['Desvío = ', { r: [String(V.varianza)] }, ` = ${V.desvio}`],
        [`CV = ${V.desvio} : ${V.media} · 100 = `, { h: [`${V.cv} %`] }],
      ],
    },
  ],
  cierre: { frase: ['Ordená los datos,', 'después calculá y comparás.'], invitacion: 'Ahora practicá en tu curso.' },
}
