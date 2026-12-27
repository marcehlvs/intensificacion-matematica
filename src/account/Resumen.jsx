// Pendientes del administrador, arriba del panel docente. Se lee una vez al abrir el panel (o con «Actualizar»), con
// conteos de Firestore siempre que se puede. Consultas y entregas se suman solas cuando su herramienta tiene «open: true».
import { useState } from 'react'
import { HERRAMIENTAS } from '../cursos/data'
import { useLoad } from './common'
import { anioActivo } from './store'

const abierta = (id) => HERRAMIENTAS.some((h) => h.id === id && h.open)

export default function Resumen({ onAlumnos, onFamilias }) {
  // Fijo mientras el panel está abierto: useLoad vuelve a leer si el argumento cambia.
  const [opciones] = useState(() => ({ anio: anioActivo(), consultas: abierta('consultas'), entregas: abierta('trabajos') }))
  const { data, error, reload } = useLoad('resumenPendientes', opciones)
  if (error) return <p className="qpts">No se pudieron contar los pendientes. <button type="button" className="link" onClick={reload}>Reintentar</button></p>
  if (!data) return null
  const items = [
    ['alumnos', 'Alumnos por aprobar', { onClick: onAlumnos }],
    ['familias', 'Familias por aprobar', { onClick: onFamilias }],
    ['revisar', 'Notas a revisar', { href: '#/materias' }],
    ['pedidos', 'Pedidos de carga sin leer', { href: '#/materias' }],
    ['consultas', 'Consultas sin responder', { href: '#/cursos' }],
    ['entregas', 'Entregas sin devolución', { href: '#/cursos' }],
  ].filter(([id]) => data[id] !== undefined)
  return (
    <section className="resumen" aria-label="Pendientes">
      {items.map(([id, label, { href, onClick }]) => {
        const Tag = href ? 'a' : 'button'
        return (
          <Tag key={id} className={`card resumen-item${data[id] ? ' on' : ''}`} {...(href ? { href } : { type: 'button', onClick })}>
            <strong>{data[id]}</strong><span>{label}</span>
          </Tag>
        )
      })}
      <button type="button" className="link" onClick={reload}>Actualizar</button>
    </section>
  )
}
