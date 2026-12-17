import { test } from "node:test";
import assert from "node:assert/strict";
import dados from "../src/data/patch-7.3h.json" with { type: "json" };
import {
  CHAVE_REGISTRO_PERFIS, CHAVES_LEGADO, chaveDadosPerfil, chavePartidaPerfil,
  idPerfilValido, gerarIdPerfil, dadosVaziosPerfil, sanearDadosPerfil,
  sanearRegistro, inicializarPerfis, carregarDadosPerfil, salvarDadosPerfil,
  apagarDadosPerfil, alternarCampeaoPerfil, salvarBuildNoPerfil,
  removerBuildDoPerfil, registrarPartidaNoPerfil, atualizarResultadoPartida,
  estatisticasHistorico, dicaHistorico, textoFalaProximoItem,
} from "../src/engine/perfis.js";
import { salvarPartida, lerPartida, ESTADO_VAZIO } from "../src/engine/partida.js";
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

test("perfis iniciais: Larissa com a pool e Dragão, Manu vazia", () => {
  const store = armazenamentoFalso();
  const { registro, dadosAtivo } = inicializarPerfis(store, catalogos);
  assert.deepEqual(registro.perfis.map((p) => p.nome), ["Larissa", "Manu"]);
  assert.equal(registro.ativoId, "larissa");
  assert.deepEqual(dadosAtivo.campeoes,
    ["sivir", "jinx", "varus", "miss-fortune", "samira"]);
  assert.equal(dadosAtivo.rotaPreferida, "dragao");
  const manu = carregarDadosPerfil(store, "manu", catalogos);
  assert.deepEqual(manu.campeoes, []);
  assert.equal(manu.rotaPreferida, null);
  assert.deepEqual(manu.buildsSalvas, []);
  assert.deepEqual(manu.historicoPartidas, []);
});

test("isolamento: dados distintos por perfil não vazam na troca", () => {
  const store = armazenamentoFalso();
  inicializarPerfis(store, catalogos);

  // Grava dados bem distintos em cada perfil, nas chaves próprias.
  const larissa = carregarDadosPerfil(store, "larissa", catalogos);
  salvarDadosPerfil(store, "larissa", {
    ...larissa,
    historicoPartidas: [{
      id: "p1", criadoEm: 1, campeaoId: "jinx", oponenteId: "varus",
      rotaId: "dragao", modoId: "normal", itensIds: ["gume-do-infinito"],
      itensNomes: ["Gume do Infinito"], resultado: "vitoria",
    }],
    preferencias: { ...larissa.preferencias, tema: "claro", fonte: "grande" },
    compradosPorBuild: { "perfil:larissa|jinx": ["gume-do-infinito"] },
  });
  const manu = carregarDadosPerfil(store, "manu", catalogos);
  salvarDadosPerfil(store, "manu", {
    ...manu,
    campeoes: ["lux"],
    rotaPreferida: "meio",
    preferencias: { ...manu.preferencias, altoContraste: true },
  });
  salvarPartida(store,
    { ...ESTADO_VAZIO, campeaoId: "jinx", rotaId: "dragao" },
    chavePartidaPerfil("larissa"));
  salvarPartida(store,
    { ...ESTADO_VAZIO, campeaoId: "lux", rotaId: "meio" },
    chavePartidaPerfil("manu"));

  // "Troca" para a Manu: só os dados dela aparecem.
  const manuLida = carregarDadosPerfil(store, "manu", catalogos);
  assert.deepEqual(manuLida.campeoes, ["lux"]);
  assert.equal(manuLida.rotaPreferida, "meio");
  assert.deepEqual(manuLida.historicoPartidas, []);
  assert.deepEqual(manuLida.compradosPorBuild, {});
  assert.equal(manuLida.preferencias.altoContraste, true);
  assert.equal(manuLida.preferencias.tema, "escuro");
  assert.equal(
    lerPartida(store, catalogos, chavePartidaPerfil("manu")).campeaoId, "lux");

  // E de volta para a Larissa: tudo dela intacto, nada da Manu.
  const larissaLida = carregarDadosPerfil(store, "larissa", catalogos);
  assert.deepEqual(larissaLida.campeoes,
    ["sivir", "jinx", "varus", "miss-fortune", "samira"]);
  assert.equal(larissaLida.historicoPartidas.length, 1);
  assert.equal(larissaLida.preferencias.tema, "claro");
  assert.equal(larissaLida.preferencias.altoContraste, false);
  assert.equal(
    lerPartida(store, catalogos, chavePartidaPerfil("larissa")).campeaoId,
    "jinx");

  // As chaves são namespaces separados por id de perfil.
  assert.ok(store.mapa.has("buildcerta.perfil.larissa.dados.v1"));
  assert.ok(store.mapa.has("buildcerta.perfil.manu.dados.v1"));
  assert.ok(store.mapa.has("buildcerta.perfil.larissa.partida.v1"));
  assert.ok(store.mapa.has("buildcerta.perfil.manu.partida.v1"));
  // O registro guarda só metadados, nenhum dado de perfil dentro dele.
  const registroCru = store.mapa.get(CHAVE_REGISTRO_PERFIS);
  assert.ok(!registroCru.includes("historicoPartidas"));
  assert.ok(!registroCru.includes("gume-do-infinito"));
});

test("excluir um perfil apaga só os dados dele", () => {
  const store = armazenamentoFalso();
  inicializarPerfis(store, catalogos);
  const antesLarissa = store.mapa.get(chaveDadosPerfil("larissa"));
  salvarPartida(store, { ...ESTADO_VAZIO, campeaoId: "jinx" },
    chavePartidaPerfil("larissa"));
  salvarPartida(store, { ...ESTADO_VAZIO, campeaoId: "lux" },
    chavePartidaPerfil("manu"));

  apagarDadosPerfil(store, "manu");
  assert.equal(store.mapa.has(chaveDadosPerfil("manu")), false);
  assert.equal(store.mapa.has(chavePartidaPerfil("manu")), false);
  assert.equal(store.mapa.get(chaveDadosPerfil("larissa")), antesLarissa);
  assert.equal(
    lerPartida(store, catalogos, chavePartidaPerfil("larissa")).campeaoId,
    "jinx");
});

test("migração do legado: nada se perde e vai só para a Larissa", () => {
  const store = armazenamentoFalso({
    [CHAVES_LEGADO.favoritos]: JSON.stringify([
      { chave: "jinx|varus", campeaoId: "jinx", oponenteId: "varus" },
    ]),
    [CHAVES_LEGADO.historico]: JSON.stringify([
      { chave: "sivir|ashe", campeaoId: "sivir", oponenteId: "ashe" },
    ]),
    [CHAVES_LEGADO.recentes]: JSON.stringify(["jinx", "sivir"]),
    [CHAVES_LEGADO.comprados]: JSON.stringify({ "jinx|varus": ["item-a"] }),
    [CHAVES_LEGADO.preferencias]: JSON.stringify({
      fonte: "grande", tema: "claro", notificarBuild: true,
    }),
    [CHAVES_LEGADO.partida]: JSON.stringify({
      ...ESTADO_VAZIO, campeaoId: "jinx", rotaId: "dragao", passoAtual: 7,
    }),
  });
  const { dadosAtivo, migrou } = inicializarPerfis(store, catalogos);
  assert.equal(migrou, true);
  assert.equal(dadosAtivo.favoritos[0].chave, "perfil:larissa|jinx|varus");
  assert.equal(dadosAtivo.historicoBuilds[0].campeaoId, "sivir");
  assert.deepEqual(dadosAtivo.recentes, ["jinx", "sivir"]);
  assert.deepEqual(
    dadosAtivo.compradosPorBuild["perfil:larissa|jinx|varus"], ["item-a"]);
  assert.equal(dadosAtivo.preferencias.fonte, "grande");
  assert.equal(dadosAtivo.preferencias.notificarBuild, true);
  assert.equal(
    lerPartida(store, catalogos, chavePartidaPerfil("larissa")).campeaoId,
    "jinx");
  // Manu não recebe nada do legado; chaves antigas ficam como reserva.
  const manu = carregarDadosPerfil(store, "manu", catalogos);
  assert.deepEqual(manu.favoritos, []);
  assert.deepEqual(manu.recentes, []);
  assert.ok(store.mapa.has(CHAVES_LEGADO.favoritos));
  // Segunda abertura não remigra nem sobrescreve.
  const segunda = inicializarPerfis(store, catalogos);
  assert.equal(segunda.migrou, false);
  assert.equal(segunda.dadosAtivo.favoritos.length, 1);
});

test("ids seguros: nome vira slug único e id inválido não escapa do namespace", () => {
  assert.equal(gerarIdPerfil("Ana Clara", []), "ana-clara");
  assert.equal(gerarIdPerfil("Manu", ["manu"], 123456), "manu-123456");
  assert.equal(idPerfilValido("larissa"), true);
  assert.equal(idPerfilValido("../larissa"), false);
  assert.equal(idPerfilValido("a.b"), false);
  const store = armazenamentoFalso();
  assert.equal(salvarDadosPerfil(store, "../larissa", {}), false);
  assert.equal(store.mapa.size, 0);
  assert.equal(sanearRegistro({ perfis: [{ id: "a.b", nome: "X" }] }), null);
});

test("saneamento descarta campeão/rota inválidos e mantém o resto", () => {
  const dadosSaneados = sanearDadosPerfil({
    campeoes: ["jinx", "nao-existe", "jinx"],
    rotaPreferida: "rota-x",
    preferencias: { fonte: "gigante", altoContraste: "sim" },
    historicoPartidas: [{ campeaoId: "nao-existe" }, { campeaoId: "lux", resultado: "empate" }],
  }, catalogos);
  assert.deepEqual(dadosSaneados.campeoes, ["jinx"]);
  assert.equal(dadosSaneados.rotaPreferida, null);
  assert.equal(dadosSaneados.preferencias.fonte, "normal");
  assert.equal(dadosSaneados.preferencias.altoContraste, false);
  assert.equal(dadosSaneados.historicoPartidas.length, 1);
  assert.equal(dadosSaneados.historicoPartidas[0].resultado, null);
});

test("atalhos, build salva por campeão e histórico do perfil", () => {
  let dadosPerfil = dadosVaziosPerfil();
  dadosPerfil = alternarCampeaoPerfil(dadosPerfil, "lux");
  dadosPerfil = alternarCampeaoPerfil(dadosPerfil, "ashe");
  dadosPerfil = alternarCampeaoPerfil(dadosPerfil, "lux");
  assert.deepEqual(dadosPerfil.campeoes, ["ashe"]);

  const buildLux = {
    campeaoId: "lux", oponenteId: null, rotaId: "meio", modoId: "normal",
    itens: [{ itemId: "x", nome: "Item X", preco: 100, porque: "porque sim" }],
    botas: null, patch: "7.3h", salvoEm: 1,
  };
  dadosPerfil = salvarBuildNoPerfil(dadosPerfil, buildLux);
  dadosPerfil = salvarBuildNoPerfil(dadosPerfil, { ...buildLux, salvoEm: 2 });
  assert.equal(dadosPerfil.buildsSalvas.length, 1);
  assert.equal(dadosPerfil.buildsSalvas[0].salvoEm, 2);
  dadosPerfil = removerBuildDoPerfil(dadosPerfil, "lux");
  assert.deepEqual(dadosPerfil.buildsSalvas, []);

  dadosPerfil = registrarPartidaNoPerfil(dadosPerfil, {
    id: "p1", criadoEm: 1, campeaoId: "lux", resultado: null,
    itensIds: [], itensNomes: [],
  });
  dadosPerfil = atualizarResultadoPartida(dadosPerfil, "p1", "vitoria");
  assert.equal(dadosPerfil.historicoPartidas[0].resultado, "vitoria");
  // Tocar de novo no mesmo resultado limpa a marcação (editável).
  dadosPerfil = atualizarResultadoPartida(dadosPerfil, "p1", "vitoria");
  assert.equal(dadosPerfil.historicoPartidas[0].resultado, null);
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
