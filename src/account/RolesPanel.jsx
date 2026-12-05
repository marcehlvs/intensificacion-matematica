// Solapa «Roles» del panel docente: qué roles están encendidos y a quién se le asignó cada uno. El docente asigna y
// quita roles acá (las reglas solo se lo permiten a él). Mientras un rol esté apagado, asignarlo no da ningún acceso.
import { useState } from 'react'
import Notice from '../shared/Notice'
import Dialog from '../shared/Dialog'
import { useLoad, Status, groupName } from './common'
import { backend } from './store'
import { ROLES, ASSIGNABLE, roleRows, validUid } from './roles'

function Assign({ accounts, onDone }) {
  const [uid, setUid] = useState('')
  const [typed, setTyped] = useState('')
  const [rol, setRol] = useState(ASSIGNABLE[0].id)
  const [note, setNote] = useState(null)
  const target = (typed.trim() || uid).trim()
  const save = async () => {
    setNote(null)
    if (!validUid(target)) return setNote({ tone: 'error', text: 'Elegí una cuenta o pegá su UID (sin espacios ni barras).' })
    try {
      await (await backend()).assignRole(target, rol)
      setNote({ tone: 'success', text: 'Rol guardado.' })
      setTyped('')
      onDone()
    } catch { setNote({ tone: 'error', text: 'No se pudo guardar. Revisá la conexión y que las reglas estén publicadas (npm run deploy).' }) }
  }
  const list = [...accounts].sort((a, b) => a.name.localeCompare(b.name, 'es'))
  return (
    <fieldset className="card">
      <legend>Asignar un rol</legend>
      <label className="field"><span>Cuenta registrada</span>
        <select value={uid} onChange={(e) => setUid(e.target.value)}>
          <option value="">Elegir…</option>
          {list.map((a) => <option key={a.uid} value={a.uid}>{a.name} · {a.email} · {groupName(a)}</option>)}
        </select>
      </label>
      <label className="field"><span>O pegá el UID (Firebase → Authentication → Users)</span>
        <input type="text" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
      </label>
      <label className="field"><span>Rol</span>
        <select value={rol} onChange={(e) => setRol(e.target.value)}>
          {ASSIGNABLE.map((r) => <option key={r.id} value={r.id}>{r.label}{r.enabled ? '' : ' (apagado)'}</option>)}
        </select>
      </label>
      <button type="button" className="btn small" onClick={save}>Asignar rol</button>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </fieldset>
  )
}

export default function RolesPanel() {
  const roles = useLoad('listRoles')
  const students = useLoad('listStudents')
  const [remove, setRemove] = useState(null)
  const [failed, setFailed] = useState(false)
  const bad = [roles, students].find((r) => !r.data)
  const reload = () => { roles.reload(); students.reload() }
  if (bad) return <Status error={bad.error} reload={reload} />
  const rows = roleRows(roles.data, students.data)
  return (
    <>
      <Notice tone="info">Hoy solo ingresan alumnos. Los demás roles están apagados: asignar uno deja todo preparado, pero todavía no da ningún acceso.</Notice>
      <h2 className="h3">Roles de la app</h2>
      <ul className="slist">
        {ROLES.map((r) => <li key={r.id}><span>{r.label}</span><span className="qpts">{r.enabled ? 'Habilitado' : 'Apagado'}</span></li>)}
      </ul>
      <Assign accounts={students.data} onDone={reload} />
      <h2 className="h3">Cuentas con rol asignado</h2>
      {failed && <Notice tone="error">No se pudo quitar el rol. Volvé a intentar.</Notice>}
      {rows.length === 0 ? <p className="qpts">Todavía no asignaste ninguno. Los alumnos no necesitan un documento: son alumnos por defecto.</p> : (
        <ul className="slist">
          {rows.map((r) => (
            <li key={r.uid}>
              <span>{r.name || 'Sin perfil de alumno'}{r.email ? ` · ${r.email}` : ''}<br /><span className="qpts">{r.uid}</span></span>
              <span className="qpts">{r.known ? `${r.label}${r.active ? '' : ' (apagado)'}` : `Rol desconocido: «${r.rol}»`}<br /><button type="button" className="link" onClick={() => setRemove(r)}>Quitar</button></span>
            </li>
          ))}
        </ul>
      )}
      {remove && (
        <Dialog title="¿Quitar el rol?" confirmLabel="Sí, quitar" onCancel={() => setRemove(null)}
          onConfirm={async () => {
            const { uid } = remove
            setRemove(null)
            try { await (await backend()).removeRole(uid); setFailed(false); reload() } catch { setFailed(true) }
          }}>
          {remove.name || remove.uid} deja de tener el rol {remove.label || remove.rol}.
        </Dialog>
      )}
    </>
  )
}
