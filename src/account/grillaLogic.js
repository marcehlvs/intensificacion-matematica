// Grilla de notas tipo Excel: pegar desde una planilla y moverse con el teclado. Lógica pura (la pantalla es GrillaNotas.jsx).

// Reparte un texto pegado (filas separadas por salto de línea, columnas por tabulación, como lo copia Excel) a partir
// de la celda (fila, columna). «cols»: claves de las columnas editables, en orden. «filas»: ids de las filas.
// «deshabilitada(filaId, clave)»: las celdas que no se cargan se saltean pero ocupan su lugar. Devuelve [{ fila, clave, valor }].
export function repartirPegado(texto, { fila, col, cols, filas, deshabilitada = () => false }) {
  const lineas = String(texto ?? '').replace(/\r/g, '').split('\n')
  while (lineas.length > 1 && lineas[lineas.length - 1] === '') lineas.pop()
  const out = []
  lineas.forEach((linea, i) => {
    const id = filas[fila + i]
    if (id == null) return
    linea.split('\t').forEach((valor, j) => {
      const clave = cols[col + j]
      if (clave == null || deshabilitada(id, clave)) return
      out.push({ fila: id, clave, valor: valor.trim() })
    })
  })
  return out
}

// ¿El texto pegado es de varias celdas? Si es una sola, se deja pegar normal.
export const esPegadoMultiple = (texto) => /[\t\n]/.test(String(texto ?? '').replace(/\r?\n$/, ''))

// Un valor pegado en una lista desplegable: por id («TEA») o por el texto de la opción. Vacío si no coincide.
export function opcionDe(valor, opciones = []) {
  const v = String(valor ?? '').trim().toLowerCase()
  if (!v) return ''
  const hit = opciones.find(([id, label]) => String(id).toLowerCase() === v || String(label).toLowerCase() === v || String(label).toLowerCase().startsWith(`${v} `))
  return hit ? hit[0] : ''
}

// Siguiente fila habilitada de una columna (paso +1 o −1); null si no hay.
export function filaVecina(filas, desde, clave, paso, deshabilitada = () => false) {
  for (let i = desde + paso; i >= 0 && i < filas.length; i += paso) if (!deshabilitada(filas[i], clave)) return i
  return null
}

// Promedio de una lista de notas, con hasta dos decimales; null si no hay.
export const promedio = (notas = []) => (notas.length ? Math.round((notas.reduce((a, b) => a + b, 0) / notas.length) * 100) / 100 : null)
