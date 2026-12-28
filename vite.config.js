// Build do PWA: React + plugin próprio que emite os ícones binários
// (PNG/ICO) a partir do base64 versionado, já que o repositório só
// guarda arquivos de texto (ver scripts/favicon-vite-plugin.js).
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import faviconPlugin from './scripts/favicon-vite-plugin.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), faviconPlugin()],
  build: {
    rollupOptions: {
      output: {
        // Chunks separados para o cache do navegador/PWA: React e os
        // dados do patch mudam pouco entre deploys, então quem já abriu
        // o app só baixa de novo o código que mudou — não os ~480 KB
        // inteiros a cada versão.
        manualChunks(id) {
          if (id.includes("node_modules/react")) return "vendor";
          if (id.includes("/src/data/")) return "dados";
          return undefined;
        },
      },
    },
  },
})
