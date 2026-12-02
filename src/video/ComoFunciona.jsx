const base = import.meta.env.BASE_URL
const SRC = {
  mp4: `${base}video/como-funciona.mp4`,
  webm: `${base}video/como-funciona.webm`,
  poster: `${base}video/como-funciona-poster.webp`,
}
const TEXTO = 'Esta plataforma no reemplaza la intensificación en el aula: es una herramienta de ayuda para llevarla a cabo de la mejor manera. Ingresás con tu email, elegís tu curso, sección y cuatrimestre, resolvés ejercicios con corrección y paso a paso, ves tu avance (y tu avatar recupera el color con cada acierto), descargás los exámenes y podés seguir desde otro dispositivo, en modo claro u oscuro.'

// Video de 60 s que explica cómo funciona la plataforma. Se reproduce solo cuando el alumno lo pide:
// no se descarga hasta entonces (preload="none"), tiene sonido y controles propios del navegador.
export default function ComoFunciona() {
  return (
    <section className="como" aria-labelledby="como-titulo">
      <h2 id="como-titulo">¿Cómo funciona?</h2>
      <p className="como-sub">Un recorrido de un minuto. Es una ayuda para la intensificación, no la reemplaza: el aula sigue siendo el lugar principal.</p>
      <video className="como-video" controls playsInline preload="none" poster={SRC.poster} aria-describedby="como-texto">
        <source src={SRC.webm} type="video/webm" />
        <source src={SRC.mp4} type="video/mp4" />
        Tu navegador no puede reproducir el video.
      </video>
      <p id="como-texto" className="sr-only">{TEXTO}</p>
    </section>
  )
}
