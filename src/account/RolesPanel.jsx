// Solapa «Roles» del panel docente: solo lectura. Muestra qué roles están encendidos y a quién se le asignó cada uno
// desde la consola de Firebase. La app no asigna roles (las reglas no dejan escribir «roles»).
import Notice from '../shared/Notice'
import { useLoad, Status } from './common'
import { ROLES, roleRows } from './roles'

export default function RolesPanel() {
  const roles = useLoad('listRoles')
  const students = useLoad('listStudents')
  const failed = [roles, students].find((r) => !r.data)
  if (failed) return <Status error={failed.error} reload={() => { roles.reload(); students.reload() }} />
  const rows = roleRows(roles.data, students.data)
  return (
    <>
      <Notice tone="info">Hoy solo ingresan alumnos. Los demás roles están apagados y asignar uno desde la consola todavía no da ningún acceso. Cómo asignarlos: docs/ROLES.md.</Notice>
      <h2 className="h3">Roles de la app</h2>
      <ul className="slist">
        {ROLES.map((r) => <li key={r.id}><span>{r.label}</span><span className="qpts">{r.enabled ? 'Habilitado' : 'Apagado'}</span></li>)}
      </ul>
      <h2 className="h3">Cuentas con rol asignado</h2>
      {rows.length === 0 ? <p className="qpts">Todavía no asignaste ninguno. Los alumnos no necesitan un documento: son alumnos por defecto.</p> : (
        <ul className="slist">
          {rows.map((r) => (
            <li key={r.uid}>
              <span>{r.name || 'Sin perfil de alumno'}{r.email ? ` · ${r.email}` : ''}<br /><span className="qpts">{r.uid}</span></span>
              <span className="qpts">{r.known ? `${r.label}${r.active ? '' : ' (apagado)'}` : `Rol desconocido: «${r.rol}»`}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
