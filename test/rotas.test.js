// Tutorial de rotas: estrutura e conteúdo das 5 rotas, persistência da
// última rota vista e da tela "rotas" no estado salvo.
import { test } from "node:test";
import assert from "node:assert/strict";
import dados from "../src/data/patch-7.3h.json" with { type: "json" };
import { TUTORIAIS_ROTAS, IDS_ROTAS_TUTORIAL, tutorialDaRota } from "../src/engine/rotas.js";
import { sanearEstado } from "../src/engine/partida.js";
import { sanearDados, dadosPadrao } from "../src/engine/usuario.js";
import { MODOS_JOGO } from "../src/engine/recommend.js";

const catalogos = {
  campeoes: dados.campeoes, problemas: dados.problemas,
  rotas: dados.rotas, modos: MODOS_JOGO,
};

test("tutorial cobre exatamente as 5 rotas do catálogo", () => {
  assert.deepEqual(
    [...IDS_ROTAS_TUTORIAL].sort(),
    dados.rotas.map((r) => r.id).sort(),
  );
  for (const rota of dados.rotas) {
    assert.equal(tutorialDaRota(rota.id).rotulo.startsWith(rota.rotulo.split(" /")[0]), true);
  }
  // Id desconhecido cai na primeira rota, sem quebrar.
  assert.equal(tutorialDaRota("inexistente").id, TUTORIAIS_ROTAS[0].id);
});

test("cada rota tem passo a passo completo em linguagem simples", () => {
  for (const tutorial of TUTORIAIS_ROTAS) {
    assert.ok(tutorial.resumo.length > 60, tutorial.id);
    assert.ok(tutorial.missao.length > 40, tutorial.id);
    assert.ok(tutorial.etapas.length >= 6, tutorial.id);
    const titulos = tutorial.etapas.map((e) => e.titulo).join(" | ");
    assert.match(titulos, /começar/i, tutorial.id);
    assert.match(titulos, /objetivos/i, tutorial.id);
    assert.match(titulos, /torre|depois/i, tutorial.id);
    for (const etapa of tutorial.etapas) {
      assert.ok(etapa.quando.length > 3, `${tutorial.id}: ${etapa.titulo}`);
      assert.ok(etapa.texto.length > 80, `${tutorial.id}: ${etapa.titulo}`);
      assert.ok(Array.isArray(etapa.dicas), `${tutorial.id}: ${etapa.titulo}`);
    }
    assert.ok(tutorial.erros.length >= 3, tutorial.id);
    assert.ok(tutorial.checklist.length >= 4, tutorial.id);
  }
});

test("conteúdo específico de cada rota está presente", () => {
  const texto = (id) => JSON.stringify(tutorialDaRota(id)).toLowerCase();
  assert.match(texto("barao"), /teleporte/);
  assert.match(texto("barao"), /pressão lateral/);
  assert.match(texto("barao"), /arauto/);
  assert.match(texto("selva"), /gank/);
  assert.match(texto("selva"), /golpear/);
  assert.match(texto("selva"), /buff/);
  assert.match(texto("meio"), /empurr/);
  assert.match(texto("meio"), /rotacion/);
  assert.match(texto("dragao"), /farm/);
  assert.match(texto("dragao"), /posicionamento|atrás dos aliados/);
  assert.match(texto("dragao"), /dragão/);
  assert.match(texto("suporte"), /sentinela/);
  assert.match(texto("suporte"), /roaming/);
  assert.match(texto("suporte"), /item de suporte/);
  for (const tutorial of TUTORIAIS_ROTAS) {
    assert.match(JSON.stringify(tutorial).toLowerCase(), /dragão/, tutorial.id);
    assert.match(JSON.stringify(tutorial).toLowerCase(), /barão/, tutorial.id);
  }
});

test("sem cronômetro de objetivo: só orientação", () => {
  const tudo = JSON.stringify(TUTORIAIS_ROTAS).toLowerCase();
  assert.doesNotMatch(tudo, /cronômetro|timer|contagem regressiva/);
  assert.doesNotMatch(tudo, /\b\d{1,2}:\d{2}\b/);
});

test("mapa esquemático: pontos numerados dentro do mapa e descrição acessível", () => {
  for (const tutorial of TUTORIAIS_ROTAS) {
    assert.ok(tutorial.mapaDescricao.length > 40, tutorial.id);
    assert.ok(tutorial.pontos.length >= 3, tutorial.id);
    for (const ponto of tutorial.pontos) {
      assert.ok(ponto.rotulo.length > 3, tutorial.id);
      assert.ok(ponto.x >= 0 && ponto.x <= 100, `${tutorial.id} x`);
      assert.ok(ponto.y >= 0 && ponto.y <= 100, `${tutorial.id} y`);
    }
  }
});

test("última rota do tutorial persiste saneada nos dados do aparelho", () => {
  assert.equal(dadosPadrao().tutorialRotaId, null);
  assert.equal(
    sanearDados({ tutorialRotaId: "selva" }, catalogos).tutorialRotaId,
    "selva",
  );
  assert.equal(
    sanearDados({ tutorialRotaId: "rota-inventada" }, catalogos).tutorialRotaId,
    null,
  );
  // Dados antigos, sem o campo, continuam válidos.
  assert.equal(sanearDados({}, catalogos).tutorialRotaId, null);
});

test("tela de rotas é restaurada do estado salvo", () => {
  assert.equal(sanearEstado({ tela: "rotas" }, catalogos).tela, "rotas");
  assert.equal(sanearEstado({ tela: "ferramentas" }, catalogos).tela, "ferramentas");
  assert.equal(sanearEstado({ tela: "inventada" }, catalogos).tela, "build");
});
