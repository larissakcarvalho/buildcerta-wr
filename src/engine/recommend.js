// Motor de recomendação do BuildCerta WR — puro e testável (node --test).
// Todos os campeões/rotas: núcleo por arquétipo (ou específico), situacionais
// por problema adaptados ao grupo do campeão, inferência a partir dos traços
// do adversário. Linguagem simples, pensando em quem está começando.

const MAX_SITUACIONAIS = 3;
const NUCLEO_INTOCAVEL = 2;

const TRACO_PROBLEMA = {
  cura: "muita-cura",
  escudo: "muito-escudo",
  cc: "muito-cc",
  tanque: "muito-tank",
  explosao: "assassino-fed",
};
const PRIORIDADE = {
  "muita-cura": 90,
  "assassino-fed": 85,
  "muito-tank": 80,
  "muito-cc": 75,
  "muito-ap": 70,
  "muito-escudo": 65,
};

export function problemasDoAdversario(adversario) {
  if (!adversario) return [];
  const problemas = new Set();
  for (const traco of adversario.tracos ?? []) {
    const problema = TRACO_PROBLEMA[traco];
    if (problema) problemas.add(problema);
  }
  if (
    adversario.dano === "magico" &&
    (adversario.tracos?.includes("explosao") || adversario.tracos?.includes("poke"))
  ) {
    problemas.add("muito-ap");
  }
  return [...problemas]
    .sort((a, b) => PRIORIDADE[b] - PRIORIDADE[a])
    .slice(0, 3);
}

export function recomendar(dados, { campeaoId, oponenteId = null, problemasMarcados = [] }) {
  const campeao = dados.campeoes.find((c) => c.id === campeaoId);
  if (!campeao) throw new Error(`Campeão desconhecido: ${campeaoId}`);
  const oponente = oponenteId
    ? dados.campeoes.find((c) => c.id === oponenteId) ?? null
    : null;

  const problemas = new Map();
  for (const id of problemasMarcados) problemas.set(id, "marcado");
  for (const id of problemasDoAdversario(oponente)) {
    if (!problemas.has(id)) problemas.set(id, "oponente");
  }
  const ordenados = [...problemas.keys()].sort(
    (a, b) => (PRIORIDADE[b] ?? 0) - (PRIORIDADE[a] ?? 0),
  );

  const nucleo = [...campeao.buildNucleo];
  const situacionais = [];
  for (const problema of ordenados) {
    if (situacionais.filter((s) => !s.jaNoNucleo).length >= MAX_SITUACIONAIS) break;
    const regra = dados.situacionais[problema]?.[campeao.grupo];
    if (!regra) continue;
    if (situacionais.some((s) => s.itemId === regra.item)) continue;
    situacionais.push({
      itemId: regra.item,
      nome: dados.itens[regra.item]?.nome ?? regra.item,
      problema,
      rotuloProblema: rotuloProblema(dados, problema),
      origem: problemas.get(problema),
      jaNoNucleo: nucleo.includes(regra.item),
      justificativa:
        (problemas.get(problema) === "oponente" && oponente
          ? `Contra ${oponente.nome}: `
          : "") + regra.justificativa,
    });
  }

  const novos = situacionais.filter((s) => !s.jaNoNucleo).map((s) => s.itemId);
  const itensFinais = [
    ...nucleo.slice(0, Math.max(NUCLEO_INTOCAVEL, nucleo.length - novos.length)),
    ...novos,
  ].slice(0, 5);

  let botasId = campeao.botasPadrao;
  let botasMotivo = "Botas padrão para o seu tipo de campeão.";
  for (const problema of ordenados) {
    const bota = dados.botasPorProblema[problema];
    if (bota) {
      botasId = bota.item;
      botasMotivo = bota.motivo;
      break;
    }
  }

  const ordemCompra = [
    { itemId: itensFinais[0], etapa: "1º item" },
    { itemId: botasId, etapa: "Botas" },
    ...itensFinais.slice(1).map((itemId, i) => ({ itemId, etapa: `${i + 2}º item` })),
  ].map((passo) => ({
    ...passo,
    nome: dados.itens[passo.itemId]?.nome ?? passo.itemId,
    explicacao: dados.itens[passo.itemId]?.explicacao ?? "",
    situacional: situacionais.find((s) => s.itemId === passo.itemId) ?? null,
  }));

  return {
    patch: dados.patch,
    campeao: {
      id: campeao.id, nome: campeao.nome, rotas: campeao.rotas,
      arquetipoRotulo: campeao.arquetipoRotulo, buildOrigem: campeao.buildOrigem,
    },
    oponente: oponente
      ? { id: oponente.id, nome: oponente.nome, arquetipoRotulo: oponente.arquetipoRotulo }
      : null,
    problemas: ordenados.map((id) => ({
      id, rotulo: rotuloProblema(dados, id), origem: problemas.get(id),
      explicacao: dados.problemas.find((p) => p.id === id)?.explicacao ?? "",
    })),
    botas: { itemId: botasId, nome: dados.itens[botasId]?.nome ?? botasId, motivo: botasMotivo },
    ordemCompra,
    situacionais,
    dicas: dicasPara(dados, campeao, oponente),
  };
}

function dicasPara(dados, campeao, oponente) {
  const dicas = [
    "Compre na ordem mostrada: os 2 primeiros itens são o coração da build, não pule.",
    "Item situacional é resposta ao problema da partida: se o problema sumir, volte ao núcleo.",
  ];
  if (campeao.buildOrigem === "arquetipo") {
    dicas.push(
      `A build núcleo é a padrão do tipo "${campeao.arquetipoRotulo}" — confira na tela do campeão se o jogo sugere algo muito diferente e ajuste.`,
    );
  }
  if (oponente) {
    const rotulos = problemasDoAdversario(oponente).map((id) => rotuloProblema(dados, id));
    dicas.push(
      rotulos.length
        ? `${oponente.nome} traz: ${rotulos.join(", ").toLowerCase()}. Os itens marcados como situacionais respondem a isso.`
        : `${oponente.nome} não exige item especial: foque na sua build núcleo e em não morrer cedo.`,
    );
  }
  return dicas;
}

function rotuloProblema(dados, id) {
  return dados.problemas.find((p) => p.id === id)?.rotulo ?? id;
}
