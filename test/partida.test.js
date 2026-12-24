// Persistência da partida (src/engine/partida.js): salvar/restaurar
// sem perder escolhas, saneamento de estado antigo/adulterado e a
// prioridade do link compartilhado sobre o estado salvo.
import test from "node:test";
import assert from "node:assert/strict";
import dados from "../src/data/patch-7.3i.json" with { type: "json" };
import { MODOS_JOGO } from "../src/engine/recommend.js";
import {
  CHAVE_PARTIDA, temLinkCompartilhado, sanearEstado,
  salvarPartida, lerPartida, limparPartida, ESTADO_VAZIO,
} from "../src/engine/partida.js";

const catalogos = {
  campeoes: dados.campeoes, problemas: dados.problemas,
  rotas: dados.rotas, modos: MODOS_JOGO,
};

const armazenamentoFalso = () => {
  const mapa = new Map();
  return {
    getItem: (k) => mapa.get(k) ?? null,
    setItem: (k, v) => mapa.set(k, String(v)),
    removeItem: (k) => mapa.delete(k),
    mapa,
  };
};

const partidaCompleta = {
  campeaoId: "jinx",
  oponenteId: "soraka",
  aliadosIds: ["lulu", "malphite"],
  inimigosIds: ["leona", "zed"],
  problemas: ["muita-cura"],
  rotaId: "dragao",
  modoId: "ranqueada",
  passoAtual: 7,
  tela: "build",
  abaResultado: "equipes",
  perdendoLane: true,
  ouro: "1500",
  iniciante: true,
};

test("salvar e restaurar devolve a partida exatamente onde estava", () => {
  const storage = armazenamentoFalso();
  assert.equal(salvarPartida(storage, partidaCompleta), true);
  assert.deepEqual(lerPartida(storage, catalogos), partidaCompleta);
});

test("sem nada salvo, lerPartida é null (primeira abertura)", () => {
  assert.equal(lerPartida(armazenamentoFalso(), catalogos), null);
});

test("limpar apaga só a partida, sem tocar favoritos/histórico", () => {
  const storage = armazenamentoFalso();
  storage.setItem("buildcerta.favoritos", "[]");
  storage.setItem("buildcerta.historico", "[]");
  salvarPartida(storage, partidaCompleta);
  assert.equal(limparPartida(storage), true);
  assert.equal(storage.getItem(CHAVE_PARTIDA), null);
  assert.equal(lerPartida(storage, catalogos), null);
  assert.equal(storage.getItem("buildcerta.favoritos"), "[]");
  assert.equal(storage.getItem("buildcerta.historico"), "[]");
});

test("estado salvo ilegível ou adulterado não quebra a abertura", () => {
  const storage = armazenamentoFalso();
  storage.setItem(CHAVE_PARTIDA, "{não é json");
  assert.equal(lerPartida(storage, catalogos), null);
  const saneado = sanearEstado(
    { campeaoId: "nao-existe", aliadosIds: "jinx", passoAtual: 99, modoId: "x" },
    catalogos,
  );
  assert.equal(saneado.campeaoId, null);
  assert.deepEqual(saneado.aliadosIds, []);
  assert.equal(saneado.passoAtual, 7);
  assert.equal(saneado.modoId, "normal");
});

test("saneamento remove duplicados e conflitos entre equipes", () => {
  const saneado = sanearEstado({
    ...partidaCompleta,
    aliadosIds: ["lulu", "lulu", "jinx", "soraka", "leona"],
    inimigosIds: ["leona", "leona", "jinx"],
  }, catalogos);
  assert.deepEqual(saneado.aliadosIds, ["lulu"]);
  assert.deepEqual(saneado.inimigosIds, ["leona"]);
});

test("no ARAM, passo de rota/adversário salvo cai na etapa equivalente", () => {
  const base = { ...ESTADO_VAZIO, modoId: "aram", campeaoId: "sivir" };
  assert.equal(sanearEstado({ ...base, passoAtual: 2 }, catalogos).passoAtual, 3);
  assert.equal(sanearEstado({ ...base, passoAtual: 4 }, catalogos).passoAtual, 5);
  assert.equal(sanearEstado({ ...base, passoAtual: 7 }, catalogos).passoAtual, 7);
});

test("link compartilhado é detectado e tem prioridade sobre o salvo", () => {
  assert.equal(temLinkCompartilhado(new URLSearchParams("c=jinx&o=soraka")), true);
  assert.equal(temLinkCompartilhado(new URLSearchParams("m=aram")), true);
  assert.equal(temLinkCompartilhado(new URLSearchParams("tela=ferramentas")), false);
  assert.equal(temLinkCompartilhado(new URLSearchParams("")), false);
});

test("armazenamento indisponível não lança erro", () => {
  const quebrado = {
    getItem: () => { throw new Error("negado"); },
    setItem: () => { throw new Error("cheio"); },
    removeItem: () => { throw new Error("negado"); },
  };
  assert.equal(salvarPartida(quebrado, partidaCompleta), false);
  assert.equal(lerPartida(quebrado, catalogos), null);
  assert.equal(limparPartida(quebrado), false);
});

import { estadoConfereComLink } from "../src/engine/partida.js";

test("URL sincronizada da própria partida não rouba a etapa salva", () => {
  // Como a URL fica depois de escolher Jinx × Soraka na ranqueada.
  const url = new URLSearchParams(
    "c=jinx&o=soraka&a=lulu,malphite&e=leona,zed&p=muita-cura&r=dragao&m=ranqueada",
  );
  assert.equal(estadoConfereComLink(partidaCompleta, url), true);
  // Link de outra pessoa (outro campeão) não confere: ele tem prioridade.
  assert.equal(
    estadoConfereComLink(partidaCompleta, new URLSearchParams("c=sivir")),
    false,
  );
  assert.equal(estadoConfereComLink(null, url), false);
});
