import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const dados = JSON.parse(
  readFileSync(new URL("../src/data/patch-7.3h.json", import.meta.url), "utf8"),
);
const icones = JSON.parse(
  readFileSync(new URL("../src/data/icones.json", import.meta.url), "utf8"),
);

const URL_DDRAGON = new RegExp(
  `^https://ddragon\\.leagueoflegends\\.com/cdn/${icones.versaoDataDragon.replaceAll(".", "\\.")}/img/(champion|item)/[A-Za-z0-9']+\\.png$`,
);

test("ícones: URLs só do CDN oficial do Data Dragon, versão fixada", () => {
  for (const url of [
    ...Object.values(icones.campeoes),
    ...Object.values(icones.itens),
    ...Object.values(icones.emergencia),
  ]) {
    assert.match(url, URL_DDRAGON);
  }
});

test("ícones: cobertura alta e fallback explícito, sem id desconhecido", () => {
  const idsCampeoes = new Set(dados.campeoes.map((c) => c.id));
  for (const id of Object.keys(icones.campeoes)) assert.ok(idsCampeoes.has(id), id);
  for (const id of Object.keys(icones.itens)) assert.ok(dados.itens[id], id);
  // Todo campeão/item ou tem ícone ou está listado no fallback — nunca some.
  assert.equal(
    Object.keys(icones.campeoes).length + icones.semIcone.campeoes.length,
    dados.campeoes.length,
  );
  assert.equal(
    Object.keys(icones.itens).length + icones.semIcone.itens.length,
    dados.itens ? Object.keys(dados.itens).length : 0,
  );
  assert.ok(Object.keys(icones.campeoes).length >= 140);
  assert.ok(Object.keys(icones.itens).length >= 55);
});

test("ícones: apelidos conferidos apontam para o arquivo certo", () => {
  assert.ok(icones.campeoes.bard.endsWith("/champion/Bard.png"));
  assert.ok(icones.campeoes["nunu-willump"].endsWith("/champion/Nunu.png"));
  assert.ok(icones.itens["lembrancas-de-dominik"].endsWith("/item/3036.png"));
  assert.ok(icones.itens["botas-galvanizadas"].endsWith("/item/3047.png"));
  // Norra é exclusiva do Wild Rift: fallback, nunca ícone de outra campeã.
  assert.ok(!icones.campeoes.norra);
  assert.ok(icones.semIcone.campeoes.includes("Norra"));
});
