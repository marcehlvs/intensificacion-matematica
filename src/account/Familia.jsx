// Pantalla de la familia: elige a cuál de sus hijos mirar y ve su mini boletín (las materias que el docente autorizó).
// Los hijos vinculados los carga la escuela (invitación por email): la familia nunca elige a qué alumno pertenece. Esta
// pantalla no protege nada por sí sola: lo controlan las reglas de Firestore.
import { useState } from 'react'
import Notice from '../shared/Notice'
import { useAccount } from './store'
import { useLoad, Status } from './common'
import { hijoOptions } from './familiasLogic'
import { MiniBoletinView } from './MisNotas'
import BoletinPublicado from './BoletinPublicado'
import MisFaltas from './MisFaltas'
import BarraSesion from './BarraSesion'
import ResumenHijo from './ResumenHijo'

// Todo lo de un hijo. Con «key» por hijo se vuelve a armar al cambiar de alumno.
function VistaHijo({ hijo }) {
  const [faltas, setFaltas] = useState(null)
  const [notas, setNotas] = useState(null)
  return (
    <>
      <ResumenHijo nombre={hijo.nombre} faltas={faltas} notas={notas} />
      <h2 className="h3">Notas de {hijo.nombre}</h2>
      <MiniBoletinView uid={hijo.uid} nombre={hijo.nombre} onDatos={setNotas} />
      <MisFaltas uid={hijo.uid} onDatos={setFaltas} />
      <BoletinPublicado uid={hijo.uid} nombre={hijo.nombre} />
    </>
  )
}

export default function Familia() {
  const { user, role } = useAccount()
  const { data, error, reload } = useLoad('getHijosDeFamilia', user?.uid)
  const [uid, setUid] = useState('')
  if (role !== 'familia') return <Notice tone="info">Esta pantalla es para familias vinculadas por la escuela.</Notice>
  if (!data) return <Status error={error} reload={reload} />
  if (data.estado === 'pendiente') {
    return (
      <>
        <header className="hero"><h1>Esperando aprobación</h1></header>
        <BarraSesion email={user.email} rol="Familia" />
        <div className="narrow">
          <Notice tone="info">Tu cuenta ya está vinculada con tu código. La escuela la tiene que aprobar para que veas la información de tu hijo o hija. Volvé a ingresar más tarde.</Notice>
        </div>
      </>
    )
  }
  const hijos = hijoOptions(data.hijos, data.nombres)
  const hijo = hijos.find((h) => h.uid === uid) || hijos[0]
  return (
    <>
      <header className="hero"><h1>Familia</h1></header>
      <BarraSesion email={user.email} />
      <div className="narrow">
        {!hijo ? <Notice tone="info">Todavía no tenés hijos vinculados. La escuela los vincula con tu email.</Notice> : (
          <>
            {hijos.length > 1 && (
              <label className="field"><span>Alumno</span>
                <select value={hijo.uid} onChange={(e) => setUid(e.target.value)}>{hijos.map((h) => <option key={h.uid} value={h.uid}>{h.nombre}</option>)}</select>
              </label>
            )}
            <VistaHijo key={hijo.uid} hijo={hijo} />
          </>
        )}
      </div>
    </>
  )
}
