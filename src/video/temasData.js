// Videos de síntesis por tema (uno por cuatrimestre). Se generan con scripts/video_temas/ (ver README.md).
// Todo queda cerrado a los alumnos hasta poner `visible: true` en el video que se quiera abrir.
const base = import.meta.env.BASE_URL
const archivos = (id) => ({
  mp4: `${base}video/temas/${id}/video.mp4`,
  hd: `${base}video/temas/${id}/video-1080.mp4`,
  webm: `${base}video/temas/${id}/video.webm`,
  poster: `${base}video/temas/${id}/poster.webp`,
  thumb: `${base}video/temas/${id}/thumb.webp`,
})

export const VIDEOS_TEMAS = [
  {
    id: '1ro-cuatrimestre-2',
    curso: '1',
    cuatrimestre: 2,
    visible: false,
    titulo: '1.º año · 2.º cuatrimestre',
    marca: 'los 5 temas',
    duracion: 80,
    archivos: archivos('1ro-cuatrimestre-2'),
    // Segundo en que empieza cada tema.
    capitulos: [
      { id: 'decimales', t: 4, label: '01 Decimales', nombre: 'Decimales' },
      { id: 'porcentaje', t: 18, label: '02 Porcentaje', nombre: 'Porcentaje' },
      { id: 'proporcionalidad', t: 32, label: '03 Proporcionalidad', nombre: 'Proporcionalidad' },
      { id: 'angulos', t: 46, label: '04 Ángulos', nombre: 'Ángulos' },
      { id: 'estadistica', t: 60, label: '05 Estadística', nombre: 'Estadística' },
    ],
    recordar: 'Una regla clara vale más que diez cuentas.',
    transcripcion: '2.º cuatrimestre: 5 temas, 5 reglas para recordar. '
      + 'Decimales: orden de las operaciones: paréntesis, potencias, multiplicación y división, después suma y resta. 8 − (3,2 − 1,7) · 2,4 = 8 − 1,5 · 2,4 = 8 − 3,6 = 4,4. '
      + 'Porcentaje: descuento = precio · porcentaje : 100; después, restá. Buzo de $8.400 con 25% de descuento: 8.400 · 25 : 100 = $2.100 y pagás 8.400 − 2.100 = $6.300. Ojo: el descuento no es lo que pagás. '
      + 'Proporcionalidad: en la inversa, el producto se mantiene constante. 3 obreros tardan 10 días: 3 · 10 = 30; con 6 obreros, 30 : 6 = 5 días. '
      + 'Ángulos: 60 segundos son 1 minuto y 60 minutos son 1 grado. 15° 40′ 20″ + 20° 35′ 50″ = 35° 75′ 70″ = 36° 16′ 10″. Ojo: se pasa de 60, no de 100. '
      + 'Estadística: la frecuencia es cuántas veces se repite cada dato. Perro 5 (0,5), Gato 3 (0,3), Pez 2 (0,2); total 10 y 1. '
      + 'Una regla clara vale más que diez cuentas. Ahora practicá en tu curso.',
  },
]

// Los que se pueden mostrar: con la bandera encendida y, si se indica, de ese curso y cuatrimestre.
export const videosVisibles = ({ curso, cuatrimestre } = {}, lista = VIDEOS_TEMAS) =>
  lista.filter((v) => v.visible && (curso == null || v.curso === String(curso)) && (cuatrimestre == null || v.cuatrimestre === cuatrimestre))
