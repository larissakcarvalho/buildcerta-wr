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

// Equipe da usuária inteira (ela + até 4 aliados): o que o time já cobre
// ou falta muda a build e as dicas. Regras honestas, sem presumir item de
// aliado: cobertura aliada só rebaixa a prioridade do situacional e vira
// conversa ("combine com X"), nunca some com a resposta.
const GRUPOS_ANTI_CURA = ["tanque", "suporte-tanque", "suporte-encantador", "magico"];
const GRUPOS_DANO = ["fisico", "fisico-critico", "magico"];

export function analisarEquipeAliada(campeao, aliados, problemasIds = new Set()) {
  const time = [campeao, ...aliados];
  const conhecidos = time.length;
  const temFisico = time.some((c) => c.dano === "fisico" || c.dano === "misto");
  const temMagico = time.some((c) => c.dano === "magico" || c.dano === "misto");
  const soFisico = conhecidos >= 4 && temFisico && !temMagico;
  const soMagico = conhecidos >= 4 && temMagico && !temFisico;
  const linhaFrente = time.filter(
    (c) =>
      c.tracos?.includes("tanque") ||
      ["tanque", "suporte-tanque"].includes(c.arquetipo) ||
      c.arquetipo?.startsWith("lutador"),
  );
  const comCc = time.filter((c) => c.tracos?.includes("cc"));
  const protetores = aliados.filter(
    (c) =>
      c.arquetipo === "suporte-encantador" &&
      (c.tracos?.includes("escudo") || c.tracos?.includes("cura")),
  );
  const quemAntiCura = aliados.filter((c) => GRUPOS_ANTI_CURA.includes(c.grupo));
  const sustentacao = aliados.filter(
    (c) => c.tracos?.includes("cura") || c.tracos?.includes("escudo"),
  );
  const iniciador = aliados.find(
    (c) => c.tracos?.includes("tanque") && c.tracos?.includes("cc"),
  );

  const observacoes = [];
  const ajustesPeso = {};
  let problemaDaEquipe = null;

  if (soFisico || soMagico) {
    const tipo = soFisico ? "físico" : "mágico";
    const defesa = soFisico ? "armadura" : "resistência mágica";
    observacoes.push({
      id: "dano-unico",
      tipo: "alerta",
      titulo: `Seu time é quase todo dano ${tipo}`,
      texto: `${time.map((c) => c.nome).join(", ")} causam dano ${tipo}: o time inimigo pode comprar só ${defesa} e ficar duro de derrubar. Penetração (ignorar defesa) vale ouro nesta partida.`,
    });
    if (GRUPOS_DANO.includes(campeao.grupo)) problemaDaEquipe = "muito-tank";
  } else if (conhecidos >= 4 && temFisico && temMagico) {
    observacoes.push({
      id: "dano-equilibrado",
      tipo: "vantagem",
      titulo: "Dano bem misturado",
      texto:
        "Seu time tem dano físico e mágico: o inimigo não consegue se proteger de tudo com um tipo só de defesa. Foque na sua build normalmente.",
    });
  }
  if (conhecidos >= 4 && linhaFrente.length === 0) {
    observacoes.push({
      id: "sem-linha-de-frente",
      tipo: "alerta",
      titulo: "Ninguém aguenta dano na frente",
      texto:
        "Seu time não tem tanque nem lutador para ficar na frente: jogue mais atrás, espere o inimigo gastar as habilidades principais e só então entre para causar dano. Posicionamento vale mais que item aqui.",
    });
  }
  if (conhecidos >= 4 && comCc.length <= 1) {
    observacoes.push({
      id: "pouco-cc",
      tipo: "alerta",
      titulo: "Pouco controle no seu time",
      texto:
        "Quase ninguém no seu time trava o inimigo (CC): não inicie luta sozinha e tome cuidado com quem avança em você, porque é difícil parar essa pessoa.",
    });
  }
  if (problemasIds.has("muita-cura") && quemAntiCura.length > 0) {
    observacoes.push({
      id: "anti-cura-combinavel",
      tipo: "dica",
      titulo: "Anti-cura pode ser combinado",
      texto: `Um item anti-cura por time basta. ${quemAntiCura[0].nome} também consegue fazer esse item: combine com ele(a) — se ele(a) fizer, você pode focar em dano em vez de gastar ouro nisso.`,
    });
    ajustesPeso["muita-cura"] = -25;
  }
  if (protetores.length > 0) {
    observacoes.push({
      id: "protecao-aliada",
      tipo: "vantagem",
      titulo: "Você tem proteção",
      texto: `${protetores.map((c) => c.nome).join(" e ")} protege você com escudo/cura: jogue perto dele(a) nas lutas e pode focar mais em dano, sem tanta pressa por item defensivo.`,
    });
    ajustesPeso["assassino-fed"] = -15;
  }
  if (iniciador) {
    observacoes.push({
      id: "iniciador",
      tipo: "vantagem",
      titulo: "Alguém começa a luta por você",
      texto: `${iniciador.nome} aguenta dano e trava inimigos: espere ele(a) entrar primeiro e cause dano de trás, sem se expor.`,
    });
  }
  if (sustentacao.length >= 2) {
    observacoes.push({
      id: "sustentacao",
      tipo: "vantagem",
      titulo: "Time que se sustenta",
      texto: `${sustentacao.map((c) => c.nome).join(", ")} curam ou dão escudo: trocas longas e lutas demoradas favorecem seu time. Não precisa fugir no primeiro dano.`,
    });
  }
  if (comCc.length >= 3) {
    observacoes.push({
      id: "muito-cc-aliado",
      tipo: "vantagem",
      titulo: "Muito controle no seu time",
      texto:
        "Vários aliados travam o inimigo (CC): lutas em grupo são boas para vocês. Fique perto do time e cause dano em quem estiver travado.",
    });
  }

  return {
    observacoes: observacoes.slice(0, 5),
    ajustesPeso,
    problemaDaEquipe,
    resumo: {
      conhecidos,
      temFisico,
      temMagico,
      linhaFrente: linhaFrente.map((c) => c.nome),
      comCc: comCc.map((c) => c.nome),
    },
  };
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
  {
    campeaoId,
    oponenteId = null,
    inimigosIds = [],
    aliadosIds = [],
    problemasMarcados = [],
    rotaId = null,
  },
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
  // Sua equipe: você + até 4 aliados, sem repetir e sem misturar com o
  // time inimigo (a interface já bloqueia; aqui é a rede de segurança).
  const idsAliados = [...new Set(aliadosIds)]
    .filter((id) => id && id !== campeaoId && !idsTime.includes(id))
    .slice(0, 4);
  const aliados = idsAliados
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
  const equipe = analisarEquipeAliada(campeao, aliados, new Set(problemas.keys()));
  if (equipe.problemaDaEquipe && !problemas.has(equipe.problemaDaEquipe)) {
    problemas.set(equipe.problemaDaEquipe, "equipe");
  }
  const peso = (id) =>
    (PRIORIDADE[id] ?? 0) +
    (forcaPorProblema.get(id) ?? 0) * 4 +
    // Cobertura aliada rebaixa, mas não apaga: contra o adversário de
    // rota a resposta continua sendo sua.
    (problemas.get(id) === "oponente" ? 0 : (equipe.ajustesPeso[id] ?? 0));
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
            : problemas.get(problema) === "equipe"
              ? `Pelo seu time (${[campeao, ...aliados].map((c) => c.nome).join(", ")}): `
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
      fontes:
        problemas.get(id) === "equipe"
          ? [campeao, ...aliados].map((c) => c.nome)
          : (fontesPorProblema.get(id) ?? []),
      explicacao: dados.problemas.find((p) => p.id === id)?.explicacao ?? "",
    })),
    equipe: {
      aliados: aliados.map((c) => ({ id: c.id, nome: c.nome })),
      observacoes: equipe.observacoes,
      resumo: equipe.resumo,
    },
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
    dicas: dicasPara(dados, campeao, oponente, composicao, equipe),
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

function dicasPara(dados, campeao, oponente, composicao = { problemas: [] }, equipe = null) {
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
  for (const o of (equipe?.observacoes ?? []).slice(0, 2)) {
    dicas.push(`Sua equipe — ${o.titulo.toLowerCase()}: ${o.texto}`);
  }
  return dicas;
}

function rotuloProblema(dados, id) {
  return dados.problemas.find((p) => p.id === id)?.rotulo ?? id;
}
