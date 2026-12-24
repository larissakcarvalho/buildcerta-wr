// Motor de recomendação (src/engine/recommend.js) contra o catálogo
// real: cobertura dos 144 campeões/5 rotas, situacionais por problema
// e composição, ajustes de rota/modo (suporte, selva, ARAM) e bans.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { recomendar, problemasDoAdversario, passosDoModo } from "../src/engine/recommend.js";

const dados = JSON.parse(
  readFileSync(new URL("../src/data/patch-7.3i.json", import.meta.url), "utf8"),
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

test("regressão Dop: Vel'Koz contra time papel não recebe Liandry anti-tanque", () => {
  const papel = recomendar(dados, {
    campeaoId: "vel-koz",
    inimigosIds: ["vayne", "kayle", "kha-zix", "brand", "soraka"],
    aliadosIds: ["aatrox", "kayn", "yasuo", "alistar"],
  });
  assert.ok(!papel.ordemCompra.some((p) => p.itemId === "tormento-de-liandry"));
  assert.ok(papel.ordemCompra.some((p) => p.itemId === "apice-da-tempestade"));
  // Com tanque de verdade do outro lado, o Liandry volta a fazer sentido.
  const comTanque = recomendar(dados, {
    campeaoId: "vel-koz",
    inimigosIds: ["malphite", "leona"],
  });
  assert.ok(comTanque.ordemCompra.some((p) => p.itemId === "tormento-de-liandry"));
  // E marcação manual de "muito tank" também respeita a escolha da pessoa.
  const marcado = recomendar(dados, {
    campeaoId: "vel-koz",
    inimigosIds: ["vayne", "brand"],
    problemasMarcados: ["muito-tank"],
  });
  assert.ok(marcado.ordemCompra.some((p) => p.itemId === "tormento-de-liandry"));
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
  assert.equal(r.botas.nome, "Botas Galvanizadas de Aço");
  assert.match(r.situacionais[0].justificativa, /Contra Zed/);
});

test("pool da Larissa preservada: Samira começa de Sedenta, Jinx sem duplicar", () => {
  const samira = recomendar(dados, {
    campeaoId: "samira",
    problemasMarcados: ["muito-tank", "muita-cura", "assassino-fed", "muito-ap", "muito-cc", "muito-escudo"],
  });
  assert.equal(samira.ordemCompra[0].itemId, "sedenta-por-sangue");
  assert.ok(samira.situacionais.filter((s) => !s.jaNoNucleo).length <= 4);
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

test("patch 7.3i: buffs/nerfs oficiais refletidos, selo só do patch atual", () => {
  assert.equal(dados.patch, "7.3i");
  const buffados = dados.campeoes.filter((c) => c.balanceamento?.tipo === "buff").map((c) => c.id);
  assert.deepEqual(buffados.sort(), ["diana", "kayle", "milio", "ziggs"]);
  const nerfados = dados.campeoes.filter((c) => c.balanceamento?.tipo === "nerf").map((c) => c.id);
  assert.deepEqual(nerfados, ["fizz"]);
  const ajustados = dados.campeoes.filter((c) => c.balanceamento?.tipo === "ajuste").map((c) => c.id);
  assert.deepEqual(ajustados.sort(), ["alistar", "ezreal", "seraphine"]);
  // Quem mudou no 7.3h não carrega selo "neste patch" no 7.3i.
  for (const id of ["tryndamere", "lulu", "hwei", "vladimir", "nocturne", "tristana"]) {
    assert.equal(dados.campeoes.find((c) => c.id === id).balanceamento, undefined, id);
  }
  // Itens nerfados no 7.3i levam selo; Ápice com o preço novo.
  for (const id of ["apice-da-tempestade", "virtude-radiante", "juramento-do-cavaleiro"]) {
    assert.equal(dados.itens[id].balanceamento.tipo, "nerf", id);
  }
  assert.equal(dados.itens["apice-da-tempestade"].preco, 2900);
  // Nerf leve não tira item do núcleo: Ápice e Juramento continuam nas builds.
  const fizz = recomendar(dados, { campeaoId: "fizz" });
  assert.ok(fizz.ordemCompra.some((p) => p.itemId === "apice-da-tempestade" && p.preco === 2900));
  const alistar = recomendar(dados, { campeaoId: "alistar", rotaId: "suporte" });
  assert.ok(alistar.ordemCompra.some((p) => p.itemId === "juramento-do-cavaleiro"));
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
  // Buff foi no 7.3h: sem selo "neste patch" no 7.3i, mas a prioridade fica.
  assert.equal(passo.balanceamento, null);
  assert.match(passo.situacional.justificativa, /buffada/);
});

test("perigos, sobrevivência, runas/feitiços e ordem de habilidades presentes", () => {
  const r = recomendar(dados, { campeaoId: "jinx", oponenteId: "leona" });
  assert.ok(r.perigosAdversario.some((p) => p.traco === "cc"));
  assert.ok(r.sobrevivencia.length >= 2);
  assert.ok(r.runasFeiticos.runas.length > 0);
  assert.ok(r.runasFeiticos.feiticos.includes("Flash"));
  assert.ok(r.runasFeiticos.ordemHabilidades.length > 10);
  const milio = recomendar(dados, { campeaoId: "milio", oponenteId: "fizz" });
  assert.ok(milio.dicas.some((d) => /buffado neste patch/.test(d)));
  assert.ok(milio.dicas.some((d) => /nerfado neste patch/.test(d)));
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

test("preços: cobertura 67/67, total da build e plano com o ouro atual", async () => {
  const { planejarCompra } = await import("../src/engine/recommend.js");
  const comPreco = Object.values(dados.itens).filter((i) => i.preco != null);
  assert.equal(comPreco.length, 67);
  assert.equal(dados.itens["botas-da-rapidez"].preco, 400);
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

test("equipe aliada: teto 5 (você + 4), sem duplicar nem misturar com inimigos", () => {
  const r = recomendar(dados, {
    campeaoId: "jinx",
    oponenteId: "leona",
    inimigosIds: ["soraka"],
    aliadosIds: ["jinx", "leona", "soraka", "lulu", "lulu", "ahri", "lux", "sona", "malphite"],
  });
  assert.deepEqual(r.equipe.aliados.map((a) => a.id), ["lulu", "ahri", "lux", "sona"]);
  assert.equal(r.equipe.resumo.conhecidos, 5);
});

test("equipe toda dano físico pede penetração com origem equipe", () => {
  const r = recomendar(dados, {
    campeaoId: "ashe",
    aliadosIds: ["darius", "zed", "braum", "yasuo"],
  });
  const problema = r.problemas.find((p) => p.id === "muito-tank");
  assert.equal(problema.origem, "equipe");
  assert.deepEqual(problema.fontes, ["Ashe", "Darius", "Zed", "Braum", "Yasuo"]);
  const passo = r.ordemCompra.find((p) => p.itemId === "lembrancas-de-dominik");
  assert.ok(passo);
  assert.match(passo.situacional.justificativa, /Pelo seu time \(Ashe, Darius/);
  assert.ok(r.equipe.observacoes.some((o) => o.id === "dano-unico" && o.tipo === "alerta"));
  // Com dano mágico no time, o alerta some.
  const misto = recomendar(dados, {
    campeaoId: "ashe",
    aliadosIds: ["darius", "zed", "braum", "ahri"],
  });
  assert.ok(!misto.problemas.some((p) => p.origem === "equipe"));
  assert.ok(misto.equipe.observacoes.some((o) => o.id === "dano-equilibrado"));
  // Time incompleto (só 3 conhecidos) não conclui dano único.
  const parcial = recomendar(dados, { campeaoId: "ashe", aliadosIds: ["darius", "zed"] });
  assert.ok(!parcial.equipe.observacoes.some((o) => o.id === "dano-unico"));
});

test("equipe toda dano mágico pede penetração mágica", () => {
  const r = recomendar(dados, {
    campeaoId: "ahri",
    aliadosIds: ["lux", "soraka", "sona", "malphite"],
  });
  assert.ok(r.equipe.observacoes.some((o) => o.id === "dano-unico"));
  assert.ok(r.ordemCompra.some((p) => p.itemId === "cajado-do-vazio"));
});

test("proteção aliada e anti-cura combinável nomeiam os aliados", () => {
  const r = recomendar(dados, {
    campeaoId: "jinx",
    oponenteId: "leona",
    inimigosIds: ["soraka", "sona"],
    aliadosIds: ["lulu", "malphite"],
  });
  const ids = r.equipe.observacoes.map((o) => o.id);
  assert.ok(ids.includes("protecao-aliada"));
  assert.ok(ids.includes("anti-cura-combinavel"));
  assert.ok(ids.includes("iniciador"));
  const antiCura = r.equipe.observacoes.find((o) => o.id === "anti-cura-combinavel");
  assert.match(antiCura.texto, /Lulu|Malphite/);
  assert.match(antiCura.texto, /Um item anti-cura por time basta/);
  assert.ok(r.dicas.some((d) => /Sua equipe/.test(d)));
});

test("sem linha de frente e pouco CC viram alerta de posicionamento", () => {
  const r = recomendar(dados, {
    campeaoId: "jinx",
    aliadosIds: ["ezreal", "kai-sa", "samira"],
  });
  const ids = r.equipe.observacoes.map((o) => o.id);
  assert.ok(ids.includes("sem-linha-de-frente"));
  assert.ok(ids.includes("pouco-cc"));
  // Sem aliados escolhidos, nada é presumido.
  const sozinha = recomendar(dados, { campeaoId: "jinx", oponenteId: "leona" });
  assert.deepEqual(sozinha.equipe.aliados, []);
  assert.deepEqual(sozinha.equipe.observacoes, []);
});

test("modos: ranqueada tem ban, normal e ARAM não; modo inválido cai no normal", () => {
  assert.equal(recomendar(dados, { campeaoId: "jinx", modoId: "ranqueada" }).modo.temBan, true);
  assert.equal(recomendar(dados, { campeaoId: "jinx", modoId: "normal" }).modo.temBan, false);
  const aram = recomendar(dados, { campeaoId: "jinx", modoId: "aram" });
  assert.equal(aram.modo.temBan, false);
  assert.match(aram.bans.explicacao, /não tem ban/);
  assert.equal(recomendar(dados, { campeaoId: "jinx", modoId: "urf-x" }).modo.id, "normal");
  assert.equal(recomendar(dados, { campeaoId: "jinx" }).modo.id, "normal");
});

test("ARAM: guia de uma rota só, anti-cura priorizado e dicas do modo", () => {
  const aram = recomendar(dados, {
    campeaoId: "jinx", inimigosIds: ["leona", "soraka", "sona"], modoId: "aram",
  });
  assert.equal(aram.guiaRota.rotaId, "aram");
  assert.match(aram.guiaRota.rotulo, /uma rota só/);
  assert.ok(aram.dicas.some((d) => /ARAM: luta em equipe/.test(d)));
  assert.deepEqual(aram.runasFeiticos.feiticos, ["Flash", "Claridade"]);
  // Anti-cura sobe na ordem dos problemas no ARAM.
  const normal = recomendar(dados, {
    campeaoId: "jinx", oponenteId: "leona", inimigosIds: ["soraka", "sona"], modoId: "normal",
  });
  const pos = (r) => r.problemas.findIndex((p) => p.id === "muita-cura");
  assert.ok(pos(aram) <= pos(normal));
  assert.ok(aram.ordemCompra.some((p) => p.itemId === "lembrete-mortal"));
});

test("ban: top 3 com motivos, exclui você/equipes e valoriza buff do patch", async () => {
  const { sugerirBans } = await import("../src/engine/recommend.js");
  const jinx = dados.campeoes.find((c) => c.id === "jinx");
  const bans = sugerirBans(dados, jinx, { excluirIds: ["kennen", "tristana"] });
  assert.equal(bans.length, 3);
  assert.ok(bans.every((b) => b.motivos.length > 0 && b.id !== "jinx"));
  assert.ok(!bans.some((b) => ["kennen", "tristana"].includes(b.id)));
  assert.ok(bans[0].pontos >= bans[1].pontos && bans[1].pontos >= bans[2].pontos);
  const r = recomendar(dados, {
    campeaoId: "jinx", modoId: "ranqueada", aliadosIds: ["lulu"], oponenteId: "leona",
  });
  assert.ok(!r.bans.sugestoes.some((b) => ["jinx", "lulu", "leona"].includes(b.id)));
  assert.match(r.bans.explicacao, /não é estatística/);
  // Campeão buffado da rota aparece com o motivo do patch quando sugerido.
  const todos = sugerirBans(dados, dados.campeoes.find((c) => c.id === "ashe"), {});
  assert.ok(todos.length === 3);
});

test("rota muda a build: selva exige Golpear e segue guia/ban da selva", () => {
  const dragao = recomendar(dados, { campeaoId: "jinx", oponenteId: "leona", rotaId: "dragao", modoId: "ranqueada" });
  const selva = recomendar(dados, { campeaoId: "jinx", oponenteId: "leona", rotaId: "selva", modoId: "ranqueada" });
  assert.equal(selva.rota.id, "selva");
  assert.equal(selva.rota.comum, false); // Jinx fora do comum na selva
  assert.deepEqual(selva.runasFeiticos.feiticos, ["Golpear (Smite)", "Flash"]);
  assert.match(selva.runasFeiticos.motivo, /obrigatório na selva/);
  assert.equal(selva.guiaRota.rotaId, "selva");
  assert.ok(selva.dicas.some((d) => /Sua rota \(Selva\)/.test(d) && /Golpear/.test(d)));
  assert.ok(!dragao.runasFeiticos.feiticos.some((f) => /Golpear/.test(f)));
  // Ban segue a rota escolhida: counters da selva, não do Dragão.
  assert.notDeepEqual(
    selva.bans.sugestoes.map((b) => b.id),
    dragao.bans.sugestoes.map((b) => b.id),
  );
});

test("rota suporte: item de missão no início, 4 finais e economia própria", () => {
  const lulu = recomendar(dados, { campeaoId: "lulu", rotaId: "suporte" });
  assert.equal(lulu.ordemCompra[0].itemId, "escudo-reliquia");
  assert.equal(lulu.ordemCompra[0].etapa, "Item de suporte");
  assert.equal(lulu.ordemCompra[0].preco, 500);
  assert.equal(lulu.ordemCompra.length, 6); // missão + 4 finais + botas
  assert.deepEqual(lulu.runasFeiticos.feiticos, ["Flash", "Exaustão"]);
  assert.equal(lulu.guiaRota.rotaId, "suporte");
  assert.ok(lulu.dicas.some((d) => /750 de ouro/.test(d)));

  // Poke de longe usa a Foice; tanque fora da rota vira build de suporte.
  const brand = recomendar(dados, { campeaoId: "brand", rotaId: "suporte" });
  assert.equal(brand.ordemCompra[0].itemId, "foice-espectral");
  assert.deepEqual(brand.runasFeiticos.feiticos, ["Flash", "Incendiar"]);
  const malphite = recomendar(dados, { campeaoId: "malphite", rotaId: "suporte" });
  assert.equal(malphite.ordemCompra[0].itemId, "escudo-reliquia");
  assert.ok(malphite.ordemCompra.some((p) => p.itemId === "medalhao-dos-solari-de-ferro"));

  // Mesmo campeão, rota padrão: sem item de suporte e com 5 finais.
  const jinxDragao = recomendar(dados, { campeaoId: "jinx", rotaId: "dragao" });
  const jinxSuporte = recomendar(dados, { campeaoId: "jinx", rotaId: "suporte" });
  assert.ok(!jinxDragao.ordemCompra.some((p) => p.etapa === "Item de suporte"));
  assert.equal(jinxSuporte.ordemCompra[0].etapa, "Item de suporte");
  assert.ok(jinxSuporte.totalBuild < jinxDragao.totalBuild);
});

test("rota solo prioriza sobrevivência e rota inválida cai na principal", () => {
  const barao = recomendar(dados, { campeaoId: "aatrox", rotaId: "barao" });
  assert.equal(barao.rota.comum, true);
  assert.ok(barao.dicas.some((d) => /rota solo/i.test(d)));
  const padrao = recomendar(dados, { campeaoId: "aatrox", rotaId: "rota-inventada" });
  assert.equal(padrao.rota.id, dados.campeoes.find((c) => c.id === "aatrox").rotas[0]);
  // ARAM ignora item de suporte e Golpear (uma rota só, sem selva).
  const aram = recomendar(dados, { campeaoId: "lulu", rotaId: "suporte", modoId: "aram" });
  assert.ok(!aram.ordemCompra.some((p) => p.etapa === "Item de suporte"));
});

test("fluxo por modo: ARAM sem rota nem adversário; Normal/Ranqueada completos", () => {
  assert.deepEqual(passosDoModo("aram"),
    ["campeao", "equipe", "inimigos", "problemas", "build"]);
  for (const modo of ["normal", "ranqueada", "modo-inventado"]) {
    assert.deepEqual(passosDoModo(modo),
      ["campeao", "rota", "equipe", "adversario", "inimigos", "problemas", "build"], modo);
  }
});

test("ARAM ignora rota e adversário vindos de link/troca de modo", () => {
  // Link antigo ou troca de modo no meio: rota selva + adversário de rota
  // não podem vazar para a build do ARAM.
  const aram = recomendar(dados, {
    campeaoId: "jinx", oponenteId: "leona", rotaId: "selva",
    inimigosIds: ["soraka"], modoId: "aram",
  });
  assert.equal(aram.oponente, null);
  assert.deepEqual(aram.perigosAdversario, []);
  assert.equal(aram.rota.id, "aram");
  assert.match(aram.rota.rotulo, /rota única/);
  assert.deepEqual(aram.composicao.inimigos.map((i) => i.id), ["soraka"]);
  assert.ok(!aram.runasFeiticos.feiticos.some((f) => /Golpear|Smite/.test(f)));
  assert.deepEqual(aram.bans.sugestoes, []);
  assert.ok(!aram.dicas.some((d) => /Sua rota \(Selva\)/.test(d)));
  // Um curandeiro só já pede anti-cura no ARAM (luta em equipe o tempo todo).
  assert.ok(aram.problemas.some((p) => p.id === "muita-cura" && p.origem === "composicao"));
  assert.ok(aram.ordemCompra.some((p) => p.itemId === "lembrete-mortal"));

  // Suporte no ARAM: sem item de missão, 5 itens finais + botas, feitiço do modo.
  const lulu = recomendar(dados, { campeaoId: "lulu", rotaId: "suporte", modoId: "aram" });
  assert.ok(!lulu.ordemCompra.some((p) => p.etapa === "Item de suporte"));
  assert.equal(lulu.ordemCompra.length, 6);
  assert.deepEqual(lulu.runasFeiticos.feiticos, ["Flash", "Claridade"]);
  // Quem luta de perto entra de Bola de Neve.
  const leona = recomendar(dados, { campeaoId: "leona", modoId: "aram" });
  assert.deepEqual(leona.runasFeiticos.feiticos, ["Flash", "Bola de Neve"]);
  // Time inimigo completo no ARAM: até 5, sem principal de rota.
  const cinco = recomendar(dados, {
    campeaoId: "jinx", modoId: "aram",
    inimigosIds: ["leona", "soraka", "sona", "zed", "malphite", "ahri"],
  });
  assert.equal(cinco.composicao.inimigos.length, 5);
  // Regressão: Normal mantém rota, adversário e feitiços da rota.
  const normal = recomendar(dados, {
    campeaoId: "jinx", oponenteId: "leona", rotaId: "selva", modoId: "normal",
  });
  assert.equal(normal.oponente.id, "leona");
  assert.equal(normal.rota.id, "selva");
  assert.deepEqual(normal.runasFeiticos.feiticos, ["Golpear (Smite)", "Flash"]);
});

test("rota manda no arquétipo: Seraphine meio vs Galio é AP de dano, não suporte", () => {
  // Relato 2026-12-23: Manu de Seraphine no meio contra Galio recebia
  // build de suporte (Eco Harmônico, Turíbulo) e ficava sem dano.
  const r = recomendar(dados, { campeaoId: "seraphine", oponenteId: "galio", rotaId: "meio" });
  const ids = r.ordemCompra.map((p) => p.itemId);
  assert.equal(r.campeao.arquetipoRotulo, "Mago de dano contínuo");
  for (const suporte of ["eco-harmonico", "turibulo-ardente", "cajado-aquafluxo", "redencao", "escudo-reliquia", "foice-espectral"]) {
    assert.ok(!ids.includes(suporte), `meio não pode ter item de suporte: ${suporte}`);
  }
  // Dano AP + penetração mágica contra a resistência mágica do Galio:
  // o Cajado do Vazio é a resposta anti-tanque e não pode cair da build.
  assert.ok(ids.includes("eco-de-luden"));
  assert.ok(ids.includes("cajado-do-vazio"), "penetração mágica contra Galio");
  assert.equal(r.runasFeiticos.feiticos[1], "Barreira");

  // Na rota de suporte ela continua encantadora, com item de missão.
  const sup = recomendar(dados, { campeaoId: "seraphine", rotaId: "suporte" });
  assert.ok(sup.ordemCompra.some((p) => p.itemId === "eco-harmonico"));
  assert.ok(sup.ordemCompra.some((p) => p.etapa === "Item de suporte"));

  // Outros flex suporte/farm seguem a mesma regra.
  const karma = recomendar(dados, { campeaoId: "karma", rotaId: "meio" });
  assert.ok(karma.ordemCompra.some((p) => p.itemId === "eco-de-luden"));
  assert.ok(!karma.ordemCompra.some((p) => p.itemId === "eco-harmonico"));
  const nautilus = recomendar(dados, { campeaoId: "nautilus", rotaId: "selva" });
  assert.ok(!nautilus.ordemCompra.some((p) => p.itemId === "medalhao-dos-solari-de-ferro"));
  // E tanque no suporte vira suporte-tanque; mago no suporte segue dano.
  const galioSup = recomendar(dados, { campeaoId: "galio", rotaId: "suporte" });
  assert.ok(galioSup.ordemCompra.some((p) => p.itemId === "medalhao-dos-solari-de-ferro"));
  const luxSup = recomendar(dados, { campeaoId: "lux", rotaId: "suporte" });
  assert.ok(luxSup.ordemCompra.some((p) => p.itemId === "eco-de-luden"));
});

// Relato da Manu (2026-12-23): "são sempre os mesmos itens". A build
// precisa mudar visivelmente — itens E ordem — entre cenários.
test("build muda de verdade entre cenários (não é padrão com enfeite)", () => {
  const build = (c) => recomendar(dados, c).ordemCompra.map((p) => p.itemId).join(",");
  const cenarios = {
    semInfo: build({ campeaoId: "jinx", rotaId: "dragao" }),
    assassino: build({ campeaoId: "jinx", rotaId: "dragao", oponenteId: "zed", inimigosIds: ["kha-zix", "leona"] }),
    cura: build({ campeaoId: "jinx", rotaId: "dragao", oponenteId: "soraka", inimigosIds: ["aatrox", "yuumi"] }),
    ap: build({ campeaoId: "jinx", rotaId: "dragao", oponenteId: "veigar", inimigosIds: ["brand", "lux"] }),
    tanque: build({ campeaoId: "jinx", rotaId: "dragao", oponenteId: "malphite", inimigosIds: ["leona", "galio"] }),
  };
  assert.equal(new Set(Object.values(cenarios)).size, 5, JSON.stringify(cenarios));
  // Resposta urgente cedo: anti-cura é o 2º item (depois das botas), não o último.
  const cura = recomendar(dados, { campeaoId: "jinx", rotaId: "dragao", oponenteId: "soraka", inimigosIds: ["aatrox", "yuumi"] });
  assert.equal(cura.ordemCompra[2].itemId, "lembrete-mortal");
  // Seraphine meio vs Galio: penetração antecipada, sem item de suporte.
  const sera = recomendar(dados, { campeaoId: "seraphine", rotaId: "meio", oponenteId: "galio" });
  assert.ok(sera.ordemCompra.slice(0, 4).some((p) => p.itemId === "cajado-do-vazio"));
  assert.ok(!sera.ordemCompra.some((p) => p.itemId === "eco-harmonico"));
  // Perfil de dano do time: 3+ físicos pede defesa física mesmo sem assassino.
  const ad = recomendar(dados, { campeaoId: "ahri", rotaId: "meio", inimigosIds: ["jinx", "darius", "yasuo"] });
  assert.ok(ad.problemas.some((p) => p.id === "muito-ad"));
  assert.ok(ad.ordemCompra.some((p) => p.itemId === "ampulheta-de-zhonya"));
  // Um assassino só, fora da rota, já muda a build do atirador.
  const umAssassino = recomendar(dados, { campeaoId: "jinx", rotaId: "dragao", inimigosIds: ["zed"] });
  assert.ok(umAssassino.ordemCompra.some((p) => p.itemId === "arco-escudo-imortal"));
});
