// Aprobación de alumnos: quien se registra queda «pendiente» y solo el docente lo aprueba.
// Las cuentas anteriores no tienen el campo «estado» y cuentan como aprobadas.
export const isPending = (profile) => profile?.estado === 'pendiente'

// Cuenta que espera el visto bueno: tiene perfil, no es docente y su estado es pendiente.
export const isBaja = (profile) => profile?.estado === 'baja'
export const waitsApproval = ({ profile = null, teacher = false } = {}) => !teacher && (isPending(profile) || isBaja(profile))

// Incluye a la cuenta de prueba: si queda pendiente (por ejemplo al borrar su registro y volver a entrar) no puede hacer nada
// hasta que alguien la apruebe, y sin esta fila el docente no tenía dónde hacerlo.
export const pendingStudents = (students) => students.filter((s) => isPending(s))
