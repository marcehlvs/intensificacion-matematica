// Las actividades son las otras apps del profe, publicadas en GitHub Pages. «groups» es el reparto inicial por curso:
// el docente lo cambia desde la pantalla Actividades (queda en Firestore, config/actividades).
// Para sumar una app nueva, agregar una línea acá.
export const ACTIVIDADES = [
  { id: 'porcentajes', title: 'Porcentajes en acción', text: 'Porcentaje de una cantidad, aumentos, descuentos y gráfico circular.', url: 'https://marcehlvs.github.io/porcentajes-en-accion/', groups: ['1-A'] },
  { id: 'divisorx', title: 'DivisorX', text: 'Juego para descomponer números en factores primos.', url: 'https://bejarano-matematica.github.io/factorization-game/', groups: ['1-A'] },
  { id: 'mundial-q', title: 'Mundial de operaciones en Q', text: 'Penales con operaciones combinadas con racionales.', url: 'https://bejarano-matematica.github.io/MundialDeRacionales/', groups: ['1-A', '2-A'] },
  { id: 'geometria', title: 'Geometría en acción', text: 'Figuras planas, cuerpos geométricos y problemas paso a paso.', url: 'https://marcehlvs.github.io/geometria-app/', groups: ['1-A', '2-A'] },
  { id: 'rectas', title: 'Rectas en acción', text: 'Función lineal: tabla, pendiente, ordenada y rectas.', url: 'https://marcehlvs.github.io/funcion-lineal-app/', groups: ['2-A', '3-A'] },
  { id: 'algebraicas', title: 'Batalla algebraica', text: 'Expresiones algebraicas.', url: 'https://bejarano-matematica.github.io/ExpresionesAlgebraicas/', groups: ['2-A'] },
  { id: 'inecuaciones', title: 'Mundial de inecuaciones', text: 'Penales resolviendo inecuaciones.', url: 'https://bejarano-matematica.github.io/MundialDeInecuaciones/', groups: ['2-A', '3-A'] },
  { id: 'notacion', title: 'Notación científica', text: 'Desafío de notación científica.', url: 'https://bejarano-matematica.github.io/NotacionCientfica/', groups: ['2-A', '3-A'] },
  { id: 'estadistica-basica', title: 'Estadística desde cero', text: 'Tablas, gráficos, moda, mediana y media.', url: 'https://marcehlvs.github.io/estadistica-ciclo-basico/', groups: ['3-A'] },
  { id: 'modulo', title: 'Ecuaciones con módulo', text: 'Se resuelven aplicando la definición y se ven en la recta.', url: 'https://bejarano-matematica.github.io/EcuacionesConModulo/', groups: ['5-A', '5-B'] },
  { id: 'exponenciales', title: 'Ecuaciones exponenciales', text: 'Desafío de ecuaciones exponenciales.', url: 'https://bejarano-matematica.github.io/H4ck34nd0AIS/', groups: ['5-A', '5-B'] },
  { id: 'estadistica', title: 'Estadística', text: 'Análisis de datos.', url: 'https://marcehlvs.github.io/estadistica-app/', groups: ['5-A', '5-B'] },
  { id: 'probabilidad', title: 'Probabilidad desde cero', text: 'Probabilidad paso a paso.', url: 'https://marcehlvs.github.io/probabilidad-app/', groups: ['5-A', '5-B'] },
  { id: 'funciones', title: 'Estudio completo de funciones', text: 'Análisis de una función.', url: 'https://bejarano-matematica.github.io/analisis-funciones/', groups: ['6-B'] },
  { id: 'derivadas', title: 'Derivadas en acción', text: 'Definición, regla de la cadena, recta tangente y estudio de función.', url: 'https://marcehlvs.github.io/derivadas-app/', groups: ['6-B'] },
  { id: 'integrales', title: 'Integrales paso a paso', text: 'Del área bajo la curva a la integral definida e indefinida.', url: 'https://marcehlvs.github.io/integrales-app/', groups: ['6-B'] },
]
