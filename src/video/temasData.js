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
    id: '1ro-cuatrimestre-1',
    curso: '1',
    cuatrimestre: 1,
    visible: false,
    titulo: '1.º año · 1.er cuatrimestre',
    marca: 'los 4 temas',
    duracion: 66,
    archivos: archivos('1ro-cuatrimestre-1'),
    // Segundo en que empieza cada tema.
    capitulos: [
      { id: 'potenciacion', t: 4, label: '01 Potenciación y radicación', nombre: 'Potenciación y radicación' },
      { id: 'mcm-dcm', t: 18, label: '02 M.C.M. y D.C.M.', nombre: 'M.C.M. y D.C.M.' },
      { id: 'racionales', t: 32, label: '03 Racionales', nombre: 'Racionales' },
      { id: 'problemas', t: 46, label: '04 Problemas', nombre: 'Problemas' },
    ],
    recordar: 'Elegí la regla y después calculá.',
    transcripcion: '1.er cuatrimestre: 4 temas, 4 reglas para recordar. '
      + 'Potenciación y radicación: la raíz de un producto es el producto de las raíces. Raíz de 5 por raíz de 20 es raíz de 5 por 20, que es raíz de 100, o sea 10. '
      + 'M.C.M. y D.C.M.: el M.C.M. toma los factores comunes y no comunes con el mayor exponente; el D.C.M., solo los comunes con el menor exponente. 20 = 2² · 5 y 30 = 2 · 3 · 5: M.C.M. = 2² · 3 · 5 = 60 y D.C.M. = 2 · 5 = 10. Ojo: el D.C.M. no incluye los factores que no se repiten. '
      + 'Racionales: dividir fracciones es multiplicar por la inversa; después, simplificá. 2/3 : 4/9 = 2/3 · 9/4 = 18/12 = 3/2. Ojo: se invierte la segunda fracción, no la primera. '
      + 'Problemas: para repartir sin que sobre nada, usá el D.C.M. y dividí cada cantidad. Con 40 figuritas y 56 caramelos, el D.C.M. de 40 y 56 es 2³ = 8 bolsas; 40 : 8 = 5 figuritas y 56 : 8 = 7 caramelos. '
      + 'Elegí la regla y después calculá. Ahora practicá en tu curso.',
  },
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
  {
    id: '2do-cuatrimestre-1',
    curso: '2',
    cuatrimestre: 1,
    visible: false,
    titulo: '2.º año · 1.er cuatrimestre',
    marca: 'los 5 temas',
    duracion: 80,
    archivos: archivos('2do-cuatrimestre-1'),
    capitulos: [
      { id: 'enteros', t: 4, label: '01 Enteros', nombre: 'Enteros' },
      { id: 'racionales', t: 18, label: '02 Racionales', nombre: 'Racionales' },
      { id: 'sumas-algebraicas', t: 32, label: '03 Sumas algebraicas', nombre: 'Sumas algebraicas' },
      { id: 'expresiones-algebraicas', t: 46, label: '04 Expresiones algebraicas', nombre: 'Expresiones algebraicas' },
      { id: 'notacion-cientifica', t: 60, label: '05 Notación científica', nombre: 'Notación científica' },
    ],
    recordar: 'Cuidá los signos y revisá cada paso.',
    transcripcion: '2.º año, 1.er cuatrimestre: 5 temas, 5 reglas para recordar. '
      + 'Enteros: al multiplicar o dividir, signos iguales dan más y distintos dan menos. 6 · (−3) + 20 : (−5) = −18 + (−4) = −22. '
      + 'Racionales: igualá denominadores con el M.C.M. y sumá numeradores. 3/4 − 1/6 + 1/3 = 9/12 − 2/12 + 4/12 = 11/12. Ojo: el denominador común no se suma. '
      + 'Sumas algebraicas: un menos delante del paréntesis cambia todos los signos de adentro. 12 − (5 − 9) + (−3) = 12 − 5 + 9 − 3 = 13. Ojo: el menos cambia también el 9, no solo el 5. '
      + 'Expresiones algebraicas: multiplicá cada término y sumá solo los términos semejantes. 3x · (x − 2) + 4x² = 3x² − 6x + 4x² = 7x² − 6x. Ojo: x · x es x², no 2x. '
      + 'Notación científica: un número entre 1 y 10, multiplicado por una potencia de 10. 45.300.000: la coma se corre 7 lugares, es 4,53 · 10⁷. '
      + 'Cuidá los signos y revisá cada paso. Ahora practicá en tu curso.',
  },
  {
    id: '3ro-cuatrimestre-1',
    curso: '3',
    cuatrimestre: 1,
    visible: false,
    titulo: '3.er año · 1.er cuatrimestre',
    marca: 'los 5 temas',
    duracion: 80,
    archivos: archivos('3ro-cuatrimestre-1'),
    capitulos: [
      { id: 'calculos-combinados', t: 4, label: '01 Cálculos combinados', nombre: 'Cálculos combinados' },
      { id: 'ecuaciones', t: 18, label: '02 Ecuaciones', nombre: 'Ecuaciones' },
      { id: 'perimetro-area', t: 32, label: '03 Perímetro y área', nombre: 'Perímetro y área' },
      { id: 'productos-especiales', t: 46, label: '04 Productos especiales', nombre: 'Productos especiales' },
      { id: 'recta-numerica', t: 60, label: '05 Recta numérica', nombre: 'Recta numérica' },
    ],
    recordar: 'Un paso por vez, y siempre verificá.',
    transcripcion: '3.er año, 1.er cuatrimestre: 5 temas, 5 reglas para recordar. '
      + 'Cálculos combinados: paréntesis, potencias y raíces, después multiplicación y división, y al final suma y resta. 3² − (12 − 4) : 2 + √25 = 9 − 8 : 2 + 5 = 9 − 4 + 5 = 10. Ojo: primero 8 : 2; recién después se resta. '
      + 'Ecuaciones: lo que suma pasa restando; lo que multiplica pasa dividiendo. 3(x − 2) + 5 = 2x + 9 → 3x − 1 = 2x + 9 → x = 10. Ojo: el 3 multiplica a x y también al −2. '
      + 'Perímetro y área: el perímetro es la suma de los lados y el área, base por altura. Rectángulo de 9 cm por 4 cm: P = 2 · (9 + 4) = 26 cm y A = 9 · 4 = 36 cm². '
      + 'Productos especiales: cuadrado de un binomio, (a + b)² = a² + 2ab + b². (x + 4)² = x² + 2 · x · 4 + 4² = x² + 8x + 16. Ojo: (x + 4)² no es x² + 16. '
      + 'Recta numérica: ubicá la raíz entre los cuadrados perfectos más cercanos. √16 < √20 < √25, o sea 4 < √20 < 5: √20 está entre 4 y 5. '
      + 'Un paso por vez, y siempre verificá. Ahora practicá en tu curso.',
  },
]

// Los que se pueden mostrar: con la bandera encendida y, si se indica, de ese curso y cuatrimestre.
export const videosVisibles = ({ curso, cuatrimestre } = {}, lista = VIDEOS_TEMAS) =>
  lista.filter((v) => v.visible && (curso == null || v.curso === String(curso)) && (cuatrimestre == null || v.cuatrimestre === cuatrimestre))
