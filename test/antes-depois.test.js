// Exemplo antes/depois da home (29/12): itens e explicações reais do
// motor no patch atual, sem métrica inventada, acima do passo 1.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import dados from "../src/data/patch-7.3i.json" with { type: "json" };
import { recomendar } from "../src/engine/recommend.js";

const app = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");

test("exemplo Sivir vem do motor com explicação por item", () => {
  const exemplo = recomendar(dados, { campeaoId: "sivir", rotaId: "dragao" });
  const itens = exemplo.ordemCompra.slice(0, 3);
  assert.equal(itens.length, 3);
  for (const item of itens) {
    assert.ok(item.nome && item.explicacao, item.itemId);
  }
});

test("bloco aparece só no passo 1, sem métrica inventada", () => {
  assert.match(app, /passoAtual === 1 && !modoRapido && <ExemploAntesDepois \/>/);
  assert.match(app, /patch \{dados\.patch\}/);
  const bloco = app.slice(app.indexOf("function ExemploAntesDepois"));
  assert.doesNotMatch(bloco.slice(0, 2000), /%|usuários|vitórias/);
});
