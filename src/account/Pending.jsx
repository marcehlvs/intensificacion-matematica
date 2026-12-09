import { useState } from 'react'
import Notice from '../shared/Notice'
import { loadAccount, useAccount } from './store'
import BarraSesion from './BarraSesion'

// Pantalla de quien ya se registró pero todavía no fue aprobado por el docente: no ve nada de la escuela.
export default function Pending() {
  const { user, profile } = useAccount()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const check = async () => {
    setBusy(true); setFailed(false)
    try { await loadAccount(user) } catch { setFailed(true) }
    setBusy(false)
  }
  return (
    <>
      <header className="hero"><h1>{profile?.estado === 'baja' ? 'Cuenta dada de baja' : 'Esperando aprobación'}</h1></header>
      <BarraSesion email={user?.email} rol={profile?.estado === 'baja' ? 'Baja' : 'Pendiente'} />
      <div className="narrow">
        {profile?.estado === 'baja' ? <div className="card fields"><p className="prompt">Tu docente dio de baja esta cuenta. Si es un error, avisale.</p></div> : (
        <div className="card fields">
          <p className="prompt">Tu cuenta quedó registrada{profile?.name ? `, ${profile.name}` : ''}. Tu docente tiene que aprobarla antes de que puedas practicar.</p>
          <p className="qpts">Cuando te aprueben, tocá «Ya me aprobaron» (o volvé a entrar) y vas a ver el material de tu curso.</p>
          <button type="button" className="btn" disabled={busy} onClick={check}>Ya me aprobaron</button>
          {failed && <Notice tone="error">No se pudo comprobar. Revisá la conexión.</Notice>}
        </div>
        )}
      </div>
    </>
  )
}
