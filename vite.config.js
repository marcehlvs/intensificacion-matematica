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
export default defineConfig({
  plugins: [react()],
  css: { postcss: { plugins: [onlyWoff2] } },
  base: './',
})
