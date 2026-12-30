// Motor de recomendação do BuildCerta WR — puro e testável (node --test).
// Todos os campeões/rotas: núcleo por arquétipo (ou específico), situacionais
// por problema adaptados ao grupo do campeão, inferência a partir dos traços
// do adversário. Linguagem simples, pensando em quem está começando.

// Modos atuais do Wild Rift (patch 7.3i): Ranqueada com draft e bans,
// Normal (PvP) sem ban para treinar, e AAA ARAM permanente — campeão
// aleatório com rerolls, uma rota só, augments e ritmo acelerado.
export const MODOS_JOGO = [
  {
    id: "normal",
    rotulo: "Normal",
    descricao: "Partida comum 5v5, sem ban e sem valer ponto: ideal para treinar.",
    temBan: false,
  },
  {
    id: "ranqueada",
    rotulo: "Ranqueada",
    descricao: "Vale ponto, com draft: os times banem e escolhem em turnos.",
    temBan: true,
  },
  {
    id: "aram",
    rotulo: "ARAM (AAA)",
    descricao: "Campeão aleatório, uma rota só, augments e luta o tempo todo.",
    temBan: false,
  },
];

// Etapas do fluxo por modo. ARAM é diferente: rota única e sem adversário
// de rota, então essas etapas simplesmente não existem nele.
export function passosDoModo(modoId) {
  return modoId === "aram"
    ? ["campeao", "equipe", "inimigos", "problemas", "build"]
    : ["campeao", "rota", "equipe", "adversario", "inimigos", "problemas", "build"];
}

// Relato da Manu (2026-12-23): "são sempre os mesmos itens". A resposta
// situacional não pode ser enfeite no fim da build: até 4 trocas, a
// primeira logo depois das botas, e com 3+ problemas só o 1º item do
// núcleo é intocável — a partida manda mais que o padrão do arquétipo.
const MAX_SITUACIONAIS = 4;

const TRACO_PROBLEMA = {
  cura: "muita-cura",
  escudo: "muito-escudo",
  cc: "muito-cc",
  tanque: "muito-tank",
  explosao: "assassino-fed",
  poke: "muito-poke",
};
const PRIORIDADE = {
  "muita-cura": 90,
  "assassino-fed": 85,
  "muito-tank": 80,
  "muito-cc": 75,
  "muito-ap": 70,
  "muito-ad": 68,
  "muito-escudo": 65,
  "muito-poke": 60,
};

/**
 * Problemas que o adversário de rota impõe, derivados dos traços
 * dele (cura, escudo, controle, tanque, explosão, poke). É a base
 * dos situacionais: cada problema vira, no máximo, um item-resposta
 * do grupo do campeão. Sem adversário (ARAM/início do fluxo), vazio.
 */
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
  if (
    adversario.dano === "fisico" &&
    (adversario.tracos?.includes("explosao") || adversario.tracos?.includes("poke"))
  ) {
    problemas.add("muito-ad");
  }
  return [...problemas]
    .sort((a, b) => PRIORIDADE[b] - PRIORIDADE[a])
    .slice(0, 4);
}

// Composição inimiga inteira: agrega os traços do time todo (até 5
// campeões, incluindo o adversário de rota). Um problema só vira
// "da composição" quando aparece em vários inimigos — um campeão isolado
// fora da sua rota raramente justifica mudar a build.
const LIMIAR_COMPOSICAO = {
  "muita-cura": 2,
  "muito-escudo": 2,
  "muito-tank": 2,
  "muito-cc": 2,
  // Um assassino só já apaga atirador/mago, mesmo fora da rota dele.
  "assassino-fed": 1,
  "muito-ap": 2,
  "muito-ad": 2,
  "muito-poke": 2,
};

/**
 * Problemas do time inimigo inteiro, agregando os traços dos até 5
 * inimigos. O limiar evita responder a um campeão isolado fora da
 * rota; no ARAM o chamador baixa o limiar, porque lá todo mundo
 * luta junto o tempo todo.
 *
 * @returns {{problemas: Array<{id: string, forca: number, fontes: string[]}>}}
 *   problemas ordenados pela força, com quem os causa (fontes)
 */
export function analisarComposicao(inimigos, { limiarMinimo = null } = {}) {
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
    if (
      inimigo.dano === "fisico" &&
      (inimigo.tracos?.includes("explosao") || inimigo.tracos?.includes("poke"))
    ) {
      registrar("muito-ad", inimigo.nome);
    }
  }
  // Perfil de dano do time inteiro: 3+ inimigos do mesmo tipo de dano
  // (2 no ARAM, onde todo mundo luta junto) já pede defesa daquele tipo,
  // mesmo sem traço de explosão/poke em ninguém.
  const limiarDano = limiarMinimo ? 2 : 3;
  for (const [dano, problema] of [["magico", "muito-ap"], ["fisico", "muito-ad"]]) {
    const doTipo = inimigos.filter((c) => c.dano === dano || c.dano === "misto");
    if (doTipo.length >= limiarDano) {
      for (const c of doTipo) registrar(problema, c.nome);
    }
  }
  const problemas = [...fontes.entries()]
    .filter(([id, nomes]) => nomes.length >= (limiarMinimo ?? LIMIAR_COMPOSICAO[id] ?? 2))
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

/**
 * O que a equipe aliada já cobre ou deixa faltando. Cobertura aliada
 * só rebaixa a prioridade do situacional e vira dica de conversa
 * ("combine com X") — nunca apaga a resposta, porque não dá para
 * presumir o item que o aliado vai fechar.
 */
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

// Sugestão de ban derivada dos dados que temos (sem base de counters
// inventada): quem joga na sua rota, quem tem os traços que mais punem o
// seu tipo de campeão e quem foi buffado neste patch. É sugestão, não
// estatística — a interface diz isso.
const VULNERABILIDADES = {
  atirador: { explosao: 35, cc: 25, poke: 10 },
  "mago-explosao": { explosao: 30, cc: 25, escudo: 10 },
  "mago-continuo": { explosao: 30, cc: 25, escudo: 10 },
  "assassino-ad": { cc: 35, escudo: 20, cura: 15, tanque: 15 },
  "assassino-ap": { cc: 35, escudo: 20, cura: 15, tanque: 15 },
  "lutador-ad": { poke: 25, cc: 20, cura: 10 },
  "lutador-ap": { poke: 25, cc: 20, cura: 10 },
  tanque: { poke: 20, cura: 15 },
  "suporte-tanque": { poke: 20, cura: 15, explosao: 10 },
  "suporte-encantador": { explosao: 35, cc: 30 },
};
const MOTIVO_TRACO = {
  explosao: "apaga você muito rápido (burst)",
  cc: "trava você com controle (CC)",
  poke: "te desgasta de longe antes da luta",
  escudo: "protege o alvo que você quer derrubar",
  cura: "cura o time e anula seu dano",
  tanque: "aguenta seu dano e fica na sua frente",
};

/**
 * Sugestões de ban para a Ranqueada, derivadas só dos dados que
 * temos (rota, traços que punem o seu tipo, buff do patch) — sem
 * base de counters inventada. A interface apresenta como sugestão.
 */
export function sugerirBans(dados, campeao, { rotaId = null, excluirIds = [] } = {}) {
  const excluir = new Set([campeao.id, ...excluirIds]);
  const rotasAlvo = rotaId ? [rotaId] : campeao.rotas;
  const vulnerabilidades = VULNERABILIDADES[campeao.arquetipo] ?? {};
  return dados.campeoes
    .filter((c) => !excluir.has(c.id))
    .map((c) => {
      let pontos = 0;
      const motivos = [];
      if (c.rotas.some((r) => rotasAlvo.includes(r))) {
        pontos += 30;
        motivos.push("joga na sua rota");
      }
      for (const traco of c.tracos ?? []) {
        const peso = vulnerabilidades[traco];
        if (peso) {
          pontos += peso;
          motivos.push(MOTIVO_TRACO[traco]);
        }
      }
      if (c.balanceamento?.tipo === "buff") {
        pontos += 20;
        motivos.push("buffado neste patch");
      } else if (c.balanceamento?.tipo === "ajuste") {
        pontos += 5;
      } else if (c.balanceamento?.tipo === "nerf") {
        pontos -= 15;
      }
      return { id: c.id, nome: c.nome, pontos, motivos: motivos.slice(0, 3) };
    })
    .sort((a, b) => b.pontos - a.pontos || a.nome.localeCompare(b.nome))
    .slice(0, 3);
}

// Com o ouro que a pessoa tem agora, o que dá para comprar seguindo a
// ordem (sem contar componentes já comprados — o app avisa isso).
/**
 * Com o ouro atual, o que dá para fechar seguindo a ordem de compra
 * e quanto falta para o próximo item. Componentes já comprados não
 * entram na conta (o app avisa), para não prometer preço errado.
 */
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


// Rota escolhida muda a build de verdade (não é só o guia):
// - Selva: não existe item de selva inicial no Wild Rift — quem faz esse
//   papel é o feitiço Golpear (Smite), obrigatório, que evolui ao longo
//   da partida. O 1º item prioriza limpar campos e gankar.
// - Suporte: item de missão de 500 de ouro logo no início (Escudo
//   Relíquia ou Foice Espectral), que gera a renda do suporte e evolui
//   sozinho ao gerar 750 de ouro. Ocupa um espaço da build: entram 4
//   itens finais em vez de 5, e a economia é de itens de utilidade.
// - Rota solo (Barão/Meio): sustentação e defesa pesam mais, porque não
//   há parceiro de rota para proteger.
// Fontes (conferidas no patch 7.3h): WildRift Alpha (item de suporte, missão de 750) e
// Wild Rift Meta pt-BR (nomes/preços); Smite nas notas do patch 7.3.
export const ROTAS = ["barao", "selva", "meio", "dragao", "suporte"];

const PESO_ROTA = {
  barao: { "assassino-fed": 8, "muito-cc": 5 },
  meio: { "assassino-fed": 8, "muito-ap": 5 },
  selva: { "muito-tank": 5 },
  dragao: { "assassino-fed": 5 },
  suporte: { "muita-cura": 8, "muito-escudo": 5 },
};

/**
 * Item de missão do suporte conforme o estilo do campeão: quem
 * pokeia/pressiona leva Foice Espectral; quem protege leva Escudo
 * Relíquia. Ocupa um espaço da build (4 itens finais, não 5).
 */
export function itemDeSuporte(campeao) {
  // Quem protege de perto (tanque/encantador/lutador) gera ouro executando
  // minions com o Escudo; quem causa dano de longe (poke) usa a Foice.
  const dePerto = ["suporte-tanque", "suporte-encantador", "tanque", "lutador-ad", "lutador-ap"];
  return dePerto.includes(campeao.arquetipo) ? "escudo-reliquia" : "foice-espectral";
}

// A rota escolhida manda no arquétipo (relato 2026-12-23: Seraphine no
// meio contra Galio recebia build de suporte, sem dano). Campeão de
// suporte em rota de farm vira dano/tanque daquela rota; tanque/lutador
// no suporte vira suporte-tanque. Quem é dano de longe (mago, atirador,
// assassino) no suporte mantém o núcleo de dano — é o suporte de poke.
const ARQUETIPO_POR_ROTA = {
  // rota de farm (qualquer uma que não seja suporte)
  farm: {
    "suporte-encantador": "mago-continuo",
    "suporte-tanque": "tanque",
  },
  suporte: {
    tanque: "suporte-tanque",
    "lutador-ad": "suporte-tanque",
    "lutador-ap": "suporte-tanque",
  },
};

/**
 * Campeão como ele joga na rota escolhida: arquétipo, grupo, núcleo,
 * botas e rótulo trocados quando a rota pede outro papel. Sem troca
 * (ou sem dados do arquétipo destino), devolve o campeão original.
 */
export function campeaoNaRota(dados, campeao, rotaId) {
  const destino =
    rotaId === "suporte"
      ? ARQUETIPO_POR_ROTA.suporte[campeao.arquetipo]
      : rotaId && rotaId !== "aram"
        ? ARQUETIPO_POR_ROTA.farm[campeao.arquetipo]
        : null;
  const arquetipo = destino ? dados.arquetipos?.[destino] : null;
  if (!arquetipo?.buildNucleo) return campeao;
  return {
    ...campeao,
    arquetipo: destino,
    arquetipoRotulo: arquetipo.rotulo ?? campeao.arquetipoRotulo,
    grupo: arquetipo.grupo ?? campeao.grupo,
    buildNucleo: [...arquetipo.buildNucleo],
    botasPadrao: arquetipo.botasPadrao ?? campeao.botasPadrao,
    buildOrigem: "arquetipo",
  };
}

function nucleoParaRota(dados, campeao, rotaId) {
  return [...campeaoNaRota(dados, campeao, rotaId).buildNucleo];
}

function ajustesDaRota(dados, campeao, rotaId) {
  const comum = campeao.rotas.includes(rotaId);
  const rotulo = dados.rotas.find((r) => r.id === rotaId)?.rotulo ?? rotaId;
  const ajustes = [];
  if (!comum) {
    ajustes.push(
      `${campeao.nome} não costuma jogar de ${rotulo}: dá para jogar, mas espere trocas mais difíceis no começo e foque em farm seguro.`,
    );
  }
  if (rotaId === "selva") {
    ajustes.push(
      "Na selva não há item inicial de selva para comprar: o Golpear (Smite) faz esse papel. Ele causa dano verdadeiro em monstros, te cura e evolui conforme você limpa campos — sem ele, você não disputa Dragão nem Barão.",
    );
    ajustes.push(
      "Prioridade da selva: fechar o 1º item rápido para limpar campos sem perder vida e aparecer nas rotas. Botas cedo ajudam a chegar nos ganks e objetivos.",
    );
  } else if (rotaId === "suporte") {
    const item = dados.itens[itemDeSuporte(campeao)]?.nome ?? "item de suporte";
    ajustes.push(
      `Comece com o ${item} (500 de ouro): é ele que gera sua renda, porque suporte não farma minions. Ao gerar 750 de ouro com ele, evolui sozinho e passa a dar ouro e atributos por minuto.`,
    );
    ajustes.push(
      "Economia de suporte: menos ouro que as outras rotas, então itens de utilidade (proteger o time) vêm antes de dano. Sentinela de Controle e visão são parte da sua build — compre sempre que voltar à base.",
    );
  } else if (rotaId === "barao" || rotaId === "meio") {
    ajustes.push(
      `Na rota solo (${rotulo}), ninguém te protege: sustentação, defesa e não morrer cedo pesam mais que dano puro. A build prioriza sobreviver à troca.`,
    );
  } else if (rotaId === "dragao") {
    ajustes.push(
      "Na rota do Dragão você joga em dupla com o suporte: foque em farm e dano, e deixe a proteção e a visão para o parceiro de rota.",
    );
  }
  return { id: rotaId, rotulo, comum, ajustes };
}

// Feitiços do ARAM: sem Golpear e sem feitiço de rota. Quem precisa
// entrar na luta (corpo a corpo) usa Bola de Neve para chegar; quem joga
// de longe usa Claridade para não ficar sem mana no poke contínuo.
const ARQUETIPOS_BOLA_DE_NEVE = [
  "assassino-ad", "assassino-ap", "lutador-ad", "lutador-ap",
  "tanque", "suporte-tanque",
];
/**
 * Feitiços do ARAM por estilo: corpo a corpo usa Bola de Neve para
 * chegar na luta; quem joga de longe usa Claridade para sustentar
 * o poke. Flash sempre, para sair do perigo.
 */
export function feiticosAram(campeao) {
  return ARQUETIPOS_BOLA_DE_NEVE.includes(campeao.arquetipo)
    ? ["Flash", "Bola de Neve"]
    : ["Flash", "Claridade"];
}

/**
 * Recomenda a build completa da partida — o coração do app.
 *
 * Como decide, nesta ordem:
 * 1. núcleo do arquétipo (ou específico do campeão), ajustado à rota
 *    (suporte troca um final pelo item de missão; selva prioriza
 *    limpar e gankar; ARAM ignora rota e adversário de rota);
 * 2. problemas da partida, juntando os marcados à mão, os do
 *    adversário de rota, os da composição inimiga e o que falta na
 *    equipe aliada — cada um com sua origem, para a justificativa
 *    dizer de onde veio a resposta;
 * 3. até 4 situacionais, um por problema, na ordem de prioridade
 *    (problema, força na composição, cobertura aliada, rota/modo),
 *    sem repetir item, sem recomendar item nerfado no patch e sem
 *    derrubar o 1º item do núcleo, que é a identidade da build.
 *    A resposta mais urgente entra logo depois das botas.
 *
 * @param {object} dados catálogo do patch (src/data/patch-*.json)
 * @param {object} escolhas campeão, adversário, equipes, modo,
 *   problemas marcados e rota — ids inválidos são ignorados/saneados,
 *   exceto o campeão, que é obrigatório
 * @returns {object} build (ordem de compra, situacionais com
 *   justificativa, botas, runas/feitiços), dicas em linguagem
 *   simples e o contexto (modo, rota, equipes) para a interface
 * @throws {Error} se o campeão não existe no catálogo
 */
export function recomendar(
  dados,
  {
    campeaoId,
    oponenteId = null,
    inimigosIds = [],
    aliadosIds = [],
    modoId = "normal",
    problemasMarcados = [],
    rotaId = null,
  },
) {
  const modo = MODOS_JOGO.find((m) => m.id === modoId) ?? MODOS_JOGO[0];
  const rotaEscolhida =
    rotaId && ROTAS.includes(rotaId) ? rotaId : null; // definida após o campeão
  const campeaoBase = dados.campeoes.find((c) => c.id === campeaoId);
  if (!campeaoBase) throw new Error(`Campeão desconhecido: ${campeaoId}`);
  const ehAram = modo.id === "aram";
  // ARAM não tem rota nem adversário de rota: qualquer rota/oponente que
  // venha de link antigo ou de troca de modo é ignorado aqui (a seleção
  // continua guardada na interface para quando voltar ao Normal/Ranqueada).
  const oponente = !ehAram && oponenteId
    ? dados.campeoes.find((c) => c.id === oponenteId) ?? null
    : null;
  const rota = ehAram ? "aram" : (rotaEscolhida ?? campeaoBase.rotas[0]);
  // Daqui pra baixo vale o campeão como joga nesta rota: núcleo, grupo
  // dos situacionais, botas, runas e dicas seguem o arquétipo da rota.
  const campeao = campeaoNaRota(dados, campeaoBase, rota);
  const infoRota = ehAram
    ? {
        id: "aram",
        rotulo: "ARAM — rota única",
        comum: true,
        ajustes: [
          "No ARAM todo mundo joga na mesma rota e luta em equipe desde o início: a build prioriza poke, sustentação e respostas ao time inimigo inteiro (anti-cura, anti-escudo e contra controle), sem item de missão de suporte nem Golpear.",
        ],
      }
    : ajustesDaRota(dados, campeao, rota);
  // Time inimigo completo: no mapa normal, adversário de rota + resto;
  // no ARAM, os até 5 inimigos escolhidos (sem principal de rota).
  const idsTime = [...new Set(
    (ehAram ? inimigosIds : [oponenteId, ...inimigosIds]).filter(Boolean),
  )].filter((id) => id !== campeaoId).slice(0, 5);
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
  // No ARAM todos os inimigos estão na mesma rota lutando com você, então
  // um campeão só já conta como problema da composição; no mapa normal é
  // preciso o problema se repetir no time.
  const composicao = analisarComposicao(timeInimigo, ehAram ? { limiarMinimo: 1 } : {});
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
    (problemas.get(id) === "oponente" ? 0 : (equipe.ajustesPeso[id] ?? 0)) +
    (modo.id === "aram"
      ? ({ "muita-cura": 15, "muito-escudo": 10, "muito-cc": 5 }[id] ?? 0)
      : (PESO_ROTA[rota]?.[id] ?? 0));
  const ordenados = [...problemas.keys()].sort((a, b) => peso(b) - peso(a));

  let nucleo = nucleoParaRota(dados, campeao, rota);
  // Tormento de Liandry é anti-tanque: o dano dele escala com a vida do
  // alvo. Ele faz parte do núcleo padrão do mago contínuo, mas contra
  // time papel (sem nenhum tanque/vida alta) vira ouro mal gasto cedo —
  // foi o feedback do Dop com Vel'Koz contra Vayne/Kayle/Kha'Zix/Brand/
  // Soraka. Sem tanque conhecido, troca pelo Ápice da Tempestade, que
  // apaga alvo frágil. Se a pessoa marcou "muito tank" à mão, respeita.
  const temTanqueInimigo = timeInimigo.some((c) => c.tracos?.includes("tanque"));
  if (
    nucleo.includes("tormento-de-liandry") &&
    timeInimigo.length > 0 &&
    !temTanqueInimigo &&
    !problemasMarcados.includes("muito-tank")
  ) {
    nucleo = nucleo.map((item) =>
      item === "tormento-de-liandry" ? "apice-da-tempestade" : item,
    );
  }
  const situacionais = [];
  for (const problema of ordenados) {
    if (situacionais.filter((s) => !s.jaNoNucleo).length >= MAX_SITUACIONAIS) break;
    let regra = dados.situacionais[problema]?.[campeao.grupo];
    // Desde o patch 7.3h a Espada do Rei Destruído está buffada para
    // corpo a corpo — para lutador físico contra tanque, ela passa na
    // frente do Clivador Negro. (No 7.3i ela não mudou.)
    if (problema === "muito-tank" && campeao.arquetipo === "lutador-ad") {
      regra = {
        item: "espada-do-rei-destruido",
        justificativa:
          "Contra tanque, dano baseado na vida dele derrete a barra de vida. E a Espada do Rei Destruído está buffada para campeões corpo a corpo como você desde o patch 7.3h.",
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
  const maxFinais = rota === "suporte" ? 4 : 5;
  // Item do núcleo que também é a resposta situacional (ex.: Cajado do
  // Vazio contra o tanque Galio) é intocável igual aos 2 primeiros:
  // situacional novo derruba outro item do núcleo, nunca a resposta.
  const intocaveis = ordenados.length >= 3 ? 1 : 2;
  const protegidos = new Set([
    ...nucleo.slice(0, intocaveis),
    ...situacionais.filter((s) => s.jaNoNucleo).map((s) => s.itemId),
  ]);
  const vagasNucleo = Math.max(
    protegidos.size,
    Math.min(nucleo.length, maxFinais) - novos.length,
  );
  const escolhidos = new Set(nucleo.filter((item) => protegidos.has(item)));
  for (const item of nucleo) {
    if (escolhidos.size >= vagasNucleo) break;
    escolhidos.add(item);
  }
  const nucleoMantido = nucleo.filter((item) => escolhidos.has(item));
  // Ordem de compra adaptada, não só a lista final: a resposta ao
  // problema mais urgente entra logo depois das botas (2º item), a
  // segunda depois do 2º item do núcleo, e item do núcleo que já é a
  // resposta (Cajado do Vazio, Lembranças de Dominik) também antecipa.
  // Sem isso a build parecia sempre a mesma até o 4º item.
  const respostas = situacionais.map((s) => s.itemId);
  const restoNucleo = nucleoMantido.filter((item) => !respostas.includes(item));
  const fila = [];
  if (restoNucleo.length) fila.push(restoNucleo.shift());
  if (respostas.length) fila.push(respostas.shift());
  if (restoNucleo.length) fila.push(restoNucleo.shift());
  if (respostas.length) fila.push(respostas.shift());
  fila.push(...respostas, ...restoNucleo);
  const itensFinais = [...new Set(fila)].slice(0, maxFinais);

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
    ...(rota === "suporte"
      ? [{ itemId: itemDeSuporte(campeao), etapa: "Item de suporte" }]
      : []),
    { itemId: itensFinais[0], etapa: "1º item" },
    { itemId: botasId, etapa: "Botas" },
    ...itensFinais.slice(1).map((itemId, i) => ({ itemId, etapa: `${i + 2}º item` })),
  ].map((passo) => {
    const situacional =
      situacionais.find((s) => s.itemId === passo.itemId) ?? null;
    const explicacao = dados.itens[passo.itemId]?.explicacao ?? "";
    return {
      ...passo,
      nome: dados.itens[passo.itemId]?.nome ?? passo.itemId,
      explicacao,
      // A razão viaja junto do item, pareada pela regra que o
      // escolheu: quem exibe ou explica nunca precisa (nem pode)
      // inventar um porquê nem pegar o porquê de outro item.
      motivo: situacional?.justificativa ?? explicacao,
      preco: dados.itens[passo.itemId]?.preco ?? null,
      balanceamento: dados.itens[passo.itemId]?.balanceamento ?? null,
      situacional,
    };
  });

  const precosConhecidos = ordemCompra.filter((p) => p.preco != null);
  const totalBuild = precosConhecidos.reduce((soma, p) => soma + p.preco, 0);
  const itensSemPreco = ordemCompra.length - precosConhecidos.length;

  const rotaGuia = rota;
  const guiaRota = modo.id === "aram"
    ? {
        rotaId: "aram",
        rotulo: "ARAM — uma rota só",
        avancar:
          "Avance junto com o time depois de desgastar o inimigo de longe (poke). Sozinha na frente, você vira alvo fácil.",
        recuar:
          "Não conte com voltar à base para se curar: use as relíquias de cura da rota e compre itens quando morrer. Com pouca vida, fique atrás e cause dano de longe.",
        objetivos: [
          "Relíquias de cura",
          "Primeira torre",
          "Lutas em grupo com o time todo junto",
        ],
        dica: "Escolha augments que combinam com sua build (dano, sustentação ou proteção) e feche itens rápido: o ouro vem acelerado neste modo.",
      }
    : dados.guiasRota?.[rotaGuia]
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
    rota: infoRota,
    totalBuild,
    itensSemPreco,
    guiaRota,
    situacionais,
    modo: { id: modo.id, rotulo: modo.rotulo, descricao: modo.descricao, temBan: modo.temBan },
    bans: {
      temBan: modo.temBan,
      sugestoes: ehAram
        ? []
        : sugerirBans(dados, campeao, {
            rotaId: rotaGuia,
            excluirIds: [...idsAliados, ...idsTime],
          }),
      explicacao: modo.temBan
        ? "Sugestão pelos traços de quem mais pune seu tipo de campeão, sua rota e buffs do patch — não é estatística de counter."
        : modo.id === "aram"
          ? "ARAM não tem ban nem escolha de campeão: ele vem aleatório (com rerolls). Foque em montar a build do que cair para você."
          : "Partida normal não tem ban. Estes são os counters para ficar de olho se aparecerem contra você.",
    },
    dicas: dicasPara(dados, campeao, oponente, composicao, equipe, modo, infoRota),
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
          // A rota manda nos feitiços: selva exige Golpear; suporte troca
          // o feitiço de rota solo por proteção/pressão na dupla.
          feiticos:
            ehAram
              ? feiticosAram(campeao)
              : rota === "selva"
              ? ["Golpear (Smite)", "Flash"]
              : rota === "suporte"
                ? ["Flash", itemDeSuporte(campeao) === "foice-espectral" ? "Incendiar" : "Exaustão"]
                : dados.arquetipos[campeao.arquetipo].feiticos ?? [],
          motivo:
            ehAram
              ? (feiticosAram(campeao)[1] === "Bola de Neve"
                  ? "Flash para sair do perigo; Bola de Neve é o feitiço do ARAM para você, que luta de perto, chegar no time inimigo sem atravessar a rota toda a pé."
                  : "Flash para sair do perigo; Claridade devolve mana para você e aliados próximos — no ARAM, quem joga de longe gasta mana o tempo todo no poke.")
              : rota === "selva"
              ? "Golpear (Smite) é obrigatório na selva: garante os monstros grandes e os objetivos (Dragão, Arauto, Barão) e evolui ao limpar campos. Flash para entrar e sair das lutas."
              : rota === "suporte"
                ? itemDeSuporte(campeao) === "foice-espectral"
                  ? "Flash para se posicionar; Incendiar pressiona a dupla inimiga e corta a cura dela na troca."
                  : "Flash para se posicionar; Exaustão enfraquece quem pular no seu atirador e salva a troca."
                : dados.arquetipos[campeao.arquetipo].feiticosMotivo ?? "",
          ordemHabilidades: dados.arquetipos[campeao.arquetipo].ordemHabilidades ?? "",
          origem: "arquétipo — a validar no cliente",
          modoNota: ehAram
            ? "Feitiços do modo ARAM: nada de Golpear (Smite) nem feitiço de rota — é luta em equipe na rota única desde o início."
            : "",
        }
      : null,
  };
}

// Dicas em linguagem simples que acompanham a build: ordem de
// compra, origem da build (arquétipo x específica), balanceamento
// do patch, leitura do adversário/composição/equipe e nota do modo.
// Separado de recomendar() para a regra de itens não se misturar
// com o texto que a iniciante lê.
function dicasPara(dados, campeao, oponente, composicao = { problemas: [] }, equipe = null, modo = null, infoRota = null) {
  const dicas = [
    "Compre na ordem mostrada: o 1º item é o coração da build e o item situacional vem cedo, para responder ao problema antes que ele decida a partida.",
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
      modo?.id === "aram"
        ? `Na rota única do ARAM, ${p.fontes.join(", ")} trazem ${rotuloProblema(dados, p.id).toLowerCase()} para toda luta em equipe. Por isso a build responde a isso.`
        : `Time inimigo inteiro: ${p.fontes.join(", ")} trazem ${rotuloProblema(dados, p.id).toLowerCase()}. Por isso a build responde a isso mesmo fora da sua rota.`,
    );
  }
  if (modo?.id === "aram") {
    dicas.push(
      "ARAM: luta em equipe o tempo todo numa rota só. Sustentação (cura/escudo) e anti-cura valem mais que no mapa normal, e item fechado rápido vale ouro.",
    );
    dicas.push(
      "ARAM: desgastem de longe antes de entrar; quem entra primeiro sem o time junto costuma morrer de graça.",
    );
  } else if (modo?.id === "ranqueada") {
    dicas.push(
      "Ranqueada: no draft, bane pensando no seu campeão e jogue com quem você já conhece — não é hora de testar campeão novo.",
    );
  } else if (modo?.id === "normal") {
    dicas.push(
      "Partida normal é para treinar sem medo de perder ponto: teste a build e repare no que funcionou.",
    );
  }
  if (infoRota && modo?.id !== "aram") {
    for (const ajuste of infoRota.ajustes) dicas.push(`Sua rota (${infoRota.rotulo}): ${ajuste}`);
  }
  for (const o of (equipe?.observacoes ?? []).slice(0, 2)) {
    dicas.push(`Sua equipe — ${o.titulo.toLowerCase()}: ${o.texto}`);
  }
  return dicas;
}

function rotuloProblema(dados, id) {
  return dados.problemas.find((p) => p.id === id)?.rotulo ?? id;
}
