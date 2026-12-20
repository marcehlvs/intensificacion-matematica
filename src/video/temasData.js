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
    visible: true,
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
    visible: true,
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
    visible: true,
    titulo: '2.º año · 1.er cuatrimestre',
    marca: 'los 5 temas',
    duracion: 82.4,
    archivos: archivos('2do-cuatrimestre-1'),
    // Segundo en que empieza cada tema (los temas con más pasos duran más).
    capitulos: [
      { id: 'enteros', t: 4, label: '01 Enteros', nombre: 'Enteros' },
      { id: 'racionales', t: 18, label: '02 Racionales', nombre: 'Racionales' },
      { id: 'sumas-algebraicas', t: 32, label: '03 Sumas algebraicas', nombre: 'Sumas algebraicas' },
      { id: 'expresiones-algebraicas', t: 48.4, label: '04 Expresiones algebraicas', nombre: 'Expresiones algebraicas' },
      { id: 'notacion-cientifica', t: 62.4, label: '05 Notación científica', nombre: 'Notación científica' },
    ],
    recordar: 'Entendé la regla, después calculá.',
    transcripcion: '2.º año, 1.er cuatrimestre: 5 temas, 5 reglas para recordar. '
      + 'Enteros: primero potencias y raíces; después multiplicaciones y divisiones; al final, sumas y restas. (−3)² − 2³ · 2 + 12 : (−4) = 9 − 8 · 2 + (−3) = 9 − 16 − 3 = −10. Ojo: −3² = −9, pero (−3)² = 9. '
      + 'Racionales: decimales a fracción; exponente negativo: se invierte la base. 2 elevado a −2 + 0,5 : 3 = 1/4 + 1/2 · 1/3 = 1/4 + 1/6 = 3/12 + 2/12 = 5/12. Ojo: 2 elevado a −2 es 1/4, no −4. '
      + 'Sumas algebraicas: un signo menos delante del paréntesis cambia el signo de todo lo de adentro. 15 − (m + 4) − (6 − 10) = 9 queda 15 − m − 4 − 6 + 10 = 9, o sea 15 − m = 9, y m = 6. Ojo: −(6 − 10) = −6 + 10: cambian los dos signos. '
      + 'Expresiones algebraicas: distributiva, multiplicá cada término por cada término; después, reducí. (2x² − x) · (x + 4) = 2x³ + 8x² − x² − 4x = 2x³ + 7x² − 4x. Ojo: sumá solo términos semejantes: 8x² − x² = 7x². '
      + 'Notación científica: un número entre 1 y 10 por una potencia de 10. Una galaxia está a 3.200.000 años luz: 3.200.000 = 3,2 · 1.000.000 = 3,2 · 10⁶. Ojo: el exponente es la cantidad de lugares que corrés la coma. '
      + 'Entendé la regla, después calculá. Ahora practicá en tu curso.',
  },
  {
    id: '2do-cuatrimestre-2',
    curso: '2',
    cuatrimestre: 2,
    visible: true,
    titulo: '2.º año · 2.º cuatrimestre',
    marca: 'los 5 temas',
    duracion: 96.8,
    archivos: archivos('2do-cuatrimestre-2'),
    // Segundo en que empieza cada tema (los temas con más pasos duran más).
    capitulos: [
      { id: 'ecuaciones', t: 4, label: '01 Ecuaciones', nombre: 'Ecuaciones' },
      { id: 'inecuaciones', t: 22.8, label: '02 Inecuaciones', nombre: 'Inecuaciones' },
      { id: 'funcion-lineal', t: 39.2, label: '03 Función lineal', nombre: 'Función lineal' },
      { id: 'estadistica', t: 55.6, label: '04 Estadística', nombre: 'Estadística' },
      { id: 'triangulos', t: 74.4, label: '05 Triángulos', nombre: 'Triángulos' },
    ],
    recordar: 'Entendé la regla, después calculá.',
    transcripcion: '2.º año, 2.º cuatrimestre: 5 temas, 5 reglas para recordar. '
      + 'Ecuaciones: despejá x, pasando lo que suma o resta al otro lado. 2(x + 3) − 5 = x + 9 queda 2x + 1 = x + 9, y x = 8. Verifico: 2 · 11 − 5 = 17 = 8 + 9. S = {8}. Ojo: verificá reemplazando en la ecuación original. '
      + 'Inecuaciones: se resuelven como una ecuación, pero al dividir por un negativo se invierte el signo. 5 − 2x > 11 queda −2x > 6, y x < −3; S = (−∞ ; −3). Ojo: con > o <, el extremo no entra: va paréntesis. '
      + 'Función lineal: y = mx + b, donde m es la pendiente y b la ordenada al origen. En y = 4x − 8 la pendiente es 4 y la ordenada al origen es −8. Para la raíz, y = 0: 4x = 8, entonces x = 2. Ojo: para la raíz, y = 0; para la ordenada, x = 0. '
      + 'Estadística: f es cuántas veces se repite cada dato y F es la frecuencia acumulada. Goles en 10 partidos: 0 goles, f = 2, F = 2, fr = 0,2, 20 %; 1 gol, f = 5, F = 7, fr = 0,5, 50 %; 2 goles, f = 3, F = 10, fr = 0,3, 30 %. Total 10. Ojo: fr = f : total y f % = fr · 100. '
      + 'Triángulos: baricentro, medianas; incentro, bisectrices; circuncentro, mediatrices; ortocentro, alturas. La circunferencia inscripta tiene centro en el incentro y su radio va del incentro al lado, perpendicular. La circunscripta tiene centro en el circuncentro y su radio va del circuncentro a un vértice. '
      + 'Entendé la regla, después calculá. Ahora practicá en tu curso.',
  },
  {
    id: '3ro-cuatrimestre-1',
    curso: '3',
    cuatrimestre: 1,
    visible: true,
    titulo: '3.er año · 1.er cuatrimestre',
    marca: 'los 5 temas',
    duracion: 82.4,
    archivos: archivos('3ro-cuatrimestre-1'),
    capitulos: [
      { id: 'calculos-combinados', t: 4, label: '01 Cálculos combinados', nombre: 'Cálculos combinados' },
      { id: 'ecuaciones', t: 18, label: '02 Ecuaciones', nombre: 'Ecuaciones' },
      { id: 'perimetro-area', t: 32, label: '03 Perímetro y área', nombre: 'Perímetro y área' },
      { id: 'productos-especiales', t: 48.4, label: '04 Productos especiales', nombre: 'Productos especiales' },
      { id: 'recta-numerica', t: 62.4, label: '05 Recta numérica', nombre: 'Recta numérica' },
    ],
    recordar: 'Un paso por vez, y siempre verificá.',
    transcripcion: '3.er año, 1.er cuatrimestre: 5 temas, 5 reglas para recordar. '
      + 'Cálculos combinados: paréntesis, potencias y raíces, después multiplicación y división, y al final suma y resta. 3² − (12 − 4) : 2 + √25 = 9 − 8 : 2 + 5 = 9 − 4 + 5 = 10. Ojo: primero 8 : 2; recién después se resta. '
      + 'Ecuaciones: lo que suma pasa restando; lo que multiplica pasa dividiendo. 3(x − 2) + 5 = 2x + 9 → 3x − 1 = 2x + 9 → x = 10. Ojo: el 3 multiplica a x y también al −2. '
      + 'Perímetro y área: el perímetro es la suma de los lados y el área, (B + b) · h : 2. Trapecio rectángulo con B = 11, b = 6, h = 12 y lado oblicuo 13: P = 11 + 6 + 12 + 13 = 42 cm y A = (11 + 6) · 12 : 2 = 17 · 12 : 2 = 102 cm². Ojo: h es la altura, no el lado oblicuo. '
      + 'Productos especiales: cuadrado de un binomio, (a + b)² = a² + 2ab + b². (x + 4)² = x² + 2 · x · 4 + 4² = x² + 8x + 16. Ojo: (x + 4)² no es x² + 16. '
      + 'Recta numérica: ubicá la raíz entre los cuadrados perfectos más cercanos. √16 < √20 < √25, o sea 4 < √20 < 5: √20 está entre 4 y 5. '
      + 'Un paso por vez, y siempre verificá. Ahora practicá en tu curso.',
  },
  {
    id: '3ro-cuatrimestre-2',
    curso: '3',
    cuatrimestre: 2,
    visible: true,
    titulo: '3.er año · 2.º cuatrimestre',
    marca: 'los 5 temas',
    duracion: 101.6,
    archivos: archivos('3ro-cuatrimestre-2'),
    // Segundo en que empieza cada tema (los temas con más pasos duran más).
    capitulos: [
      { id: 'inecuaciones', t: 4, label: '01 Inecuaciones', nombre: 'Inecuaciones' },
      { id: 'radicales', t: 20.4, label: '02 Radicales', nombre: 'Radicales' },
      { id: 'sistemas', t: 34.4, label: '03 Sistemas', nombre: 'Sistemas' },
      { id: 'ecuacion-de-la-recta', t: 50.8, label: '04 Ecuación de la recta', nombre: 'Ecuación de la recta' },
      { id: 'estadistica', t: 67.2, label: '05 Estadística', nombre: 'Estadística' },
    ],
    recordar: 'Resolvé con orden y revisá el resultado.',
    transcripcion: '3.er año, 2.º cuatrimestre: 5 temas, 5 reglas para recordar. '
      + 'Inecuaciones: se resuelven como una ecuación, pero al dividir por un negativo se invierte el signo. 2 − 3(x − 1) < 5x − 11 queda 5 − 3x < 5x − 11, o sea −8x < −16, entonces x > 2. S = (2 ; +∞). Ojo: con menor o igual, el extremo entra: corchete. '
      + 'Radicales: extraé del radicando el factor cuadrado y sumá los radicales semejantes. √28 + 3√63 − √175 = 2√7 + 9√7 − 5√7 = (2 + 9 − 5)√7 = 6√7. Ojo: solo se suman radicales con el mismo radicando. '
      + 'Sistemas: despejá la misma incógnita en las dos ecuaciones e igualá. 3x + y = 7 y x − y = 1: y = 7 − 3x e y = x − 1, entonces 7 − 3x = x − 1 y x = 2; y = 2 − 1 = 1. Ojo: con x hallada, reemplazala para hallar y. '
      + 'Ecuación de la recta: y = mx + b; las paralelas tienen la misma pendiente y las perpendiculares, pendientes inversas y opuestas. Recta por (2 ; −1) y (4 ; 5): m = (5 − (−1)) : (4 − 2) = 3; −1 = 3 · 2 + b, entonces b = −7; y = 3x − 7. Ojo: restá las y y las x en el mismo orden. '
      + 'Estadística: la marca es el punto medio del intervalo y la media es la suma de (marca · f) dividida por n. Minutos de lectura de 20 estudiantes: [0 ; 20) f = 4, F = 4, marca 10; [20 ; 40) f = 8, F = 12, marca 30; [40 ; 60) f = 8, F = 20, marca 50. Menos de 40 minutos: F = 12 estudiantes. 40 minutos o más: 8 de 20, o sea 40 %. Media: 680 : 20 = 34; mediana: 35; la media es menor que la mediana. Ojo: la media se divide por n = 20, no por 3 intervalos. '
      + 'Resolvé con orden y revisá el resultado. Ahora practicá en tu curso.',
  },
  {
    id: '5to-cuatrimestre-1',
    curso: '5',
    cuatrimestre: 1,
    visible: false,
    titulo: '5.º año · 1.er cuatrimestre',
    marca: 'los 3 temas',
    duracion: 59.2,
    archivos: archivos('5to-cuatrimestre-1'),
    capitulos: [
      { id: 'ecuaciones-modulo', t: 4, label: '01 Ecuaciones con módulo', nombre: 'Ecuaciones con módulo' },
      { id: 'funcion-modulo', t: 20.4, label: '02 Función módulo', nombre: 'Función módulo' },
      { id: 'ecuaciones-exponenciales', t: 36.8, label: '03 Ecuaciones exponenciales', nombre: 'Ecuaciones exponenciales' },
    ],
    recordar: 'Resolvé en casos y verificá siempre.',
    transcripcion: '5.º año, 1.er cuatrimestre: 3 temas, 3 reglas para recordar. '
      + 'Ecuaciones con módulo: |A| se resuelve en dos casos, A ≥ 0 y A < 0. |x + 3| = 8. Si x ≥ −3: x + 3 = 8, x = 5, que cumple la condición. Si x < −3: −(x + 3) = 8, x = −11, que también la cumple. S = {−11 ; 5}. Ojo: la solución debe cumplir la condición del caso. '
      + 'Función módulo: escribila por partes según el signo de lo de adentro. f(x) = 2|(2x − 1) − 3| + 1. Si x ≥ 2: 2(2x − 4) + 1 = 4x − 7. Si x < 2: −2(2x − 4) + 1 = −4x + 9. Entonces f(x) = 4x − 7 si x ≥ 2 y f(x) = −4x + 9 si x < 2. Ojo: el cambio de signo no afecta al +1 de afuera. '
      + 'Ecuaciones exponenciales: factor común de la menor potencia; después igualá bases. 3^(x+1) + 3^x = 36 → 3^x · (3 + 1) = 36 → 3^x = 9 = 3² → x = 2. Ojo: sumar 1 al exponente multiplica la potencia por 3. '
      + 'Resolvé en casos y verificá siempre. Ahora practicá en tu curso.',
  },
  {
    id: '5to-cuatrimestre-2-logaritmos',
    curso: '5',
    cuatrimestre: 2,
    visible: false,
    titulo: '5.º año · 2.º cuatrimestre · Logaritmos',
    marca: 'definición, propiedades y ecuación',
    duracion: 59.2,
    archivos: archivos('5to-cuatrimestre-2-logaritmos'),
    capitulos: [
      { id: 'definicion', t: 4, label: '01 Definición', nombre: 'Definición' },
      { id: 'propiedades', t: 18, label: '02 Propiedades', nombre: 'Propiedades' },
      { id: 'ecuacion-logaritmica', t: 34.4, label: '03 Ecuación logarítmica', nombre: 'Ecuación logarítmica' },
    ],
    recordar: 'Propiedades primero, después verificá el dominio.',
    transcripcion: '5.º año, Logaritmos: definición, propiedades y una ecuación. El logaritmo es el exponente al que elevás la base: log₂ 8 = 3 porque 2³ = 8; log₃ 81 = 4 porque 3⁴ = 81; log 1000 = 3 porque 10³ = 1000. Propiedades: el logaritmo de un producto es la suma de los logaritmos, el de un cociente es la resta y el de una potencia es el exponente por el logaritmo; log_b b = 1 y log_b 1 = 0. Ojo: log(a + b) no es log a + log b. Ecuación: log₂ x + log₂ (x − 2) = 3 se junta en log₂ [x · (x − 2)] = 3, o sea x · (x − 2) = 2³ = 8, x² − 2x − 8 = 0, x = 4 o x = −2. Dominio: x > 2, así que solo sirve x = 4. Ojo: x = −2 no sirve porque el argumento sería negativo. Propiedades primero, después verificá el dominio. Ahora practicá en tu curso.',
  },
  {
    id: '5to-cuatrimestre-2-funciones',
    curso: '5',
    cuatrimestre: 2,
    visible: false,
    titulo: '5.º año · 2.º cuatrimestre · Funciones',
    marca: 'exponencial y logarítmica, con gráficos',
    duracion: 80.4,
    archivos: archivos('5to-cuatrimestre-2-funciones'),
    capitulos: [
      { id: 'exponencial-dominio-e-imagen', t: 4, label: '01 Exponencial: dominio e imagen', nombre: 'Exponencial: dominio e imagen' },
      { id: 'exponencial-ejes-y-signo', t: 22.8, label: '02 Exponencial: ejes y signo', nombre: 'Exponencial: ejes y signo' },
      { id: 'logaritmica-dominio-e-imagen', t: 39.2, label: '03 Logarítmica: dominio e imagen', nombre: 'Logarítmica: dominio e imagen' },
      { id: 'logaritmica-ejes-y-signo', t: 58, label: '04 Logarítmica: ejes y signo', nombre: 'Logarítmica: ejes y signo' },
    ],
    recordar: 'Graficá con los puntos clave: asíntota, raíz y ordenada.',
    transcripcion: '5.º año, Funciones exponencial y logarítmica. Exponencial f(x) = 2ˣ − 4: dominio ℝ, asíntota y = −4, imagen (−4 ; ∞), creciente porque la base 2 es mayor que 1. Raíz: 2ˣ − 4 = 0 da x = 2. Ordenada: f(0) = 2⁰ − 4 = −3. Es positiva si x > 2. Logarítmica f(x) = log₂ (x − 1): dominio x > 1, asíntota x = 1, imagen ℝ, creciente. Raíz: x − 1 = 1, x = 2. No tiene ordenada porque x = 0 no está en el dominio. Es positiva si x > 2. Graficá con los puntos clave: asíntota, raíz y ordenada. Ahora practicá en tu curso.',
  },
  {
    id: '5to-cuatrimestre-2-combinatoria',
    curso: '5',
    cuatrimestre: 2,
    visible: false,
    titulo: '5.º año · 2.º cuatrimestre · Combinatoria',
    marca: 'tres preguntas, una fórmula',
    duracion: 75.6,
    archivos: archivos('5to-cuatrimestre-2-combinatoria'),
    capitulos: [
      { id: 'elegi-la-formula', t: 4, label: '01 Elegí la fórmula', nombre: 'Elegí la fórmula' },
      { id: 'permutaciones-con-repeticion', t: 22.8, label: '02 Permutaciones con repetición', nombre: 'Permutaciones con repetición' },
      { id: 'variaciones', t: 39.2, label: '03 Variaciones', nombre: 'Variaciones' },
      { id: 'combinaciones-y-probabilidad', t: 53.2, label: '04 Combinaciones y probabilidad', nombre: 'Combinaciones y probabilidad' },
    ],
    recordar: 'Primero las tres preguntas, después la fórmula.',
    transcripcion: '5.º año, Combinatoria: tres preguntas, una fórmula. Preguntate si entran todos, si importa el orden y si se repite. Entran todos: P = n!. Todos con repetidos: P = n! : (a! · b!). Con orden y sin repetir: V = n! : (n − k)!. Con orden y con repetición: VR = nᵏ. Sin orden: C = n! : (k! · (n − k)!). Anagramas de PAPA: 4! : (2! · 2!) = 24 : 4 = 6. Claves de 3 cifras distintas con los dígitos del 1 al 6: 6! : 3! = 720 : 6 = 120. Elegís 3 de 6 personas, 4 mujeres y 2 varones: posibles 20, favorables 4, P = 4/20 = 1/5 = 0,2. Primero las tres preguntas, después la fórmula. Ahora practicá en tu curso.',
  },
  {
    id: '5to-cuatrimestre-2-estadistica',
    curso: '5',
    cuatrimestre: 2,
    visible: false,
    titulo: '5.º año · 2.º cuatrimestre · Estadística',
    marca: 'Sturges y variabilidad',
    duracion: 75.6,
    archivos: archivos('5to-cuatrimestre-2-estadistica'),
    capitulos: [
      { id: 'tabla-de-frecuencias', t: 4, label: '01 Tabla de frecuencias', nombre: 'Tabla de frecuencias' },
      { id: 'ejemplo-con-sturges', t: 18, label: '02 Ejemplo con Sturges', nombre: 'Ejemplo con Sturges' },
      { id: 'medidas-de-variabilidad', t: 34.4, label: '03 Medidas de variabilidad', nombre: 'Medidas de variabilidad' },
      { id: 'ejemplo-de-variabilidad', t: 50.8, label: '04 Ejemplo de variabilidad', nombre: 'Ejemplo de variabilidad' },
    ],
    recordar: 'Ordená los datos, después calculá y comparás.',
    transcripcion: '5.º año, Estadística: frecuencias y variabilidad. Sturges: k = 1 + 3,322 · log n, R = máximo − mínimo, a = R : k. Ojo: redondeá k al entero más cercano. Ejemplo con n = 40, menor 12 y mayor 72: k ≈ 6,3, o sea 6; R = 60; a = 60 : 6 = 10. Variabilidad: media = suma de datos : n; varianza = promedio de (dato − media)²; desvío = raíz de la varianza; CV = desvío : media · 100. El desvío es poblacional: se divide por n. Datos 2 ; 4 ; 4 ; 4 ; 5 ; 5 ; 7 ; 9: media 40 : 8 = 5, varianza 32 : 8 = 4, desvío 2, CV = 2 : 5 · 100 = 40 %. Ordená los datos, después calculá y comparás. Ahora practicá en tu curso.',
  },
]

// Los que se pueden mostrar: con la bandera encendida y, si se indica, de ese curso y cuatrimestre.
export const videosVisibles = ({ curso, cuatrimestre } = {}, lista = VIDEOS_TEMAS) =>
  lista.filter((v) => v.visible && (curso == null || v.curso === String(curso)) && (cuatrimestre == null || v.cuatrimestre === cuatrimestre))
