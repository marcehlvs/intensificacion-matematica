// Planilla de notas tipo Excel: una fila por alumno, columnas fijas, encabezado que no se mueve. Enter y las flechas
// arriba y abajo pasan a la fila de abajo o de arriba; se puede pegar una columna (o un bloque) copiada de Excel.
// No guarda nada: cada pantalla recibe los cambios con «onCambio» y guarda a su manera.
import { useMemo } from 'react'
import { repartirPegado, esPegadoMultiple, opcionDe, filaVecina } from './grillaLogic'

const EDITABLES = ['input', 'select']

export default function GrillaNotas({ titulo, columnas, filas, valores, onCambio, deshabilitada = () => false, celda, grupos, invalida = () => false }) {
  const cols = useMemo(() => columnas.filter((c) => EDITABLES.includes(c.tipo)), [columnas])
  const claves = cols.map((c) => c.clave)
  const ids = filas.map((f) => f.id)
  const off = (id, clave) => deshabilitada(id, clave)

  const foco = (i, clave) => document.querySelector(`[data-grilla="${CSS.escape(titulo)}"] [data-celda="${i}|${clave}"]`)?.focus()
  const teclas = (e, i, clave) => {
    if (e.key !== 'Enter' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    if (e.currentTarget.tagName === 'SELECT' && e.key !== 'Enter') return
    e.preventDefault()
    const j = filaVecina(ids, i, clave, e.key === 'ArrowUp' ? -1 : 1, off)
    if (j != null) foco(j, clave)
  }
  const pegar = (e, i, clave) => {
    const texto = e.clipboardData?.getData('text') ?? ''
    if (!esPegadoMultiple(texto)) return
    e.preventDefault()
    const cambios = repartirPegado(texto, { fila: i, col: claves.indexOf(clave), cols: claves, filas: ids, deshabilitada: off })
    for (const c of cambios) {
      const col = cols.find((x) => x.clave === c.clave)
      onCambio(c.fila, c.clave, col.tipo === 'select' ? opcionDe(c.valor, col.opciones) : c.valor)
    }
  }

  return (
    <div className="grilla-wrap" role="region" aria-label={titulo} tabIndex={0} data-grilla={titulo}>
      <table className="grilla">
        <caption className="sr-only">{titulo}. Enter o flecha abajo pasa al alumno siguiente. Podés pegar una columna copiada de Excel.</caption>
        <thead>
          {grupos && (
            <tr className="grupos">
              <th colSpan={2} />
              {grupos.map((g, i) => <th key={i} colSpan={g.span} scope="colgroup" className={g.clase}>{g.titulo}</th>)}
            </tr>
          )}
          <tr>
            <th scope="col" className="n">N.º</th>
            <th scope="col" className="nombre">Alumno</th>
            {columnas.map((c) => <th key={c.clave} scope="col" className={[c.ancha && 'ancha', c.clase].filter(Boolean).join(' ') || undefined} title={c.ayuda}>{c.titulo}</th>)}
          </tr>
        </thead>
        <tbody>
          {filas.map((f, i) => (
            <tr key={f.id} className={f.clase}>
              <td className="n">{i + 1}</td>
              <th scope="row" className="nombre">{f.nombre}{f.etiqueta}</th>
              {columnas.map((c) => {
                if (!EDITABLES.includes(c.tipo)) return <td key={c.clave} className={`calc ${c.clase || ''}`}>{celda(f.id, c)}</td>
                if (off(f.id, c.clave)) return <td key={c.clave} className="off" aria-label={`${c.titulo}: no corresponde`}><span aria-hidden="true">·</span></td>
                const comun = { 'data-celda': `${i}|${c.clave}`, 'aria-label': `${c.etiquetaAria || c.titulo}: ${f.nombreTexto || f.id}`, 'aria-invalid': invalida(f.id, c.clave) || undefined, value: valores[f.id]?.[c.clave] ?? '' }
                return (
                  <td key={c.clave} className={[c.ancha && 'ancha', c.clase].filter(Boolean).join(' ') || undefined}>
                    {c.tipo === 'select'
                      ? <select {...comun} onChange={(e) => onCambio(f.id, c.clave, e.target.value)} onKeyDown={(e) => teclas(e, i, c.clave)}>{c.opciones.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
                      : <input type="text" inputMode={c.inputMode || 'decimal'} autoComplete="off" {...comun} onChange={(e) => onCambio(f.id, c.clave, e.target.value)} onKeyDown={(e) => teclas(e, i, c.clave)} onPaste={(e) => pegar(e, i, c.clave)} />}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
