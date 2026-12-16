import test from "node:test";
import assert from "node:assert/strict";
import dados from "../src/data/patch-7.3h.json" with { type: "json" };
import {
  APELIDOS, buscarCampeoes, ordenarPorUso, registrarUso,
  GLOSSARIO, definicaoTermo, FRASES_CHAT, OBJETIVOS, formatarTempo,
  progressoCompra, exemploDoItem,
} from "../src/engine/experiencia.js";

test("apelidos encontram o campeão certo", () => {
  const nomes = (termo) => buscarCampeoes(dados.campeoes, termo).map((c) => c.nome);
  assert.equal(nomes("mf")[0], "Miss Fortune");
  assert.equal(nomes("mumu")[0], "Amumu");
  assert.ok(nomes("gata").includes("Ahri"));
  assert.ok(nomes("gata").includes("Yuumi"));
  assert.equal(nomes("tf")[0], "Twisted Fate");
  assert.equal(nomes("lee")[0], "Lee Sin");
  assert.equal(nomes("soraka")[0], "Soraka");
  assert.equal(nomes("capita")[0], "Miss Fortune");
});

test("busca curta não traz meio elenco", () => {
  assert.ok(buscarCampeoes(dados.campeoes, "mf").length <= 3);
  assert.ok(buscarCampeoes(dados.campeoes, "ez").length <= 3);
  assert.equal(buscarCampeoes(dados.campeoes, "xyzzy").length, 0);
});

test("todos os apelidos apontam para campeões existentes", () => {
  const ids = new Set(dados.campeoes.map((c) => c.id));
  for (const id of Object.keys(APELIDOS)) assert.ok(ids.has(id), id);
});

test("recentes/favoritos vêm primeiro, sem duplicar", () => {
  const ordenados = ordenarPorUso(dados.campeoes, ["jinx", "ahri", "jinx"]);
  assert.equal(ordenados[0].id, "jinx");
  assert.equal(ordenados[1].id, "ahri");
  assert.equal(ordenados.length, dados.campeoes.length);
  assert.deepEqual(registrarUso(["ahri", "jinx"], "jinx"), ["jinx", "ahri"]);
});

test("glossário tem os termos essenciais com definição simples", () => {
  for (const termo of ["CC", "poke", "farm", "burst", "anti-cura", "gank", "ult"]) {
    const entrada = definicaoTermo(termo);
    assert.ok(entrada, termo);
    assert.ok(entrada.definicao.length > 30, termo);
  }
  const termos = GLOSSARIO.map((g) => g.termo.toLowerCase());
  assert.equal(new Set(termos).size, termos.length, "sem termo duplicado");
});

test("frases prontas curtas e copiáveis", () => {
  assert.ok(FRASES_CHAT.length >= 12);
  for (const f of FRASES_CHAT) {
    assert.ok(f.texto.length <= 90, f.id);
    assert.ok(f.categoria, f.id);
  }
});

test("objetivos com tempos editáveis e formato mm:ss", () => {
  assert.deepEqual(OBJETIVOS.map((o) => o.id), ["dragao", "arauto", "barao"]);
  assert.equal(formatarTempo(360), "6:00");
  assert.equal(formatarTempo(65), "1:05");
  assert.equal(formatarTempo(-5), "0:00");
});

test("progresso de compra marca feitos, próximo e gasto", () => {
  const ordem = [
    { itemId: "a", nome: "A", preco: 500 },
    { itemId: "b", nome: "B", preco: 1000 },
    { itemId: "c", nome: "C", preco: null },
  ];
  const p = progressoCompra(ordem, ["a"]);
  assert.equal(p.feitos, 1);
  assert.equal(p.proximo.itemId, "b");
  assert.equal(p.gasto, 500);
  assert.equal(p.completo, false);
  assert.equal(progressoCompra(ordem, ["a", "b", "c"]).completo, true);
});

test("exemplo do item cita o matchup concreto", () => {
  const passo = {
    itemId: "x", nome: "Lembrete Mortal", etapa: "3º item",
    situacional: { problema: "muita-cura", origem: "oponente", rotuloProblema: "Muita cura" },
  };
  const texto = exemploDoItem(passo, {
    campeao: { nome: "Jinx" }, oponente: { nome: "Soraka" },
  });
  assert.match(texto, /Soraka/);
  assert.match(texto, /Lembrete Mortal/);
  const nucleo = exemploDoItem(
    { itemId: "y", nome: "Gume do Infinito", etapa: "1º item", situacional: null },
    { campeao: { nome: "Jinx" }, oponente: { nome: "Leona" } },
  );
  assert.match(nucleo, /Leona/);
});
