// Invitaciones y familias (paso 3): lectura de la lista pegada o del CSV.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { parseInvites, planInvites, childNames } from '../src/account/familiasLogic'

const accounts = [
  { uid: 'u1', name: 'Juan Pérez', email: 'Juan@gmail.com' },
  { uid: 'u2', name: 'Ana Pérez', email: 'ana@gmail.com' },
  { uid: 'u3', name: 'Beto', email: 'beto@gmail.com' },
]

describe('parseInvites', () => {
  it('una familia con sus hijos por email (sin importar mayúsculas)', () => {
    const { invites, errors } = parseInvites('MARIA@gmail.com; María Pérez; familia; juan@gmail.com; ana@gmail.com', accounts)
    expect(errors).toEqual([])
    expect(invites).toEqual([{ email: 'maria@gmail.com', rol: 'familia', nombre: 'María Pérez', hijos: ['u1', 'u2'] }])
  })
  it('sin rol es familia; el rol puede ir en cualquier lugar', () => {
    expect(parseInvites('m@x.com, juan@gmail.com', accounts).invites[0].rol).toBe('familia')
    expect(parseInvites('Preceptor; laura@x.com; Laura', accounts).invites[0]).toEqual({ email: 'laura@x.com', rol: 'preceptor', nombre: 'Laura', hijos: [] })
  })
  it('une líneas del mismo email (un hijo por línea) sin repetir hijos', () => {
    const { invites } = parseInvites('m@x.com;juan@gmail.com\nm@x.com;ana@gmail.com\nm@x.com;juan@gmail.com', accounts)
    expect(invites).toHaveLength(1)
    expect(invites[0].hijos).toEqual(['u1', 'u2'])
  })
  it('informa las líneas que no se pueden cargar y sigue con las demás', () => {
    const text = 'email;nombre;rol\nsin email aquí\nm@x.com;juan@gmail.com\nn@x.com;nadie@gmail.com\nfam@x.com;familia\nd@x.com;docente;juan@gmail.com\nj@x.com;juan@gmail.com;juan@gmail.com'
    const { invites, errors } = parseInvites(text, accounts)
    expect(invites.map((i) => i.email)).toEqual(['m@x.com', 'j@x.com'])
    expect(errors.some((e) => /No tiene ningún email/.test(e.reason))).toBe(true)
    expect(errors.some((e) => /nadie@gmail.com/.test(e.reason))).toBe(true)
    expect(errors.some((e) => /Solo una familia/.test(e.reason))).toBe(true)
    expect(errors.some((e) => /al menos un hijo/.test(e.reason))).toBe(true)
  })
  it('no deja que el email de la familia sea el de un hijo ni mezclar roles con el mismo email', () => {
    expect(parseInvites('juan@gmail.com;juan@gmail.com', accounts).errors[0].reason).toMatch(/no puede ser el de un hijo/)
    expect(parseInvites('p@x.com;docente\np@x.com;preceptor', accounts).errors[0].reason).toMatch(/otro rol/)
  })
  it('limita los hijos a 20', () => {
    const many = Array.from({ length: 21 }, (_, i) => ({ uid: `k${i}`, name: `K${i}`, email: `k${i}@x.com` }))
    expect(parseInvites(`m@x.com;${many.map((a) => a.email).join(';')}`, many).errors[0].reason).toMatch(/hasta 20/)
  })
})

describe('planInvites', () => {
  it('distingue nuevas, pendientes que se reemplazan y ya reclamadas', () => {
    const plan = planInvites([{ email: 'a@x.com' }, { email: 'b@x.com' }, { email: 'c@x.com' }], [{ id: 'b@x.com', usada: false }, { id: 'c@x.com', usada: true }])
    expect(plan.map((p) => p.status)).toEqual(['nueva', 'reemplaza', 'usada'])
  })
})

it('childNames usa el nombre y, si el alumno no está, el UID', () => {
  expect(childNames(['u1', 'zz'], accounts)).toEqual(['Juan Pérez', 'zz'])
})

it('las reglas exigen que la invitación se reclame con el email verificado en minúscula', () => {
  const rules = readFileSync('firestore.rules', 'utf8')
  expect(rules).toContain('request.auth.token.email.lower()')
  expect(rules).toContain("request.resource.data.hijos == get(inviteRef()).data.hijos")
})
