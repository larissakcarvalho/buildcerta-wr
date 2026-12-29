// Coach em linguagem natural (fases 1 e 2 do plano de IA): a IA
// reordena e explica a build do motor de regras e, pesando os dois
// times, o elo e o estilo, pode trocar até 2 situacionais por
// alternativas do próprio motor. Estes testes cobrem o saneamento
// do pedido, o validador (item inventado, troca de núcleo, troca
// para iniciante, JSON quebrado, estatística inventada), o limite
// de uso, o fallback sem chave e a chamada ao provedor com fetch
// falso — sem rede de verdade.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { recomendar } from "../src/engine/recommend.js";
import {
  alternativasSituacionais,
  chamarGemini,
  chaveCacheExplicacao,
  criarCacheExplicacoes,
  criarLimitador,
  itensReordenaveis,
  montarPrompt,
  primeirasComprasFixas,
  PRIMEIRAS_COMPRAS_FIXAS_INICIANTE,
  processarCoach,
  sanearPedido,
  validarRespostaIA,
} from "../src/engine/coach.js";

const dados = JSON.parse(
  readFileSync(new URL("../src/data/patch-7.3i.json", import.meta.url), "utf8"),
);

// Cenário base: Jinx contra tanque, o exemplo do plano.
const resultado = recomendar(dados, {
  campeaoId: "jinx",
  problemasMarcados: ["muito-tank"],
});
const ordemOriginal = itensReordenaveis(resultado);
const ordemInvertida = [...ordemOriginal].reverse();
const respostaBoa = JSON.stringify({
  ordemItens: ordemInvertida,
  explicacao: "Contra tanque, antecipei o item que derrete vida e deixei o resto na ordem.",
  motivos: { [ordemInvertida[0]]: "Primeiro porque o problema é tanque." },
});

test("itens reordenáveis excluem botas e item de suporte", () => {
  assert.ok(ordemOriginal.length >= 4);
  assert.ok(!ordemOriginal.includes(resultado.botas.itemId));
  const suporte = recomendar(dados, { campeaoId: "lulu", rotaId: "suporte" });
  const reordenaveis = itensReordenaveis(suporte);
  assert.ok(!reordenaveis.includes(suporte.ordemCompra[0].itemId));
});

test("saneamento aceita pedido válido e descarta ids inventados", () => {
  const pedido = sanearPedido(dados, {
    pergunta: "  tô de Jinx contra muito tanque, compro o quê?  ",
    campeaoId: "jinx",
    oponenteId: "campeao-que-nao-existe",
    inimigosIds: ["malphite", "inventado", "malphite"],
    aliadosIds: "não é lista",
    modoId: "modo-inventado",
    rotaId: "dragao",
    problemasMarcados: ["muito-tank", "problema-inventado"],
  });
  assert.equal(pedido.pergunta, "tô de Jinx contra muito tanque, compro o quê?");
  assert.equal(pedido.contexto.oponenteId, null);
  assert.deepEqual(pedido.contexto.inimigosIds, ["malphite"]);
  assert.deepEqual(pedido.contexto.aliadosIds, []);
  assert.equal(pedido.contexto.modoId, "normal");
  assert.deepEqual(pedido.contexto.problemasMarcados, ["muito-tank"]);
});

test("saneamento recusa pergunta vazia, longa demais ou sem campeão", () => {
  assert.equal(sanearPedido(dados, { pergunta: " ", campeaoId: "jinx" }), null);
  assert.equal(
    sanearPedido(dados, { pergunta: "a".repeat(501), campeaoId: "jinx" }),
    null,
  );
  assert.equal(sanearPedido(dados, { pergunta: "oi", campeaoId: "nada" }), null);
  assert.equal(sanearPedido(dados, null), null);
});

test("prompt leva só os itens da build e delimita a pergunta", () => {
  const prompt = montarPrompt(dados, resultado, "compro o quê?");
  for (const id of ordemOriginal) assert.ok(prompt.usuario.includes(id), id);
  assert.ok(prompt.sistema.includes("foraDeEscopo"));
  assert.ok(prompt.usuario.includes(JSON.stringify("compro o quê?")));
});

test("validador aceita reordenação dos mesmos itens com explicação", () => {
  // Reordenação total (inclusive o começo) é para elo acima de
  // iniciante; iniciante tem as primeiras compras fixas (teste abaixo).
  const validada = validarRespostaIA(dados, resultado, respostaBoa, { eloId: "medio" });
  assert.deepEqual(validada.ordemItens, ordemInvertida);
  assert.ok(validada.explicacao.length > 0);
  // JSON cercado por markdown também é aceito.
  assert.ok(validarRespostaIA(dados, resultado, "```json\n" + respostaBoa + "\n```", { eloId: "medio" }));
});

test("validador descarta item inventado, troca, falta e repetição", () => {
  const comInventado = JSON.stringify({
    ordemItens: [...ordemOriginal.slice(1), "item-que-nao-existe"],
    explicacao: "Troquei um item.",
  });
  assert.equal(validarRespostaIA(dados, resultado, comInventado), null);
  const faltando = JSON.stringify({
    ordemItens: ordemOriginal.slice(1),
    explicacao: "Tirei um item.",
  });
  assert.equal(validarRespostaIA(dados, resultado, faltando), null);
  const repetido = JSON.stringify({
    ordemItens: [ordemOriginal[0], ...ordemOriginal.slice(0, -1)],
    explicacao: "Repeti um item.",
  });
  assert.equal(validarRespostaIA(dados, resultado, repetido), null);
});

test("validador descarta JSON quebrado, fora de escopo e texto longo", () => {
  assert.equal(validarRespostaIA(dados, resultado, "não é json"), null);
  assert.equal(validarRespostaIA(dados, resultado, ""), null);
  assert.equal(
    validarRespostaIA(dados, resultado, JSON.stringify({ foraDeEscopo: true })),
    null,
  );
  const longa = JSON.stringify({
    ordemItens: ordemOriginal,
    explicacao: "a".repeat(701),
  });
  assert.equal(validarRespostaIA(dados, resultado, longa), null);
});

test("validador descarta estatística e item citado fora da build", () => {
  const comPorcentagem = JSON.stringify({
    ordemItens: ordemOriginal,
    explicacao: "Essa ordem tem 54% de winrate.",
  });
  assert.equal(validarRespostaIA(dados, resultado, comPorcentagem), null);

  const foraDaBuild = Object.values(dados.itens).find(
    (item) => !resultado.ordemCompra.some((p) => p.nome === item.nome),
  );
  const citandoFora = JSON.stringify({
    ordemItens: ordemOriginal,
    explicacao: `Depois compre ${foraDaBuild.nome} que resolve.`,
  });
  assert.equal(validarRespostaIA(dados, resultado, citandoFora), null);
});

test("limitador barra por hora, por dia e no teto global", () => {
  let instante = Date.UTC(2026, 11, 20, 12, 0, 0);
  const limitador = criarLimitador({
    porHora: 2,
    porDia: 3,
    globalDia: 4,
    agora: () => instante,
  });
  assert.equal(limitador.consumir("1.1.1.1"), true);
  assert.equal(limitador.consumir("1.1.1.1"), true);
  assert.equal(limitador.consumir("1.1.1.1"), false); // estourou a hora
  instante += 61 * 60 * 1000;
  assert.equal(limitador.consumir("1.1.1.1"), true);
  assert.equal(limitador.consumir("1.1.1.1"), false); // estourou o dia do IP
  assert.equal(limitador.consumir("2.2.2.2"), true); // quarto global
  assert.equal(limitador.consumir("3.3.3.3"), false); // teto global
  instante += 24 * 60 * 60 * 1000;
  assert.equal(limitador.consumir("3.3.3.3"), true); // dia novo, zera
});

const corpoValido = {
  pergunta: "tô de Jinx contra muito tanque, compro o quê?",
  campeaoId: "jinx",
  problemasMarcados: ["muito-tank"],
};

test("sem chave configurada, fallback das regras sem chamar a IA", async () => {
  let chamou = false;
  const resposta = await processarCoach({
    dados,
    corpo: corpoValido,
    ip: "1.1.1.1",
    chaveConfigurada: false,
    limitador: criarLimitador(),
    recomendar,
    chamarIA: async () => { chamou = true; return respostaBoa; },
  });
  assert.equal(chamou, false);
  assert.equal(resposta.fonte, "regras");
  assert.deepEqual(resposta.ordemItens, ordemOriginal);
});

test("com chave e resposta válida, devolve a sugestão do coach", async () => {
  const resposta = await processarCoach({
    dados,
    corpo: { ...corpoValido, eloId: "medio" },
    ip: "1.1.1.1",
    chaveConfigurada: true,
    limitador: criarLimitador(),
    recomendar,
    chamarIA: async () => respostaBoa,
  });
  assert.equal(resposta.fonte, "ia");
  assert.equal(resposta.patch, dados.patch);
  assert.deepEqual(resposta.ordemItens, ordemInvertida);
});

test("IA inválida, erro do provedor e limite estourado caem no fallback", async () => {
  const base = {
    dados,
    corpo: corpoValido,
    ip: "1.1.1.1",
    chaveConfigurada: true,
    recomendar,
  };
  const invalida = await processarCoach({
    ...base,
    limitador: criarLimitador(),
    chamarIA: async () => "resposta sem json",
  });
  assert.equal(invalida.fonte, "regras");

  const comErro = await processarCoach({
    ...base,
    limitador: criarLimitador(),
    chamarIA: async () => { throw new Error("timeout"); },
  });
  assert.equal(comErro.fonte, "regras");
  assert.deepEqual(comErro.ordemItens, ordemOriginal);

  const limitador = criarLimitador({ porHora: 0, porDia: 0, globalDia: 0 });
  const semCota = await processarCoach({
    ...base,
    limitador,
    chamarIA: async () => respostaBoa,
  });
  assert.equal(semCota.fonte, "regras");
});

test("chamada ao provedor manda chave no cabeçalho e lê o texto", async () => {
  let pedido = null;
  const texto = await chamarGemini({
    chave: "chave-de-teste",
    prompt: { sistema: "sistema", usuario: "usuário" },
    fetchFn: async (url, opcoes) => {
      pedido = { url, opcoes };
      return {
        ok: true,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: "{\"ok\":true}" }] } }],
        }),
      };
    },
  });
  assert.equal(texto, "{\"ok\":true}");
  assert.ok(pedido.url.includes("gemini-3.5-flash-lite:generateContent"));
  assert.ok(!pedido.url.includes("chave-de-teste"));
  assert.equal(pedido.opcoes.headers["x-goog-api-key"], "chave-de-teste");
  const corpo = JSON.parse(pedido.opcoes.body);
  assert.equal(corpo.generationConfig.maxOutputTokens, 1000);
  assert.equal(corpo.generationConfig.temperature, undefined);
});

test("provedor fora do ar ou sem texto vira erro para o fallback", async () => {
  await assert.rejects(
    chamarGemini({
      chave: "chave-de-teste",
      prompt: { sistema: "s", usuario: "u" },
      fetchFn: async () => ({ ok: false, status: 429 }),
    }),
  );
  await assert.rejects(
    chamarGemini({
      chave: "chave-de-teste",
      prompt: { sistema: "s", usuario: "u" },
      fetchFn: async () => ({ ok: true, json: async () => ({ candidates: [] }) }),
    }),
  );
});

// ---- Fase 2: build sob medida (dois times, elo e estilo) ----

// Cenário com problema de sobra: o motor fecha a build com até 3
// situacionais e os problemas restantes viram alternativas.
const resultadoSobMedida = recomendar(dados, {
  campeaoId: "jinx",
  oponenteId: "malphite",
  inimigosIds: ["malphite", "leona", "soraka", "yasuo"],
  aliadosIds: ["lulu", "amumu"],
  problemasMarcados: [
    "muito-tank", "muita-cura", "assassino-fed",
    "muito-ap", "muito-cc", "muito-escudo",
  ],
});
const alternativas = alternativasSituacionais(dados, resultadoSobMedida);
const ordemSobMedida = itensReordenaveis(resultadoSobMedida);
const situacionalNaBuild = resultadoSobMedida.ordemCompra
  .find((passo) => passo.situacional && ordemSobMedida.includes(passo.itemId));
const nucleoNaBuild = resultadoSobMedida.ordemCompra
  .find((passo) => !passo.situacional && ordemSobMedida.includes(passo.itemId));

test("saneamento aceita elo e estilo válidos e padroniza os inválidos", () => {
  const valido = sanearPedido(dados, {
    pergunta: "compro o quê?", campeaoId: "jinx",
    eloId: "medio", estiloId: "morro-muito",
  });
  assert.equal(valido.eloId, "medio");
  assert.equal(valido.estiloId, "morro-muito");
  const invalido = sanearPedido(dados, {
    pergunta: "compro o quê?", campeaoId: "jinx",
    eloId: "desafiante-inventado", estiloId: "agressivo-inventado",
  });
  assert.equal(invalido.eloId, "iniciante");
  assert.equal(invalido.estiloId, "equilibrado");
});

test("alternativas são situacionais do motor fora da build, no máximo 3", () => {
  assert.ok(alternativas.length >= 1);
  assert.ok(alternativas.length <= 3);
  const naBuild = new Set(resultadoSobMedida.ordemCompra.map((p) => p.itemId));
  for (const alternativa of alternativas) {
    assert.ok(!naBuild.has(alternativa.itemId));
    assert.ok(dados.itens[alternativa.itemId], alternativa.itemId);
    assert.notEqual(
      dados.itens[alternativa.itemId]?.balanceamento?.tipo, "nerf",
    );
  }
});

test("validador aceita troca de situacional e devolve trocas e nomes", () => {
  assert.ok(situacionalNaBuild, "cenário precisa de situacional na build");
  const entra = alternativas[0].itemId;
  const ordem = ordemSobMedida.map(
    (id) => (id === situacionalNaBuild.itemId ? entra : id),
  );
  const validada = validarRespostaIA(dados, resultadoSobMedida, JSON.stringify({
    ordemItens: ordem,
    explicacao: "Pelo time inimigo e pelo seu estilo, essa troca responde melhor agora.",
    motivos: { [entra]: "Responde ao problema que mais pesa nesta partida." },
  }), { eloId: "medio" });
  assert.deepEqual(validada.trocas, [{ sai: situacionalNaBuild.itemId, entra }]);
  assert.equal(validada.nomes[entra], alternativas[0].nome);
});

test("iniciante nunca recebe troca, nem com alternativa válida", () => {
  const entra = alternativas[0].itemId;
  const ordem = ordemSobMedida.map(
    (id) => (id === situacionalNaBuild.itemId ? entra : id),
  );
  const texto = JSON.stringify({
    ordemItens: ordem,
    explicacao: "Troquei um situacional.",
  });
  assert.equal(
    validarRespostaIA(dados, resultadoSobMedida, texto, { eloId: "iniciante" }),
    null,
  );
  assert.equal(validarRespostaIA(dados, resultadoSobMedida, texto), null);
});

test("validador recusa trocar núcleo e mais de 2 trocas", () => {
  assert.ok(nucleoNaBuild, "cenário precisa de núcleo na build");
  const entra = alternativas[0].itemId;
  const trocandoNucleo = ordemSobMedida.map(
    (id) => (id === nucleoNaBuild.itemId ? entra : id),
  );
  assert.equal(validarRespostaIA(dados, resultadoSobMedida, JSON.stringify({
    ordemItens: trocandoNucleo,
    explicacao: "Troquei o núcleo.",
  }), { eloId: "alto" }), null);

  const tresTrocas = [
    ...ordemSobMedida.slice(0, -3),
    alternativas[0].itemId, "item-inventado-1", "item-inventado-2",
  ];
  assert.equal(validarRespostaIA(dados, resultadoSobMedida, JSON.stringify({
    ordemItens: tresTrocas,
    explicacao: "Troquei três itens.",
  }), { eloId: "alto" }), null);
});

test("prompt da fase 2 leva fatores, elo, estilo e alternativas", () => {
  const prompt = montarPrompt(dados, resultadoSobMedida, "compro o quê?", {
    eloId: "medio", estiloId: "morro-muito",
  });
  assert.ok(prompt.usuario.includes("Platina a Esmeralda"));
  assert.ok(prompt.usuario.includes("morro muito"));
  assert.ok(prompt.usuario.includes(alternativas[0].itemId));
  assert.ok(prompt.usuario.includes("causadoPor"));
  // Para iniciante, alternativa nem entra no prompt.
  const promptIniciante = montarPrompt(dados, resultadoSobMedida, "compro o quê?", {
    eloId: "iniciante", estiloId: "equilibrado",
  });
  assert.ok(!promptIniciante.usuario.includes(alternativas[0].itemId));
});

test("processarCoach devolve a troca validada com fonte ia", async () => {
  const entra = alternativas[0].itemId;
  const ordem = ordemSobMedida.map(
    (id) => (id === situacionalNaBuild.itemId ? entra : id),
  );
  const resposta = await processarCoach({
    dados,
    corpo: {
      pergunta: "morro muito contra esse time, compro o quê?",
      campeaoId: "jinx",
      oponenteId: "malphite",
      inimigosIds: ["malphite", "leona", "soraka", "yasuo"],
      aliadosIds: ["lulu", "amumu"],
      problemasMarcados: [
        "muito-tank", "muita-cura", "assassino-fed",
        "muito-ap", "muito-cc", "muito-escudo",
      ],
      eloId: "medio",
      estiloId: "morro-muito",
    },
    ip: "1.1.1.1",
    chaveConfigurada: true,
    limitador: criarLimitador(),
    recomendar,
    chamarIA: async () => JSON.stringify({
      ordemItens: ordem,
      explicacao: "Pelo seu estilo e pelo time inimigo, antecipei a resposta certa.",
    }),
  });
  assert.equal(resposta.fonte, "ia");
  assert.deepEqual(resposta.trocas, [{ sai: situacionalNaBuild.itemId, entra }]);
});

// ---- Primeiras compras fixas para iniciante ----

test("iniciante tem as primeiras compras fixas; outros elos, não", () => {
  assert.equal(PRIMEIRAS_COMPRAS_FIXAS_INICIANTE, 2);
  assert.deepEqual(
    primeirasComprasFixas(resultado, "iniciante"),
    ordemOriginal.slice(0, 2),
  );
  assert.deepEqual(primeirasComprasFixas(resultado), ordemOriginal.slice(0, 2));
  assert.deepEqual(primeirasComprasFixas(resultado, "baixo"), []);
  assert.deepEqual(primeirasComprasFixas(resultado, "alto"), []);
});

test("validador: iniciante só reordena depois das primeiras compras", () => {
  const fixas = ordemOriginal.slice(0, 2);
  const restoInvertido = [...ordemOriginal.slice(2)].reverse();
  const ordemValida = [...fixas, ...restoInvertido];
  const validada = validarRespostaIA(dados, resultado, JSON.stringify({
    ordemItens: ordemValida,
    explicacao: "Primeiras compras como o app montou; o restante, nesta ordem.",
  }), { eloId: "iniciante" });
  assert.deepEqual(validada.ordemItens, ordemValida);

  // Mexer no começo (inverter tudo, trocar 1º com 2º, antecipar item
  // do fim) descarta a resposta inteira para iniciante...
  for (const ordemRuim of [
    ordemInvertida,
    [ordemOriginal[1], ordemOriginal[0], ...ordemOriginal.slice(2)],
    [ordemOriginal.at(-1), ...ordemOriginal.slice(0, -1)],
  ]) {
    assert.equal(validarRespostaIA(dados, resultado, JSON.stringify({
      ordemItens: ordemRuim,
      explicacao: "Mexi nas primeiras compras.",
    }), { eloId: "iniciante" }), null);
  }
  // ...mas a mesma ordem invertida vale para elo acima de iniciante.
  assert.ok(validarRespostaIA(dados, resultado, JSON.stringify({
    ordemItens: ordemInvertida,
    explicacao: "Reordenei a build inteira.",
  }), { eloId: "baixo" }));
});

test("prompt de iniciante declara as primeiras compras fixas", () => {
  const prompt = montarPrompt(dados, resultado, "compro o quê?", {
    eloId: "iniciante", estiloId: "equilibrado",
  });
  assert.ok(prompt.sistema.includes("FIXAS para iniciante"));
  for (const id of ordemOriginal.slice(0, 2)) {
    assert.ok(prompt.usuario.includes(id), id);
  }
  assert.ok(prompt.usuario.includes("primeirasComprasFixas"));
  const promptMedio = montarPrompt(dados, resultado, "compro o quê?", {
    eloId: "medio", estiloId: "equilibrado",
  });
  assert.ok(!promptMedio.sistema.includes("FIXAS para iniciante"));
});

// ---- Cache de explicações por campeão/build/patch ----

test("chave do cache leva patch, campeão e build, sem dado pessoal", () => {
  const chave = chaveCacheExplicacao(dados, resultado, {
    eloId: "iniciante", estiloId: "equilibrado",
  });
  assert.ok(chave.includes(`patch:${dados.patch}`));
  assert.ok(chave.includes(`campeao:${resultado.campeao.id}`));
  for (const passo of resultado.ordemCompra) {
    assert.ok(chave.includes(passo.itemId), passo.itemId);
  }
  // Sem pergunta, sem IP, sem nome: só ids do catálogo e vocabulário fechado.
  assert.ok(!chave.includes("pergunta"));
  assert.ok(!/\d+\.\d+\.\d+\.\d+/.test(chave));
  // Mesma partida, mesma chave; elo/estilo diferentes, chave diferente
  // (a explicação muda com eles, então não pode reaproveitar).
  assert.equal(chave, chaveCacheExplicacao(dados, resultado, {
    eloId: "iniciante", estiloId: "equilibrado",
  }));
  assert.notEqual(chave, chaveCacheExplicacao(dados, resultado, {
    eloId: "medio", estiloId: "equilibrado",
  }));
  assert.notEqual(chave, chaveCacheExplicacao(dados, resultado, {
    eloId: "iniciante", estiloId: "dano",
  }));
  // Patch diferente, chave diferente.
  assert.notEqual(chave, chaveCacheExplicacao(
    { ...dados, patch: "9.9z" }, resultado,
    { eloId: "iniciante", estiloId: "equilibrado" },
  ));
});

test("cache invalida tudo ao trocar o patch e respeita o teto", () => {
  const cache = criarCacheExplicacoes({ maximo: 2 });
  cache.guardar("a", "7.3i", { explicacao: "uma" });
  assert.deepEqual(cache.obter("a", "7.3i"), { explicacao: "uma" });
  // Patch novo: nada do patch velho é servido, e o cache esvazia.
  assert.equal(cache.obter("a", "7.4a"), null);
  assert.equal(cache.tamanho(), 0);

  cache.guardar("a", "7.4a", { explicacao: "a" });
  cache.guardar("b", "7.4a", { explicacao: "b" });
  cache.guardar("c", "7.4a", { explicacao: "c" });
  assert.equal(cache.tamanho(), 2);
  assert.equal(cache.obter("a", "7.4a"), null); // a mais antiga saiu
  assert.deepEqual(cache.obter("c", "7.4a"), { explicacao: "c" });

  // Cópia na saída: mutar o retorno não contamina o guardado.
  const copia = cache.obter("c", "7.4a");
  copia.explicacao = "adulterada";
  assert.equal(cache.obter("c", "7.4a").explicacao, "c");
});

test("processarCoach reaproveita explicação em cache sem chamar a IA", async () => {
  const cache = criarCacheExplicacoes();
  const ordemIniciante = [
    ...ordemOriginal.slice(0, 2),
    ...[...ordemOriginal.slice(2)].reverse(),
  ];
  let chamadas = 0;
  const chamarIA = async () => {
    chamadas += 1;
    return JSON.stringify({
      ordemItens: ordemIniciante,
      explicacao: "Contra tanque, as primeiras compras ficam e o resto responde.",
    });
  };
  const primeira = await processarCoach({
    dados, corpo: corpoValido, ip: "1.1.1.1",
    chaveConfigurada: true, limitador: criarLimitador(), cache,
    recomendar, chamarIA,
  });
  assert.equal(primeira.fonte, "ia");
  assert.equal(primeira.cache, false);
  assert.equal(primeira.patch, dados.patch);
  assert.equal(chamadas, 1);

  // Mesma build/patch, outra pergunta e outro IP, limite zerado:
  // vem do cache, sem chamar a IA e sem consumir limite.
  const segunda = await processarCoach({
    dados,
    corpo: { ...corpoValido, pergunta: "e agora, compro o quê mesmo?" },
    ip: "2.2.2.2",
    chaveConfigurada: true,
    limitador: criarLimitador({ porHora: 0, porDia: 0, globalDia: 0 }),
    cache, recomendar, chamarIA,
  });
  assert.equal(segunda.fonte, "ia");
  assert.equal(segunda.cache, true);
  assert.equal(segunda.explicacao, primeira.explicacao);
  assert.deepEqual(segunda.ordemItens, ordemIniciante);
  assert.equal(chamadas, 1);

  // Coach desligado não serve nem o cache: vale o desligamento.
  const desligada = await processarCoach({
    dados, corpo: corpoValido, ip: "1.1.1.1",
    chaveConfigurada: false, limitador: criarLimitador(), cache,
    recomendar, chamarIA,
  });
  assert.equal(desligada.fonte, "regras");
  assert.equal(desligada.patch, dados.patch);
});

test("fallback não entra no cache: próxima pergunta tenta a IA de novo", async () => {
  const cache = criarCacheExplicacoes();
  let chamadas = 0;
  const chamarIA = async () => {
    chamadas += 1;
    return chamadas === 1 ? "resposta sem json" : JSON.stringify({
      ordemItens: ordemOriginal,
      explicacao: "Ordem do app, que já responde ao tanque.",
    });
  };
  const base = {
    dados, corpo: corpoValido, ip: "1.1.1.1",
    chaveConfigurada: true, cache, recomendar, chamarIA,
  };
  const primeira = await processarCoach({ ...base, limitador: criarLimitador() });
  assert.equal(primeira.fonte, "regras");
  assert.equal(cache.tamanho(), 0);
  const segunda = await processarCoach({ ...base, limitador: criarLimitador() });
  assert.equal(segunda.fonte, "ia");
  assert.equal(chamadas, 2);
});
