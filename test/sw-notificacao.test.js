// Service worker da notificação: o botão "✓ Comprei" (Android) avança a
// compra no estado compartilhado e atualiza a notificação — com a imagem
// do novo próximo item — sem abrir o app. O toque no corpo (caminho do
// iPhone, onde não há botão) abre/foca o app direto na build.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const CHAVE_ESTADO = "/__buildcerta__/notificacao-build.json";

async function carregarSW({ estado = null, janelas = [] } = {}) {
  const ouvintes = {};
  const guardado = new Map();
  if (estado) guardado.set(CHAVE_ESTADO, JSON.stringify(estado));
  const mostradas = [];
  const mensagens = [];
  const abertas = [];
  const caches = {
    open: async () => ({
      addAll: async () => {},
      put: async (chave, resposta) => {
        guardado.set(typeof chave === "string" ? chave : chave.url, await resposta.text());
      },
      match: async (chave) => {
        const texto = guardado.get(typeof chave === "string" ? chave : chave.url);
        return texto
          ? new Response(texto, { headers: { "Content-Type": "application/json" } })
          : undefined;
      },
      delete: async (chave) => guardado.delete(chave),
    }),
    keys: async () => [...guardado.keys()],
    delete: async () => true,
    match: async () => undefined,
  };
  const self = {
    addEventListener: (nome, fn) => { ouvintes[nome] = fn; },
    skipWaiting: () => {},
    clients: {
      claim: () => {},
      matchAll: async () => janelas,
      openWindow: async (url) => { abertas.push(url); },
    },
    registration: {
      showNotification: async (titulo, opcoes) => { mostradas.push({ titulo, opcoes }); },
    },
    location: { origin: "https://buildcerta-wr.vercel.app" },
  };
  janelas.forEach((j) => {
    j.postMessage = (m) => mensagens.push(m);
    j.focus = async () => { j.focada = true; };
    j.navigate = async (url) => { j.navegouPara = url; };
  });
  const codigo = await readFile(new URL("../public/sw.js", import.meta.url), "utf8");
  vm.runInNewContext(codigo, { self, caches, URL, Response, console });
  const clicar = async ({ action = "", data = {} } = {}) => {
    let espera;
    let fechou = false;
    ouvintes.notificationclick({
      action,
      notification: { data, close: () => { fechou = true; } },
      waitUntil: (p) => { espera = p; },
    });
    await espera;
    return { fechou };
  };
  return { clicar, mostradas, mensagens, abertas, guardado };
}

const estadoJinx = () => ({
  versao: 1,
  chaveBuild: "jinx|varus",
  url: "/?c=jinx&o=varus",
  titulo: "Build: Jinx × Varus",
  ordemCompra: [
    { itemId: "item-a", nome: "Item A", preco: 3000, icone: "https://exemplo/item-a.png" },
    { itemId: "item-b", nome: "Item B", preco: 2800, icone: "https://exemplo/item-b.png" },
  ],
  compradosIds: [],
  atualizadoEm: 1,
});

test("SW: '✓ Comprei' avança, troca a imagem e não abre o app", async () => {
  const janela = { url: "https://buildcerta-wr.vercel.app/?c=jinx" };
  const sw = await carregarSW({ estado: estadoJinx(), janelas: [janela] });
  await sw.clicar({ action: "comprei", data: { url: "/?c=jinx&o=varus", chaveBuild: "jinx|varus" } });

  assert.equal(sw.abertas.length, 0);
  assert.equal(janela.focada, undefined);
  assert.equal(sw.mostradas.length, 1);
  const { titulo, opcoes } = sw.mostradas[0];
  assert.equal(titulo, "Build: Jinx × Varus");
  // Limpa: só o próximo item, sem a lista nem o item já comprado.
  assert.equal(opcoes.body, "➡️ Item B — 2.800 de ouro");
  assert.ok(!opcoes.body.includes("Item A"), opcoes.body);
  // Imagem grande e ícone trocam para o próximo item.
  assert.equal(opcoes.image, "https://exemplo/item-b.png");
  assert.equal(opcoes.icon, "https://exemplo/item-b.png");
  assert.equal(opcoes.silent, true);
  assert.deepEqual([...opcoes.actions].map((a) => a.action), ["comprei", "desfazer"]);
  // Estado compartilhado avançou e o app aberto foi avisado.
  const salvo = JSON.parse(sw.guardado.get(CHAVE_ESTADO));
  assert.deepEqual(salvo.compradosIds, ["item-a"]);
  assert.deepEqual(JSON.parse(JSON.stringify(sw.mensagens)), [{
    type: "buildcerta-comprados-atualizados",
    chaveBuild: "jinx|varus",
    compradosIds: ["item-a"],
  }]);
});

test("SW: 'Desfazer' volta um item e a imagem acompanha", async () => {
  const estado = { ...estadoJinx(), compradosIds: ["item-a"] };
  const sw = await carregarSW({ estado });
  await sw.clicar({ action: "desfazer", data: { chaveBuild: "jinx|varus" } });
  assert.equal(sw.mostradas.length, 1);
  assert.equal(sw.mostradas[0].opcoes.body, "➡️ Item A — 3.000 de ouro");
  assert.equal(sw.mostradas[0].opcoes.image, "https://exemplo/item-a.png");
  assert.deepEqual(JSON.parse(sw.guardado.get(CHAVE_ESTADO)).compradosIds, []);
});

test("SW: toque no corpo abre o app direto na build (caminho do iPhone)", async () => {
  const sw = await carregarSW({ estado: estadoJinx() });
  const { fechou } = await sw.clicar({ data: { url: "/?c=jinx&o=varus", chaveBuild: "jinx|varus" } });
  assert.equal(fechou, true);
  assert.equal(sw.mostradas.length, 0);
  assert.equal(sw.abertas.length, 1);
  const destino = new URL(sw.abertas[0]);
  assert.equal(destino.searchParams.get("abrir"), "build");
  assert.equal(destino.searchParams.get("c"), "jinx");
});

test("SW: botão sem estado válido cai para abrir o app, sem quebrar", async () => {
  const sw = await carregarSW({ estado: null });
  await sw.clicar({ action: "comprei", data: { url: "/?c=jinx", chaveBuild: "jinx|varus" } });
  assert.equal(sw.mostradas.length, 0);
  assert.equal(sw.abertas.length, 1);
});

test("SW: notificação de build antiga não mexe na build atual", async () => {
  const sw = await carregarSW({ estado: estadoJinx() });
  await sw.clicar({ action: "comprei", data: { url: "/?c=jinx", chaveBuild: "outra-build" } });
  assert.equal(sw.mostradas.length, 0);
  assert.deepEqual(JSON.parse(sw.guardado.get(CHAVE_ESTADO)).compradosIds, []);
  assert.equal(sw.abertas.length, 1);
});
