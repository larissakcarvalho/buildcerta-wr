// Notificação local da build — lógica pura e testável.
//
// É um PWA, sem servidor de push: a notificação é disparada pelo próprio
// app (Web Notifications API + service worker) ao montar a build, para a
// jogadora só puxar a barra de notificações durante a partida e ler o
// próximo item, sem sair do jogo. No Android funciona no Chrome; no
// iPhone, só com o app instalado na Tela de Início (iOS 16.4+).

// Tag fixa: cada atualização (build nova, "Comprei esse") substitui a
// notificação anterior em vez de empilhar várias na barra.
export const TAG_NOTIFICACAO_BUILD = "buildcerta-build";

const precoCurto = (preco) =>
  preco != null ? preco.toLocaleString("pt-BR") : null;

// Monta título e corpo curtos e legíveis na barra de notificações:
// próximo item em destaque na primeira linha, depois a ordem completa
// numerada com preços (✓ nos já comprados).
export function montarNotificacaoBuild(resultado, compradosIds = []) {
  if (!resultado?.ordemCompra?.length) return null;
  const comprados = new Set(compradosIds);
  const proximo =
    resultado.ordemCompra.find((p) => !comprados.has(p.itemId)) ?? null;

  const titulo = resultado.oponente
    ? `Build: ${resultado.campeao.nome} × ${resultado.oponente.nome}`
    : resultado.modo?.id === "aram"
      ? `Build: ${resultado.campeao.nome} no ARAM`
      : `Build: ${resultado.campeao.nome} · ${resultado.rota.rotulo}`;

  const destaque = proximo
    ? `➡️ Próximo: ${proximo.nome}${
        precoCurto(proximo.preco) ? ` — ${precoCurto(proximo.preco)} de ouro` : ""
      }`
    : "🎉 Build completa! Boa luta 💜";

  const sequencia = resultado.ordemCompra.map((passo, indice) => {
    const preco = precoCurto(passo.preco);
    const feito = comprados.has(passo.itemId) ? "✓ " : "";
    return `${indice + 1}. ${feito}${passo.nome}${preco ? ` (${preco})` : ""}`;
  });

  return {
    titulo,
    corpo: [destaque, ...sequencia].join("\n"),
    tag: TAG_NOTIFICACAO_BUILD,
  };
}

// O que o aparelho permite, para a interface explicar em linguagem simples:
// - "ok": dá para pedir permissão e notificar;
// - "precisa-instalar": iPhone/iPad fora da Tela de Início — o Safari não
//   libera notificação para site aberto na aba, só para o app instalado;
// - "indisponivel": navegador sem Notification/service worker.
export function estadoSuporteNotificacao({
  temNotification = false,
  temServiceWorker = false,
  ehIOS = false,
  instalado = false,
} = {}) {
  if (temNotification && temServiceWorker) return "ok";
  if (ehIOS && !instalado) return "precisa-instalar";
  return "indisponivel";
}

export const MENSAGENS_NOTIFICACAO = {
  "precisa-instalar":
    "No iPhone, a notificação só funciona com o app na Tela de Início: toque em Compartilhar (o quadrado com a seta) e depois em “Adicionar à Tela de Início”. Abra o BuildCerta pelo ícone novo e toque aqui de novo.",
  indisponivel:
    "Este navegador não deixa o app mandar notificação. No Android, abra pelo Chrome; no iPhone, instale na Tela de Início e abra pelo ícone.",
  negada:
    "A permissão de notificação está bloqueada para o BuildCerta. Para liberar: no iPhone, Ajustes → Notificações → BuildCerta → Permitir; no Android, configurações do site no Chrome → Notificações → Permitir. Depois toque aqui de novo.",
  recusadaAgora:
    "Sem problema: nada foi ligado. Se mudar de ideia, toque em “Avisar no celular” de novo e permita a notificação.",
  ligada:
    "Pronto! 🔔 A build foi para a barra de notificações. Durante a partida, é só puxar a barra e ler o próximo item, sem sair do jogo.",
  desligada:
    "Notificação desligada. A build continua aqui no app, do mesmo jeito.",
};
