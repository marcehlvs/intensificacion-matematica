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
// Divisores y múltiplos: M.C.M. y D.C.M. (Euclides) y factorización en primos como [[primo, exponente], ...].
export const mcd = (a, b) => (b === 0 ? a : mcd(b, a % b))
export const mcm = (a, b) => (a / mcd(a, b)) * b
export const factorizar = (n) => {
  const f = []
  for (let p = 2, r = n; r > 1; p++) { let e = 0; while (r % p === 0) { r /= p; e++ } if (e) f.push([p, e]) }
  return f
}
// M.C.M. (factores comunes y no comunes, mayor exponente) o D.C.M. (solo los comunes, menor exponente) a partir de dos factorizaciones.
export const combinar = (fa, fb, modo) => {
  const ea = new Map(fa), eb = new Map(fb), primos = [...new Set([...ea.keys(), ...eb.keys()])].sort((x, y) => x - y), r = []
  primos.forEach((p) => {
    if (modo === 'mcm') r.push([p, Math.max(ea.get(p) || 0, eb.get(p) || 0)])
    else if (ea.has(p) && eb.has(p)) r.push([p, Math.min(ea.get(p), eb.get(p))])
  })
  return r
}
export const valorFactores = (f) => f.reduce((t, [p, e]) => t * p ** e, 1)
// Fracciones: división (multiplicar por la inversa) y simplificación.
export const dividirFracc = ([n1, d1], [n2, d2]) => {
  const num = n1 * d2, den = d1 * n2, g = mcd(num, den)
  return { inversa: [d2, n2], num, den, final: [num / g, den / g] }
}
