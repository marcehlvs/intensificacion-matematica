import { useEffect, useState } from 'react'
import Notice from '../shared/Notice'
import Skeleton from '../shared/Skeleton'
import { COURSE_NAMES } from '../intensificacion/data/groups'
import { backend } from './store'
import { toCsv } from './logic'

export const groupName = (s) => `${COURSE_NAMES.find((c) => c.id === s.course)?.title || s.course} «${s.section}»`

// Llama a una función del backend. «args» tienen que ser valores simples.
export function useLoad(name, arg) {
  const [state, setState] = useState({ data: null, error: false })
  const [version, setVersion] = useState(0)
  useEffect(() => {
    let alive = true
    backend().then((b) => b[name](arg))
      .then((data) => alive && setState({ data, error: false }))
      .catch(() => alive && setState({ data: null, error: true }))
    return () => { alive = false }
  }, [name, arg, version])
  return { ...state, reload: () => setVersion((v) => v + 1) }
}

export const Status = ({ error, reload, rows = 3 }) => (error
  ? <><Notice tone="error">No se pudieron leer los datos. Revisá la conexión y las reglas de Firestore.</Notice><button type="button" className="btn" onClick={reload}>Reintentar</button></>
  : <Skeleton rows={rows} />)

export function downloadCsv(filename, rows) {
  const url = URL.createObjectURL(new Blob(['﻿' + toCsv(rows)], { type: 'text/csv;charset=utf-8' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: filename })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function downloadJson(filename, data) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: filename })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
