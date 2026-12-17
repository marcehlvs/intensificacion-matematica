import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// KaTeX trae cada fuente en tres formatos; con woff2 alcanza para los navegadores actuales.
const onlyWoff2 = {
  postcssPlugin: 'only-woff2',
  Declaration: {
    src(decl) {
      if (decl.value.includes('KaTeX_')) decl.value = decl.value.replace(/,\s*url\([^)]*\.(?:woff|ttf)\)\s*format\([^)]*\)/g, '')
    },
  },
}

// base relativa: funciona con cualquier nombre de repositorio.
// Separamos Firestore, Auth y KaTeX en sus propios paquetes para bajar el peso inicial y aprovechar la caché entre publicaciones.
export default defineConfig({
  plugins: [react()],
  css: { postcss: { plugins: [onlyWoff2] } },
  base: './',
  build: {
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (id.includes('firestore')) return 'firebase-firestore'
          if (id.includes('firebase') || id.includes('@firebase')) return 'firebase-auth'
          if (id.includes('katex')) return 'katex'
        },
      },
    },
  },
})
