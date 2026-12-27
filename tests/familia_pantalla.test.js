// Pantalla de la familia: selector de hijo, reclamo de la invitación al ingresar y texto de las reglas que usa.
// (Las reglas con el emulador están en tests-reglas/familias.reglas.js y faltas.reglas.js.)
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { hijoOptions } from '../src/account/familiasLogic'

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8')
// En Windows el archivo puede tener saltos de línea CRLF: se normalizan para cortar bien cada bloque.
const rules = read('../firestore.rules').replace(/\r\n/g, '\n')

describe('selector de hijo', () => {
  it('ordena por nombre y completa con «Hijo N» si no se pudo leer el nombre', () => {
    const opts = hijoOptions(['u2', 'u1', 'u3'], { u1: 'Zoe', u2: 'Ana', u3: '  ' })
    expect(opts).toEqual([{ uid: 'u2', nombre: 'Ana' }, { uid: 'u3', nombre: 'Hijo 3' }, { uid: 'u1', nombre: 'Zoe' }])
  })
  it('sin hijos no hay opciones', () => {
    expect(hijoOptions([], {})).toEqual([])
    expect(hijoOptions(undefined, undefined)).toEqual([])
  })
})

describe('ingreso de la familia', () => {
  it('al ingresar sin rol se reclama la invitación del email (sin invitación, no pasa nada)', () => {
    const store = read('../src/account/store.js')
    expect(store).toContain('if (!teacher && user.verified && !rol) rol = await Promise.resolve().then(() => b.claimInvitation(user.uid, user.email)).catch(() => null)')
  })
  it('la familia tiene su pantalla y entra solo a ella', () => {
    expect(read('../src/App.jsx')).toContain("familia: 'familia'")
    expect(read('../src/account/Familia.jsx')).toContain("role !== 'familia'")
  })
  it('la pantalla de la familia usa el mismo componente que el alumno, con el uid del hijo', () => {
    const src = read('../src/account/Familia.jsx')
    expect(src).toContain('<MiniBoletinView uid={hijo.uid} nombre={hijo.nombre} onDatos={setNotas} />')
    expect(src).toContain('<VistaHijo key={hijo.uid} hijo={hijo} />') // al cambiar de hijo se arma todo de nuevo
  })
})

describe('reglas que usa la familia (texto)', () => {
  const block = (name) => { const i = rules.indexOf(`match /${name}/{`); return rules.slice(i, rules.indexOf('\n    }\n', i)) }
  it('lee el perfil de sus hijos, pero no lo escribe', () => {
    const b = block('users')
    expect(b).toContain('allow read: if isOwner(uid) || isTeacher() || isFamilyOf(uid);')
    expect(b.slice(b.indexOf('allow update'))).not.toContain('isFamilyOf')
  })
  it('el vínculo con los hijos lo carga la escuela, nunca la familia', () => {
    const b = block('familias')
    expect(b).toContain('request.resource.data.hijos == get(inviteRef()).data.hijos')
    // Actualizan el docente (hijos) y el personal (solo aprobar); la familia nunca se modifica a sí misma ni elige hijos.
    const upd = b.slice(b.indexOf('allow update'), b.indexOf('allow delete'))
    expect(upd).toContain('allow update: if (isTeacher()')
    expect(upd).toContain("hasOnly(['estado', 'aprobadoPor', 'aprobadoAt'])")
    expect(upd).not.toContain('isOwner')
    // El reclamo por código queda pendiente y los hijos salen del código, no de lo que escriba la familia.
    expect(b).toContain("d.estado == 'pendiente'")
    expect(b).toContain('d.hijos == familyKids(d.codigo)')
  })
})
