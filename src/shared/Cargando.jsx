// Pantalla de carga con la marca del sitio.
import Icono from './Icono'

export default function Cargando({ label = 'Cargando…' }) {
  return (
    <div className="loader" role="status">
      <Icono className="loader-mark" />
      <p>{label}</p>
    </div>
  )
}
