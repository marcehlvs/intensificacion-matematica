import { backend } from './store'

// Encabezado de sesión de todos los paneles (docente, preceptor, directivo, docente de materia, familia y alumno pendiente):
// el email de la cuenta y «Cerrar sesión», siempre arriba y con el mismo estilo (`.session`). «onLogout» corre al terminar.
export default function BarraSesion({ email, rol = '', onLogout }) {
  const salir = async () => {
    await (await backend()).logout()
    onLogout?.()
  }
  return (
    <div className="session">
      {rol && <span className="status-chip info">{rol}</span>}
      <span>{email}</span>
      <button type="button" className="btn small ghost" onClick={salir}>Cerrar sesión</button>
    </div>
  )
}
