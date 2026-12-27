import React from 'react'
import { createRoot } from 'react-dom/client'
import 'katex/dist/katex.min.css'
import './index.css'
import App from './App.jsx'
import { aplicarAcento, leerAcento } from './shared/acento'
import { escucharInstalacion } from './shared/instalar'

escucharInstalacion()
aplicarAcento(leerAcento())

createRoot(document.getElementById('root')).render(<App />)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => { /* sin soporte offline: la app funciona igual */ })
  })
}
