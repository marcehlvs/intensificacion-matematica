// Alta de docentes por el directivo: validación del email y nombre de la invitación (sin Firebase).
import { describe, it, expect } from 'vitest'
import { docenteInvite } from '../src/account/familiasLogic'

describe('docenteInvite', () => {
  it('arma una invitación de rol docente con el email en minúscula', () => {
    expect(docenteInvite('  Ana.Lopez@Gmail.com ', ' Ana   López ')).toEqual({ invite: { email: 'ana.lopez@gmail.com', rol: 'docente', nombre: 'Ana López' } })
  })
  it('el nombre es opcional', () => {
    expect(docenteInvite('a@b.com').invite.nombre).toBe('')
  })
  it('rechaza email vacío o inválido', () => {
    for (const e of ['', '   ', 'sin-arroba', 'a@b', 'a b@c.com', 'a@b.', 'a/b@c.com']) expect(docenteInvite(e).error).toBeTruthy()
  })
  it('recorta el nombre a 80 caracteres (tope de las reglas)', () => {
    expect(docenteInvite('a@b.com', 'x'.repeat(200)).invite.nombre).toHaveLength(80)
  })
  it('nunca devuelve otro rol ni hijos', () => {
    const { invite } = docenteInvite('a@b.com', 'Ana')
    expect(invite.rol).toBe('docente')
    expect('hijos' in invite).toBe(false)
  })
})
