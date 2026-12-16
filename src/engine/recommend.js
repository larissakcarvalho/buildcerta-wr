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

// Composição inimiga inteira: agrega os traços do time todo (até 5
// campeões, incluindo o adversário de rota). Um problema só vira
// "da composição" quando aparece em vários inimigos — um campeão isolado
// fora da sua rota raramente justifica mudar a build.
const LIMIAR_COMPOSICAO = {
  "muita-cura": 2,
  "muito-escudo": 2,
  "muito-tank": 2,
  "muito-cc": 3,
  "assassino-fed": 2,
  "muito-ap": 2,
};

export function analisarComposicao(inimigos) {
  const fontes = new Map(); // problema -> [nomes]
  const registrar = (problema, nome) => {
    if (!fontes.has(problema)) fontes.set(problema, []);
    if (!fontes.get(problema).includes(nome)) fontes.get(problema).push(nome);
  };
  for (const inimigo of inimigos) {
    for (const traco of inimigo.tracos ?? []) {
      const problema = TRACO_PROBLEMA[traco];
      if (problema) registrar(problema, inimigo.nome);
    }
    if (
      inimigo.dano === "magico" &&
      (inimigo.tracos?.includes("explosao") || inimigo.tracos?.includes("poke"))
    ) {
      registrar("muito-ap", inimigo.nome);
    }
  }
  const problemas = [...fontes.entries()]
    .filter(([id, nomes]) => nomes.length >= (LIMIAR_COMPOSICAO[id] ?? 2))
    .map(([id, nomes]) => ({ id, fontes: nomes, forca: nomes.length }))
    .sort(
      (a, b) =>
        (PRIORIDADE[b.id] ?? 0) + b.forca * 4 - ((PRIORIDADE[a.id] ?? 0) + a.forca * 4),
    );
  return { problemas, fontes: Object.fromEntries(fontes) };
}

// Com o ouro que a pessoa tem agora, o que dá para comprar seguindo a
// ordem (sem contar componentes já comprados — o app avisa isso).
export function planejarCompra(ordemCompra, ouro) {
  const valor = Math.max(0, Math.floor(Number(ouro) || 0));
  let acumulado = 0;
  const passos = ordemCompra.map((passo) => {
    if (passo.preco == null) return { ...passo, acumulado: null, cabe: null, falta: null };
    acumulado += passo.preco;
    return {
      ...passo,
      acumulado,
      cabe: acumulado <= valor,
      falta: Math.max(0, acumulado - valor),
    };
  });
  const proximo = passos.find((p) => p.cabe === false) ?? null;
  return {
    ouro: valor,
    passos,
    cabem: passos.filter((p) => p.cabe).length,
    proximo: proximo
      ? { nome: proximo.nome, preco: proximo.preco, falta: proximo.falta }
      : null,
    completo: passos.every((p) => p.cabe),
  };
}

export function recomendar(
  dados,
  { campeaoId, oponenteId = null, inimigosIds = [], problemasMarcados = [], rotaId = null },
) {
  const campeao = dados.campeoes.find((c) => c.id === campeaoId);
  if (!campeao) throw new Error(`Campeão desconhecido: ${campeaoId}`);
  const oponente = oponenteId
    ? dados.campeoes.find((c) => c.id === oponenteId) ?? null
    : null;
  // Time inimigo completo: adversário de rota + resto, no máximo 5.
  const idsTime = [...new Set([oponenteId, ...inimigosIds].filter(Boolean))].slice(0, 5);
  const timeInimigo = idsTime
    .map((id) => dados.campeoes.find((c) => c.id === id))
    .filter(Boolean);
  const composicao = analisarComposicao(timeInimigo);
  const fontesPorProblema = new Map(
    composicao.problemas.map((p) => [p.id, p.fontes]),
  );
  const forcaPorProblema = new Map(
    composicao.problemas.map((p) => [p.id, p.forca]),
  );

  const problemas = new Map();
  for (const id of problemasMarcados) problemas.set(id, "marcado");
  for (const id of problemasDoAdversario(oponente)) {
    if (!problemas.has(id)) problemas.set(id, "oponente");
  }
  for (const p of composicao.problemas) {
    if (!problemas.has(p.id)) problemas.set(p.id, "composicao");
  }
  const peso = (id) => (PRIORIDADE[id] ?? 0) + (forcaPorProblema.get(id) ?? 0) * 4;
  const ordenados = [...problemas.keys()].sort((a, b) => peso(b) - peso(a));

  const nucleo = [...campeao.buildNucleo];
  const situacionais = [];
  for (const problema of ordenados) {
    if (situacionais.filter((s) => !s.jaNoNucleo).length >= MAX_SITUACIONAIS) break;
    let regra = dados.situacionais[problema]?.[campeao.grupo];
    // Patch 7.3h: Espada do Rei Destruído buffada para corpo a corpo —
    // para lutador físico contra tanque, ela passa na frente do Cutelo Negro.
    if (problema === "muito-tank" && campeao.arquetipo === "lutador-ad") {
      regra = {
        item: "espada-do-rei-destruido",
        justificativa:
          "Contra tanque, dano baseado na vida dele derrete a barra de vida. E neste patch a Espada do Rei Destruído foi buffada para campeões corpo a corpo como você.",
      };
    }
    if (!regra) continue;
    // Item nerfado no patch nunca é a resposta recomendada.
    if (dados.itens[regra.item]?.balanceamento?.tipo === "nerf") continue;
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
          : problemas.get(problema) === "composicao"
            ? `Contra o time inimigo inteiro (${(fontesPorProblema.get(problema) ?? []).join(", ")}): `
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
    preco: dados.itens[passo.itemId]?.preco ?? null,
    balanceamento: dados.itens[passo.itemId]?.balanceamento ?? null,
    situacional: situacionais.find((s) => s.itemId === passo.itemId) ?? null,
  }));

  const precosConhecidos = ordemCompra.filter((p) => p.preco != null);
  const totalBuild = precosConhecidos.reduce((soma, p) => soma + p.preco, 0);
  const itensSemPreco = ordemCompra.length - precosConhecidos.length;

  const rotaGuia =
    rotaId && dados.rotas.some((r) => r.id === rotaId) ? rotaId : campeao.rotas[0];
  const guiaRota = dados.guiasRota?.[rotaGuia]
    ? {
        rotaId: rotaGuia,
        rotulo: dados.rotas.find((r) => r.id === rotaGuia)?.rotulo ?? rotaGuia,
        ...dados.guiasRota[rotaGuia],
      }
    : null;

  return {
    patch: dados.patch,
    campeao: {
      id: campeao.id, nome: campeao.nome, rotas: campeao.rotas,
      arquetipoRotulo: campeao.arquetipoRotulo, buildOrigem: campeao.buildOrigem,
      balanceamento: campeao.balanceamento ?? null,
    },
    oponente: oponente
      ? {
          id: oponente.id, nome: oponente.nome,
          arquetipoRotulo: oponente.arquetipoRotulo,
          balanceamento: oponente.balanceamento ?? null,
        }
      : null,
    problemas: ordenados.map((id) => ({
      id, rotulo: rotuloProblema(dados, id), origem: problemas.get(id),
      fontes: fontesPorProblema.get(id) ?? [],
      explicacao: dados.problemas.find((p) => p.id === id)?.explicacao ?? "",
    })),
    composicao: {
      inimigos: timeInimigo.map((c) => ({ id: c.id, nome: c.nome })),
      problemas: composicao.problemas.map((p) => ({
        id: p.id, rotulo: rotuloProblema(dados, p.id), fontes: p.fontes,
      })),
    },
    botas: {
      itemId: botasId, nome: dados.itens[botasId]?.nome ?? botasId,
      motivo: botasMotivo, preco: dados.itens[botasId]?.preco ?? null,
    },
    ordemCompra,
    totalBuild,
    itensSemPreco,
    guiaRota,
    situacionais,
    dicas: dicasPara(dados, campeao, oponente, composicao),
    perigosAdversario: oponente
      ? (oponente.tracos ?? [])
          .filter((t) => dados.perigos?.[t])
          .map((t) => ({ traco: t, texto: dados.perigos[t] }))
      : [],
    sobrevivencia: [
      ...ordenados
        .filter((id) => dados.sobrevivencia?.[id])
        .slice(0, 2)
        .map((id) => ({ problema: id, ...dados.sobrevivencia[id] })),
      ...(dados.sobrevivencia?.geral
        ? [{ problema: "geral", ...dados.sobrevivencia.geral }]
        : []),
    ],
    runasFeiticos: dados.arquetipos?.[campeao.arquetipo]
      ? {
          runas: dados.arquetipos[campeao.arquetipo].runas ?? [],
          feiticos: dados.arquetipos[campeao.arquetipo].feiticos ?? [],
          motivo: dados.arquetipos[campeao.arquetipo].feiticosMotivo ?? "",
          ordemHabilidades: dados.arquetipos[campeao.arquetipo].ordemHabilidades ?? "",
          origem: "arquétipo — a validar no cliente",
        }
      : null,
  };
}

function dicasPara(dados, campeao, oponente, composicao = { problemas: [] }) {
  const dicas = [
    "Compre na ordem mostrada: os 2 primeiros itens são o coração da build, não pule.",
    "Item situacional é resposta ao problema da partida: se o problema sumir, volte ao núcleo.",
  ];
  if (campeao.buildOrigem === "arquetipo") {
    dicas.push(
      `A build núcleo é a padrão do tipo "${campeao.arquetipoRotulo}" — confira na tela do campeão se o jogo sugere algo muito diferente e ajuste.`,
    );
  }
  if (campeao.balanceamento?.tipo === "buff") {
    dicas.push(
      `${campeao.nome} foi buffado neste patch: ${campeao.balanceamento.resumo} Bom momento para jogar com ele.`,
    );
  } else if (campeao.balanceamento?.tipo === "nerf") {
    dicas.push(
      `${campeao.nome} foi nerfado neste patch: ${campeao.balanceamento.resumo} Jogue com mais cuidado no começo.`,
    );
  } else if (campeao.balanceamento?.tipo === "ajuste") {
    dicas.push(`Ajuste neste patch para ${campeao.nome}: ${campeao.balanceamento.resumo}`);
  }
  if (oponente?.balanceamento?.tipo === "buff") {
    dicas.push(
      `Cuidado: ${oponente.nome} foi buffado neste patch. ${oponente.balanceamento.resumo}`,
    );
  } else if (oponente?.balanceamento?.tipo === "nerf") {
    dicas.push(
      `${oponente.nome} foi nerfado neste patch: ${oponente.balanceamento.resumo} Dá para pressionar mais.`,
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
  for (const p of composicao.problemas) {
    dicas.push(
      `Time inimigo inteiro: ${p.fontes.join(", ")} trazem ${rotuloProblema(dados, p.id).toLowerCase()}. Por isso a build responde a isso mesmo fora da sua rota.`,
    );
  }
  return dicas;
}

function rotuloProblema(dados, id) {
  return dados.problemas.find((p) => p.id === id)?.rotulo ?? id;
}
