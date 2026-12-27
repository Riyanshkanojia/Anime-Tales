import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

function stripStylesheetCrossorigin() {
  return {
    name: 'strip-stylesheet-crossorigin',
    transformIndexHtml(html) {
      return html.replace(/<link rel="stylesheet" crossorigin /g, '<link rel="stylesheet" ')
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), stripStylesheetCrossorigin()],
  build: {
    cssCodeSplit: false,
  },
})
