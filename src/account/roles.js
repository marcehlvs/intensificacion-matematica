// Roles de la escuela. Hoy solo el alumno puede ingresar: los demás están apagados («enabled: false») hasta que estén
// probados. Se enciende uno cambiando su «enabled» y publicando, pero eso no alcanza para que alguien lo tenga:
// el rol de una cuenta lo asigna solo el docente (colección «roles» de Firestore, que la app no puede escribir).
export const ROLES = [
  { id: 'alumno', label: 'Alumno', enabled: true },
  { id: 'familia', label: 'Familia', enabled: false },
  { id: 'directivo', label: 'Directivo', enabled: false },
  { id: 'preceptor', label: 'Preceptor', enabled: false },
  { id: 'docente', label: 'Docente', enabled: false },
]

export const enabledRoles = () => ROLES.filter((r) => r.enabled)
export const isEnabled = (id) => !!ROLES.find((r) => r.id === id)?.enabled
// Quien se registra solo puede hacerlo como alumno; los demás roles los da el docente.
export const selfServiceRoles = () => enabledRoles().filter((r) => r.id === 'alumno')
