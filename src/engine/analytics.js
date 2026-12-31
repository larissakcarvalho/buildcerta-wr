// Analytics leve (Umami Cloud) para medir uso real do BuildCerta WR:
// quantas builds são geradas, se o tutorial de rotas é aberto, se o
// "comprei esse" é usado na partida e se a build é compartilhada.
// É contagem agregada para saber se o app ajuda de verdade — sem
// cookies, sem nome, sem e-mail e sem identificar pessoa nenhuma.
//
// Ligado em 19/12/2026: conta gratuita no Umami Cloud com o site
// buildcerta-wr.vercel.app. A variável VITE_UMAMI_WEBSITE_ID na
// Vercel, se definida, tem prioridade sobre a constante abaixo.

import {
  EVENTO_DESLIGOU_PRIMEIRA_SEMANA,
  EVENTO_INICIO_PRIMEIRA_SEMANA,
  EVENTO_LIGOU_PRIMEIRA_SEMANA,
} from "./contador-iniciante.js";

// ID público do site no Umami Cloud.
export const UMAMI_WEBSITE_ID = "7de68d61-831e-47df-9646-53f8c82622be";

// Endereço do script oficial do Umami Cloud.
export const UMAMI_SCRIPT_URL = "https://cloud.umami.is/script.js";

// Os únicos eventos acompanhados: uso de verdade, não só visita.
export const EVENTOS_ANALYTICS = [
  "build_gerada",
  "tutorial_rota_aberto",
  "item_comprado_marcado",
  "compartilhou",
  // Coach IA: só contagem de uso, de fallback e do voto
  // "ajudou / não ajudou" — nunca o conteúdo da pergunta nem
  // qualquer dado de quem votou.
  "coach_perguntou",
  "coach_fallback",
  "coach_ajudou",
  "coach_nao_ajudou",
  // Modo iniciante na primeira semana (contador-iniciante.js): o
  // início dá o denominador e cada sentido conta uma vez por
  // aparelho novo — só o nome do evento, sem dado pessoal.
  EVENTO_INICIO_PRIMEIRA_SEMANA,
  EVENTO_DESLIGOU_PRIMEIRA_SEMANA,
  EVENTO_LIGOU_PRIMEIRA_SEMANA,
];

// ID válido: variável de ambiente (Vercel) ou a constante acima.
// Espaços e valor vazio contam como "desligado".
export function idAnalytics(configurado) {
  const id = typeof configurado === "string" ? configurado.trim() : "";
  return id || null;
}

function idDoAmbiente() {
  // import.meta.env só existe no build do Vite; nos testes (Node) é
  // undefined, e aí vale só a constante.
  return import.meta.env?.VITE_UMAMI_WEBSITE_ID;
}

// Carrega o script do Umami uma única vez, só se houver ID. O script
// não usa cookies e já conta a visita (com a origem do link, ex.:
// utm_source=discord) sozinho.
export function carregarAnalytics({
  documento = typeof document !== "undefined" ? document : null,
  configurado = idDoAmbiente() ?? UMAMI_WEBSITE_ID,
} = {}) {
  const id = idAnalytics(configurado);
  if (!id || !documento) return false;
  if (documento.querySelector?.(`script[data-website-id="${id}"]`)) return true;
  const script = documento.createElement("script");
  script.defer = true;
  script.src = UMAMI_SCRIPT_URL;
  script.dataset.websiteId = id;
  documento.head.appendChild(script);
  return true;
}

// Registra um evento de uso, sem nenhum dado pessoal: só o nome do
// evento. Sem ID configurado ou sem o script carregado, não faz nada
// e nunca quebra o app no meio da partida.
export function registrarEvento(nome, {
  janela = typeof window !== "undefined" ? window : null,
} = {}) {
  if (!EVENTOS_ANALYTICS.includes(nome)) return false;
  try {
    if (typeof janela?.umami?.track !== "function") return false;
    janela.umami.track(nome);
    return true;
  } catch {
    return false;
  }
}
