import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import faviconPlugin from './scripts/favicon-vite-plugin.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), faviconPlugin()],
})
