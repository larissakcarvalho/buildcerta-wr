// Build do PWA: React + plugin próprio que emite os ícones binários
// (PNG/ICO) a partir do base64 versionado, já que o repositório só
// guarda arquivos de texto (ver scripts/favicon-vite-plugin.js).
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import faviconPlugin from './scripts/favicon-vite-plugin.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), faviconPlugin()],
})
