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

test("patch 7.3h: buffs/nerfs oficiais refletidos, item nerfado nunca recomendado", () => {
  const buffados = dados.campeoes.filter((c) => c.balanceamento?.tipo === "buff").map((c) => c.id);
  for (const id of ["tryndamere", "fizz", "viego", "lulu", "yunara", "nasus", "rek-sai"]) {
    assert.ok(buffados.includes(id), id);
  }
  const nerfados = dados.campeoes.filter((c) => c.balanceamento?.tipo === "nerf").map((c) => c.id);
  assert.deepEqual(nerfados.sort(), ["hwei", "nocturne", "vladimir"]);
  assert.equal(dados.itens["espada-do-rei-destruido"].balanceamento.tipo, "buff");
  assert.equal(dados.itens["cinzas-predestinadas"].balanceamento.tipo, "nerf");
  for (const c of dados.campeoes) {
    const r = recomendar(dados, {
      campeaoId: c.id,
      problemasMarcados: dados.problemas.map((p) => p.id),
    });
    assert.ok(!r.ordemCompra.some((p) => p.itemId === "cinzas-predestinadas"), c.nome);
  }
});

test("lutador físico contra tanque prioriza Espada do Rei buffada", () => {
  const r = recomendar(dados, { campeaoId: "darius", problemasMarcados: ["muito-tank"] });
  const passo = r.ordemCompra.find((p) => p.itemId === "espada-do-rei-destruido");
  assert.ok(passo);
  assert.equal(passo.balanceamento.tipo, "buff");
  assert.match(passo.situacional.justificativa, /buffada/);
});

test("perigos, sobrevivência, runas/feitiços e ordem de habilidades presentes", () => {
  const r = recomendar(dados, { campeaoId: "jinx", oponenteId: "leona" });
  assert.ok(r.perigosAdversario.some((p) => p.traco === "cc"));
  assert.ok(r.sobrevivencia.length >= 2);
  assert.ok(r.runasFeiticos.runas.length > 0);
  assert.ok(r.runasFeiticos.feiticos.includes("Flash"));
  assert.ok(r.runasFeiticos.ordemHabilidades.length > 10);
  const lulu = recomendar(dados, { campeaoId: "lulu", oponenteId: "hwei" });
  assert.ok(lulu.dicas.some((d) => /buffado neste patch/.test(d)));
  assert.ok(lulu.dicas.some((d) => /nerfado neste patch/.test(d)));
});

test("composição inteira: cura repetida no time traz anti-cura com fontes", () => {
  const r = recomendar(dados, {
    campeaoId: "jinx",
    oponenteId: "leona",
    inimigosIds: ["soraka", "sona", "malphite", "zed"],
  });
  assert.equal(r.composicao.inimigos.length, 5);
  const cura = r.problemas.find((p) => p.id === "muita-cura");
  assert.equal(cura.origem, "composicao");
  assert.deepEqual(cura.fontes, ["Soraka", "Sona"]);
  const passo = r.ordemCompra.find((p) => p.itemId === "lembrete-mortal");
  assert.ok(passo);
  assert.match(passo.situacional.justificativa, /time inimigo inteiro \(Soraka, Sona\)/);
  assert.ok(r.dicas.some((d) => /Time inimigo inteiro: Soraka, Sona/.test(d)));
});

test("composição: campeão isolado fora da rota não muda a build; teto de 5", () => {
  const sozinho = recomendar(dados, {
    campeaoId: "jinx", oponenteId: "leona", inimigosIds: ["soraka"],
  });
  assert.ok(!sozinho.problemas.some((p) => p.id === "muita-cura"));
  const cheio = recomendar(dados, {
    campeaoId: "jinx",
    oponenteId: "leona",
    inimigosIds: ["soraka", "sona", "malphite", "zed", "ahri", "lux"],
  });
  assert.equal(cheio.composicao.inimigos.length, 5);
});

test("preços: cobertura 64/65, total da build e plano com o ouro atual", async () => {
  const { planejarCompra } = await import("../src/engine/recommend.js");
  const comPreco = Object.values(dados.itens).filter((i) => i.preco != null);
  assert.equal(comPreco.length, 64);
  assert.equal(dados.itens["botas-da-rapidez"].preco, undefined);
  for (const c of dados.campeoes) {
    const r = recomendar(dados, { campeaoId: c.id });
    assert.equal(r.itensSemPreco, 0, c.nome);
    assert.equal(
      r.totalBuild,
      r.ordemCompra.reduce((s, p) => s + p.preco, 0),
      c.nome,
    );
    assert.ok(r.totalBuild > 10000, c.nome);
  }
  const r = recomendar(dados, { campeaoId: "jinx", oponenteId: "leona" });
  const plano = planejarCompra(r.ordemCompra, 5000);
  assert.ok(plano.cabem >= 1 && plano.cabem < 6);
  assert.equal(plano.proximo.nome, r.ordemCompra[plano.cabem].nome);
  assert.ok(plano.proximo.falta > 0);
  assert.equal(planejarCompra(r.ordemCompra, 99999).completo, true);
  assert.equal(planejarCompra(r.ordemCompra, 0).cabem, 0);
});

test("guia de rota: 5 rotas completas e seleção por rota do campeão", () => {
  for (const rota of dados.rotas) {
    const guia = dados.guiasRota[rota.id];
    assert.ok(guia.avancar.length > 40, rota.id);
    assert.ok(guia.recuar.length > 40, rota.id);
    assert.ok(guia.objetivos.length >= 2, rota.id);
    assert.ok(guia.dica.length > 20, rota.id);
  }
  const jinx = recomendar(dados, { campeaoId: "jinx" });
  assert.equal(jinx.guiaRota.rotaId, "dragao");
  const asheSuporte = recomendar(dados, { campeaoId: "ashe", rotaId: "suporte" });
  assert.equal(asheSuporte.guiaRota.rotaId, "suporte");
  assert.match(asheSuporte.guiaRota.rotulo, /Suporte/);
});
