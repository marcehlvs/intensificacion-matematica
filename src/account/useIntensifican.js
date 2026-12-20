// Lee lo necesario para saber quién intensifica Matemática: los cursos que tienen un grupo de intensificación, sus notas
// finales y las planillas. Si algo no se puede leer, devuelve lo que pudo y marca «parcial»: la pantalla sigue andando
// con la lista de habilitados.
import { useEffect, useState } from 'react'
import { backend, anioActivo } from './store'
import { cuatrimestres } from './docenteLogic'
import { deudaDeCurso, unirDeudas, MATEMATICA_ID } from './intensificanLogic'

export function useIntensifican() {
  const [state, setState] = useState({ loading: true, deudas: {}, planillas: [], cursosPorGrupo: {}, anio: anioActivo(), parcial: false })
  const [version, setVersion] = useState(0)
  useEffect(() => {
    let alive = true
    ;(async () => {
      const anio = anioActivo()
      let parcial = false
      let b
      try { b = await backend() } catch { return alive && setState((s) => ({ ...s, loading: false, parcial: true })) }
      const seguro = async (fn, vacio) => { try { return await fn() } catch { parcial = true; return vacio } }
      const [cursos, periods, planillas] = await Promise.all([
        seguro(() => b.listCursos(), []), seguro(() => b.listPeriodos(), []), seguro(() => b.listPlanillas(), []),
      ])
      const terms = cuatrimestres(periods, anio)
      const activos = cursos.filter((c) => c.grupo && c.activo !== false)
      const porCurso = await Promise.all(activos.map(async (c) => [c, deudaDeCurso(await seguro(() => b.listNotasFinalesCurso(c.id), []), terms, MATEMATICA_ID)]))
      const deudas = {}
      const cursosPorGrupo = {}
      for (const [c, d] of porCurso) {
        deudas[c.grupo] = unirDeudas([deudas[c.grupo], d])
        cursosPorGrupo[c.grupo] = [...(cursosPorGrupo[c.grupo] || []), c.id]
      }
      if (alive) setState({ loading: false, deudas, planillas, cursosPorGrupo, anio, parcial })
    })()
    return () => { alive = false }
  }, [version])
  return { ...state, reload: () => setVersion((v) => v + 1) }
}
