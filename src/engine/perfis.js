// Perfis locais do BuildCerta WR — cada pessoa com seus dados isolados.
//
// Sem conta e sem senha: os perfis vivem no aparelho, mas TOTALMENTE
// separados por namespace de armazenamento:
//
//   buildcerta.perfis.v1                    → só o registro (id, nome, cor)
//                                             + qual perfil está ativo
//   buildcerta.perfil.<id>.dados.v1         → campeões/atalhos, rota
//                                             preferida, builds salvas,
//                                             histórico de partidas,
//                                             favoritos, recentes, itens
//                                             comprados e preferências
//   buildcerta.perfil.<id>.partida.v1       → partida em andamento
//
// O app só carrega em memória os dados do perfil ATIVO e só grava na chave
// dele: trocar de perfil não mistura nem sobrescreve o outro, e excluir um
// perfil apaga apenas as duas chaves dele. Ids são validados (slug seguro)
// para nenhum id conseguir escapar do seu namespace.
//
// Este módulo é puro e testável: recebe um armazenamento estilo
// localStorage (getItem/setItem/removeItem) e os catálogos para sanear.

export const CHAVE_REGISTRO_PERFIS = "buildcerta.perfis.v1";
export const chaveDadosPerfil = (id) => `buildcerta.perfil.${id}.dados.v1`;
export const chavePartidaPerfil = (id) => `buildcerta.perfil.${id}.partida.v1`;

// Chaves antigas (antes dos perfis): migradas uma única vez para o perfil
// inicial e depois nunca mais lidas — ficam no aparelho como reserva.
export const CHAVES_LEGADO = {
  favoritos: "buildcerta.favoritos",
  historico: "buildcerta.historico",
  recentes: "buildcerta.recentes",
  comprados: "buildcerta.comprados",
  preferencias: "buildcerta.preferencias",
  partida: "buildcerta.partida.v1",
};

export const CORES_PERFIL = [
  { id: "dourado", rotulo: "Dourado", hex: "#c89b3c" },
  { id: "roxo", rotulo: "Roxo", hex: "#9b5de5" },
  { id: "ciano", rotulo: "Ciano", hex: "#0ac8b9" },
  { id: "verde", rotulo: "Verde", hex: "#2ecc71" },
  { id: "rosa", rotulo: "Rosa", hex: "#ef6fb0" },
  { id: "vermelho", rotulo: "Vermelho", hex: "#e74c3c" },
  { id: "azul", rotulo: "Azul", hex: "#4a90d9" },
];

export const corDoPerfil = (corId) =>
  CORES_PERFIL.find((c) => c.id === corId)?.hex ?? CORES_PERFIL[0].hex;

// Id seguro para namespace: só letras minúsculas, números e hífen.
export const idPerfilValido = (id) =>
  typeof id === "string" && /^[a-z0-9][a-z0-9-]{0,40}$/.test(id);

export function gerarIdPerfil(nome, idsExistentes = [], semente = Date.now()) {
  const base =
    String(nome ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 24) || "perfil";
  const existentes = new Set(idsExistentes);
  if (!existentes.has(base)) return base;
  let candidato = `${base}-${String(semente).slice(-6)}`;
  let n = 2;
  while (existentes.has(candidato)) candidato = `${base}-${n++}`;
  return candidato;
}

export const PREFERENCIAS_PADRAO = Object.freeze({
  fonte: "normal", // normal | grande | muito-grande (A / A+ / A++)
  tema: "escuro", // escuro | claro
  altoContraste: false,
  notificarBuild: false,
  iniciante: true,
});

export function dadosVaziosPerfil({ campeoes = [], rotaPreferida = null } = {}) {
  return {
    campeoes: [...campeoes],
    rotaPreferida,
    buildsSalvas: [],
    historicoPartidas: [],
    favoritos: [],
    historicoBuilds: [],
    recentes: [],
    compradosPorBuild: {},
    preferencias: { ...PREFERENCIAS_PADRAO },
  };
}

// Perfis iniciais pedidos: Larissa com a pool dela e rota Dragão; Manu
// vazia, para ela preencher (nada inventado sobre os campeões dela).
export const PERFIS_INICIAIS = [
  { id: "larissa", nome: "Larissa", cor: "dourado" },
  { id: "manu", nome: "Manu", cor: "roxo" },
];
export const DADOS_INICIAIS = {
  larissa: () =>
    dadosVaziosPerfil({
      campeoes: ["sivir", "jinx", "varus", "miss-fortune", "samira"],
      rotaPreferida: "dragao",
    }),
  manu: () => dadosVaziosPerfil(),
};

const listaIds = (valor, validos, limite) =>
  [...new Set(Array.isArray(valor) ? valor : [])]
    .filter((id) => validos.has(id))
    .slice(0, limite);

function sanearBuildSalva(bruta, idsCampeoes, idsRotas) {
  if (!bruta || typeof bruta !== "object") return null;
  if (!idsCampeoes.has(bruta.campeaoId)) return null;
  const itens = (Array.isArray(bruta.itens) ? bruta.itens : [])
    .filter((i) => i && typeof i.itemId === "string" && typeof i.nome === "string")
    .slice(0, 8)
    .map((i) => ({
      itemId: i.itemId,
      nome: i.nome,
      preco: typeof i.preco === "number" ? i.preco : null,
      etapa: typeof i.etapa === "string" ? i.etapa : "",
      porque: typeof i.porque === "string" ? i.porque : "",
    }));
  return {
    campeaoId: bruta.campeaoId,
    oponenteId: idsCampeoes.has(bruta.oponenteId) ? bruta.oponenteId : null,
    aliadosIds: listaIds(bruta.aliadosIds, idsCampeoes, 4),
    inimigosIds: listaIds(bruta.inimigosIds, idsCampeoes, 5),
    problemas: Array.isArray(bruta.problemas)
      ? bruta.problemas.filter((p) => typeof p === "string")
      : [],
    rotaId: idsRotas.has(bruta.rotaId) ? bruta.rotaId : null,
    modoId: typeof bruta.modoId === "string" ? bruta.modoId : "normal",
    itens,
    botas:
      bruta.botas && typeof bruta.botas.nome === "string"
        ? { itemId: String(bruta.botas.itemId ?? ""), nome: bruta.botas.nome }
        : null,
    patch: typeof bruta.patch === "string" ? bruta.patch : "",
    salvoEm: typeof bruta.salvoEm === "number" ? bruta.salvoEm : 0,
  };
}

function sanearPartidaHistorico(bruta, idsCampeoes, idsRotas) {
  if (!bruta || typeof bruta !== "object") return null;
  if (!idsCampeoes.has(bruta.campeaoId)) return null;
  return {
    id: typeof bruta.id === "string" && bruta.id ? bruta.id : `p-${bruta.criadoEm ?? 0}`,
    criadoEm: typeof bruta.criadoEm === "number" ? bruta.criadoEm : 0,
    campeaoId: bruta.campeaoId,
    oponenteId: idsCampeoes.has(bruta.oponenteId) ? bruta.oponenteId : null,
    rotaId: idsRotas.has(bruta.rotaId) ? bruta.rotaId : null,
    modoId: typeof bruta.modoId === "string" ? bruta.modoId : "normal",
    itensIds: (Array.isArray(bruta.itensIds) ? bruta.itensIds : [])
      .filter((i) => typeof i === "string")
      .slice(0, 8),
    itensNomes: (Array.isArray(bruta.itensNomes) ? bruta.itensNomes : [])
      .filter((i) => typeof i === "string")
      .slice(0, 8),
    resultado: ["vitoria", "derrota"].includes(bruta.resultado)
      ? bruta.resultado
      : null,
  };
}

const sanearSelecoes = (valor, idsCampeoes, limite) =>
  (Array.isArray(valor) ? valor : [])
    .filter((s) => s && idsCampeoes.has(s.campeaoId) && typeof s.chave === "string")
    .slice(0, limite);

export function sanearDadosPerfil(bruto, catalogos) {
  const idsCampeoes = new Set(catalogos.campeoes.map((c) => c.id));
  const idsRotas = new Set(catalogos.rotas.map((r) => r.id));
  const d = bruto && typeof bruto === "object" ? bruto : {};
  const prefs = d.preferencias && typeof d.preferencias === "object"
    ? d.preferencias
    : {};
  const comprados = {};
  if (d.compradosPorBuild && typeof d.compradosPorBuild === "object") {
    for (const [chave, lista] of Object.entries(d.compradosPorBuild)) {
      if (Array.isArray(lista)) {
        comprados[chave] = lista.filter((i) => typeof i === "string");
      }
    }
  }
  return {
    campeoes: listaIds(d.campeoes, idsCampeoes, 8),
    rotaPreferida: idsRotas.has(d.rotaPreferida) ? d.rotaPreferida : null,
    buildsSalvas: (Array.isArray(d.buildsSalvas) ? d.buildsSalvas : [])
      .map((b) => sanearBuildSalva(b, idsCampeoes, idsRotas))
      .filter(Boolean)
      .slice(0, 24),
    historicoPartidas: (Array.isArray(d.historicoPartidas)
      ? d.historicoPartidas
      : [])
      .map((p) => sanearPartidaHistorico(p, idsCampeoes, idsRotas))
      .filter(Boolean)
      .slice(0, 200),
    favoritos: sanearSelecoes(d.favoritos, idsCampeoes, 12),
    historicoBuilds: sanearSelecoes(d.historicoBuilds, idsCampeoes, 8),
    recentes: listaIds(d.recentes, idsCampeoes, 12),
    compradosPorBuild: comprados,
    preferencias: {
      fonte: ["normal", "grande", "muito-grande"].includes(prefs.fonte)
        ? prefs.fonte
        : "normal",
      tema: prefs.tema === "claro" ? "claro" : "escuro",
      altoContraste: prefs.altoContraste === true,
      notificarBuild: prefs.notificarBuild === true,
      iniciante: prefs.iniciante !== false,
    },
  };
}

export function sanearRegistro(bruto) {
  const r = bruto && typeof bruto === "object" ? bruto : {};
  const vistos = new Set();
  const perfis = (Array.isArray(r.perfis) ? r.perfis : [])
    .filter((p) => p && idPerfilValido(p.id) && !vistos.has(p.id) && vistos.add(p.id))
    .map((p) => ({
      id: p.id,
      nome: String(p.nome ?? "").trim().slice(0, 24) || p.id,
      cor: CORES_PERFIL.some((c) => c.id === p.cor) ? p.cor : "dourado",
      criadoEm: typeof p.criadoEm === "number" ? p.criadoEm : 0,
    }));
  if (perfis.length === 0) return null;
  return {
    perfis,
    ativoId: perfis.some((p) => p.id === r.ativoId) ? r.ativoId : perfis[0].id,
  };
}

const lerJSON = (armazenamento, chave) => {
  try {
    const bruto = armazenamento.getItem(chave);
    return bruto ? JSON.parse(bruto) : null;
  } catch {
    return null;
  }
};
const gravarJSON = (armazenamento, chave, valor) => {
  try {
    armazenamento.setItem(chave, JSON.stringify(valor));
    return true;
  } catch {
    return false;
  }
};

export function salvarRegistro(armazenamento, registro) {
  return gravarJSON(armazenamento, CHAVE_REGISTRO_PERFIS, registro);
}

// Só lê/grava a chave do perfil pedido — nenhum outro perfil é tocado.
export function carregarDadosPerfil(armazenamento, id, catalogos) {
  if (!idPerfilValido(id)) return dadosVaziosPerfil();
  const bruto = lerJSON(armazenamento, chaveDadosPerfil(id));
  if (!bruto) return sanearDadosPerfil(DADOS_INICIAIS[id]?.() ?? {}, catalogos);
  return sanearDadosPerfil(bruto, catalogos);
}

export function salvarDadosPerfil(armazenamento, id, dados) {
  if (!idPerfilValido(id)) return false;
  return gravarJSON(armazenamento, chaveDadosPerfil(id), dados);
}

// Excluir apaga SÓ as chaves deste perfil (dados + partida em andamento).
export function apagarDadosPerfil(armazenamento, id) {
  if (!idPerfilValido(id)) return false;
  try {
    armazenamento.removeItem(chaveDadosPerfil(id));
    armazenamento.removeItem(chavePartidaPerfil(id));
    return true;
  } catch {
    return false;
  }
}

// Migração dos dados antigos (globais, de antes dos perfis) para o perfil
// da Larissa, sem perder nada: favoritos, recentes, builds recentes, itens
// comprados (chaves ganham o prefixo do perfil), preferências e a partida
// em andamento. As chaves antigas ficam intactas como reserva e nunca mais
// são lidas depois que o registro existe.
export function migrarLegadoParaPerfil(armazenamento, idDestino, catalogos) {
  const prefixo = `perfil:${idDestino}|`;
  const comPrefixo = (selecoes) =>
    (Array.isArray(selecoes) ? selecoes : []).map((s) =>
      s && typeof s.chave === "string" && !s.chave.startsWith("perfil:")
        ? { ...s, chave: prefixo + s.chave }
        : s,
    );
  const compradosLegado = lerJSON(armazenamento, CHAVES_LEGADO.comprados) ?? {};
  const compradosPorBuild = {};
  if (compradosLegado && typeof compradosLegado === "object") {
    for (const [chave, lista] of Object.entries(compradosLegado)) {
      compradosPorBuild[chave.startsWith("perfil:") ? chave : prefixo + chave] =
        lista;
    }
  }
  const base = DADOS_INICIAIS[idDestino]?.() ?? dadosVaziosPerfil();
  const dados = sanearDadosPerfil(
    {
      ...base,
      favoritos: comPrefixo(lerJSON(armazenamento, CHAVES_LEGADO.favoritos)),
      historicoBuilds: comPrefixo(lerJSON(armazenamento, CHAVES_LEGADO.historico)),
      recentes: lerJSON(armazenamento, CHAVES_LEGADO.recentes) ?? [],
      compradosPorBuild,
      preferencias: {
        ...PREFERENCIAS_PADRAO,
        ...(lerJSON(armazenamento, CHAVES_LEGADO.preferencias) ?? {}),
      },
    },
    catalogos,
  );
  salvarDadosPerfil(armazenamento, idDestino, dados);
  // Partida em andamento antiga vira a partida deste perfil (cópia crua:
  // quem saneia é o módulo de partida, na leitura).
  try {
    const partidaLegado = armazenamento.getItem(CHAVES_LEGADO.partida);
    if (partidaLegado && !armazenamento.getItem(chavePartidaPerfil(idDestino))) {
      armazenamento.setItem(chavePartidaPerfil(idDestino), partidaLegado);
    }
  } catch { /* sem armazenamento: segue com partida vazia */ }
  return dados;
}

// Abertura do app: lê o registro; na primeira vez cria Larissa + Manu e
// migra os dados antigos para a Larissa. Retorna registro + dados do ativo.
export function inicializarPerfis(armazenamento, catalogos) {
  const existente = sanearRegistro(lerJSON(armazenamento, CHAVE_REGISTRO_PERFIS));
  if (existente) {
    return {
      registro: existente,
      dadosAtivo: carregarDadosPerfil(armazenamento, existente.ativoId, catalogos),
      migrou: false,
    };
  }
  const registro = {
    perfis: PERFIS_INICIAIS.map((p) => ({ ...p, criadoEm: Date.now() })),
    ativoId: "larissa",
  };
  salvarRegistro(armazenamento, registro);
  const dadosAtivo = migrarLegadoParaPerfil(armazenamento, "larissa", catalogos);
  // Manu começa vazia, na chave dela — nada da Larissa vaza para lá.
  salvarDadosPerfil(
    armazenamento,
    "manu",
    sanearDadosPerfil(DADOS_INICIAIS.manu(), catalogos),
  );
  return { registro, dadosAtivo, migrou: true };
}

// --- Operações puras sobre os dados de UM perfil ---

export function alternarCampeaoPerfil(dados, campeaoId, limite = 8) {
  const campeoes = dados.campeoes.includes(campeaoId)
    ? dados.campeoes.filter((id) => id !== campeaoId)
    : dados.campeoes.length >= limite
      ? dados.campeoes
      : [...dados.campeoes, campeaoId];
  return { ...dados, campeoes };
}

// Build salva específica por campeão: salvar de novo substitui a anterior
// daquele campeão (é a build "dela" para ele, sempre a mais recente).
export function salvarBuildNoPerfil(dados, build) {
  return {
    ...dados,
    buildsSalvas: [
      build,
      ...dados.buildsSalvas.filter((b) => b.campeaoId !== build.campeaoId),
    ].slice(0, 24),
  };
}

export function removerBuildDoPerfil(dados, campeaoId) {
  return {
    ...dados,
    buildsSalvas: dados.buildsSalvas.filter((b) => b.campeaoId !== campeaoId),
  };
}

export function registrarPartidaNoPerfil(dados, partida) {
  return {
    ...dados,
    historicoPartidas: [partida, ...dados.historicoPartidas].slice(0, 200),
  };
}

export function atualizarResultadoPartida(dados, partidaId, resultado) {
  return {
    ...dados,
    historicoPartidas: dados.historicoPartidas.map((p) =>
      p.id === partidaId
        ? { ...p, resultado: p.resultado === resultado ? null : resultado }
        : p,
    ),
  };
}

export function removerPartidaDoHistorico(dados, partidaId) {
  return {
    ...dados,
    historicoPartidas: dados.historicoPartidas.filter((p) => p.id !== partidaId),
  };
}

export function estatisticasHistorico(partidas) {
  const total = partidas.length;
  const vitorias = partidas.filter((p) => p.resultado === "vitoria").length;
  const derrotas = partidas.filter((p) => p.resultado === "derrota").length;
  const decididas = vitorias + derrotas;
  return {
    total,
    vitorias,
    derrotas,
    semResultado: total - decididas,
    decididas,
    percentual: decididas ? Math.round((vitorias / decididas) * 100) : null,
  };
}

// Dica honesta do que está funcionando: só com dados suficientes (pelo
// menos 3 partidas decididas com o mesmo campeão ou o mesmo 1º item) e
// sem prometer causa — é o registro dela, não estatística do jogo.
export function dicaHistorico(partidas, nomeCampeao) {
  const decididas = partidas.filter((p) => p.resultado);
  if (decididas.length < 4) return null;
  const agrupar = (chaveDe) => {
    const grupos = new Map();
    for (const p of decididas) {
      const chave = chaveDe(p);
      if (!chave) continue;
      const g = grupos.get(chave) ?? { total: 0, vitorias: 0 };
      g.total += 1;
      if (p.resultado === "vitoria") g.vitorias += 1;
      grupos.set(chave, g);
    }
    return [...grupos.entries()]
      .filter(([, g]) => g.total >= 3 && g.vitorias >= 2 && g.vitorias / g.total >= 0.6)
      .sort((a, b) => b[1].vitorias / b[1].total - a[1].vitorias / a[1].total);
  };
  const porCampeao = agrupar((p) => p.campeaoId);
  if (porCampeao.length > 0) {
    const [campeaoId, g] = porCampeao[0];
    return `Nos seus registros, com ${nomeCampeao(campeaoId) ?? campeaoId} você venceu ${g.vitorias} de ${g.total} partidas decididas.`;
  }
  const porItem = agrupar((p) => p.itensNomes?.[0]);
  if (porItem.length > 0) {
    const [item, g] = porItem[0];
    return `Nos seus registros, começando por ${item} você venceu ${g.vitorias} de ${g.total} partidas decididas.`;
  }
  return null;
}

// Texto falado do próximo item (acessibilidade): nome + preço, curto.
export function textoFalaProximoItem(proximo) {
  if (!proximo) return "Build completa. Boa luta!";
  const preco =
    proximo.preco != null
      ? `, ${proximo.preco.toLocaleString("pt-BR")} de ouro`
      : "";
  return `Próximo item: ${proximo.nome}${preco}.`;
}
