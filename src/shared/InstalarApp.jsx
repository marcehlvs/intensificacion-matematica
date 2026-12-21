// Tarjeta «Instalar la app»: botón en Android/Chrome/Edge, pasos en iPhone/iPad y nada si ya está instalada.
import { useEffect, useState, useSyncExternalStore } from 'react'
import { esIOS, instalar, puedeInstalar, suscribirInstalacion, yaInstalada } from './instalar'

export default function InstalarApp() {
  const hay = useSyncExternalStore(suscribirInstalacion, puedeInstalar, () => false)
  const [ios, setIos] = useState(false)
  const [instalada, setInstalada] = useState(true)
  const [rechazada, setRechazada] = useState(false)
  useEffect(() => { setIos(esIOS()); setInstalada(yaInstalada()) }, [])
  if (instalada || (!hay && !ios) || rechazada) return null
  return (
    <section className="card" aria-labelledby="instalar-titulo">
      <h3 className="h3" id="instalar-titulo">Instalá la app en tu celular</h3>
      {hay ? (
        <>
          <p className="qpts">Se abre como una app, más rápido y con lo ya visitado disponible sin conexión.</p>
          <div className="row-actions">
            <button type="button" className="btn small" onClick={async () => { if ((await instalar()) === 'rechazada') setRechazada(true) }}>Instalar app</button>
          </div>
        </>
      ) : (
        <p className="qpts">En Safari tocá <strong>Compartir</strong> (el cuadrado con la flecha) y después <strong>Agregar a inicio</strong>. Se abre como una app.</p>
      )}
    </section>
  )
}
