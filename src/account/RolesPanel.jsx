// Solapa «Roles» del panel docente: qué roles están encendidos y a quién se le asignó cada uno. El docente asigna y
// quita roles acá (las reglas solo se lo permiten a él). Mientras un rol esté apagado, asignarlo no da ningún acceso.
// Para asignar se busca la cuenta escribiendo (nombre, email o curso): con cientos de cuentas un desplegable no sirve.
import { useState } from 'react'
import Notice from '../shared/Notice'
import Dialog from '../shared/Dialog'
import { useLoad, Status, groupName } from './common'
import { backend } from './store'
import { ROLES, ASSIGNABLE, roleRows, validUid, findAccounts } from './roles'
import { registrar } from './historial'
import { rolObjeto } from './historialLogic'

function Assign({ accounts, roles, onDone }) {
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState(null)
  const [typed, setTyped] = useState('')
  const [rol, setRol] = useState(ASSIGNABLE[0].id)
  const [note, setNote] = useState(null)
  const target = (typed.trim() || picked?.uid || '').trim()
  const roleOf = (uid) => ROLES.find((r) => r.id === roles.find((d) => d.uid === uid)?.rol)?.label
  const { items, total } = findAccounts(accounts, query, groupName)

  const save = async () => {
    setNote(null)
    if (!validUid(target)) return setNote({ tone: 'error', text: 'Buscá una cuenta y elegila, o pegá su UID (sin espacios ni barras).' })
    try {
      await (await backend()).assignRole(target, rol)
      registrar('rol.asignado', rolObjeto(rol, picked?.uid === target ? picked.name : accounts.find((a) => a.uid === target)?.name), `Rol: ${ROLES.find((r) => r.id === rol)?.label || rol}`)
      setNote({ tone: 'success', text: 'Rol guardado.' })
      setTyped('')
      setPicked(null)
      setQuery('')
      onDone()
    } catch { setNote({ tone: 'error', text: 'No se pudo guardar. Revisá la conexión y que las reglas estén publicadas (npm run deploy).' }) }
  }

  return (
    <fieldset className="card">
      <legend>Asignar un rol</legend>
      {picked ? (
        <div className="field">
          <span>Cuenta elegida</span>
          <p className="picked"><strong>{picked.name}</strong><br /><span className="qpts">{picked.email} · {groupName(picked)}</span></p>
          {roleOf(picked.uid) && <p className="qpts">Ya tiene el rol {roleOf(picked.uid)}: si asignás otro, lo reemplaza.</p>}
          <button type="button" className="link" onClick={() => setPicked(null)}>Elegir otra cuenta</button>
        </div>
      ) : (
        <>
          <label className="field"><span>Buscar cuenta</span>
            <input type="search" placeholder="Nombre, email o curso" value={query} autoComplete="off" onChange={(e) => setQuery(e.target.value)} />
          </label>
          <p className="qpts" role="status">
            {!query.trim() ? `${accounts.length} cuentas registradas. Escribí para buscar.`
              : total === 0 ? 'No hay cuentas que coincidan.'
              : total > items.length ? `Mostrando ${items.length} de ${total}. Escribí más para acotar.` : `${total} ${total === 1 ? 'coincidencia' : 'coincidencias'}.`}
          </p>
          {items.length > 0 && (
            <ul className="pick">
              {items.map((a) => (
                <li key={a.uid}>
                  <button type="button" onClick={() => setPicked(a)}>
                    <strong>{a.name}</strong>{roleOf(a.uid) && <> <span className="status-chip">{roleOf(a.uid)}</span></>}<br />
                    <span className="qpts">{a.email} · {groupName(a)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <label className="field"><span>Rol</span>
        <select value={rol} onChange={(e) => setRol(e.target.value)}>
          {ASSIGNABLE.map((r) => <option key={r.id} value={r.id}>{r.label}{r.enabled ? '' : ' (apagado)'}</option>)}
        </select>
      </label>
      <details>
        <summary>Avanzado: alguien que todavía no se registró</summary>
        <label className="field"><span>Pegá el UID (Firebase → Authentication → Users)</span>
          <input type="text" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
        </label>
      </details>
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
  const names = (on) => ROLES.filter((r) => r.enabled === on).map((r) => r.label).join(', ')
  return (
    <>
      <p className="qpts"><strong>Habilitado:</strong> {names(true)}. <strong>Apagados:</strong> {names(false)}. Asignar un rol apagado deja todo preparado, pero todavía no da ningún acceso.</p>
      <Assign accounts={students.data} roles={roles.data} onDone={reload} />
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
            try {
              await (await backend()).removeRole(uid)
              registrar('rol.quitado', rolObjeto(remove.rol, remove.name), `Rol: ${remove.label || remove.rol}`)
              setFailed(false)
              reload()
            } catch { setFailed(true) }
          }}>
          {remove.name || remove.uid} deja de tener el rol {remove.label || remove.rol}.
        </Dialog>
      )}
    </>
  )
}
