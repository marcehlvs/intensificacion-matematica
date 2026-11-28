// Si una parte de la página no se puede descargar (sin conexión, o se publicó una versión nueva), ofrece recargar.
import { Component } from 'react'
import Notice from './Notice'

export default class LoadBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="narrow">
        <Notice tone="error">No se pudo abrir esta pantalla. Revisá la conexión y recargá la página.</Notice>
        <button type="button" className="btn" onClick={() => window.location.reload()}>Recargar</button>
      </div>
    )
  }
}
