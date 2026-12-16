// Melhorias de experiência do BuildCerta WR — lógica pura e testável:
// apelidos de campeões, ordenação por recentes/favoritos, glossário,
// frases prontas, temporizadores de objetivos e progresso de compra.

export const normalizarTexto = (texto) =>
  String(texto ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

// Apelidos comuns (pt-BR/EN) por id de campeão. Só apelidos reconhecíveis:
// nada de abreviação genérica que possa casar com vários campeões.
export const APELIDOS = {
  "miss-fortune": ["mf", "miss", "fortune", "capita", "capitã"],
  amumu: ["mumu", "mumia", "múmia"],
  ahri: ["gata", "raposa", "fox"],
  ashe: ["arqueira", "gelo"],
  blitzcrank: ["blitz", "robo", "robô", "gancho"],
  brand: ["fogo"],
  caitlyn: ["cait", "xerife", "sniper"],
  "cho-gath": ["cho", "chogath"],
  "dr-mundo": ["mundo", "doutor"],
  evelynn: ["eve", "evelyn"],
  ezreal: ["ez"],
  fiddlesticks: ["fiddle", "fidd", "espantalho"],
  fiora: ["esgrimista"],
  galio: ["gargula", "gárgula"],
  garen: ["demacia"],
  heimerdinger: ["heimer", "cientista"],
  "jarvan-iv": ["jarvan", "j4", "principe", "príncipe"],
  "kai-sa": ["kaisa", "kai sa"],
  "k-sante": ["ksante", "k sante"],
  kassadin: ["kass", "kassa"],
  katarina: ["kata", "kat"],
  kayle: ["anjo"],
  "kha-zix": ["khazix", "kha zix", "louva deus"],
  "kog-maw": ["kog", "kogmaw"],
  "lee-sin": ["lee", "monge", "cego"],
  leona: ["sol", "solar"],
  lulu: ["fada"],
  lux: ["luz"],
  malphite: ["malph", "pedra", "rocha"],
  "master-yi": ["yi", "master", "mestre yi"],
  mordekaiser: ["morde", "mord"],
  morgana: ["morg", "anjo caido", "anjo caído"],
  nasus: ["cachorro", "dogao", "dogão", "susan"],
  nautilus: ["naut", "ancora", "âncora"],
  nocturne: ["noc", "pesadelo"],
  "nunu-willump": ["nunu", "willump", "yeti"],
  ornn: ["carneiro", "ferreiro"],
  pantheon: ["panth", "panteao", "panteão"],
  pyke: ["afogado"],
  rammus: ["tatu", "ok"],
  "rek-sai": ["reksai", "rek sai", "rainha"],
  renekton: ["rene", "jacare", "jacaré", "crocodilo"],
  rengar: ["gato", "leao", "leão"],
  rumble: ["yordle"],
  samira: ["rosa do deserto"],
  seraphine: ["sera", "cantora"],
  shyvana: ["dragao", "dragão", "shy"],
  singed: ["quimico", "químico"],
  soraka: ["sora", "cabra", "unicornio", "unicórnio"],
  swain: ["corvo", "general"],
  teemo: ["capeta", "diabinho", "cogumelo"],
  thresh: ["gancho", "lanterna", "ceifador"],
  tristana: ["trist", "tristy"],
  tryndamere: ["trynda", "barbaro", "bárbaro"],
  "twisted-fate": ["tf", "twisted", "cartas", "cigano"],
  "vel-koz": ["velkoz", "vel koz", "olho"],
  viego: ["rei arruinado"],
  vladimir: ["vlad", "vampiro"],
  volibear: ["voli", "urso"],
  warwick: ["ww", "lobo"],
  wukong: ["macaco", "kong"],
  "xin-zhao": ["xin", "zhao"],
  yasuo: ["yas", "samurai", "hasaki"],
  yuumi: ["gata", "gatinha", "livro"],
  zed: ["ninja", "sombra"],
  ziggs: ["bomba"],
  zilean: ["zil", "velho", "relogio", "relógio"],
  zyra: ["planta"],
  aatrox: ["darkin"],
  akali: ["ninja"],
  alistar: ["vaca", "touro", "ali"],
  annie: ["tibbers", "ursinho"],
  "aurelion-sol": ["aurelion", "asol", "dragao estelar"],
  bard: ["bardo", "sinos"],
  braum: ["bigode", "escudo"],
  darius: ["dunk"],
  diana: ["lua"],
  draven: ["dravenn"],
  ekko: ["tempo"],
  gnar: ["dinossauro"],
  gragas: ["barril", "bebado", "bêbado"],
  graves: ["espingarda"],
  gwen: ["tesoura", "boneca"],
  irelia: ["ire", "laminas", "lâminas"],
  janna: ["vento"],
  jax: ["poste", "lampiao", "lampião"],
  jhin: ["quatro", "artista"],
  jinx: ["maluca", "pow pow"],
  kalista: ["lanca", "lança"],
  karma: ["karmaa"],
  kayn: ["rhaast", "foice"],
  kennen: ["pikachu", "rato"],
  kindred: ["ovelha", "lobo e ovelha"],
  lillia: ["cerva", "corca", "corça"],
  lissandra: ["gelo", "bruxa do gelo"],
  lucian: ["luc", "pistoleiro"],
  maokai: ["arvore", "árvore"],
  nami: ["sereia", "peixe"],
  nidalee: ["nida", "onca", "onça", "puma"],
  nilah: ["chicote"],
  olaf: ["viking", "machado"],
  orianna: ["bola", "robo", "robô"],
  poppy: ["martelo"],
  rakan: ["passaro", "pássaro"],
  rell: ["cavalo"],
  riven: ["rivenn", "espada quebrada"],
  ryze: ["careca", "mago azul"],
  senna: ["canhao", "canhão"],
  sett: ["chefe", "soco"],
  shen: ["ninja", "ult global"],
  sion: ["zumbi"],
  sivir: ["bumerangue"],
  skarner: ["escorpiao", "escorpião"],
  smolder: ["dragaozinho", "dragãozinho"],
  sona: ["musica", "música", "harpa"],
  sylas: ["correntes"],
  syndra: ["esferas"],
  taliyah: ["pedra", "tecedeira"],
  talon: ["lamina", "lâmina"],
  urgot: ["caranguejo"],
  varus: ["arco", "flecha"],
  vayne: ["cacadora", "caçadora"],
  veigar: ["mago malvado", "gaiola"],
  vex: ["sombra", "triste"],
  vi: ["punho", "policial"],
  xayah: ["passaro", "pássaro", "penas"],
  yone: ["irmao do yasuo", "irmão do yasuo"],
  zeri: ["raio", "eletrica", "elétrica"],
  zoe: ["bolha", "sono"],
  ambessa: ["general", "mae da mel", "mãe da mel"],
  aurora: ["coelha", "espirito", "espírito"],
  mel: ["reflete", "escudo de luz"],
  milio: ["menino do fogo"],
  norra: ["gata", "mae da yuumi", "mãe da yuumi"],
  yunara: ["ioniana"],
  akshan: ["gancho", "ressuscita"],
  camille: ["tesoura", "pernas de tesoura"],
  hwei: ["pintor", "artista"],
  jayce: ["martelo", "canhao", "canhão"],
};

// Um campeão casa com a busca se o termo aparece no nome ou num apelido.
// Termos curtos (1-2 letras) só casam apelido exato ou início do nome,
// para "mf" achar Miss Fortune sem trazer meio elenco junto.
export function campeaoCasaBusca(campeao, termoBruto) {
  const termo = normalizarTexto(termoBruto);
  if (!termo) return true;
  const nome = normalizarTexto(campeao.nome);
  if (nome.includes(termo)) return true;
  const apelidos = (APELIDOS[campeao.id] ?? []).map(normalizarTexto);
  if (termo.length <= 2) return apelidos.includes(termo);
  return apelidos.some((a) => a.includes(termo) || termo.includes(a));
}

export function buscarCampeoes(campeoes, termoBruto) {
  const termo = normalizarTexto(termoBruto);
  if (!termo) return [...campeoes];
  const exatos = [];
  const resto = [];
  for (const c of campeoes) {
    if (!campeaoCasaBusca(c, termo)) continue;
    const nome = normalizarTexto(c.nome);
    const apelidoExato = (APELIDOS[c.id] ?? []).some(
      (a) => normalizarTexto(a) === termo,
    );
    if (nome === termo || nome.startsWith(termo) || apelidoExato) exatos.push(c);
    else resto.push(c);
  }
  return [...exatos, ...resto];
}

// Recentes e favoritos primeiro (na ordem em que foram usados), resto na
// ordem original. idsPrioritarios: lista de ids, mais recente primeiro.
export function ordenarPorUso(campeoes, idsPrioritarios = []) {
  const posicao = new Map();
  idsPrioritarios.forEach((id, i) => {
    if (!posicao.has(id)) posicao.set(id, i);
  });
  return [...campeoes].sort((a, b) => {
    const pa = posicao.has(a.id) ? posicao.get(a.id) : Infinity;
    const pb = posicao.has(b.id) ? posicao.get(b.id) : Infinity;
    return pa - pb;
  });
}

export function registrarUso(ids, id, limite = 12) {
  if (!id) return ids;
  return [id, ...ids.filter((x) => x !== id)].slice(0, limite);
}

// Glossário em linguagem simples. As chaves são os termos como aparecem
// nos textos do app; a interface torna-os tocáveis.
export const GLOSSARIO = [
  { termo: "CC", definicao: "Controle de grupo: efeitos que travam você (stun, enraizamento, lentidão forte). Enquanto dura, você não consegue agir direito." },
  { termo: "poke", definicao: "Machucar o inimigo de longe, aos poucos, antes da luta começar — como ficar cutucando sem entrar de perto." },
  { termo: "farm", definicao: "Matar minions e monstros para ganhar ouro e experiência. Farmar bem é o que paga seus itens." },
  { termo: "burst", definicao: "Dano explosivo: muito dano em poucos segundos, capaz de apagar um alvo frágil antes dele reagir." },
  { termo: "anti-cura", definicao: "Item que aplica Feridas Dolorosas e corta a cura inimiga pela metade. Contra time que cura muito, um por time basta." },
  { termo: "AP", definicao: "Poder de habilidade: o atributo que aumenta o dano das magias. Quem builda AP causa dano mágico." },
  { termo: "AD", definicao: "Dano de ataque: o atributo que aumenta o dano dos ataques básicos e de muitas habilidades físicas." },
  { termo: "tank", definicao: "Quem aguenta muito dano na frente do time, protegendo os aliados frágeis atrás." },
  { termo: "tanque", definicao: "Quem aguenta muito dano na frente do time, protegendo os aliados frágeis atrás." },
  { termo: "gank", definicao: "Visita surpresa a uma rota para tentar matar o inimigo com vantagem de número — geralmente quem faz é o caçador (selva)." },
  { termo: "lane", definicao: "A rota onde você joga a fase inicial da partida (Barão, Meio ou Dragão)." },
  { termo: "penetração", definicao: "Ignorar parte da defesa inimiga (armadura ou resistência mágica). Vale muito contra quem comprou defesa." },
  { termo: "armadura", definicao: "Defesa contra dano físico. Quanto mais armadura, menos dano físico você recebe." },
  { termo: "resistência mágica", definicao: "Defesa contra dano mágico (magias). Quanto mais, menos dano de magia você recebe." },
  { termo: "tenacidade", definicao: "Faz os controles (CC) durarem menos tempo em você: você sai do stun/enraizamento mais rápido." },
  { termo: "escudo", definicao: "Vida temporária extra que absorve dano antes da sua vida de verdade. Some depois de alguns segundos." },
  { termo: "sustentação", definicao: "Capacidade de recuperar vida (cura, roubo de vida) e continuar lutando sem voltar à base." },
  { termo: "roubo de vida", definicao: "Você se cura com uma parte do dano que causa nos ataques básicos." },
  { termo: "wave", definicao: "O grupo de minions que avança pela rota. Controlar a wave é decidir onde os minions se encontram." },
  { termo: "minions", definicao: "Os soldadinhos que avançam pelas rotas. Matar o último golpe (last hit) deles dá o ouro do farm." },
  { termo: "objetivo", definicao: "Monstro ou estrutura importante que dá vantagem ao time: Dragão, Arauto, Barão e torres." },
  { termo: "sentinela", definicao: "Item de visão que revela uma área do mapa por um tempo. Ver o inimigo chegando evita morte boba." },
  { termo: "ward", definicao: "O mesmo que sentinela: visão colocada no mapa para enxergar o inimigo se aproximando." },
  { termo: "build", definicao: "O conjunto de itens que você compra na partida, na ordem pensada para o seu campeão e o time inimigo." },
  { termo: "item situacional", definicao: "Item de resposta a um problema específico da partida (muita cura, muito tanque…). Se o problema some, ele perde o sentido." },
  { termo: "núcleo", definicao: "Os itens principais da build do seu campeão — os que você compra quase toda partida, independente do inimigo." },
  { termo: "cooldown", definicao: "Tempo de recarga: quanto uma habilidade demora para poder ser usada de novo." },
  { termo: "ult", definicao: "A habilidade suprema (a mais forte) do campeão, liberada no nível 5 no Wild Rift." },
  { termo: "kit", definicao: "O conjunto de habilidades do campeão: o que ele sabe fazer na partida." },
  { termo: "matchup", definicao: "O confronto direto entre dois campeões na mesma rota: quem tem vantagem sobre quem." },
  { termo: "buff", definicao: "Melhoria: pode ser o bônus de um monstro da selva ou um fortalecimento do campeão/item numa atualização." },
  { termo: "nerf", definicao: "Enfraquecimento de um campeão ou item numa atualização do jogo." },
  { termo: "patch", definicao: "A versão/atualização atual do jogo. A cada patch, campeões e itens podem ficar mais fortes ou fracos." },
  { termo: "draft", definicao: "A fase de escolha da ranqueada: os times banem e escolhem campeões em turnos." },
  { termo: "ban", definicao: "Banir: tirar um campeão da partida na fase de escolha, para ninguém poder jogar com ele." },
  { termo: "counter", definicao: "Campeão que naturalmente leva vantagem contra outro pelo estilo de jogo." },
  { termo: "recall", definicao: "Voltar à base para se curar e comprar itens (o botão de retorno). Leva alguns segundos e pode ser interrompido." },
  { termo: "base", definicao: "A área inicial do seu time, onde você se cura rápido e abre a loja." },
  { termo: "loja", definicao: "Onde você compra itens com o ouro do farm — só dá para comprar na base (ou morto, esperando renascer)." },
  { termo: "smite", definicao: "Golpear: feitiço do caçador que causa dano verdadeiro em monstros e garante Dragão/Barão. Obrigatório na selva." },
  { termo: "golpear", definicao: "Feitiço do caçador (Smite): dano verdadeiro em monstros para garantir objetivos. Obrigatório na selva." },
  { termo: "flash", definicao: "Feitiço que teleporta seu campeão um passinho na direção escolhida: serve para fugir ou alcançar." },
  { termo: "augment", definicao: "Melhoria especial do modo ARAM (AAA): você escolhe bônus que mudam como seu campeão luta." },
  { termo: "roaming", definicao: "Sair da sua rota para ajudar outra. Suporte e meio fazem muito isso quando a rota está tranquila." },
  { termo: "split", definicao: "Empurrar uma rota lateral sozinha enquanto o time pressiona outro lado, obrigando o inimigo a se dividir." },
  { termo: "engage", definicao: "Começar a luta: avançar e travar o inimigo para o time entrar junto." },
  { termo: "disengage", definicao: "Encerrar/recuar de uma luta que está ruim, afastando o inimigo para o time sair vivo." },
  { termo: "peel", definicao: "Proteger o aliado frágil afastando quem pula nele — trabalho clássico do suporte." },
  { termo: "dive", definicao: "Atacar o inimigo embaixo da torre dele, aguentando os tiros da torre por alguns segundos." },
  { termo: "torre", definicao: "Estrutura que defende a rota e atira muito forte em quem entra no alcance sem minions na frente." },
  { termo: "inibidor", definicao: "Estrutura no fim da rota: ao derrubar, seu time passa a gerar superminions fortes naquela rota." },
  { termo: "superminion", definicao: "Minion gigante e forte que aparece depois que o inibidor inimigo cai." },
  { termo: "nexus", definicao: "O cristal principal da base. Destruir o Nexus inimigo vence a partida." },
  { termo: "first blood", definicao: "A primeira morte da partida — dá ouro extra para quem consegue." },
  { termo: "fed", definicao: "Campeão 'alimentado': pegou muitas mortes/ouro e está bem mais forte que os outros." },
  { termo: "snowball", definicao: "Efeito bola de neve: uma vantagem pequena vira vantagem enorme se o time souber aproveitar." },
  { termo: "kite", definicao: "Atacar andando para trás, mantendo distância de quem quer chegar perto de você." },
  { termo: "last hit", definicao: "Dar o golpe final no minion: é isso que garante o ouro do farm." },
  { termo: "visão", definicao: "Informação do mapa: sentinelas e posicionamento para saber onde o inimigo está." },
  { termo: "rotação", definicao: "Mover-se pelo mapa em grupo para pegar objetivo ou ajudar outra rota no momento certo." },
  { termo: "prioridade", definicao: "Quem consegue sair da rota primeiro (porque empurrou os minions) e chegar antes no objetivo." },
  { termo: "troca", definicao: "O embate curto de dano entre você e o adversário de rota. Troca boa é sair com mais vida que ele." },
  { termo: "all-in", definicao: "Ir para cima com tudo para tentar matar: usa todas as habilidades de uma vez." },
  { termo: "scaling", definicao: "Quanto o campeão fica forte conforme a partida avança e ele fecha itens/níveis." },
  { termo: "power spike", definicao: "Momento em que o campeão fica muito mais forte de repente (fechou um item, pegou a ult…). Hora de lutar." },
  { termo: "fechou o item", definicao: "Completou a compra do item inteiro (não só um componente). É quando o poder dele aparece de verdade." },
  { termo: "componente", definicao: "Pedaço menor e mais barato de um item grande. Você compra os componentes e depois completa o item." },
  { termo: "ouro", definicao: "A moeda da partida: vem de farm, mortes e objetivos, e paga seus itens na loja." },
  { termo: "nível", definicao: "Seu campeão sobe de nível ganhando experiência: fica mais forte e libera habilidades (ult no nível 5)." },
  { termo: "experiência", definicao: "O que faz seu campeão subir de nível: vem de minions e monstros morrendo perto de você." },
  { termo: "runas", definicao: "Bônus escolhidos antes da partida que combinam com o estilo do campeão (dano, defesa, velocidade…)." },
  { termo: "feitiços", definicao: "Dois poderes extras escolhidos antes da partida, como Flash e Golpear." },
  { termo: "arquétipo", definicao: "O tipo/estilo do campeão: atirador, mago, tanque, assassino… Define o tipo de build que ele usa." },
  { termo: "atirador", definicao: "Campeão de dano à distância com ataques básicos (ADC): frágil, mas derrete o time inimigo de trás." },
  { termo: "assassino", definicao: "Campeão que apaga alvo frágil muito rápido e sai — péssimo em luta longa de frente." },
  { termo: "mago", definicao: "Campeão de dano mágico pelas habilidades: forte de longe, frágil de perto." },
  { termo: "lutador", definicao: "Campeão corpo a corpo que aguenta dano e causa dano ao mesmo tempo." },
  { termo: "suporte", definicao: "Quem protege e ajuda o time (visão, escudo, controle) em vez de focar em farm e dano." },
  { termo: "caçador", definicao: "Quem joga na selva: farma monstros, ajuda as rotas (gank) e garante os objetivos com o Golpear." },
  { termo: "selva", definicao: "A área entre as rotas, cheia de monstros. Quem joga nela é o caçador, com o feitiço Golpear." },
  { termo: "crítico", definicao: "Ataque básico com chance de causar dano extra grande. Atiradores buildam muito disso." },
  { termo: "velocidade de ataque", definicao: "Quantas vezes por segundo seu campeão bate com o ataque básico." },
  { termo: "vampirismo", definicao: "Curar-se com parte de todo o dano que você causa (habilidades e ataques)." },
  { termo: "feridas dolorosas", definicao: "Efeito do item anti-cura: corta a cura e a regeneração do inimigo pela metade." },
  { termo: "stun", definicao: "Atordoamento: você fica parado sem conseguir agir por um tempo curto." },
  { termo: "enraizamento", definicao: "Você fica preso no lugar (não anda), mas ainda pode atacar e usar algumas habilidades." },
  { termo: "lentidão", definicao: "Efeito que reduz sua velocidade de movimento por alguns segundos." },
  { termo: "silêncio", definicao: "Efeito que impede usar habilidades por um tempo curto (ataque básico ainda funciona)." },
  { termo: "charme", definicao: "Efeito que faz seu campeão andar em direção a quem usou, sem você controlar." },
  { termo: "medo", definicao: "Efeito que faz seu campeão fugir sem controle por um tempo curto." },
  { termo: "invisível", definicao: "Campeão que some da visão inimiga por um tempo: sentinela e cuidado redobrado." },
  { termo: "teleporte", definicao: "Feitiço que leva seu campeão a uma estrutura aliada depois de alguns segundos de canalização." },
  { termo: "exaustão", definicao: "Feitiço que enfraquece um inimigo: ele causa menos dano e anda mais devagar por alguns segundos." },
  { termo: "incendiar", definicao: "Feitiço que queima um inimigo ao longo do tempo e corta a cura dele — bom para finalizar e contra cura." },
  { termo: "barreira", definicao: "Feitiço que dá um escudo rápido para sobreviver a um burst." },
  { termo: "curar", definicao: "Feitiço que cura você e um aliado próximo, com um impulso de velocidade." },
  { termo: "fantasma", definicao: "Feitiço que aumenta sua velocidade e deixa atravessar minions por alguns segundos." },
];

export function definicaoTermo(termo) {
  const alvo = normalizarTexto(termo);
  return GLOSSARIO.find((g) => normalizarTexto(g.termo) === alvo) ?? null;
}

// Frases curtas e educadas para colar no chat do jogo.
export const FRASES_CHAT = [
  { id: "ajuda-rota", categoria: "Pedir ajuda", texto: "Preciso de ajuda na minha rota, por favor 🙏" },
  { id: "recuar", categoria: "Recuar", texto: "Recua, recua! Não dá essa luta agora." },
  { id: "objetivo", categoria: "Objetivo", texto: "Vamos agrupar no objetivo? Chego já." },
  { id: "dragao", categoria: "Objetivo", texto: "Dragão em breve — empurra a rota e vem comigo." },
  { id: "barao", categoria: "Objetivo", texto: "Barão agora? Time junto e visão primeiro." },
  { id: "sem-ult", categoria: "Avisos", texto: "Estou sem ult, espera um pouco pra lutar." },
  { id: "sem-flash", categoria: "Avisos", texto: "O inimigo da minha rota gastou o Flash." },
  { id: "inimigo-sumiu", categoria: "Avisos", texto: "Inimigo da minha rota sumiu, cuidado nas outras rotas!" },
  { id: "voltando-base", categoria: "Avisos", texto: "Vou voltar à base comprar item, já volto." },
  { id: "espera-item", categoria: "Objetivo", texto: "Espera eu fechar o item antes de lutar, por favor." },
  { id: "boa", categoria: "Time", texto: "Boa, time! Vamos continuar assim 💜" },
  { id: "desculpa", categoria: "Time", texto: "Foi mal, errei ali. Vou jogar mais seguro." },
  { id: "iniciante", categoria: "Time", texto: "Sou iniciante, qualquer dica ajuda. Obrigada!" },
  { id: "foco", categoria: "Luta", texto: "Foca o alvo frágil deles primeiro, por favor." },
  { id: "protege", categoria: "Luta", texto: "Me protege na luta que eu causo o dano de trás." },
  { id: "visao", categoria: "Objetivo", texto: "Coloca visão no rio antes do objetivo, por favor." },
];

// Temporizadores de objetivos. As fontes recentes divergem (guias antigos
// citam Dragão 4:00/Barão 10:00; referências de 2026 citam 6:00/11:00),
// então os tempos são editáveis e a interface avisa para conferir no jogo.
export const OBJETIVOS = [
  {
    id: "dragao",
    rotulo: "Dragão",
    primeiroSegundos: 6 * 60,
    respawnSegundos: 4 * 60 + 30,
    dica: "Chegue 30s antes, com a rota do Dragão empurrada e visão no rio.",
  },
  {
    id: "arauto",
    rotulo: "Arauto",
    primeiroSegundos: 6 * 60,
    respawnSegundos: null,
    dica: "Aparece no fosso do Barão; solte perto de uma torre para derrubar rápido.",
  },
  {
    id: "barao",
    rotulo: "Barão",
    primeiroSegundos: 11 * 60,
    respawnSegundos: 3 * 60 + 30,
    dica: "Só comece com o time junto, visão ao redor e rota lateral empurrada.",
  },
];

export function formatarTempo(segundos) {
  const total = Math.max(0, Math.round(segundos));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

// Progresso da compra: itens marcados como comprados, próximo da ordem.
export function progressoCompra(ordemCompra, compradosIds = []) {
  const comprados = new Set(compradosIds);
  const total = ordemCompra.length;
  const feitos = ordemCompra.filter((p) => comprados.has(p.itemId)).length;
  const proximo = ordemCompra.find((p) => !comprados.has(p.itemId)) ?? null;
  const gasto = ordemCompra
    .filter((p) => comprados.has(p.itemId) && p.preco != null)
    .reduce((soma, p) => soma + p.preco, 0);
  return {
    total,
    feitos,
    proximo,
    gasto,
    completo: total > 0 && feitos === total,
    percentual: total ? Math.round((feitos / total) * 100) : 0,
  };
}

// Exemplo concreto de "por que esse item" ligado ao matchup/equipes.
export function exemploDoItem(passo, { campeao, oponente, aliados = [], inimigos = [] } = {}) {
  if (!passo) return "";
  const situacional = passo.situacional;
  if (situacional) {
    const problema = situacional.problema;
    if (situacional.origem === "oponente" && oponente) {
      const exemplos = {
        "muita-cura": `Exemplo: ${oponente.nome} se cura na troca com você — com ${passo.nome}, essa cura cai pela metade e sua troca passa a valer a pena.`,
        "muito-escudo": `Exemplo: quando ${oponente.nome} levantar o escudo, ${passo.nome} reduz essa proteção em vez de você bater numa parede.`,
        "muito-tank": `Exemplo: ${oponente.nome} aguenta seu dano de frente — ${passo.nome} faz seu dano atravessar a defesa dele.`,
        "muito-cc": `Exemplo: se ${oponente.nome} te travar, ${passo.nome} te solta mais rápido para você sair viva da troca.`,
        "muito-ap": `Exemplo: a magia de ${oponente.nome} dói menos com ${passo.nome} — você sobrevive ao combo e responde.`,
        "assassino-fed": `Exemplo: quando ${oponente.nome} pular em você, ${passo.nome} compra os segundos que seu time precisa para te salvar.`,
      };
      return exemplos[problema] ?? "";
    }
    if (situacional.origem === "composicao" && inimigos.length > 1) {
      return `Exemplo: numa luta com ${inimigos.map((i) => i.nome).join(", ")} juntos, ${passo.nome} responde ao problema que o time inteiro traz — não só ao da sua rota.`;
    }
    if (situacional.origem === "equipe" && aliados.length > 0) {
      return `Exemplo: seu time (${[campeao?.nome, ...aliados.map((a) => a.nome)].filter(Boolean).join(", ")}) causa dano de um tipo só — ${passo.nome} impede o inimigo de anular vocês com uma defesa só.`;
    }
    return `Exemplo: nesta partida o problema é ${situacional.rotuloProblema.toLowerCase()} — ${passo.nome} é a resposta direta a isso.`;
  }
  if (passo.etapa === "Item de suporte") {
    return `Exemplo: sem farmar minions, é ${passo.nome} que paga seus próximos itens — por isso ele vem antes de tudo.`;
  }
  if (passo.etapa === "Botas") {
    return `Exemplo: com ${passo.nome} você chega antes nas lutas e foge de quem quer te pegar na rota.`;
  }
  if (oponente) {
    return `Exemplo: contra ${oponente.nome}, ${passo.nome} é parte do coração da build de ${campeao?.nome ?? "você"} — feche ele antes de inventar desvio.`;
  }
  return `Exemplo: ${passo.nome} é item do coração da build de ${campeao?.nome ?? "você"} — feche na ordem para sentir o salto de força.`;
}
