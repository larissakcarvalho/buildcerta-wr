# Links de divulgação — BuildCerta WR

Um link por canal, para o analytics mostrar de onde veio cada visita.
Usar sempre o link do canal onde for postar.

- Discord: https://buildcerta-wr.vercel.app/?utm_source=discord&utm_medium=comunidade&utm_campaign=primeiros-usuarios
- Facebook: https://buildcerta-wr.vercel.app/?utm_source=facebook&utm_medium=grupo&utm_campaign=primeiros-usuarios
- TikTok: https://buildcerta-wr.vercel.app/?utm_source=tiktok&utm_medium=video&utm_campaign=primeiros-usuarios
- LinkedIn: https://buildcerta-wr.vercel.app/?utm_source=linkedin&utm_medium=post&utm_campaign=primeiros-usuarios
- WhatsApp: https://buildcerta-wr.vercel.app/?utm_source=whatsapp&utm_medium=guilda&utm_campaign=primeiros-usuarios
- Instagram dev: https://buildcerta-wr.vercel.app/?utm_source=instagram&utm_medium=dev&utm_campaign=primeiros-usuarios

## Ligar o analytics (um passo só)

1. Criar conta gratuita em https://cloud.umami.is e adicionar o site `buildcerta-wr.vercel.app`.
2. Copiar o Website ID que o Umami mostrar.
3. Colar o ID em `src/engine/analytics.js` na constante `UMAMI_WEBSITE_ID` — ou definir `VITE_UMAMI_WEBSITE_ID` na Vercel e redeployar.

Eventos medidos: `build_gerada`, `tutorial_rota_aberto`, `item_comprado_marcado`, `compartilhou`. Sem cookies e sem dado pessoal.
