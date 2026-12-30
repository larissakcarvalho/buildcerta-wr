// Feedbacks do Indie Hackers (30/12/2026):
// 1) item certo com a razão de outro item não pode passar — a regra
//    entrega a própria razão junto do item e a explicação só resume
//    em palavras simples;
// 2) se o patch trocar um item da build base, mostrar "o que mudou
//    na sua build" antes da partida (estrutura pronta, sem mudança
//    inventada no 7.3i);
// 3) modo iniciante visível no fluxo principal desde o primeiro dia,
//    não escondido nos Ajustes;
// 4) selo "Verificado no patch X" na tela da build.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import dados from "../src/data/patch-7.3i.json" with { type: "json" };
import { recomendar } from "../src/engine/recommend.js";
import {
  alternativasSituacionais,
  itensReordenaveis,
  montarPrompt,
  razoesDoMotor,
  validarRespostaIA,
} from "../src/engine/coach.js";
import { compararBuilds, mudancasDaBuild } from "../src/engine/mudancas-patch.js";
import { PREFERENCIAS_PADRAO } from "../src/engine/usuario.js";

const app = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");

// Mesmo cenário sob medida dos testes do coach: situacional na build
// e alternativa fora dela, cada um com a sua razão.
const resultado = recomendar(dados, {
  campeaoId: "jinx",
  oponenteId: "malphite",
  inimigosIds: ["malphite", "leona", "soraka", "yasuo"],
  aliadosIds: ["lulu", "amumu"],
  problemasMarcados: [
    "muito-tank", "muita-cura", "assassino-fed",
    "muito-ap", "muito-cc", "muito-escudo",
  ],
});
const alternativas = alternativasSituacionais(dados, resultado);
const ordem = itensReordenaveis(resultado);
const situacional = resultado.ordemCompra.find(
  (passo) => passo.situacional && ordem.includes(passo.itemId),
);

test("cada item da build e cada alternativa carrega a própria razão", () => {
  for (const passo of resultado.ordemCompra) {
    assert.equal(
      passo.motivo,
      passo.situacional?.justificativa ?? passo.explicacao,
      passo.itemId,
    );
    assert.ok(passo.motivo, passo.itemId);
  }
  assert.ok(alternativas.length >= 1);
  for (const alternativa of alternativas) {
    assert.equal(alternativa.motivo, alternativa.justificativa);
    assert.ok(alternativa.motivo, alternativa.itemId);
  }
  const razoes = razoesDoMotor(resultado, alternativas);
  assert.equal(razoes[situacional.itemId], situacional.situacional.justificativa);
  assert.equal(razoes[alternativas[0].itemId], alternativas[0].justificativa);
});

test("item certo com a razão de outro item é corrigido para a razão da regra", () => {
  const entra = alternativas[0];
  // A razão errada: a justificativa do situacional que sai, colada
  // no item que entra (que responde a outro problema).
  const razaoErrada = situacional.situacional.justificativa;
  assert.notEqual(razaoErrada, entra.justificativa);
  const ordemComTroca = ordem.map(
    (id) => (id === situacional.itemId ? entra.itemId : id),
  );
  const validada = validarRespostaIA(dados, resultado, JSON.stringify({
    ordemItens: ordemComTroca,
    explicacao: "Pelo time inimigo, essa troca responde melhor agora.",
    motivos: { [entra.itemId]: razaoErrada },
  }), { eloId: "medio" });
  assert.ok(validada);
  assert.equal(validada.motivos[entra.itemId], entra.justificativa);
  assert.notEqual(validada.motivos[entra.itemId], razaoErrada);
  // E todo item da ordem final sai com a razão pareada dele.
  const razoes = razoesDoMotor(resultado, alternativas);
  for (const id of validada.ordemItens) {
    assert.equal(validada.motivos[id], razoes[id], id);
  }
});

test("prompt não pede motivo por item: a explicação só resume em palavras simples", () => {
  const prompt = montarPrompt(dados, resultado, "compro o quê?", {
    eloId: "medio", estiloId: "equilibrado",
  });
  assert.match(prompt.sistema, /Não escreva motivo por item/);
  assert.doesNotMatch(prompt.sistema, /"motivos"/);
});

test("compararBuilds entrega o que entrou e o que saiu, sem repetir", () => {
  const diff = compararBuilds(
    [{ itemId: "a", nome: "A" }, { itemId: "b", nome: "B" }, "b"],
    [{ itemId: "a", nome: "A" }, { itemId: "c", nome: "C" }],
  );
  assert.deepEqual(diff.entraram, [{ itemId: "c", nome: "C" }]);
  assert.deepEqual(diff.sairam, [{ itemId: "b", nome: "B" }]);
  assert.deepEqual(compararBuilds([], []), { entraram: [], sairam: [] });
});

test("no 7.3i não há troca de build registrada: nada é mostrado nem inventado", () => {
  assert.deepEqual(dados.mudancasPatch.trocasDeBuild, []);
  assert.deepEqual(mudancasDaBuild(dados, resultado), []);
});

test("changelog do patch novo mostra a troca conferida contra a build atual", () => {
  const entrou = resultado.ordemCompra[0].itemId;
  const saiu = Object.keys(dados.itens).find(
    (id) => !resultado.ordemCompra.some((p) => p.itemId === id),
  );
  // Troca de exemplo só para o teste — não é mudança de patch real.
  const troca = {
    campeaoId: "jinx",
    rotaId: resultado.rota.id,
    patchAnterior: "7.3i",
    saiu,
    entrou,
    motivo: "Motivo de exemplo do teste.",
  };
  const comChangelog = {
    ...dados,
    mudancasPatch: { ...dados.mudancasPatch, trocasDeBuild: [troca] },
  };
  const mudancas = mudancasDaBuild(comChangelog, resultado);
  assert.equal(mudancas.length, 1);
  assert.equal(mudancas[0].saiu.nome, dados.itens[saiu].nome);
  assert.equal(mudancas[0].entrou.nome, dados.itens[entrou].nome);
  assert.equal(mudancas[0].patchAnterior, "7.3i");

  // Rota errada, campeão errado e troca velha (item que entrou não
  // está na build atual) não aparecem.
  const filtradas = {
    ...dados,
    mudancasPatch: {
      ...dados.mudancasPatch,
      trocasDeBuild: [
        { ...troca, rotaId: "selva" },
        { ...troca, campeaoId: "sivir" },
        { ...troca, entrou: saiu, saiu: entrou },
        { ...troca, patchAtual: "9.9" },
      ],
    },
  };
  assert.deepEqual(mudancasDaBuild(filtradas, resultado), []);
});

test("bloco 'O que mudou' fica antes da ordem de compra e some sem troca", () => {
  assert.match(app, /function OQueMudou/);
  assert.match(app, /O que mudou na sua build/);
  assert.match(app, /if \(mudancas\.length === 0\) return null/);
  const posicaoBloco = app.indexOf("<OQueMudou resultado={resultado} />");
  const posicaoOrdem = app.indexOf("Ordem de compra");
  assert.ok(posicaoBloco > 0 && posicaoBloco < posicaoOrdem);
});

test("modo iniciante ligado por padrão e visível no fluxo principal", () => {
  assert.equal(PREFERENCIAS_PADRAO.iniciante, true);
  // Interruptor na linha do modo (fluxo principal), fora dos Ajustes,
  // ligado ao mesmo estado/preferência do interruptor dos Ajustes.
  assert.match(app, /filtro-iniciante-fluxo/);
  assert.match(app, /Iniciante: \{iniciante \? "ligado" : "desligado"\}/);
  const posicaoFluxo = app.indexOf("filtro-iniciante-fluxo");
  const posicaoAjustes = app.indexOf("painel-ajustes");
  assert.ok(posicaoFluxo > posicaoAjustes, "fluxo principal vem depois do painel");
  assert.equal(app.match(/onClick=\{alternarIniciante\}/g).length, 2);
});

test("tela da build mostra o selo do patch verificado", () => {
  assert.match(app, /Verificado no patch \{dados\.patch\}/);
});
