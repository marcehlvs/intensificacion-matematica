import { STAGES } from './rewards'

const src = (stage) => `${import.meta.env.BASE_URL}avatar/capucha/e${stage}.jpg`

// Anteojos dibujados encima, en las mismas coordenadas que la imagen (1200 × 896).
const Glasses = () => (
  <svg viewBox="0 0 1200 896" aria-hidden="true">
    <g fill="#ffffff" fillOpacity="0.12" stroke="#17161a" strokeWidth="6" strokeLinejoin="round">
      <rect x="494" y="262" width="82" height="50" rx="18" />
      <rect x="617" y="261" width="82" height="50" rx="18" />
    </g>
    <path d="M576 278 Q596 268 617 277 M494 276 L455 270 M699 275 L737 269" fill="none" stroke="#17161a" strokeWidth="6" strokeLinecap="round" />
  </svg>
)

export default function AvatarCard({ progress, glasses, onGlasses }) {
  const { done, total, stage, next } = progress
  return (
    <section className="card avatar" aria-label="Avatar">
      <p className="qpts">Prueba del avatar: lo ves solo vos. Tus alumnos todavía no.</p>
      <div className="avatar-art">
        <img src={src(stage)} width="840" height="627"
          alt={stage ? `Personaje con ${stage} de ${STAGES.length} partes a color` : 'Personaje en blanco y negro'} />
        {glasses && <Glasses />}
      </div>
      <p role="status">
        <strong>{done} de {total} ítems.</strong>{' '}
        {next ? `${next.left === 1 ? 'Falta 1' : `Faltan ${next.left}`} para: ${next.name}.` : '¡Personaje completo!'}
      </p>
      <label className="avatar-opt"><input type="checkbox" checked={glasses} onChange={(e) => onGlasses(e.target.checked)} /> Anteojos</label>
    </section>
  )
}
