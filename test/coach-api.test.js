// Testes da rota serverless do coach (api/coach.js): IP confiável,
// teto de corpo medido de verdade e status honestos para corpo
// grande/inválido — o cliente cai para a build das regras em qualquer
// resposta não-ok, então erro não precisa se disfarçar de 200.
import { test } from "node:test";
import assert from "node:assert/strict";
import handler, { ipDaRequisicao } from "../api/coach.js";

function criarResposta() {
  return {
    headers: {},
    setHeader(nome, valor) {
      this.headers[nome] = valor;
    },
    status(codigo) {
      this.statusCode = codigo;
      return this;
    },
    json(corpo) {
      this.body = corpo;
      return this;
    },
  };
}

test("ipDaRequisicao prefere x-real-ip e usa o último item do x-forwarded-for", () => {
  assert.equal(
    ipDaRequisicao({ "x-real-ip": "203.0.113.7", "x-forwarded-for": "1.2.3.4" }),
    "203.0.113.7",
  );
  assert.equal(
    ipDaRequisicao({ "x-forwarded-for": "1.2.3.4, 203.0.113.9" }),
    "203.0.113.9",
  );
  assert.equal(ipDaRequisicao(undefined), "");
});

test("corpo grande demais responde 413, mesmo sem content-length", async () => {
  const res = criarResposta();
  await handler(
    {
      method: "POST",
      headers: {},
      body: JSON.stringify({ pergunta: "x".repeat(9000) }),
    },
    res,
  );
  assert.equal(res.statusCode, 413);
  assert.equal(res.body.fonte, "regras");
  assert.equal(res.headers["Cache-Control"], "no-store");
});

test("json inválido responde 400 e método errado responde 405", async () => {
  const invalido = criarResposta();
  await handler({ method: "POST", headers: {}, body: "{quebrado" }, invalido);
  assert.equal(invalido.statusCode, 400);

  const metodo = criarResposta();
  await handler({ method: "GET", headers: {} }, metodo);
  assert.equal(metodo.statusCode, 405);
  assert.equal(metodo.headers.Allow, "POST");
});

test("sem chave configurada, pedido válido devolve a build das regras", async () => {
  const anterior = process.env.IA_API_KEY;
  delete process.env.IA_API_KEY;
  try {
    const res = criarResposta();
    await handler(
      {
        method: "POST",
        headers: { "x-real-ip": "203.0.113.30" },
        body: { pergunta: "o que compro primeiro?", campeaoId: "jinx" },
      },
      res,
    );
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.fonte, "regras");
    assert.ok(Array.isArray(res.body.ordemItens));
  } finally {
    if (anterior !== undefined) process.env.IA_API_KEY = anterior;
  }
});
