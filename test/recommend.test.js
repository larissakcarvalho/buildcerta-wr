import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { recomendar, problemasDoAdversario } from "../src/engine/recommend.js";

const dados = JSON.parse(
  readFileSync(new URL("../src/data/patch-7.3h.json", import.meta.url), "utf8"),
);

test("cobertura: 144 campeões, 5 rotas, núcleo e botas válidos para todos", () => {
  assert.equal(dados.campeoes.length, 144);
  const rotas = new Set(dados.campeoes.flatMap((c) => c.rotas));
  assert.deepEqual([...rotas].sort(), ["barao", "dragao", "meio", "selva", "suporte"]);
  for (const c of dados.campeoes) {
    assert.equal(c.buildNucleo.length, 5, c.nome);
    for (const item of [...c.buildNucleo, c.botasPadrao]) {
      assert.ok(dados.itens[item], `${c.nome}: item desconhecido ${item}`);
    }
    const r = recomendar(dados, { campeaoId: c.id });
    assert.equal(r.ordemCompra.length, 6, c.nome);
    const ids = r.ordemCompra.map((p) => p.itemId);
    assert.equal(new Set(ids).size, ids.length, `${c.nome}: duplicado`);
  }
});

test("todo arquétipo tem situacional para todo problema", () => {
  const grupos = new Set(dados.campeoes.map((c) => c.grupo));
  for (const problema of dados.problemas) {
    for (const grupo of grupos) {
      const regra = dados.situacionais[problema.id]?.[grupo];
      assert.ok(regra, `${problema.id}/${grupo}`);
      assert.ok(dados.itens[regra.item], regra.item);
      assert.ok(regra.justificativa.length > 30);
    }
  }
});

test("anti-cura muda conforme o tipo de dano/classe", () => {
  const casos = {
    jinx: "lembrete-mortal",        // atiradora crítica
    darius: "serrespada-quimiopunk", // lutador físico
    ahri: "morellonomicon",          // maga
    leona: "armadura-de-espinhos",   // suporte tanque
    soraka: "morellonomicon",        // encantadora
    malphite: "armadura-de-espinhos",// tanque
  };
  for (const [campeaoId, item] of Object.entries(casos)) {
    const r = recomendar(dados, { campeaoId, problemasMarcados: ["muita-cura"] });
    assert.ok(
      r.ordemCompra.some((p) => p.itemId === item),
      `${campeaoId} deveria ter ${item}`,
    );
  }
});

test("anti-tanque e anti-escudo adaptados (AP x AD)", () => {
  assert.ok(recomendar(dados, { campeaoId: "viktor", problemasMarcados: ["muito-tank"] })
    .ordemCompra.some((p) => p.itemId === "cajado-do-vazio"));
  assert.ok(recomendar(dados, { campeaoId: "ahri", problemasMarcados: ["muito-escudo"] })
    .ordemCompra.some((p) => p.itemId === "tridente-das-oceanides"));
  assert.ok(recomendar(dados, { campeaoId: "zed", problemasMarcados: ["muito-escudo"] })
    .ordemCompra.some((p) => p.itemId === "presa-da-serpente"));
});

test("inferência do adversário: Soraka cura, Leona CC+tanque, Zed explosão", () => {
  const porId = (id) => dados.campeoes.find((c) => c.id === id);
  assert.ok(problemasDoAdversario(porId("soraka")).includes("muita-cura"));
  const leona = problemasDoAdversario(porId("leona"));
  assert.ok(leona.includes("muito-cc") && leona.includes("muito-tank"));
  assert.ok(problemasDoAdversario(porId("zed")).includes("assassino-fed"));
  assert.ok(problemasDoAdversario(porId("lux")).includes("muito-ap"));
});

test("matchup completo: iniciante de Ahri contra Zed ganha Zhonya e Mercúrio", () => {
  const r = recomendar(dados, { campeaoId: "ahri", oponenteId: "zed" });
  assert.ok(r.ordemCompra.some((p) => p.itemId === "ampulheta-de-zhonya"));
  assert.equal(r.botas.nome, "Botas Galvanizadas");
  assert.match(r.situacionais[0].justificativa, /Contra Zed/);
});

test("pool da Larissa preservada: Samira começa de Sedenta, Jinx sem duplicar", () => {
  const samira = recomendar(dados, {
    campeaoId: "samira",
    problemasMarcados: ["muito-tank", "muita-cura", "assassino-fed", "muito-ap", "muito-cc", "muito-escudo"],
  });
  assert.equal(samira.ordemCompra[0].itemId, "sedenta-por-sangue");
  assert.ok(samira.situacionais.filter((s) => !s.jaNoNucleo).length <= 3);
  const jinx = recomendar(dados, { campeaoId: "jinx", problemasMarcados: ["muito-tank"] });
  const ids = jinx.ordemCompra.map((p) => p.itemId);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(jinx.situacionais.some((s) => s.jaNoNucleo));
});

test("muito CC troca botas para Passos de Mercúrio em qualquer rota", () => {
  assert.equal(
    recomendar(dados, { campeaoId: "darius", oponenteId: "leona" }).botas.nome,
    "Passos de Mercúrio",
  );
  assert.equal(
    recomendar(dados, { campeaoId: "lulu", problemasMarcados: ["muito-cc"] }).botas.nome,
    "Passos de Mercúrio",
  );
});

test("campeão desconhecido lança erro; explicações presentes", () => {
  assert.throws(() => recomendar(dados, { campeaoId: "teemo-x" }), /desconhecido/);
  const r = recomendar(dados, { campeaoId: "soraka", oponenteId: "leona" });
  assert.ok(r.ordemCompra.every((p) => p.explicacao.length > 10));
  assert.ok(r.problemas.every((p) => p.explicacao.length > 10));
});
