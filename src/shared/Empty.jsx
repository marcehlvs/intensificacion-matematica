import { Inbox } from './Icons'

// Estado vacío: qué pasó y qué puede hacer la persona ahora.
export default function Empty({ icon = <Inbox />, title, children, action }) {
  return (
    <div className="empty">
      {/* Hoja de cuaderno con una curva: va dentro del código, sin imágenes aparte. */}
      <svg className="dibujo" viewBox="0 0 160 90" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <rect x="30" y="6" width="100" height="78" rx="8" opacity=".35" />
        <path d="M42 68h76M46 74V18" opacity=".6" />
        <path d="M50 62c14 0 18-30 32-30s14 18 32-10" />
        <circle cx="82" cy="32" r="4" fill="currentColor" />
      </svg>
      <div className="ico" aria-hidden="true">{icon}</div>
      <h2>{title}</h2>
      <p>{children}</p>
      {action}
    </div>
  )
}
