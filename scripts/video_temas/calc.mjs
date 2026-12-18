// Cuentas de los videos de temas. Todo número que se dibuja sale de acá: nada se escribe a mano.
// Los decimales se calculan en centésimas (enteros) para evitar errores de coma flotante.
const C = 100
export const aCent = (x) => Math.round(x * C)
export const dec = (cent) => {
  const neg = cent < 0, a = Math.abs(cent), e = Math.floor(a / C), f = a % C
  const s = f === 0 ? String(e) : `${e},${String(f).padStart(2, '0').replace(/0$/, '')}`
  return (neg ? '−' : '') + s
}
export const miles = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
// Ángulos [grados, minutos, segundos]: suma con acarreo (60 s = 1 min, 60 min = 1 grado).
export const sumaAng = (a, b) => {
  const crudo = [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
  let [g, m, s] = crudo
  m += Math.floor(s / 60); s %= 60
  g += Math.floor(m / 60); m %= 60
  return { crudo, final: [g, m, s] }
}
export const ang = ([g, m, s]) => `${g}° ${m}′ ${s}″`
// Estadística: frecuencia absoluta y relativa (f : total), la relativa en decimal con coma.
export const frecuencias = (datos) => {
  const total = datos.reduce((t, [, f]) => t + f, 0)
  const filas = datos.map(([nombre, f]) => ({ nombre, f, fr: dec(Math.round((f * C) / total)), exacta: (f * C) % total === 0 }))
  return { total, filas, sumaRel: dec(filas.reduce((t, x) => t + Math.round((x.f * C) / total), 0)) }
}
