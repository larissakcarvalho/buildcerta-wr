// Service worker simples: cache do app shell para abrir offline entre partidas.
const CACHE = "buildcerta-wr-v14";
// Estado da build que está na notificação (ordem de compra + comprados),
// compartilhado com o app pela Cache API — service worker não acessa
// localStorage. Este cache NÃO é apagado na troca de versão do app shell:
// é ele que permite marcar "✓ Comprei" direto da notificação (Android).
const CACHE_ESTADO = "buildcerta-estado-v1";
const CHAVE_ESTADO = "/__buildcerta__/notificacao-build.json";
const TAG_BUILD = "buildcerta-build";
// Ícones vêm por hotlink das fontes aprovadas (Riot oficial + WildRift Alpha); o cache abaixo guarda
// as imagens já vistas para o app continuar bonito offline entre partidas.

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(["/", "/manifest.webmanifest", "/icon.svg", "/favicon-32x32.png", "/apple-touch-icon.png", "/icon-192.png", "/icon-512.png", "/icon-maskable-512.png"])),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE && k !== CACHE_ESTADO)
          .map((k) => caches.delete(k)),
      ),
    ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  // O estado compartilhado não é uma página: nunca buscar na rede nem
  // guardar no cache do app shell.
  if (new URL(event.request.url).pathname.startsWith("/__buildcerta__/")) return;
  event.respondWith(
    fetch(event.request)
      .then((resposta) => {
        const copia = resposta.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copia));
        return resposta;
      })
      .catch(() => caches.match(event.request)),
  );
});

// --- Notificação da build: marcar a compra sem abrir o app ---
// Espelho enxuto da lógica de src/engine/notificacao.js (o service worker
// é um arquivo estático, sem bundler, então não importa o módulo). Se o
// texto ou as ações mudarem lá, mude aqui também — há teste cobrindo os
// dois lados (test/sw-notificacao.test.js).

const precoCurto = (preco) =>
  preco != null ? preco.toLocaleString("pt-BR") : null;

function sanearComprados(ordemCompra, compradosIds) {
  const validos = new Set(ordemCompra.map((p) => p.itemId));
  return [...new Set(Array.isArray(compradosIds) ? compradosIds : [])]
    .filter((id) => validos.has(id));
}

function montarNotificacao(estado) {
  const compradosIds = sanearComprados(estado.ordemCompra, estado.compradosIds);
  const comprados = new Set(compradosIds);
  const proximo = estado.ordemCompra.find((p) => !comprados.has(p.itemId)) ?? null;
  const destaque = proximo
    ? `➡️ Próximo: ${proximo.nome}${
        precoCurto(proximo.preco) ? ` — ${precoCurto(proximo.preco)} de ouro` : ""
      }`
    : "🎉 Build completa! Boa luta 💜";
  const sequencia = estado.ordemCompra.map((passo, indice) => {
    const preco = precoCurto(passo.preco);
    const feito = comprados.has(passo.itemId) ? "✓ " : "";
    return `${indice + 1}. ${feito}${passo.nome}${preco ? ` (${preco})` : ""}`;
  });
  const acoes = [];
  if (proximo) acoes.push({ action: "comprei", title: "✓ Comprei" });
  if (compradosIds.length > 0) acoes.push({ action: "desfazer", title: "Desfazer" });
  return {
    titulo: estado.titulo,
    corpo: [destaque, ...sequencia].join("\n"),
    acoes,
    compradosIds,
    // Ícone oficial do próximo item: imagem grande ao expandir e ícone
    // da notificação, para reconhecer o item na loja do jogo. Ao avançar
    // a compra, a imagem troca junto para o item seguinte.
    imagemProximoItem: proximo?.icone ?? null,
  };
}

async function lerEstado() {
  try {
    const cache = await caches.open(CACHE_ESTADO);
    const resposta = await cache.match(CHAVE_ESTADO);
    if (!resposta) return null;
    const estado = await resposta.json();
    return estado?.ordemCompra?.length ? estado : null;
  } catch {
    return null;
  }
}

async function salvarEstado(estado) {
  const cache = await caches.open(CACHE_ESTADO);
  await cache.put(
    CHAVE_ESTADO,
    new Response(JSON.stringify(estado), {
      headers: { "Content-Type": "application/json" },
    }),
  );
}

// Toque num botão da notificação ("✓ Comprei" / "Desfazer", Android):
// avança a compra no estado compartilhado e mostra a notificação
// atualizada com o novo próximo item — sem abrir o app e sem apitar de
// novo. Retorna false se não havia estado válido (aí o toque cai no
// comportamento normal: abrir o app na build).
async function aplicarAcaoNaNotificacao(acao, dadosNotificacao) {
  const estado = await lerEstado();
  if (!estado) return false;
  // Notificação de uma build antiga não mexe na build atual.
  if (dadosNotificacao?.chaveBuild && estado.chaveBuild !== dadosNotificacao.chaveBuild) {
    return false;
  }
  const compradosIds = sanearComprados(estado.ordemCompra, estado.compradosIds);
  let novosComprados;
  if (acao === "comprei") {
    const comprados = new Set(compradosIds);
    const proximo = estado.ordemCompra.find((p) => !comprados.has(p.itemId));
    novosComprados = proximo ? [...compradosIds, proximo.itemId] : compradosIds;
  } else if (acao === "desfazer") {
    novosComprados = compradosIds.slice(0, -1);
  } else {
    return false;
  }
  const novoEstado = { ...estado, compradosIds: novosComprados, atualizadoEm: Date.now() };
  await salvarEstado(novoEstado);
  const notificacao = montarNotificacao(novoEstado);
  await self.registration.showNotification(notificacao.titulo, {
    body: notificacao.corpo,
    icon: notificacao.imagemProximoItem ?? "/icon-192.png",
    image: notificacao.imagemProximoItem ?? undefined,
    badge: "/icon-192.png",
    tag: TAG_BUILD,
    renotify: false,
    silent: true,
    requireInteraction: true,
    actions: notificacao.acoes,
    data: { url: novoEstado.url ?? "/", chaveBuild: novoEstado.chaveBuild ?? null },
  });
  // Se o app estiver aberto (em segundo plano), ele reflete na hora;
  // fechado, ele relê o estado ao voltar ao foco.
  const janelas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  janelas.forEach((janela) => {
    try {
      janela.postMessage({
        type: "buildcerta-comprados-atualizados",
        chaveBuild: novoEstado.chaveBuild ?? null,
        compradosIds: novosComprados,
      });
    } catch { /* janela fechando; o foco relê o estado */ }
  });
  return true;
}

// Toque na notificação da build: nos botões de ação (Android), marca a
// compra direto da barra; no corpo da notificação (e sempre no iPhone,
// onde o Safari não tem botões), foca o app já aberto ou abre direto na
// build, com o próximo item em destaque (?abrir=build).
self.addEventListener("notificationclick", (event) => {
  const dados = event.notification.data ?? {};
  const acao = event.action;
  event.waitUntil(
    (async () => {
      if (acao === "comprei" || acao === "desfazer") {
        const aplicado = await aplicarAcaoNaNotificacao(acao, dados).catch(() => false);
        if (aplicado) return; // notificação atualizada; app continua fechado
      }
      event.notification.close();
      const destino = new URL(dados.url ?? "/", self.location.origin);
      destino.searchParams.set("abrir", "build");
      const janelas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const aberta = janelas.find((j) => new URL(j.url).origin === self.location.origin);
      if (aberta) {
        try {
          await aberta.navigate(destino.href);
        } catch { /* já está no app; só focar */ }
        return aberta.focus();
      }
      return self.clients.openWindow(destino.href);
    })(),
  );
});
