// Testes das correções da auditoria de 31/12/2026: dependabot,
// gerador de dados preservando as trocas de build registradas,
// lockfile coerente com o package.json e Tesseract empacotado.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import dados from "../src/data/patch-7.3i.json" with { type: "json" };

const ler = (caminho) =>
  readFileSync(new URL(caminho, import.meta.url), "utf8");

test("dependabot acompanha npm e actions", () => {
  const dependabot = ler("../.github/dependabot.yml");
  assert.ok(dependabot.includes("package-ecosystem: npm"));
  assert.ok(dependabot.includes("package-ecosystem: github-actions"));
});

test("gerar-dados.py preserva trocasDeBuild do JSON atual", () => {
  const gerador = ler("../scripts/gerar-dados.py");
  assert.ok(gerador.includes('"trocasDeBuild": trocas_de_build'));
  assert.ok(gerador.includes('get("trocasDeBuild")'));
  assert.ok(Array.isArray(dados.mudancasPatch.trocasDeBuild));
});

test("lockfile na mesma versão do package.json, com engines", () => {
  const pkg = JSON.parse(ler("../package.json"));
  const lock = JSON.parse(ler("../package-lock.json"));
  assert.equal(lock.version, pkg.version);
  assert.equal(lock.packages[""].version, pkg.version);
  assert.ok(pkg.engines?.node, "package.json sem engines.node");
});

test("Tesseract é dependência empacotada, não script solto de CDN", () => {
  const pkg = JSON.parse(ler("../package.json"));
  assert.equal(pkg.dependencies["tesseract.js"], "5.1.1");
  const app = ler("../src/App.jsx");
  assert.ok(app.includes('await import("tesseract.js")'));
  assert.ok(!app.includes("cdn.jsdelivr.net/npm/tesseract"));
});
