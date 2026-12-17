// Dados únicos do BuildCerta WR no aparelho (uma pessoa só, sem perfis).
//
// Atalhos de campeões, rota preferida, histórico de partidas, favoritos,
// recentes, itens comprados e preferências vivem numa chave única:
//
//   buildcerta.dados.v1     → os dados acima
//   buildcerta.partida.v1   → partida em andamento (src/engine/partida.js)
//
// Migração: quem já usava o app com perfis não perde nada — na primeira
// abertura sem perfis, os dados do perfil "Larissa" (ou, se ele não
// existir, do perfil que estava ativo) são copiados para a chave única,
// com o prefixo "perfil:<id>|" removido das chaves de build, e a partida
// em andamento daquele perfil vira a partida atual. As chaves antigas de
// perfil ficam no aparelho como reserva, sem leitura e sem apagar nada.
// Quem vinha de antes dos perfis (chaves globais antigas) também migra.
//
// Este módulo é puro e testável: recebe um armazenamento estilo
// localStorage (getItem/setItem/removeItem) e os catálogos para sanear.

export const CHAVE_DADOS = "buildcerta.dados.v1";
export const CHAVE_PARTIDA_ATUAL = "buildcerta.partida.v1";

// Chaves antigas, só para migração (nunca mais lidas depois dela).
const CHAVE_REGISTRO_PERFIS_ANTIGO = "buildcerta.perfis.v1";
const chaveDadosPerfilAntigo = (id) => `buildcerta.perfil.${id}.dados.v1`;
const chavePartidaPerfilAntigo = (id) => `buildcerta.perfil.${id}.partida.v1`;
export const CHAVES_LEGADO = {
  favoritos: "buildcerta.favoritos",
  historico: "buildcerta.historico",
  recentes: "buildcerta.recentes",
  comprados: "buildcerta.comprados",
  preferencias: "buildcerta.preferencias",
};

// Atalhos iniciais da Larissa e a rota dela já selecionada.
export const CAMPEOES_PADRAO = ["sivir", "jinx", "varus", "miss-fortune", "samira"];
export const ROTA_PREFERIDA_PADRAO = "dragao";

export const PREFERENCIAS_PADRAO = Object.freeze({
  fonte: "normal", // normal | grande | muito-grande (A / A+ / A++)
  tema: "escuro", // escuro | claro
  altoContraste: false,
  notificarBuild: false,
  iniciante: true,
});

/**
 * Dados de quem abre o app pela primeira vez (ou sem nada salvo
 * aproveitável): atalhos e rota preferida da Larissa, histórico e
 * favoritos vazios e preferências padrão de acessibilidade.
 */
export function dadosPadrao() {
  return {
    campeoes: [...CAMPEOES_PADRAO],
    rotaPreferida: ROTA_PREFERIDA_PADRAO,
    // Última rota aberta no tutorial de rotas (null = usar a preferida).
    tutorialRotaId: null,
    historicoPartidas: [],
    favoritos: [],
    historicoBuilds: [],
    recentes: [],
    compradosPorBuild: {},
    preferencias: { ...PREFERENCIAS_PADRAO },
  };
}

// Chaves de build antigas levavam o prefixo do perfil ("perfil:larissa|…").
// Sem perfis, a chave é só a build: normalizar aqui preserva favoritos,
// recentes e itens comprados migrados — e também a notificação antiga que
// ainda esteja na barra com a chave prefixada.
export const normalizarChaveBuild = (chave) =>
  typeof chave === "string" ? chave.replace(/^perfil:[^|]*\|/, "") : chave;

const listaIds = (valor, validos, limite) =>
  [...new Set(Array.isArray(valor) ? valor : [])]
    .filter((id) => validos.has(id))
    .slice(0, limite);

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

const sanearSelecoes = (valor, idsCampeoes, limite) => {
  const vistas = new Set();
  return (Array.isArray(valor) ? valor : [])
    .filter((s) => s && idsCampeoes.has(s.campeaoId) && typeof s.chave === "string")
    .map((s) => ({ ...s, chave: normalizarChaveBuild(s.chave) }))
    .filter((s) => !vistas.has(s.chave) && vistas.add(s.chave))
    .slice(0, limite);
};

/**
 * Saneia dados salvos/migrados contra os catálogos atuais: id de
 * campeão que saiu do patch, preferência inválida ou histórico
 * adulterado caem para o padrão em vez de quebrar a abertura.
 * Nunca lança — o pior caso é voltar ao dadosPadrao().
 */
export function sanearDados(bruto, catalogos) {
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
        comprados[normalizarChaveBuild(chave)] =
          lista.filter((i) => typeof i === "string");
      }
    }
  }
  return {
    campeoes: listaIds(d.campeoes, idsCampeoes, 8),
    rotaPreferida: idsRotas.has(d.rotaPreferida) ? d.rotaPreferida : null,
    tutorialRotaId: idsRotas.has(d.tutorialRotaId) ? d.tutorialRotaId : null,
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

/**
 * Grava os dados únicos na chave do aparelho. Retorna false se o
 * armazenamento está cheio/indisponível (modo privado): o app segue
 * funcionando na sessão, só não persiste.
 */
export function salvarDados(armazenamento, dados) {
  return gravarJSON(armazenamento, CHAVE_DADOS, dados);
}

const nomeNormalizado = (nome) =>
  String(nome ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

// Qual perfil antigo vira os dados únicos: o da Larissa (pelo id ou pelo
// nome); sem ele, o que estava ativo; sem registro válido, nenhum.
function perfilDeOrigem(registro) {
  const perfis = (Array.isArray(registro?.perfis) ? registro.perfis : [])
    .filter((p) => p && typeof p.id === "string" && /^[a-z0-9][a-z0-9-]{0,40}$/.test(p.id));
  if (perfis.length === 0) return null;
  return (
    perfis.find((p) => p.id === "larissa" || nomeNormalizado(p.nome) === "larissa") ??
    perfis.find((p) => p.id === registro.ativoId) ??
    perfis[0]
  );
}

// Migração dos dados de perfil para a chave única, sem apagar nada: copia
// os dados (prefixo removido no saneamento) e a partida em andamento
// daquele perfil — que é mais nova que qualquer partida global antiga,
// por isso sobrescreve a chave única de partida quando existe.
function migrarDePerfil(armazenamento, perfil, catalogos) {
  const bruto = lerJSON(armazenamento, chaveDadosPerfilAntigo(perfil.id));
  const dados = bruto
    ? sanearDados(bruto, catalogos)
    : sanearDados(dadosPadrao(), catalogos);
  salvarDados(armazenamento, dados);
  try {
    const partida = armazenamento.getItem(chavePartidaPerfilAntigo(perfil.id));
    if (partida) armazenamento.setItem(CHAVE_PARTIDA_ATUAL, partida);
  } catch { /* sem armazenamento: segue sem partida salva */ }
  return dados;
}

// Migração das chaves globais de antes dos perfis (favoritos, recentes,
// builds recentes, itens comprados, preferências), mantendo os atalhos e
// a rota padrão. A partida antiga já está na chave única.
function migrarLegado(armazenamento, catalogos) {
  const dados = sanearDados(
    {
      ...dadosPadrao(),
      favoritos: lerJSON(armazenamento, CHAVES_LEGADO.favoritos) ?? [],
      historicoBuilds: lerJSON(armazenamento, CHAVES_LEGADO.historico) ?? [],
      recentes: lerJSON(armazenamento, CHAVES_LEGADO.recentes) ?? [],
      compradosPorBuild: lerJSON(armazenamento, CHAVES_LEGADO.comprados) ?? {},
      preferencias: {
        ...PREFERENCIAS_PADRAO,
        ...(lerJSON(armazenamento, CHAVES_LEGADO.preferencias) ?? {}),
      },
    },
    catalogos,
  );
  salvarDados(armazenamento, dados);
  return dados;
}

// Abertura do app: dados únicos já existentes mandam; senão migra do
// perfil da Larissa (ou do ativo), das chaves antigas, ou começa do
// padrão (atalhos da Larissa + rota Dragão).
export function inicializarDados(armazenamento, catalogos) {
  const existentes = lerJSON(armazenamento, CHAVE_DADOS);
  if (existentes) {
    return { dados: sanearDados(existentes, catalogos), migrou: false };
  }
  const perfil = perfilDeOrigem(lerJSON(armazenamento, CHAVE_REGISTRO_PERFIS_ANTIGO));
  if (perfil) {
    return { dados: migrarDePerfil(armazenamento, perfil, catalogos), migrou: true };
  }
  const temLegado = Object.values(CHAVES_LEGADO)
    .some((chave) => lerJSON(armazenamento, chave) != null);
  if (temLegado) {
    return { dados: migrarLegado(armazenamento, catalogos), migrou: true };
  }
  const dados = sanearDados(dadosPadrao(), catalogos);
  salvarDados(armazenamento, dados);
  return { dados, migrou: false };
}

// --- Operações puras sobre os dados únicos ---

// Liga/desliga um atalho de campeão, respeitando o limite da lista
// (atalho demais deixa de ser atalho). Retorna dados novos, sem
// mutar os atuais — as operações desta seção são puras assim.
export function alternarCampeaoAtalho(dados, campeaoId, limite = 8) {
  const campeoes = dados.campeoes.includes(campeaoId)
    ? dados.campeoes.filter((id) => id !== campeaoId)
    : dados.campeoes.length >= limite
      ? dados.campeoes
      : [...dados.campeoes, campeaoId];
  return { ...dados, campeoes };
}

// Nova partida entra no topo do histórico, com teto de registros
// para o localStorage não crescer sem fim no aparelho.
export function registrarNoHistorico(dados, partida) {
  return {
    ...dados,
    historicoPartidas: [partida, ...dados.historicoPartidas].slice(0, 200),
  };
}

// Marca vitória/derrota de uma partida do histórico; tocar de novo
// no mesmo resultado desmarca (volta a "sem resultado").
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

// Resumo do histórico: total, vitórias, derrotas, sem resultado e
// percentual só sobre partidas decididas (null sem nenhuma decidida,
// para a tela não mostrar "0%" enganoso).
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
