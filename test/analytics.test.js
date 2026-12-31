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
    "coach_ajudou",
    "coach_nao_ajudou",
    "beginner_first_week_started",
    "beginner_toggle_off_first_week",
    "beginner_toggle_on_first_week",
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
  // Guarda todos os argumentos: o voto tem que sair só com o nome do
  // evento, sem pergunta, sem campeão e sem dado pessoal junto.
  const janela = { umami: { track: (...args) => enviados.push(args) } };
  assert.equal(registrarEvento("build_gerada", { janela }), true);
  assert.equal(registrarEvento("coach_ajudou", { janela }), true);
  assert.equal(registrarEvento("coach_nao_ajudou", { janela }), true);
  assert.deepEqual(enviados, [
    ["build_gerada"],
    ["coach_ajudou"],
    ["coach_nao_ajudou"],
  ]);
  // Evento fora da lista combinada não sai.
  assert.equal(registrarEvento("clique_qualquer", { janela }), false);
  assert.equal(enviados.length, 3);
  // Sem script carregado (ID ainda não colado): silêncio, sem erro.
  assert.equal(registrarEvento("compartilhou", { janela: {} }), false);
  assert.equal(registrarEvento("compartilhou", { janela: null }), false);
});
