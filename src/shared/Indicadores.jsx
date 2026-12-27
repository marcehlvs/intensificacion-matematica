// Fila de números grandes con su rótulo («3 ausentes»). El color nunca es lo único que informa: siempre va el texto.
export default function Indicadores({ items, titulo }) {
  if (!items?.length) return null
  return (
    <ul className="kpis" aria-label={titulo}>
      {items.map((k) => (
        <li key={k.rotulo} className={`kpi${k.tono ? ` ${k.tono}` : ''}`}>
          <strong>{k.valor}</strong>
          <span>{k.rotulo}</span>
        </li>
      ))}
    </ul>
  )
}
