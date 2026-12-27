import { backend, useAccount } from './store'
import { LEMA, saludoHora, primerNombre } from './rolTema'

// Encabezado de sesión de todos los paneles (docente, preceptor, directivo, docente de materia, familia y alumno pendiente):
// el email de la cuenta y «Cerrar sesión», siempre arriba y con el mismo estilo (`.session`). «onLogout» corre al terminar.
// Los paneles con rol de la escuela suman un saludo según la hora, con la inicial en el color del rol y una frase corta.
export default function BarraSesion({ email, rol = '', onLogout }) {
  const { user, profile } = useAccount()
  const salir = async () => {
    await (await backend()).logout()
    onLogout?.()
  }
  const lema = LEMA[rol]
  const nombre = primerNombre(profile?.name || user?.name)
  const inicial = (nombre || email || '?').charAt(0).toUpperCase()
  return (
    <>
      {lema && (
        <div className="saludo">
          <span className="saludo-ini" aria-hidden="true">{inicial}</span>
          <div>
            <p className="saludo-hola">{saludoHora(new Date().getHours())}{nombre ? `, ${nombre}` : ''}.</p>
            <p className="saludo-lema">{lema}</p>
          </div>
        </div>
      )}
      <div className="session">
        {rol && <span className="status-chip info">{rol}</span>}
        <span>{email}</span>
        <button type="button" className="btn small ghost" onClick={salir}>Cerrar sesión</button>
      </div>
    </>
  )
}
