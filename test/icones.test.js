// Mapa de ícones (src/data/icones.json): toda URL é de fonte
// aprovada (Riot oficial/WildRift Alpha) e campeão/item sem ícone
// confiável fica fora do mapa, para a interface usar o fallback.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const dados = JSON.parse(
  readFileSync(new URL("../src/data/patch-7.3i.json", import.meta.url), "utf8"),
);
const icones = JSON.parse(
  readFileSync(new URL("../src/data/icones.json", import.meta.url), "utf8"),
);

const URL_DDRAGON = new RegExp(
  `^https://ddragon\\.leagueoflegends\\.com/cdn/${icones.versaoDataDragon.replaceAll(".", "\\.")}/img/(champion|item)/[A-Za-z0-9']+\\.png$`,
);
// Retratos oficiais da página do Wild Rift (CDN da Riot).
const URL_WR =
  /^https:\/\/cmsassets\.rgpub\.io\/sanity\/images\/dsfx7636\/[a-z_]+\/[a-f0-9]+-285x32[0-9]\.jpg\?accountingTag=WR$/;

// Itens exclusivos do WR sem fonte oficial pública: WildRift Alpha,
// conferidos contra o Wild Rift Meta (2026-12-16). Só estes três arquivos.
const URL_ALPHA =
  /^https:\/\/www\.wildriftalpha\.com\/images\/items\/wr\/(2155|2158|2170)\.webp$/;

test("ícones: URLs só das fontes aprovadas (Riot oficial + WildRift Alpha)", () => {
  for (const url of Object.values(icones.campeoes)) assert.match(url, URL_WR);
  for (const url of Object.values(icones.emergencia)) assert.match(url, URL_DDRAGON);
  for (const url of Object.values(icones.itens)) {
    assert.ok(URL_DDRAGON.test(url) || URL_ALPHA.test(url), url);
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
  assert.equal(Object.keys(icones.campeoes).length, dados.campeoes.length);
  assert.equal(Object.keys(icones.itens).length, Object.keys(dados.itens).length);
});

test("ícones: apelidos conferidos apontam para o arquivo certo", () => {
  assert.match(icones.campeoes.bard, URL_WR);
  assert.match(icones.campeoes["nunu-willump"], URL_WR);
  assert.ok(icones.itens["lembrancas-de-dominik"].endsWith("/item/3036.png"));
  assert.ok(icones.itens["botas-galvanizadas"].endsWith("/item/3047.png"));
  // Norra é exclusiva do Wild Rift: retrato oficial da página do WR.
  assert.match(icones.campeoes.norra, URL_WR);
  assert.ok(icones.itens["cinzas-predestinadas"].endsWith("/item/2508.png"));
  // Grevas do Berserker: ícone oficial do Data Dragon.
  assert.ok(icones.itens["botas-de-agilidade"].endsWith("/item/3006.png"));
  // Exclusivos do WR via WildRift Alpha, conferidos contra o Wild Rift Meta.
  assert.match(icones.itens["eco-harmonico"], /\/2155\.webp$/);
  assert.match(icones.itens["orbe-infinito"], /\/2158\.webp$/);
  assert.match(icones.itens["tridente-das-oceanides"], /\/2170\.webp$/);
  assert.deepEqual(icones.semIcone, { campeoes: [], itens: [] });
});
