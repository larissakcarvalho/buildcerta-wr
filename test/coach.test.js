// Coach em linguagem natural (fase 1 do plano de IA): a IA só
// reordena e explica a build do motor de regras. Estes testes cobrem
// o saneamento do pedido, o validador (item inventado, JSON quebrado,
// estatística inventada), o limite de uso, o fallback sem chave e a
// chamada ao provedor com fetch falso — sem rede de verdade.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { recomendar } from "../src/engine/recommend.js";
import {
  chamarGemini,
  criarLimitador,
  itensReordenaveis,
  montarPrompt,
  processarCoach,
  sanearPedido,
  validarRespostaIA,
} from "../src/engine/coach.js";

const dados = JSON.parse(
  readFileSync(new URL("../src/data/patch-7.3h.json", import.meta.url), "utf8"),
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
  const validada = validarRespostaIA(dados, resultado, respostaBoa);
  assert.deepEqual(validada.ordemItens, ordemInvertida);
  assert.ok(validada.explicacao.length > 0);
  // JSON cercado por markdown também é aceito.
  assert.ok(validarRespostaIA(dados, resultado, "```json\n" + respostaBoa + "\n```"));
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
    corpo: corpoValido,
    ip: "1.1.1.1",
    chaveConfigurada: true,
    limitador: criarLimitador(),
    recomendar,
    chamarIA: async () => respostaBoa,
  });
  assert.equal(resposta.fonte, "ia");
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
