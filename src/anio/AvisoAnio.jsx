// Aviso flotante de «Tu año en nuestra escuela»: grande hasta que el alumno lo abre; después queda como un botón chico.
import { TITULO_ANIO } from './nombre'
import { useEffect, useState } from 'react'
import { useAccount, anioActivo } from '../account/store'
import { tuAnioVisible } from './anioLogic'

const leer = (k) => { try { return localStorage.getItem(k) === '1' } catch { return false } }
const marcar = (k) => { try { localStorage.setItem(k, '1') } catch { /* sin almacenamiento: el aviso vuelve a aparecer */ } }

const Estrella = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" /></svg>
)

export default function AvisoAnio({ path }) {
  const { user, profile, teacher, tester, tuAnio } = useAccount()
  const anio = anioActivo()
  const clave = `tuanio:visto:${user?.uid}:${anio}`
  const aqui = path.split('/')[0] === 'tu-anio'
  const [, redibujar] = useState(0)
  useEffect(() => { if (aqui && user) { marcar(clave); redibujar((n) => n + 1) } }, [aqui, clave, user])

  // No tapa los controles del modo aventura.
  if (!user || !profile || teacher || aqui || path.includes('/juego') || !tuAnioVisible({ teacher, tester, tuAnio, cuentas: true })) return null
  if (leer(clave)) return <a className="aviso-anio chico" href="#/tu-anio" aria-label={`${TITULO_ANIO}`} title={`${TITULO_ANIO}`}><Estrella /></a>
  return (
      <a className="aviso-anio" href="#/tu-anio">
        <span className="aviso-anio-sello"><Estrella /></span>
        <span className="aviso-anio-texto"><strong>Tu {anio} está listo</strong><span>Mirá tus mejores momentos</span></span>
        <span className="aviso-anio-cta">Ver</span>
      </a>
  )
}
