// Imprime los boletines («Guardar como PDF»). La clase activa estilos que solo rigen durante esta impresión,
// así no cambia lo que imprime el resto de la app. «done» se llama al terminar o cancelar.
export function printBoletin(title, done) {
  const root = document.documentElement
  const previous = document.title
  const page = Object.assign(document.createElement('style'), { textContent: '@page { size: A4; margin: 12mm; }' })
  const restore = () => {
    document.title = previous
    root.classList.remove('print-boletin')
    page.remove()
    done?.()
  }
  document.title = title.replace(/[.:«»]/g, '')
  root.classList.add('print-boletin')
  document.head.append(page)
  window.addEventListener('afterprint', restore, { once: true })
  window.print()
}
