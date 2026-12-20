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

// Ecuaciones, inecuaciones, función lineal y estadística (2.º año).
export const resolverLineal = ({ a, b, c, d }) => (d - b) / (a - c) // a·x + b = c·x + d
// a·x + b (>, <) d: se despeja x = (d − b) / a y, si a es negativo, se invierte el signo.
export const despejarDesigualdad = ({ a, b, d, signo }) => ({ x: (d - b) / a, signo: a < 0 ? (signo === '>' ? '<' : '>') : signo })
export const cumple = (signo, v, x) => (signo === '>' ? v > x : v < x)
// y = m·x + b: ordenada al origen (x = 0) y raíz (y = 0).
export const lineal = (m, b) => ({ ordenada: b, raiz: -b / m, en: (x) => m * x + b })
// Tabla de frecuencias: f, F (acumulada), fr = f : total y f % = fr · 100.
export const tablaFrecuencias = (f) => {
  const total = f.reduce((s, x) => s + x, 0); let acum = 0
  return { total, filas: f.map((x) => { acum += x; return { f: x, F: acum, fr: x / total, pct: (x * 100) / total } }) }
}

// Racionales exactos [numerador, denominador] y polinomios en x ({ grado: coeficiente }) para el 2.º año.
export const racional = (n, d = 1) => { const g = mcd(Math.abs(n), Math.abs(d)) || 1, s = d < 0 ? -1 : 1; return [(s * n) / g, (s * d) / g] }
export const sumaR = ([a, b], [c, d]) => racional(a * d + c * b, b * d)
export const prodR = ([a, b], [c, d]) => racional(a * c, b * d)
export const divR = (x, [c, d]) => prodR(x, [d, c])
export const potR = ([a, b], e) => (e >= 0 ? racional(a ** e, b ** e) : racional(b ** -e, a ** -e))
export const multPoli = (p, q) => { const r = {}; for (const [g1, c1] of Object.entries(p)) for (const [g2, c2] of Object.entries(q)) r[+g1 + +g2] = (r[+g1 + +g2] || 0) + c1 * c2; return r }
export const evalPoli = (p, x) => Object.entries(p).reduce((s, [g, c]) => s + c * x ** +g, 0)
// Producto término a término (distributiva), en el orden en que se escribe: [[coef, grado], ...]
export const distributiva = (p, q) => Object.entries(p).sort((a, b) => b[0] - a[0]).flatMap(([g1, c1]) => Object.entries(q).sort((a, b) => b[0] - a[0]).map(([g2, c2]) => [c1 * c2, +g1 + +g2]))
// Notación científica de un entero positivo: coeficiente (texto con coma) y exponente.
export const cientifica = (n) => { const [c, e] = n.toExponential().split('e'); return { coef: c.replace('.', ','), exp: +e } }
export const conPuntos = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

// 3.er año, 2.º cuatrimestre: inecuaciones, radicales, sistemas, recta y estadística de datos agrupados.
// a·x + b (<, >) c·x + d  →  (a − c)·x (signo) (d − b); al dividir por un negativo se invierte el signo.
export const desigualdadLineal = ({ a, b, c, d, signo }) => { const A = a - c, B = d - b; return { A, B, x: B / A, signo: A < 0 ? (signo === '<' ? '>' : '<') : signo } }
// n = k² · r con k lo más grande posible (extraer el factor cuadrado).
export const simplificarRaiz = (n) => { let k = 1; for (let i = 2; i * i <= n; i++) while (n % (i * i) === 0) { n /= i * i; k *= i } return { k, r: n } }
// Sistema a1·x + b1·y = c1, a2·x + b2·y = c2 (regla de Cramer, solo para comprobar el resultado).
export const sistema2 = ([a1, b1, c1], [a2, b2, c2]) => { const det = a1 * b2 - a2 * b1; return { x: (c1 * b2 - c2 * b1) / det, y: (a1 * c2 - a2 * c1) / det } }
export const rectaPor = ([x1, y1], [x2, y2]) => { const m = (y2 - y1) / (x2 - x1); return { m, b: y1 - m * x1 } }
// Datos agrupados en intervalos [l0; l1), [l1; l2)...: F, marca de clase, media y mediana (interpolada).
export const agrupada = (limites, f) => {
  const n = f.reduce((s, x) => s + x, 0), marcas = f.map((_, i) => (limites[i] + limites[i + 1]) / 2)
  let acum = 0; const F = f.map((x) => (acum += x))
  const suma = f.reduce((s, x, i) => s + x * marcas[i], 0)
  const k = F.findIndex((x) => x >= n / 2), Fant = k ? F[k - 1] : 0, amp = limites[k + 1] - limites[k]
  return { n, marcas, F, suma, media: suma / n, mediana: limites[k] + ((n / 2 - Fant) / f[k]) * amp, intervaloMediano: k }
}
