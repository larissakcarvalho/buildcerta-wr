// Analytics (Umami): desligado sem ID, só os eventos de uso combinados
// e nunca quebra o app se o script não estiver carregado.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  EVENTOS_ANALYTICS, UMAMI_SCRIPT_URL, carregarAnalytics, idAnalytics,
  registrarEvento,
} from "../src/engine/analytics.js";

test("eventos acompanhados são só os de uso real", () => {
  assert.deepEqual(EVENTOS_ANALYTICS, [
    "build_gerada",
    "tutorial_rota_aberto",
    "item_comprado_marcado",
    "compartilhou",
    "coach_perguntou",
    "coach_fallback",
  ]);
});

test("sem ID configurado o analytics fica desligado", () => {
  assert.equal(idAnalytics(""), null);
  assert.equal(idAnalytics("   "), null);
  assert.equal(idAnalytics(undefined), null);
  assert.equal(idAnalytics(" abc-123 "), "abc-123");
  let criou = false;
  const documento = {
    createElement: () => { criou = true; return { dataset: {} }; },
    head: { appendChild: () => {} },
    querySelector: () => null,
  };
  assert.equal(carregarAnalytics({ documento, configurado: "" }), false);
  assert.equal(criou, false);
});

test("com ID carrega o script oficial uma única vez", () => {
  const scripts = [];
  const documento = {
    createElement: () => ({ dataset: {} }),
    head: { appendChild: (s) => scripts.push(s) },
    querySelector: () => scripts[0] ?? null,
  };
  assert.equal(carregarAnalytics({ documento, configurado: "site-1" }), true);
  assert.equal(scripts.length, 1);
  assert.equal(scripts[0].src, UMAMI_SCRIPT_URL);
  assert.equal(scripts[0].dataset.websiteId, "site-1");
  assert.equal(scripts[0].defer, true);
  // Segunda chamada não duplica o script.
  assert.equal(carregarAnalytics({ documento, configurado: "site-1" }), true);
  assert.equal(scripts.length, 1);
});

test("registrar evento só manda o nome, e sem script não quebra", () => {
  const enviados = [];
  const janela = { umami: { track: (nome) => enviados.push(nome) } };
  assert.equal(registrarEvento("build_gerada", { janela }), true);
  assert.deepEqual(enviados, ["build_gerada"]);
  // Evento fora da lista combinada não sai.
  assert.equal(registrarEvento("clique_qualquer", { janela }), false);
  assert.deepEqual(enviados, ["build_gerada"]);
  // Sem script carregado (ID ainda não colado): silêncio, sem erro.
  assert.equal(registrarEvento("compartilhou", { janela: {} }), false);
  assert.equal(registrarEvento("compartilhou", { janela: null }), false);
});
