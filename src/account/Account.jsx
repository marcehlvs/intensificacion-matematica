import { tuAnioVisible } from '../anio/anioLogic'
import Cargando from '../shared/Cargando'
import InstalarApp from '../shared/InstalarApp'
import { useState } from 'react'
import Notice from '../shared/Notice'
import { COURSE_NAMES } from '../intensificacion/data/groups'
import { accountsEnabled, useAccount, backend, loadAccount, saveProfile } from './store'
import { isInAppBrowser } from './logic'
import { GROUP_IDS } from './access'

const ERRORS = {
  'auth/invalid-credential': 'El email o la contraseña no coinciden.',
  'auth/email-already-in-use': 'Ya hay una cuenta con ese email. Probá ingresar.',
  'auth/weak-password': 'La contraseña tiene que tener al menos 6 caracteres.',
  'auth/invalid-email': 'Revisá el email: no parece válido.',
  'auth/missing-email': 'Escribí tu email.',
  'auth/popup-blocked': 'El navegador bloqueó la ventana de Google. Abrí la página en Chrome o Safari.',
  'auth/popup-closed-by-user': 'Se cerró la ventana de Google antes de terminar.',
  'auth/account-exists-with-different-credential': 'Ese email ya tiene una cuenta con otra forma de ingreso.',
}
const message = (e) => ERRORS[e?.code] || 'No se pudo completar. Revisá la conexión y volvé a intentar.'

const Privacy = () => (
  <Notice tone="info">
    Para practicar tenés que ingresar con tu email. El profesor ve tu nombre, email, curso y sección, la fecha y hora de tus
    ingresos, qué PDF pedís descargar y qué ítems resolvés bien o mal, cuáles hacés con ayuda o dejás sin responder, y el puntaje de cada examen que corregís. Para que puedas seguir en otro dispositivo, tus respuestas de intensificación se guardan en tu cuenta; el panel del profesor no las muestra.
  </Notice>
)

function useAction() {
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState(null) // { tone, text }
  const run = async (fn, done) => {
    setBusy(true)
    setNote(null)
    try { await fn(); if (done) setNote({ tone: 'success', text: done }) } catch (e) { setNote({ tone: 'error', text: message(e) }) }
    setBusy(false)
  }
  return { busy, note, run }
}

function InAppWarning() {
  const [copied, setCopied] = useState(null)
  if (!isInAppBrowser(navigator.userAgent)) return null
  const link = window.location.origin + window.location.pathname
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true) } catch { setCopied(false) }
  }
  return (
    <>
      <Notice tone="warn">Parece que abriste la página dentro de otra app. Ahí el ingreso con Google puede fallar: <strong>abrila en Chrome o Safari</strong>.</Notice>
      <button type="button" className="btn ghost" onClick={copy}>{copied ? 'Enlace copiado' : 'Copiar enlace'}</button>
      {copied === false && <p className="uid">No se pudo copiar. Copiá esta dirección: <code>{link}</code></p>}
    </>
  )
}

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { busy, note, run } = useAction()
  const call = (name, done) => run(async () => (await backend())[name](email.trim(), password), done)
  return (
    <div className="card">
      <button type="button" className="btn block" disabled={busy} onClick={() => run(async () => (await backend()).loginGoogle())}>Ingresar con Google</button>
      <p className="or">o con tu email</p>
      <form className="fields" onSubmit={(e) => { e.preventDefault(); call('loginEmail') }}>
        <label className="field"><span>Email</span><input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="field"><span>Contraseña</span><input type="password" autoComplete="current-password" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <button type="submit" className="btn ghost" disabled={busy}>Ingresar</button>
        <button type="button" className="link" disabled={busy} onClick={() => (email && password.length >= 6 ? call('registerEmail') : setNote({ tone: 'info', text: 'Para crear la cuenta, completá tu email y una contraseña de al menos 6 caracteres.' }))}>Crear cuenta nueva</button>
      </form>
      <button type="button" className="link" disabled={busy} onClick={() => run(async () => (await backend()).resetPassword(email.trim()), 'Si hay una cuenta con ese email, vas a recibir un correo para cambiar la contraseña.')}>Olvidé mi contraseña</button>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </div>
  )
}

function Verify({ user }) {
  const { busy, note, run } = useAction()
  const [waiting, setWaiting] = useState(false)
  const confirm = () => run(async () => {
    const fresh = await (await backend()).refreshUser()
    if (fresh.verified) await loadAccount(fresh)
    else setWaiting(true)
  })
  return (
    <div className="card fields">
      <p className="prompt">Te enviamos un correo a <strong>{user.email}</strong>. Abrí el enlace y después volvé acá. Revisá también el correo no deseado.</p>
      <button type="button" className="btn" disabled={busy} onClick={confirm}>Ya abrí el enlace</button>
      <button type="button" className="btn ghost" disabled={busy} onClick={() => run(async () => (await backend()).sendVerification(), 'Correo enviado.')}>Enviar de nuevo</button>
      {waiting && <Notice tone="warn">Tu email todavía no figura verificado.</Notice>}
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </div>
  )
}

function ProfileForm({ user, profile }) {
  const [name, setName] = useState(profile?.name || user.name)
  const [group, setGroup] = useState(profile ? `${profile.course}-${profile.section}` : '')
  const { busy, note, run } = useAction()
  const groups = COURSE_NAMES.flatMap((c) => c.sections.map((s) => [`${c.id}-${s}`, `${c.title} «${s}»`]))
  const extra = (profile?.intensifica || []).filter((id) => GROUP_IDS.includes(id))
  return (
    <form className="card fields" onSubmit={(e) => {
      e.preventDefault()
      const [course, section] = (profile ? `${profile.course}-${profile.section}` : group).split('-')
      run(() => saveProfile({ name: name.trim(), course, section }), 'Datos guardados.')
    }}>
      <label className="field"><span>Nombre y apellido</span><input type="text" required maxLength={80} value={name} readOnly={!!profile} onChange={(e) => setName(e.target.value)} /></label>
      <label className="field"><span>Curso y sección</span>
        <select required value={group} disabled={!!profile} onChange={(e) => setGroup(e.target.value)}>
          <option value="">Elegí una opción…</option>
          {groups.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
        </select>
      </label>
      {profile && <p className="qpts">Tu nombre y tu curso los cambia tu docente: si hay un error, avisale.</p>}
      {extra.length > 0 && <p className="qpts">Materias que intensificás (las habilitó tu docente): {extra.map((id) => groups.find(([v]) => v === id)?.[1] || id).join(', ')}.</p>}
      {!profile && <button type="submit" className="btn" disabled={busy || !name.trim() || !group}>Guardar y empezar</button>}
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </form>
  )
}

export default function Account() {
  const { status, user, profile, teacher, tester, tuAnio } = useAccount()
  const logout = async () => (await backend()).logout()
  const title = !user ? 'Ingresá para practicar' : 'Mi cuenta'
  return (
    <>
      <header className="hero"><h1>{title}</h1>{user && <p className="sub">{user.email}</p>}</header>
      <div className="narrow">
        {!accountsEnabled ? <Notice tone="info">Las cuentas se activan al configurar Firebase.</Notice>
          : status === 'loading' ? <Cargando />
            : status === 'error' ? (
              <>
                <Notice tone="error">No pudimos cargar tu cuenta. Revisá la conexión.</Notice>
                {user && <button type="button" className="btn" onClick={() => loadAccount(user)}>Reintentar</button>}
              </>
            ) : !user ? <><InAppWarning /><Privacy /><Login /></>
              : (
                <>
                  {teacher
                    ? <div className="card"><p className="prompt">Cuenta docente. Tu actividad no se registra.</p><a className="btn" href="#/docente">Abrir el panel docente</a></div>
                    : !user.verified ? <Verify user={user} />
                      : <>
                        <Privacy />
                        <ProfileForm key={user.uid} user={user} profile={profile} />
                        {profile && <a className="btn" href="#/progreso">Ver mi progreso</a>}
                        <InstalarApp />
                        {profile && tuAnioVisible({ teacher, tester, tuAnio, cuentas: true }) && <a className="btn ghost" href="#/tu-anio">Tu año en nuestra escuela</a>}
                      </>}
                  {/* Solo hace falta para dar de alta la cuenta docente, antes de completar un perfil. */}
                  {!profile && <p className="uid">Identificador de la cuenta: <code>{user.uid}</code></p>}
                  <button type="button" className="btn ghost" onClick={logout}>Cerrar sesión</button>
                </>
              )}
      </div>
    </>
  )
}
