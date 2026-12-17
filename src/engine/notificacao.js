// Notificação local da build — lógica pura e testável.
//
// É um PWA, sem servidor de push: a notificação é disparada pelo próprio
// app (Web Notifications API + service worker) ao montar a build, para a
// jogadora só puxar a barra de notificações durante a partida e ler o
// próximo item, sem sair do jogo. No Android funciona no Chrome; no
// iPhone, só com o app instalado na Tela de Início (iOS 16.4+).
//
// Marcar a compra direto da notificação: a Notification API tem botões de
// ação ("✓ Comprei" / "Desfazer") no Chrome/Android, mas o Safari do
// iPhone NÃO suporta ações em notificação web — lá a notificação aparece
// sem botões e o toque nela abre o app direto na build, com o próximo
// item e o botão "Comprei" em destaque. Não prometemos o que o iPhone
// não faz; a interface explica isso em linguagem simples.
//
// O service worker não acessa localStorage, então o estado da build da
// notificação (ordem de compra + comprados) vive num cache próprio da
// Cache API, que app e service worker leem e escrevem. Ao tocar em
// "✓ Comprei" na notificação, o service worker avança a compra nesse
// estado e atualiza a notificação sem abrir o app; quando o app volta ao
// foco, ele relê o estado e reflete os itens marcados. O localStorage
// ("buildcerta.comprados") continua sendo o registro do app — os dois são
// sincronizados a cada mudança, venha ela da tela ou da notificação.

// Tag fixa: cada atualização (build nova, "Comprei esse") substitui a
// notificação anterior em vez de empilhar várias na barra.
export const TAG_NOTIFICACAO_BUILD = "buildcerta-build";

// Botões da notificação (onde a plataforma suporta ações).
export const ACAO_COMPREI = "comprei";
export const ACAO_DESFAZER = "desfazer";

// Estado compartilhado app ↔ service worker (Cache API). O nome do cache
// é estável entre versões do app shell: o service worker NÃO pode apagá-lo
// ao ativar uma versão nova (ver public/sw.js).
export const CACHE_ESTADO_NOTIFICACAO = "buildcerta-estado-v1";
export const CHAVE_ESTADO_NOTIFICACAO = "/__buildcerta__/notificacao-build.json";

const precoCurto = (preco) =>
  preco != null ? preco.toLocaleString("pt-BR") : null;

// Só ids que existem na ordem, sem duplicar, preservando a ordem em que
// foram marcados (é ela que o "Desfazer" desfaz).
export function sanearComprados(ordemCompra, compradosIds = []) {
  const validos = new Set((ordemCompra ?? []).map((p) => p.itemId));
  return [...new Set(Array.isArray(compradosIds) ? compradosIds : [])]
    .filter((id) => validos.has(id));
}

const proximoDaOrdem = (ordemCompra, compradosIds) => {
  const comprados = new Set(compradosIds);
  return ordemCompra.find((p) => !comprados.has(p.itemId)) ?? null;
};

// Estado serializável da build que está na notificação: tudo o que o
// service worker precisa para avançar a compra e remontar a notificação
// sem o app aberto. null quando não há build.
export function montarEstadoNotificacao(resultado, compradosIds = [], { chaveBuild = null, url = "/", iconesItens = {} } = {}) {
  if (!resultado?.ordemCompra?.length) return null;
  const titulo = resultado.oponente
    ? `Build: ${resultado.campeao.nome} × ${resultado.oponente.nome}`
    : resultado.modo?.id === "aram"
      ? `Build: ${resultado.campeao.nome} no ARAM`
      : `Build: ${resultado.campeao.nome} · ${resultado.rota.rotulo}`;
  return {
    versao: 1,
    chaveBuild,
    url,
    titulo,
    ordemCompra: resultado.ordemCompra.map((p) => ({
      itemId: p.itemId,
      nome: p.nome,
      preco: p.preco ?? null,
      // Ícone oficial do item (o mesmo que o app mostra): vai como imagem
      // grande e ícone da notificação, para reconhecer na loja do jogo.
      icone: iconesItens[p.itemId] ?? p.icone ?? null,
    })),
    compradosIds: sanearComprados(resultado.ordemCompra, compradosIds),
    atualizadoEm: Date.now(),
  };
}

// Título curto (o confronto) e corpo limpo: só o próximo item com o
// preço de ouro. A ordem completa fica no app; na barra, menos é mais.
export function notificacaoDoEstado(estado) {
  if (!estado?.ordemCompra?.length) return null;
  const compradosIds = sanearComprados(estado.ordemCompra, estado.compradosIds);
  const proximo = proximoDaOrdem(estado.ordemCompra, compradosIds);

  // Notificação limpa, a pedido da Larissa: só o PRÓXIMO item (nome +
  // preço), com a imagem dele — sem a lista completa, que polui a barra
  // no meio da partida. Ao marcar a compra, troca para o item seguinte.
  const corpo = proximo
    ? `➡️ ${proximo.nome}${
        precoCurto(proximo.preco) ? ` — ${precoCurto(proximo.preco)} de ouro` : ""
      }`
    : "🎉 Build completa! Boa luta 💜";

  return {
    titulo: estado.titulo,
    corpo,
    tag: TAG_NOTIFICACAO_BUILD,
    proximoItemId: proximo?.itemId ?? null,
    proximoNome: proximo?.nome ?? null,
    // Imagem de visualização do próximo item: no Android aparece grande
    // ao expandir a notificação (e como ícone dela); no iPhone o ícone é
    // sempre o do app, então lá vale o nome em destaque na primeira linha.
    imagemProximoItem: proximo?.icone ?? null,
    completo: proximo === null,
    compradosIds,
  };
}

/**
 * Atalho para a interface: do resultado da engine direto para o
 * título/corpo da notificação, sem montar o estado compartilhado.
 * Quem também precisa do botão "✓ Comprei" usa montarEstadoNotificacao
 * + notificacaoDoEstado, para app e service worker lerem o mesmo estado.
 */
export function montarNotificacaoBuild(resultado, compradosIds = [], opcoes = {}) {
  return notificacaoDoEstado(montarEstadoNotificacao(resultado, compradosIds, opcoes));
}

// Avanço de compra compartilhado entre app e notificação:
// - "comprei": marca o próximo item da ordem (o que a notificação destaca);
// - "desfazer": desmarca o último item marcado.
// Build completa / nada marcado: devolve a lista como está.
export function avancarCompra(ordemCompra, compradosIds = [], acao) {
  const atuais = sanearComprados(ordemCompra, compradosIds);
  if (acao === ACAO_COMPREI) {
    const proximo = proximoDaOrdem(ordemCompra ?? [], atuais);
    return proximo ? [...atuais, proximo.itemId] : atuais;
  }
  if (acao === ACAO_DESFAZER) return atuais.slice(0, -1);
  return atuais;
}

// Aplica o toque num botão da notificação ao estado salvo e devolve o
// estado novo + a notificação remontada (para o service worker mostrar
// sem abrir o app). Ação desconhecida ou estado inválido: null.
export function aplicarAcaoNotificacao(estado, acao) {
  if (!estado?.ordemCompra?.length) return null;
  if (acao !== ACAO_COMPREI && acao !== ACAO_DESFAZER) return null;
  const novoEstado = {
    ...estado,
    compradosIds: avancarCompra(estado.ordemCompra, estado.compradosIds, acao),
    atualizadoEm: Date.now(),
  };
  return { estado: novoEstado, notificacao: notificacaoDoEstado(novoEstado) };
}

// Botões que a notificação leva, onde a plataforma suporta ações.
// Sem suporte (iPhone): lista vazia — lá o toque abre o app na build.
export function acoesNotificacaoBuild({ suportaAcoes = false, proximoItemId = null, compradosIds = [] } = {}) {
  if (!suportaAcoes) return [];
  const acoes = [];
  if (proximoItemId) acoes.push({ action: ACAO_COMPREI, title: "✓ Comprei" });
  if (compradosIds.length > 0) acoes.push({ action: ACAO_DESFAZER, title: "Desfazer" });
  return acoes;
}

// Ações de notificação existem no Chrome/Android (Notification.maxActions
// > 0). No iPhone o Safari não as suporta, mesmo com o app instalado —
// nunca passamos actions lá (além de não aparecerem, há navegador que
// rejeita a notificação inteira por opção não suportada).
export function suportaAcoesNotificacao({ maxActions = 0, ehIOS = false } = {}) {
  return !ehIOS && Number.isFinite(maxActions) && maxActions > 0;
}

// Explicação honesta, em linguagem simples, do que dá para fazer direto
// da notificação neste aparelho.
export function explicacaoAcoesNotificacao({ ehIOS = false, suportaAcoes = false } = {}) {
  if (suportaAcoes) {
    return "Na notificação tem botão “✓ Comprei”: marque a compra direto da barra, sem abrir o app — ela se atualiza para o próximo item.";
  }
  if (ehIOS) {
    return "No iPhone a notificação não tem botão (limitação do Safari): um toque nela abre o app direto na build, com o próximo item e o “Comprei” em destaque.";
  }
  return "Se a notificação não mostrar botão neste aparelho, um toque nela abre o app direto na build, com o próximo item em destaque.";
}

// --- Estado compartilhado na Cache API (app e service worker) ---
// Recebe o objeto `caches` por parâmetro para ser testável. Tudo aqui é
// "melhor esforço": armazenamento indisponível nunca quebra o app — no
// pior caso, a notificação volta a ser só leitura, como antes.

/**
 * Grava o estado da build no cache compartilhado com o service
 * worker. Retorna false (sem lançar) se o armazenamento não existe
 * ou falha: notificação é ajuda, nunca pode quebrar a build.
 */
export async function salvarEstadoNotificacao(cachesImpl, estado) {
  if (!cachesImpl || !estado) return false;
  try {
    const cache = await cachesImpl.open(CACHE_ESTADO_NOTIFICACAO);
    await cache.put(
      CHAVE_ESTADO_NOTIFICACAO,
      new Response(JSON.stringify(estado), {
        headers: { "Content-Type": "application/json" },
      }),
    );
    return true;
  } catch {
    return false;
  }
}

/**
 * Lê o estado compartilhado; null quando não há build salva ou o
 * conteúdo está ilegível/sem ordem de compra (estado de versão
 * antiga, por exemplo, é ignorado em vez de quebrar a tela).
 */
export async function lerEstadoNotificacao(cachesImpl) {
  if (!cachesImpl) return null;
  try {
    const cache = await cachesImpl.open(CACHE_ESTADO_NOTIFICACAO);
    const resposta = await cache.match(CHAVE_ESTADO_NOTIFICACAO);
    if (!resposta) return null;
    const estado = await resposta.json();
    return estado?.ordemCompra?.length ? estado : null;
  } catch {
    return null;
  }
}

/**
 * Apaga o estado compartilhado (notificação desligada ou nova
 * partida), para um toque antigo na barra não ressuscitar build velha.
 */
export async function limparEstadoNotificacao(cachesImpl) {
  if (!cachesImpl) return false;
  try {
    const cache = await cachesImpl.open(CACHE_ESTADO_NOTIFICACAO);
    return await cache.delete(CHAVE_ESTADO_NOTIFICACAO);
  } catch {
    return false;
  }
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
    "Pronto! 🔔 O próximo item foi para a barra de notificações, com a imagem dele. Durante a partida, é só puxar a barra e ler, sem sair do jogo.",
  desligada:
    "Notificação desligada. A build continua aqui no app, do mesmo jeito.",
};
