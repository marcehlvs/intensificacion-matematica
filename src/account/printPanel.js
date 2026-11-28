// Imprime los gráficos del panel («Guardar como PDF»). La clase activa estilos que solo rigen durante esta impresión,
// así no cambia la hoja que imprimen los alumnos. Siempre sale en modo claro.
export function printPanel(title) {
  const root = document.documentElement
  const previous = { title: document.title, theme: root.getAttribute('data-theme') }
  const page = Object.assign(document.createElement('style'), { textContent: '@page { size: A4; margin: 12mm; }' })
  const restore = () => {
    document.title = previous.title
    if (previous.theme === null) root.removeAttribute('data-theme')
    else root.setAttribute('data-theme', previous.theme)
    root.classList.remove('print-panel')
    page.remove()
  }
  document.title = title.replace(/[.:«»]/g, '')
  root.setAttribute('data-theme', 'light')
  root.classList.add('print-panel')
  document.head.append(page)
  window.addEventListener('afterprint', restore, { once: true })
  window.print()
}
