// Dados únicos do aparelho (src/engine/usuario.js): saneamento,
// migração sem perda dos perfis antigos e das chaves legadas,
// atalhos, histórico e texto falado do próximo item.
import { test } from "node:test";
import assert from "node:assert/strict";
import dados from "../src/data/patch-7.3i.json" with { type: "json" };
import {
  CHAVE_DADOS, CHAVE_PARTIDA_ATUAL, CHAVES_LEGADO, dadosPadrao, sanearDados,
  inicializarDados, salvarDados, alternarCampeaoAtalho, registrarNoHistorico,
  atualizarResultadoPartida, removerPartidaDoHistorico,
  estatisticasHistorico, dicaHistorico, textoFalaProximoItem,
  normalizarChaveBuild,
} from "../src/engine/usuario.js";
import { lerPartida } from "../src/engine/partida.js";
import { MODOS_JOGO } from "../src/engine/recommend.js";

const catalogos = {
  campeoes: dados.campeoes, problemas: dados.problemas,
  rotas: dados.rotas, modos: MODOS_JOGO,
};

// Armazenamento falso estilo localStorage, inspecionável.
function armazenamentoFalso(inicial = {}) {
  const mapa = new Map(Object.entries(inicial));
  return {
    mapa,
    getItem: (k) => (mapa.has(k) ? mapa.get(k) : null),
    setItem: (k, v) => mapa.set(k, String(v)),
    removeItem: (k) => mapa.delete(k),
  };
}

const json = (v) => JSON.stringify(v);

test("primeira abertura: atalhos da Larissa e rota Dragão, chave única", () => {
  const store = armazenamentoFalso();
  const { dados: d, migrou } = inicializarDados(store, catalogos);
  assert.equal(migrou, false);
  assert.deepEqual(d.campeoes,
    ["sivir", "jinx", "varus", "miss-fortune", "samira"]);
  assert.equal(d.rotaPreferida, "dragao");
  assert.deepEqual(d.historicoPartidas, []);
  assert.ok(store.mapa.has(CHAVE_DADOS));
  // Nenhuma chave de perfil é criada.
  assert.equal([...store.mapa.keys()].some((k) => k.includes("perfil")), false);
});

test("migração: dados do perfil Larissa viram os dados únicos, sem perda", () => {
  const dadosLarissa = {
    campeoes: ["jinx", "sivir"],
    rotaPreferida: "dragao",
    historicoPartidas: [{
      id: "p1", criadoEm: 10, campeaoId: "jinx", oponenteId: "varus",
      rotaId: "dragao", modoId: "normal", itensIds: ["gume-do-infinito"],
      itensNomes: ["Gume do Infinito"], resultado: "vitoria",
    }],
    favoritos: [{ chave: "perfil:larissa|jinx|varus", campeaoId: "jinx" }],
    historicoBuilds: [{ chave: "perfil:larissa|sivir|", campeaoId: "sivir" }],
    recentes: ["jinx", "samira"],
    compradosPorBuild: { "perfil:larissa|jinx|varus": ["item-a"] },
    preferencias: {
      fonte: "grande", tema: "escuro", altoContraste: true,
      notificarBuild: true, iniciante: false,
    },
    // Builds salvas da versão anterior são ignoradas, sem quebrar a leitura.
    buildsSalvas: [{ campeaoId: "jinx", itens: [] }],
  };
  const partidaLarissa = {
    campeaoId: "jinx", oponenteId: "varus", rotaId: "dragao",
    modoId: "normal", passoAtual: 7,
  };
  const store = armazenamentoFalso({
    "buildcerta.perfis.v1": json({
      perfis: [
        { id: "larissa", nome: "Larissa", cor: "dourado" },
        { id: "manu", nome: "Manu", cor: "roxo" },
      ],
      // Mesmo com outro perfil ativo, quem migra é a Larissa.
      ativoId: "manu",
    }),
    "buildcerta.perfil.larissa.dados.v1": json(dadosLarissa),
    "buildcerta.perfil.manu.dados.v1": json({
      campeoes: ["lux"], rotaPreferida: "meio", historicoPartidas: [],
    }),
    "buildcerta.perfil.larissa.partida.v1": json(partidaLarissa),
    // Partida global antiga (velha) é substituída pela do perfil Larissa.
    [CHAVE_PARTIDA_ATUAL]: json({ campeaoId: "ashe", passoAtual: 1 }),
  });
  const { dados: d, migrou } = inicializarDados(store, catalogos);
  assert.equal(migrou, true);
  assert.deepEqual(d.campeoes, ["jinx", "sivir"]);
  assert.equal(d.rotaPreferida, "dragao");
  assert.equal(d.historicoPartidas.length, 1);
  assert.equal(d.historicoPartidas[0].resultado, "vitoria");
  // Prefixo de perfil removido das chaves de build.
  assert.equal(d.favoritos[0].chave, "jinx|varus");
  assert.equal(d.historicoBuilds[0].chave, "sivir|");
  assert.deepEqual(d.compradosPorBuild["jinx|varus"], ["item-a"]);
  assert.deepEqual(d.recentes, ["jinx", "samira"]);
  assert.equal(d.preferencias.altoContraste, true);
  assert.equal(d.preferencias.notificarBuild, true);
  assert.equal(d.preferencias.iniciante, false);
  assert.equal("buildsSalvas" in d, false);
  // Gravado na chave única; partida em andamento preservada.
  assert.deepEqual(JSON.parse(store.mapa.get(CHAVE_DADOS)).campeoes,
    ["jinx", "sivir"]);
  assert.equal(lerPartida(store, catalogos).campeaoId, "jinx");
  assert.equal(lerPartida(store, catalogos).passoAtual, 7);
  // Nada foi apagado: chaves antigas ficam como reserva.
  assert.ok(store.mapa.has("buildcerta.perfil.larissa.dados.v1"));
  assert.ok(store.mapa.has("buildcerta.perfil.manu.dados.v1"));
  // Segunda abertura lê a chave única e não migra de novo (não sobrescreve
  // a partida atual com a antiga do perfil).
  store.setItem(CHAVE_PARTIDA_ATUAL, json({ campeaoId: "samira", passoAtual: 7 }));
  const segunda = inicializarDados(store, catalogos);
  assert.equal(segunda.migrou, false);
  assert.equal(lerPartida(store, catalogos).campeaoId, "samira");
});

test("migração sem perfil Larissa usa o perfil que estava ativo", () => {
  const store = armazenamentoFalso({
    "buildcerta.perfis.v1": json({
      perfis: [
        { id: "ana", nome: "Ana", cor: "ciano" },
        { id: "bia", nome: "Bia", cor: "rosa" },
      ],
      ativoId: "bia",
    }),
    "buildcerta.perfil.ana.dados.v1": json({ campeoes: ["lux"] }),
    "buildcerta.perfil.bia.dados.v1": json({
      campeoes: ["ashe"], rotaPreferida: "dragao",
    }),
    "buildcerta.perfil.bia.partida.v1": json({ campeaoId: "ashe", passoAtual: 7 }),
  });
  const { dados: d } = inicializarDados(store, catalogos);
  assert.deepEqual(d.campeoes, ["ashe"]);
  assert.equal(lerPartida(store, catalogos).campeaoId, "ashe");
});

test("migração das chaves globais antigas (antes dos perfis)", () => {
  const store = armazenamentoFalso({
    [CHAVES_LEGADO.favoritos]: json([{ chave: "jinx|varus", campeaoId: "jinx" }]),
    [CHAVES_LEGADO.historico]: json([{ chave: "sivir|", campeaoId: "sivir" }]),
    [CHAVES_LEGADO.recentes]: json(["jinx"]),
    [CHAVES_LEGADO.comprados]: json({ "jinx|varus": ["item-a"] }),
    [CHAVES_LEGADO.preferencias]: json({ fonte: "muito-grande", tema: "claro" }),
    [CHAVE_PARTIDA_ATUAL]: json({ campeaoId: "jinx", passoAtual: 7 }),
  });
  const { dados: d, migrou } = inicializarDados(store, catalogos);
  assert.equal(migrou, true);
  assert.deepEqual(d.campeoes,
    ["sivir", "jinx", "varus", "miss-fortune", "samira"]);
  assert.equal(d.rotaPreferida, "dragao");
  assert.equal(d.favoritos[0].chave, "jinx|varus");
  assert.deepEqual(d.compradosPorBuild["jinx|varus"], ["item-a"]);
  assert.equal(d.preferencias.fonte, "muito-grande");
  assert.equal(d.preferencias.tema, "claro");
  assert.equal(lerPartida(store, catalogos).campeaoId, "jinx");
});

test("dados únicos existentes mandam e são saneados", () => {
  const store = armazenamentoFalso();
  salvarDados(store, {
    campeoes: ["jinx", "campeao-que-nao-existe", "jinx"],
    rotaPreferida: "rota-invalida",
    historicoPartidas: [
      { id: "p1", campeaoId: "jinx", resultado: "empate", itensIds: [], itensNomes: [] },
      { id: "p2", campeaoId: "ninguem", resultado: "vitoria" },
    ],
    preferencias: { fonte: "gigante", altoContraste: "sim" },
  });
  const { dados: d, migrou } = inicializarDados(store, catalogos);
  assert.equal(migrou, false);
  assert.deepEqual(d.campeoes, ["jinx"]);
  assert.equal(d.rotaPreferida, null);
  assert.equal(d.preferencias.fonte, "normal");
  assert.equal(d.preferencias.altoContraste, false);
  assert.equal(d.historicoPartidas.length, 1);
  assert.equal(d.historicoPartidas[0].resultado, null);
});

test("normalizarChaveBuild tira só o prefixo antigo de perfil", () => {
  assert.equal(normalizarChaveBuild("perfil:larissa|jinx|varus"), "jinx|varus");
  assert.equal(normalizarChaveBuild("jinx|varus"), "jinx|varus");
  assert.equal(normalizarChaveBuild(null), null);
});

test("atalhos e histórico", () => {
  let d = dadosPadrao();
  d = alternarCampeaoAtalho(d, "lux");
  d = alternarCampeaoAtalho(d, "jinx"); // já estava: remove
  assert.ok(d.campeoes.includes("lux"));
  assert.equal(d.campeoes.includes("jinx"), false);

  d = registrarNoHistorico(d, {
    id: "p1", criadoEm: 1, campeaoId: "lux", resultado: null,
    itensIds: [], itensNomes: [],
  });
  d = atualizarResultadoPartida(d, "p1", "vitoria");
  assert.equal(d.historicoPartidas[0].resultado, "vitoria");
  // Tocar de novo no mesmo resultado limpa a marcação (editável).
  d = atualizarResultadoPartida(d, "p1", "vitoria");
  assert.equal(d.historicoPartidas[0].resultado, null);
  d = removerPartidaDoHistorico(d, "p1");
  assert.deepEqual(d.historicoPartidas, []);
});

test("estatísticas e dica só com dados suficientes", () => {
  const partida = (campeaoId, resultado, item) => ({
    id: Math.random().toString(), campeaoId, resultado,
    itensIds: [], itensNomes: item ? [item] : [],
  });
  assert.deepEqual(estatisticasHistorico([]), {
    total: 0, vitorias: 0, derrotas: 0, semResultado: 0, decididas: 0,
    percentual: null,
  });
  const poucas = [partida("jinx", "vitoria"), partida("jinx", "vitoria")];
  assert.equal(dicaHistorico(poucas, (id) => id), null);
  const muitas = [
    partida("jinx", "vitoria", "Gume do Infinito"),
    partida("jinx", "vitoria", "Gume do Infinito"),
    partida("jinx", "derrota", "Gume do Infinito"),
    partida("jinx", "vitoria", "Gume do Infinito"),
    partida("sivir", "derrota", "Colhedor de Essência"),
  ];
  const stats = estatisticasHistorico(muitas);
  assert.equal(stats.total, 5);
  assert.equal(stats.vitorias, 3);
  assert.equal(stats.percentual, 60);
  assert.match(dicaHistorico(muitas, () => "Jinx"), /Jinx.*3 de 4/);
});

test("texto falado do próximo item", () => {
  assert.equal(
    textoFalaProximoItem({ nome: "Gume do Infinito", preco: 3300 }),
    "Próximo item: Gume do Infinito, 3.300 de ouro.",
  );
  assert.equal(textoFalaProximoItem(null), "Build completa. Boa luta!");
});

test("sanearDados ignora lixo sem quebrar", () => {
  const d = sanearDados("não é objeto", catalogos);
  assert.deepEqual(d.campeoes, []);
  assert.equal(d.rotaPreferida, null);
  assert.equal(d.preferencias.iniciante, true);
});
