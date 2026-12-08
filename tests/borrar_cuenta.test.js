// Baja y borrado definitivo de personas.
import { describe, it, expect } from 'vitest'
import { frase, fraseCoincide, resumen, sinAlumno, sinUid, DE_ALUMNO } from '../src/account/borrarCuentaLogic'
import { waitsApproval } from '../src/account/aprobacion'
import { roleRows } from '../src/account/roles'

describe('borrado definitivo', () => {
  it('pide una frase con el nombre, sin exigir tildes ni mayúsculas', () => {
    expect(frase('Ana Pérez')).toBe('BORRAR ANA PÉREZ')
    expect(fraseCoincide('borrar ana perez', 'Ana Pérez')).toBe(true)
    expect(fraseCoincide('borrar', 'Ana Pérez')).toBe(false)
  })
  it('avisa si hay registros escolares', () => {
    expect(resumen({ lecturas: 2 }).escolar).toBe(false)
    expect(resumen({ notasFinales: 1 })).toEqual({ items: ['notas finales: 1'], escolar: true })
  })
  it('incluye las colecciones nuevas de la escuela', () => {
    const cols = DE_ALUMNO.map(([c]) => c)
    for (const c of ['inscripciones', 'notasMateria', 'notasFinales', 'asistenciaBoletin', 'boletinesPublicados', 'lecturas']) expect(cols).toContain(c)
  })
  it('saca al alumno de planteles y familias', () => {
    expect(sinAlumno([{ uid: 'a' }, { uid: 'b' }], 'a')).toEqual([{ uid: 'b' }])
    expect(sinUid(['a', 'b'], 'b')).toEqual(['a'])
  })
})

describe('baja', () => {
  it('un alumno de baja no entra', () => { expect(waitsApproval({ profile: { estado: 'baja' } })).toBe(true) })
  it('el panel de roles la muestra', () => { expect(roleRows([{ uid: 'u', rol: 'docente', activo: false }])[0].baja).toBe(true) })
})
