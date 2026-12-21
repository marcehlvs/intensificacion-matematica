// Pantalla de carga con la marca del sitio.
export default function Cargando({ label = 'Cargando…' }) {
  return (
    <div className="loader" role="status">
      <span className="brand-mark loader-mark" aria-hidden="true">x²</span>
      <p>{label}</p>
    </div>
  )
}
