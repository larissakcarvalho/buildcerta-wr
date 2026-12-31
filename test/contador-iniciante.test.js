// Contador do modo iniciante na primeira semana: janela de 7 dias
// só para aparelho novo, evento agregado uma vez por sentido e
// nenhum dado pessoal — só contagem local e nome de evento.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CHAVE_CONTADOR_INICIANTE, JANELA_PRIMEIRA_SEMANA_MS,
  EVENTO_INICIO_PRIMEIRA_SEMANA, EVENTO_DESLIGOU_PRIMEIRA_SEMANA,
  EVENTO_LIGOU_PRIMEIRA_SEMANA,
  iniciarContadorIniciante, registrarAlternanciaIniciante,
  marcarEventoInicioEnviado, dentroDaPrimeiraSemana,
  sanearContadorIniciante,
} from "../src/engine/contador-iniciante.js";
import { EVENTOS_ANALYTICS, registrarEvento } from "../src/engine/analytics.js";

const DIA = 24 * 60 * 60 * 1000;
const T0 = Date.UTC(2026, 11, 31, 12, 0, 0);

function armazenamentoFake(inicial = {}) {
  const mapa = new Map(Object.entries(inicial));
  return {
    getItem: (chave) => mapa.get(chave) ?? null,
    setItem: (chave, valor) => mapa.set(chave, String(valor)),
    removeItem: (chave) => mapa.delete(chave),
    mapa,
  };
}

test("aparelho novo abre a janela com evento de início pendente", () => {
  const armazenamento = armazenamentoFake();
  const contador = iniciarContadorIniciante(armazenamento, { agora: T0, usuarioNovo: true });
  assert.equal(contador.inicioEm, T0);
  assert.equal(contador.eventoInicioPendente, true);
  assert.equal(dentroDaPrimeiraSemana(contador, T0 + 6 * DIA), true);
  // Segunda abertura não reinicia a janela nem o contador.
  registrarAlternanciaIniciante(armazenamento, false, { agora: T0 + DIA });
  const deNovo = iniciarContadorIniciante(armazenamento, { agora: T0 + 3 * DIA, usuarioNovo: true });
  assert.equal(deNovo.inicioEm, T0);
  assert.equal(deNovo.desligou, 1);
});

test("quem já usava o app nasce fora da janela e nada conta", () => {
  const armazenamento = armazenamentoFake();
  const contador = iniciarContadorIniciante(armazenamento, { agora: T0, usuarioNovo: false });
  assert.equal(contador.eventoInicioPendente, false);
  assert.equal(dentroDaPrimeiraSemana(contador, T0), false);
  const registro = registrarAlternanciaIniciante(armazenamento, false, { agora: T0 });
  assert.equal(registro.contou, false);
  assert.equal(registro.evento, null);
  assert.equal(registro.contador.desligou, 0);
});

test("primeiro desligamento e primeira religação emitem um evento cada", () => {
  const armazenamento = armazenamentoFake();
  iniciarContadorIniciante(armazenamento, { agora: T0, usuarioNovo: true });
  const desligou = registrarAlternanciaIniciante(armazenamento, false, { agora: T0 + DIA });
  assert.equal(desligou.evento, EVENTO_DESLIGOU_PRIMEIRA_SEMANA);
  const religou = registrarAlternanciaIniciante(armazenamento, true, { agora: T0 + DIA });
  assert.equal(religou.evento, EVENTO_LIGOU_PRIMEIRA_SEMANA);
  // Toques seguintes somam no contador local, mas não emitem de
  // novo: o agregado aproxima pessoas, não toques.
  const deNovo = registrarAlternanciaIniciante(armazenamento, false, { agora: T0 + 2 * DIA });
  assert.equal(deNovo.evento, null);
  assert.equal(deNovo.contador.desligou, 2);
  assert.equal(deNovo.contador.ligou, 1);
});

test("depois de 7 dias a janela fecha e nada mais conta", () => {
  const armazenamento = armazenamentoFake();
  iniciarContadorIniciante(armazenamento, { agora: T0, usuarioNovo: true });
  const noLimite = registrarAlternanciaIniciante(armazenamento, false, {
    agora: T0 + JANELA_PRIMEIRA_SEMANA_MS - 1,
  });
  assert.equal(noLimite.contou, true);
  const depois = registrarAlternanciaIniciante(armazenamento, true, {
    agora: T0 + JANELA_PRIMEIRA_SEMANA_MS,
  });
  assert.equal(depois.contou, false);
  assert.equal(depois.evento, null);
  assert.equal(depois.contador.ligou, 0);
});

test("evento de início só sai da pendência depois do envio confirmado", () => {
  const armazenamento = armazenamentoFake();
  iniciarContadorIniciante(armazenamento, { agora: T0, usuarioNovo: true });
  // Sem Umami carregado, registrarEvento devolve false e a
  // pendência continua para a próxima abertura.
  assert.equal(registrarEvento(EVENTO_INICIO_PRIMEIRA_SEMANA, { janela: {} }), false);
  const pendente = JSON.parse(armazenamento.mapa.get(CHAVE_CONTADOR_INICIANTE));
  assert.equal(pendente.eventoInicioPendente, true);
  const enviados = [];
  const janela = { umami: { track: (...args) => enviados.push(args) } };
  assert.equal(registrarEvento(EVENTO_INICIO_PRIMEIRA_SEMANA, { janela }), true);
  marcarEventoInicioEnviado(armazenamento);
  const salvo = JSON.parse(armazenamento.mapa.get(CHAVE_CONTADOR_INICIANTE));
  assert.equal(salvo.eventoInicioPendente, false);
  // Só o nome do evento sai do aparelho, sem nenhum dado junto.
  assert.deepEqual(enviados, [[EVENTO_INICIO_PRIMEIRA_SEMANA]]);
});

test("eventos do contador estão na lista do Umami, sem dado pessoal", () => {
  for (const evento of [
    EVENTO_INICIO_PRIMEIRA_SEMANA,
    EVENTO_DESLIGOU_PRIMEIRA_SEMANA,
    EVENTO_LIGOU_PRIMEIRA_SEMANA,
  ]) {
    assert.ok(EVENTOS_ANALYTICS.includes(evento), evento);
  }
  const enviados = [];
  const janela = { umami: { track: (...args) => enviados.push(args) } };
  registrarEvento(EVENTO_DESLIGOU_PRIMEIRA_SEMANA, { janela });
  assert.deepEqual(enviados, [[EVENTO_DESLIGOU_PRIMEIRA_SEMANA]]);
});

test("contador salvo adulterado não reabre a janela nem quebra", () => {
  assert.equal(sanearContadorIniciante(null), null);
  assert.equal(sanearContadorIniciante({ inicioEm: "ontem" }), null);
  const saneado = sanearContadorIniciante({
    inicioEm: T0, ligou: -3, desligou: 2.9, eventoInicioPendente: "sim",
  });
  assert.equal(saneado.ligou, 0);
  assert.equal(saneado.desligou, 2);
  assert.equal(saneado.eventoInicioPendente, false);
  const armazenamento = armazenamentoFake({
    [CHAVE_CONTADOR_INICIANTE]: "{json quebrado",
  });
  const contador = iniciarContadorIniciante(armazenamento, { agora: T0, usuarioNovo: false });
  assert.equal(dentroDaPrimeiraSemana(contador, T0), false);
});

test("armazenamento indisponível não quebra o interruptor", () => {
  const quebrado = {
    getItem: () => { throw new Error("sem acesso"); },
    setItem: () => { throw new Error("cheio"); },
  };
  const contador = iniciarContadorIniciante(quebrado, { agora: T0, usuarioNovo: true });
  assert.equal(contador.inicioEm, T0);
  const registro = registrarAlternanciaIniciante(quebrado, false, { agora: T0 });
  assert.equal(registro.contou, true);
  assert.equal(marcarEventoInicioEnviado(quebrado), null);
});

test("App liga o contador ao interruptor e ao Umami", () => {
  const app = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  assert.match(app, /iniciarContadorIniciante\(localStorage, \{ usuarioNovo \}\)/);
  assert.match(app, /registrarAlternanciaIniciante\(localStorage, novoValor\)/);
  assert.match(app, /registrarEvento\(registro\.evento\)/);
  assert.match(app, /registrarEvento\(EVENTO_INICIO_PRIMEIRA_SEMANA\)/);
});
