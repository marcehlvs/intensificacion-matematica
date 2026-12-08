// Índice del capítulo que se está viendo (-1 mientras suena la portada).
export const capituloActivo = (t, capitulos) => capitulos.reduce((a, c, i) => (t >= c.t ? i : a), -1)

// 0:03, 0:41…
export const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`
