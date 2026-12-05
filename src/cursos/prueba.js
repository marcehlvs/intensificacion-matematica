// Alumnos ficticios para ver cómo quedan las listas. Se arman en el navegador: no se guardan en Firebase,
// no tienen cuenta y no aparecen para nadie más que el docente.
import { CURSOS } from './data'

const APELLIDOS = ['Acosta', 'Benítez', 'Cabrera', 'Díaz', 'Escobar', 'Fernández', 'Gómez', 'Herrera', 'Ibarra', 'Juárez', 'Ledesma', 'Medina', 'Núñez', 'Ojeda', 'Paz', 'Quiroga', 'Ríos', 'Sosa', 'Torres', 'Vega']
const NOMBRES = ['Agustina', 'Bruno', 'Camila', 'Dylan', 'Emilia', 'Franco', 'Guadalupe', 'Hernán', 'Isabella', 'Joaquín', 'Lara', 'Mateo', 'Nicole', 'Octavio', 'Pilar', 'Ramiro', 'Sofía', 'Thiago', 'Valentina', 'Zoe']
export const POR_CURSO = 20

export const ALUMNOS_PRUEBA = CURSOS.flatMap((c, i) => Array.from({ length: POR_CURSO }, (_, j) => ({
  uid: `prueba-${c.id}-${j + 1}`,
  name: `${APELLIDOS[j]} ${NOMBRES[(j + i * 3) % NOMBRES.length]}`,
  email: `prueba.${c.id.toLowerCase()}.${String(j + 1).padStart(2, '0')}@ejemplo.com`,
  course: c.course, section: c.section, prueba: true,
})))
