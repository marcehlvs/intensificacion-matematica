// Marcador de carga accesible: reserva altura para evitar saltos bruscos de pantalla (layout shift) mientras responde
// Firestore, anuncia «Cargando…» una sola vez a lectores de pantalla y respeta prefers-reduced-motion y forced-colors.
const WIDTHS = ['88%', '100%', '74%', '92%', '64%']

export default function Skeleton({ rows = 3, label = 'Cargando…' }) {
  return (
    <>
      <p className="sr-only" role="status">{label}</p>
      <div className="card sk-box" aria-busy="true" aria-hidden="true">
        {Array.from({ length: rows }, (_, i) => (
          <span key={i} className="sk-line" style={{ width: WIDTHS[i % WIDTHS.length] }} />
        ))}
      </div>
    </>
  )
}
