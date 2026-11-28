// El material privado se guarda como texto JSON. Las curvas de los gráficos son funciones,
// que no entran en un JSON: se guardan como puntos, en las mismas posiciones que usa FunctionGraph.
export const SAMPLES = 1200

const encodeY = (y) => (y === Infinity ? 'inf' : y === -Infinity ? '-inf' : Number.isFinite(y) ? Math.round(y * 1e5) / 1e5 : null)
const decodeY = (y) => (y === 'inf' ? Infinity : y === '-inf' ? -Infinity : y === null ? NaN : y)

// Recorre la actividad y reemplaza cada «curve.f» según la ventana del gráfico que la contiene.
export function pack(activity) {
  const walk = (v, window) => {
    if (Array.isArray(v)) return v.map((x) => walk(x, window))
    if (!v || typeof v !== 'object') return v
    const win = v.window || window
    return Object.fromEntries(Object.entries(v).map(([k, x]) => {
      if (k === 'f' && typeof x === 'function') {
        const [x0, x1] = win
        return ['samples', { x0, x1, y: Array.from({ length: SAMPLES + 1 }, (_, i) => encodeY(x(x0 + ((x1 - x0) * i) / SAMPLES))) }]
      }
      return [k, walk(x, win)]
    }))
  }
  return JSON.stringify(walk(activity))
}

export const unpack = (json) => JSON.parse(json, (key, v) => {
  if (!v || typeof v !== 'object' || !v.samples) return v
  const { samples: { x0, x1, y }, ...rest } = v
  return { ...rest, f: (x) => decodeY(y[Math.round(((x - x0) / (x1 - x0)) * SAMPLES)] ?? null) }
})
