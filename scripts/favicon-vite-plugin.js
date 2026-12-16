// Emite os ícones binários (PNG/ICO) no build a partir do base64 em
// icones-app-dados.js. Necessário porque o conector do GitHub só transporta
// arquivos de texto: os binários não vão para o repositório, mas nascem
// em dist/ a cada build (local e na Vercel).
import icones from './icones-app-dados.js'

export default function faviconPlugin() {
  return {
    name: 'buildcerta-favicon',
    generateBundle() {
      for (const [nome, base64] of Object.entries(icones)) {
        this.emitFile({
          type: 'asset',
          fileName: nome,
          source: Buffer.from(base64, 'base64'),
        })
      }
    },
  }
}
