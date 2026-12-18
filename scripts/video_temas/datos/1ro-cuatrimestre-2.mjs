// Video 2 · 1.º año · 2.º cuatrimestre. Ejercicios inventados (no son de ninguna práctica ni examen).
// Nodos de expresión (ver matematica.js): texto | { r: nodos } raíz | { f: [num, den] } fracción | { p: [base, exp] } potencia | { h: nodos } resaltado.
import { aCent, dec, miles, sumaAng, ang, frecuencias } from '../calc.mjs'

// Decimales: 8 − (3,2 − 1,7) · 2,4
const D = { a: aCent(8), b: aCent(3.2), c: aCent(1.7), d: aCent(2.4) }
const dParen = D.b - D.c, dProd = Math.round((dParen * D.d) / 100), dRes = D.a - dProd

// Porcentaje: buzo de $8400 con 25 % de descuento
const P = { precio: 8400, pct: 25 }
const pDesc = (P.precio * P.pct) / 100, pPaga = P.precio - pDesc

// Proporcionalidad inversa: 3 obreros tardan 10 días; con 6 obreros
const Q = { obreros: 3, dias: 10, nuevos: 6 }
const qK = Q.obreros * Q.dias, qDias = qK / Q.nuevos

// Ángulos: 15° 40′ 20″ + 20° 35′ 50″
const A = sumaAng([15, 40, 20], [20, 35, 50])

// Estadística: 10 estudiantes y su mascota
const E = frecuencias([['Perro', 5], ['Gato', 3], ['Pez', 2]])

export const EXTRA = { D, dParen, dProd, dRes, P, pDesc, pPaga, Q, qK, qDias, A, E }

export default {
  id: '1ro-cuatrimestre-2',
  curso: '1',
  cuatrimestre: 2,
  titulo: '1.º año · 2.º cuatrimestre: los 5 temas en 80 segundos',
  gancho: ['2.º cuatrimestre:', `${5} temas, ${5} reglas para recordar.`],
  temas: [
    {
      nombre: 'Decimales',
      regla: 'Orden: paréntesis, potencias, · y :, después + y −.',
      ojo: null,
      filas: [
        [`${dec(D.a)} − (${dec(D.b)} − ${dec(D.c)}) · ${dec(D.d)}`],
        [`= ${dec(D.a)} − ${dec(dParen)} · ${dec(D.d)}`],
        [`= ${dec(D.a)} − ${dec(dProd)} = `, { h: [dec(dRes)] }],
      ],
    },
    {
      nombre: 'Porcentaje',
      regla: 'Descuento: precio · porcentaje : 100. Después, restá.',
      ojo: 'Ojo: el descuento no es lo que pagás.',
      filas: [
        [`Descuento: ${miles(P.precio)} · ${P.pct} : 100 = $${miles(pDesc)}`],
        [`Pagás: ${miles(P.precio)} − ${miles(pDesc)} = `, { h: [`$${miles(pPaga)}`] }],
      ],
      contexto: `Buzo de $${miles(P.precio)} con ${P.pct}% de descuento`,
    },
    {
      nombre: 'Proporcionalidad',
      regla: 'En la inversa, el producto se mantiene constante.',
      ojo: null,
      filas: [
        [`${Q.obreros} obreros tardan ${Q.dias} días: ${Q.obreros} · ${Q.dias} = ${qK}`],
        [`Con ${Q.nuevos} obreros: ${qK} : ${Q.nuevos} = `, { h: [`${qDias} días`] }],
      ],
    },
    {
      nombre: 'Ángulos',
      regla: '60 segundos son 1 minuto. 60 minutos son 1 grado.',
      ojo: 'Ojo: se pasa de 60, no de 100.',
      filas: [
        [`${ang([15, 40, 20])} + ${ang([20, 35, 50])}`],
        [`= ${ang(A.crudo)}`],
        [`= `, { h: [ang(A.final)] }],
      ],
    },
    {
      nombre: 'Estadística',
      regla: 'Frecuencia: cuántas veces se repite cada dato.',
      ojo: null,
      tabla: {
        cabeza: ['Mascota', 'Frec. absoluta', 'Frec. relativa'],
        filas: E.filas.map((x) => [x.nombre, String(x.f), dec(Math.round((x.f * 100) / E.total))]),
        total: ['Total', String(E.total), E.sumaRel],
      },
    },
  ],
  cierre: { frase: ['Una regla clara', 'vale más que diez cuentas.'], invitacion: 'Ahora practicá en tu curso.' },
}
