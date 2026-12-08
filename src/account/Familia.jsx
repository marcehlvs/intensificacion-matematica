// Pantalla de la familia: elige a cuál de sus hijos mirar y ve su mini boletín (las materias que el docente autorizó).
// Los hijos vinculados los carga la escuela (invitación por email): la familia nunca elige a qué alumno pertenece. Esta
// pantalla no protege nada por sí sola: lo controlan las reglas de Firestore.
import { useState } from 'react'
import Notice from '../shared/Notice'
import { backend, useAccount } from './store'
import { useLoad, Status } from './common'
import { hijoOptions } from './familiasLogic'
import { MiniBoletinView } from './MisNotas'
import BoletinPublicado from './BoletinPublicado'

export default function Familia() {
  const { user, role } = useAccount()
  const { data, error, reload } = useLoad('getHijosDeFamilia', user?.uid)
  const [uid, setUid] = useState('')
  if (role !== 'familia') return <Notice tone="info">Esta pantalla es para familias vinculadas por la escuela.</Notice>
  const logout = async () => (await backend()).logout()
  if (!data) return <Status error={error} reload={reload} />
  if (data.estado === 'pendiente') {
    return (
      <>
        <header className="hero"><h1>Esperando aprobación</h1><p className="sub">{user.email}</p></header>
        <div className="narrow">
          <Notice tone="info">Tu cuenta ya está vinculada con tu código. La escuela la tiene que aprobar para que veas la información de tu hijo o hija. Volvé a ingresar más tarde.</Notice>
          <button type="button" className="btn ghost" onClick={logout}>Cerrar sesión</button>
        </div>
      </>
    )
  }
  const hijos = hijoOptions(data.hijos, data.nombres)
  const hijo = hijos.find((h) => h.uid === uid) || hijos[0]
  return (
    <>
      <header className="hero"><h1>Familia</h1><p className="sub">{user.email}</p></header>
      <div className="narrow">
        {!hijo ? <Notice tone="info">Todavía no tenés hijos vinculados. La escuela los vincula con tu email.</Notice> : (
          <>
            {hijos.length > 1 && (
              <label className="field"><span>Alumno</span>
                <select value={hijo.uid} onChange={(e) => setUid(e.target.value)}>{hijos.map((h) => <option key={h.uid} value={h.uid}>{h.nombre}</option>)}</select>
              </label>
            )}
            <h2 className="h2">Notas de {hijo.nombre}</h2>
            <MiniBoletinView key={hijo.uid} uid={hijo.uid} />
            <BoletinPublicado key={`b-${hijo.uid}`} uid={hijo.uid} nombre={hijo.nombre} />
          </>
        )}
        <button type="button" className="btn ghost" onClick={logout}>Cerrar sesión</button>
      </div>
    </>
  )
}
