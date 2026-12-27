import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { TITULO_ANIO } from './anio/nombre'
import instagram from './shared/instagram.png'
import Cargando from './shared/Cargando'
import Icono from './shared/Icono'
import Splash from './shared/Splash'
import { sectionsFor, studentRedirect } from './sections'
import { toolsFor } from './cursos/data'
import Home from './Home'
import ThemeToggle from './shared/ThemeToggle'
import TextSizeToggle from './shared/TextSizeToggle'
import { accountsEnabled, startAccounts, useAccount, canEnter, chooseAvatar, backend, captureIngresoCode } from './account/store'
import Notice from './shared/Notice'
import LoadBoundary from './shared/LoadBoundary'
import Account from './account/Account'
import { introSeen, markIntroSeen } from './intro/seen'
import { waitsApproval } from './account/aprobacion'
import { rolTema, aplicarRolTema } from './account/rolTema'

const MyProgress = lazy(() => import('./account/MyProgress'))
import AvisoAnio from './anio/AvisoAnio'
const TuAnio = lazy(() => import('./anio/TuAnio'))
const Teacher = lazy(() => import('./account/Teacher'))
const AvatarChooser = lazy(() => import('./avatar/AvatarChooser'))
const IntroVideo = lazy(() => import('./intro/IntroVideo'))
const Preceptor = lazy(() => import('./account/Preceptor'))
const Materias = lazy(() => import('./account/Materias'))
const Familia = lazy(() => import('./account/Familia'))
const Directivo = lazy(() => import('./account/Directivo'))
const Pending = lazy(() => import('./account/Pending'))
const PruebaBanner = lazy(() => import('./account/PruebaBanner'))
// Pantallas que no figuran en la portada.
const EXTRA = [
  { path: 'cuenta', label: 'Mi cuenta', Component: Account },
  { path: 'progreso', label: 'Mi progreso', Component: MyProgress },
  { path: 'tu-anio', label: TITULO_ANIO, Component: TuAnio },
  { path: 'docente', label: 'Panel docente', Component: Teacher },
  { path: 'preceptor', label: 'Preceptor', Component: Preceptor },
  { path: 'directivo', label: 'Directivo', Component: Directivo },
  { path: 'materias', label: 'Mis materias', Component: Materias },
  { path: 'familia', label: 'Familia', Component: Familia },
]

function AccountLink({ current }) {
  const { user, teacher, scores } = useAccount()
  const unread = teacher ? (scores || []).filter((s) => !s.read).length : 0
  const label = (teacher ? 'Panel docente' : user ? 'Mi cuenta' : 'Ingresar') + (unread ? `: ${unread} ${unread === 1 ? 'nota nueva' : 'notas nuevas'}` : '')
  return (
    <a className={`account-link ${user ? 'signed' : ''}`} href={teacher ? '#/docente' : '#/cuenta'} aria-label={label} title={label} aria-current={current ? 'page' : undefined}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>
      {unread > 0 && <span className="account-badge" aria-hidden="true">{unread > 99 ? '99+' : unread}</span>}
    </a>
  )
}

// Pantalla propia de cada rol de la escuela (los demás roles todavía no tienen).
const ROLE_PANELS = { preceptor: 'preceptor', directivo: 'directivo', docente: 'materias', familia: 'familia' }

// Navegación por «#/ruta»: funciona en cualquier hosting estático (Firebase Hosting) sin configuración extra.
const readPath = () => window.location.hash.replace(/^#\/?/, '')

export default function App() {
  const [path, setPath] = useState(readPath)
  const main = useRef(null)
  const first = useRef(true)

  useEffect(() => {
    const onChange = () => { setPath(readPath()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const [root, ...rest] = path.split('/')
  useEffect(() => { if (captureIngresoCode(window.location.hash) && accountsEnabled) window.location.replace('#/cuenta') }, [path])
  useEffect(startAccounts, [])
  const account = useAccount()
  // Color de acento según el rol (solo estilo: no cambia qué pantallas ve ni qué puede hacer cada cuenta).
  const temaRol = rolTema(account)
  useEffect(() => { aplicarRolTema(temaRol) }, [temaRol])
  // Con todas las herramientas cerradas, el alumno ve solo la intensificación.
  const sections = sectionsFor(account, toolsFor(false).some((h) => h.ready))
  const section = [...sections, ...EXTRA].find((s) => s.path === root)
  const allowed = accountsEnabled ? canEnter(account) : true
  // Registrado pero sin aprobar: no ve nada de la escuela hasta que el docente lo apruebe.
  const pending = accountsEnabled && allowed && !account.role && waitsApproval(account)
  // Cuenta con un rol de la escuela habilitado (el preceptor, el directivo, el docente de materia y la familia tienen pantalla): ve solo la suya.
  const rolePath = allowed && !account.teacher ? ROLE_PANELS[account.role] || null : null
  const roleOnly = allowed && !account.teacher && !!account.role
  const roleRedirect = roleOnly && rolePath && root !== rolePath ? `#/${rolePath}` : null
  // Depende también de «path»: si la dirección cambia y el destino es el mismo, hay que volver a redirigir.
  useEffect(() => { if (roleRedirect) window.location.replace(roleRedirect) }, [roleRedirect, path])
  // En la versión publicada nunca se abre sin Firebase configurado.
  const unconfigured = !accountsEnabled && import.meta.env.PROD
  // El alumno solo llega a la portada, la intensificación, su cuenta y su progreso: cualquier otra dirección
  // (#/docente, #/cursos…) lo devuelve a la portada.
  const redirect = allowed && !unconfigured ? studentRedirect(account, root) : null
  useEffect(() => { if (redirect) window.location.replace(redirect) }, [redirect])
  // Intro en video: una vez por dispositivo, antes del ingreso (sin cuenta abierta). «#/intro» la abre a pedido.
  const [introDone, setIntroDone] = useState(introSeen)
  const showIntro = !unconfigured && (root === 'intro' || (accountsEnabled && !introDone && account.status === 'ready' && !account.user))
  // Al terminar de ingresar (email verificado y perfil listo) se va a la portada, no directo a un curso.
  const wasOut = useRef(false)
  if (accountsEnabled && account.status === 'ready' && !account.user) wasOut.current = true
  useEffect(() => {
    // Quien tiene un rol de la escuela va a su pantalla (arriba), no a la portada.
    if (allowed && wasOut.current && root === 'cuenta') { wasOut.current = false; if (!roleOnly) window.location.hash = '#/' }
  }, [allowed, root, roleOnly])
  const enterFromIntro = () => { markIntroSeen(); setIntroDone(true); window.location.hash = '#/cuenta' }
  useEffect(() => {
    document.title = `${section ? section.label : 'Inicio'} – Matemática`
    // Al cambiar de pantalla el foco pasa al contenido (lectores de pantalla y teclado).
    if (first.current) first.current = false
    else main.current?.focus({ preventScroll: true })
  }, [path, section])

  return (
    <>
    <Splash skip={showIntro} />
    <div className="app" inert={showIntro ? '' : undefined}>
      <a className="skip" href="#contenido" onClick={(e) => { e.preventDefault(); main.current?.focus() }}>Saltar al contenido</a>
      <div className="nav-wrap">
        <nav className="nav" aria-label="Secciones">
          <a className="brand" href="#/" aria-label="Inicio" aria-current={!section ? 'page' : undefined}>
            <Icono />
            <span className="brand-name">Matemática</span>
          </a>
          {allowed && !pending && !roleOnly && !unconfigured && sections.filter((s) => !s.hidden).map((s) => (
            <a key={s.path} href={`#/${s.href || s.path}`} aria-current={section === s || s.covers?.includes(root) ? 'page' : undefined} aria-label={s.label}>
              <span className="nav-full">{s.label}</span><span className="nav-short" aria-hidden="true">{s.short || s.label}</span>
            </a>
          ))}
          <span className="spacer" />
          {accountsEnabled && <AccountLink current={root === 'cuenta' || root === 'docente'} />}
          <TextSizeToggle />
          <ThemeToggle />
        </nav>
      </div>

      <main id="contenido" ref={main} tabIndex={-1}>
        {allowed && !pending && !unconfigured && account.tester && <Suspense fallback={null}><PruebaBanner /></Suspense>}
        {account.codigoPendiente && !account.user && <Notice tone="info">Ingresá con tu cuenta de Google o con tu email para activar el código de tu cuaderno de comunicaciones.</Notice>}
        {account.ingreso?.ok && account.ingreso.tipo === 'alumno' && <Notice tone="success">¡Listo, {account.ingreso.nombre}! Tu cuenta quedó vinculada a tu curso.</Notice>}
        {account.ingreso?.ok && account.ingreso.tipo === 'familia' && <Notice tone="info">Tu cuenta quedó vinculada. Falta que la escuela la apruebe para ver la información de tu hijo o hija.</Notice>}
        {account.ingreso && !account.ingreso.ok && <Notice tone="warn">{account.ingreso.message}</Notice>}
        {account.saveError && <Notice tone="warn">No se pudo guardar tu último resultado. Revisá la conexión.</Notice>}
        {account.backupError && <Notice tone="warn">Tu avance está guardado en este dispositivo, pero no se pudo sincronizar con tu cuenta. Revisá la conexión.</Notice>}
        {/* «version» cambia cuando llega avance de otro dispositivo: la sección se vuelve a dibujar. */}
        <LoadBoundary key={root === 'intensificacion' ? `${path}|${account.version}` : path}>
          <Suspense fallback={<Cargando />}>
            {unconfigured ? <Notice tone="warn">Falta configurar Firebase (ver docs/FIREBASE.md).</Notice>
              : !allowed ? <Account />
                : roleOnly && !rolePath ? <><Notice tone="info">{account.role === 'baja' ? 'Tu cuenta está dada de baja. Si es un error, avisá a la escuela.' : 'Tu rol todavía no tiene pantalla en la aplicación.'}</Notice><button type="button" className="btn ghost" onClick={async () => (await backend()).logout()}>Cerrar sesión</button></>
                : roleRedirect ? <Cargando />
                : pending ? <Pending />
                : redirect ? <Cargando />
                  : section ? <section.Component rest={rest} /> : <Home />}
          </Suspense>
        </LoadBoundary>
      </main>

      {allowed && !pending && !roleOnly && !unconfigured && account.avatarAsk && (
        <Suspense fallback={null}>
          <AvatarChooser onLater={() => chooseAvatar()}
            onPick={(id) => { chooseAvatar(id); window.location.hash = '#/' }} />
        </Suspense>
      )}

      {allowed && !pending && !roleOnly && !unconfigured && <AvisoAnio path={path} />}

      <footer className="credit">
        Creado por el Prof. Juan Marcelo Bejarano · Material de práctica no oficial
        <span className="credit-note">¿Querés esta app para tu curso? Escribime{' '}
          <a className="credit-social" href="https://www.instagram.com/prof.mbejarano" target="_blank" rel="noreferrer" aria-label="Instagram del profe (se abre en otra pestaña)">
            <img src={instagram} alt="" width="24" height="24" />
          </a>
        </span>
      </footer>
    </div>
    {showIntro && <Suspense fallback={null}><IntroVideo onEnter={enterFromIntro} /></Suspense>}
    </>
  )
}
