// «Tu próxima actividad»: primero la que quedó empezada; si no hay, la primera sin empezar, en el orden del curso.
export function proximaActividad(section, avance) {
  const todas = (section?.terms || []).flatMap((term) => term.activities.map((activity) => ({ term, activity, p: avance(activity) })))
    .filter((x) => x.p.total > 0)
  return todas.find((x) => x.p.status === 'progress') || todas.find((x) => x.p.status === 'none') || null
}
