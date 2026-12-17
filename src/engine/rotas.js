// Tutorial de rotas do BuildCerta WR (ideia da Manu, aprovada pela Larissa
// em 2026-12-17).
//
// Conteúdo original, em linguagem simples para quem está começando: para
// cada uma das 5 rotas, o passo a passo da partida — onde começar, o que
// fazer na rota, quando sair para ajudar o time, os objetivos grandes
// (dragão, arauto e barão), o que fazer depois de derrubar a torre, os
// erros mais comuns de iniciante e um checklist rápido.
//
// Sem cronômetro de objetivo: só orientação ("quando o dragão estiver
// para nascer, esteja por perto"), do jeito que a Larissa pediu.
// O mapa é um desenho esquemático próprio (SVG no App.jsx), sem nenhuma
// imagem do jogo. As coordenadas dos pontos são em % do mapa (0–100),
// com a base aliada no canto inferior esquerdo e a inimiga no superior
// direito, como no minimapa.

// Estrutura de cada tutorial: id/rótulo da rota, resumo de uma
// frase, pontos do mapa (x/y em % para o SVG do App.jsx, com legenda
// em texto — o mapa nunca é a única fonte da informação), passos da
// partida em ordem, erros comuns de iniciante e checklist rápido.
// Conteúdo editorial: mudar texto aqui não muda regra nenhuma do app.
export const TUTORIAIS_ROTAS = [
  {
    id: "barao",
    rotulo: "Barão",
    apelido: "rota solo de cima",
    resumo:
      "Você joga sozinha na rota de cima, perto do covil do arauto e do barão. É a rota da paciência: farmar, não morrer e virar uma ameaça que o time inimigo precisa vigiar.",
    missao:
      "Sua missão: ficar forte sozinha, segurar sua rota e, quando estiver forte, pressionar o lado do mapa para obrigar o inimigo a se dividir.",
    mapaDescricao:
      "Mapa esquemático com a rota do Barão destacada no topo e na lateral esquerda, o covil do arauto e do barão no rio de cima e pontos de visão na entrada do rio.",
    pontos: [
      { rotulo: "Sua rota (topo)", x: 30, y: 12 },
      { rotulo: "Covil do arauto / barão", x: 45, y: 23 },
      { rotulo: "Sentinela no rio (visão)", x: 24, y: 34 },
      { rotulo: "Pressão lateral depois da torre", x: 14, y: 44 },
    ],
    etapas: [
      {
        titulo: "Onde começar",
        quando: "Primeiros minutos",
        texto:
          "Vá direto para a rota de cima e fique atrás dos seus minions (os soldadinhos). Seu primeiro trabalho é farmar: dar o golpe final nos minions inimigos para ganhar ouro. Não precisa brigar de cara.",
        dicas: [
          "Se o adversário for mais forte no começo, farme de longe e aceite perder alguns minions. Morrer cedo sai bem mais caro.",
          "Guarde uma habilidade de fuga ou o Flash para quando o caçador inimigo aparecer.",
        ],
      },
      {
        titulo: "Na rota: farm e trocas curtas",
        quando: "Enquanto as torres estão de pé",
        texto:
          "Troque dano só quando tiver vantagem: por exemplo, quando o adversário gastou a habilidade principal nos minions ou quando sua onda de minions é maior. Depois da troca, volte a farmar — não persiga até a torre dele.",
        dicas: [
          "Olhe o minimapa a cada poucos segundos. Se o caçador inimigo sumiu, jogue mais perto da sua torre.",
          "Coloque uma sentinela (ward) no arbusto do rio para ver o caçador chegando.",
        ],
      },
      {
        titulo: "Quando sair da rota",
        quando: "Rotação e teleporte",
        texto:
          "Sua rota é longe do dragão, então você nem sempre vai estar nas lutas de baixo — e tudo bem. Saia quando sua onda de minions estiver empurrada até a torre inimiga: aí você pode ajudar no arauto, invadir a selva com seu caçador ou descer para uma luta.",
        dicas: [
          "Se comprou o teleporte nas botas, ele é seu atalho para chegar numa luta longe sem atravessar o mapa andando.",
          "Antes de sair, avise no chat ou com ping: seu time precisa saber se você vai ou fica.",
        ],
      },
      {
        titulo: "Objetivos: arauto e barão",
        quando: "Meio e fim da partida",
        texto:
          "O arauto nasce no covil perto da sua rota e ajuda a derrubar torres: ajude seu caçador a fazê-lo quando sua rota estiver empurrada. Mais tarde, no mesmo covil, vem o barão — o objetivo que deixa o time todo mais forte para fechar o jogo.",
        dicas: [
          "Não comece o arauto ou o barão sozinha sem visão ao redor: é um convite para o time inimigo roubar e matar você.",
          "Se o time inimigo está todo embaixo fazendo dragão, é sua chance de empurrar e bater na torre de cima.",
        ],
      },
      {
        titulo: "Depois de derrubar a torre",
        quando: "Pressão lateral",
        texto:
          "Com a primeira torre no chão, continue empurrando sua rota com cuidado (pressão lateral): você força alguém do time inimigo a vir te parar, e aí seu time luta com vantagem do outro lado. Só avance com visão no rio e uma rota de fuga pensada.",
        dicas: [
          "Se dois ou mais inimigos sumirem do mapa, recue: provavelmente estão vindo atrás de você.",
          "Quando uma luta grande estourar do outro lado e você não puder chegar, empurre forte: troque objetivo por torre.",
        ],
      },
      {
        titulo: "No fim da partida",
        quando: "Lutas em grupo",
        texto:
          "Nas lutas finais, seu papel depende do campeão: tanques e lutadores entram na frente e seguram o time inimigo; quem tem muito dano mira nos alvos frágeis. Não fique farmando sozinha enquanto o time luta pelo barão ou pela base.",
        dicas: [
          "Antes de uma luta decisiva, volte à base, compre itens e chegue com a vida cheia.",
        ],
      },
    ],
    erros: [
      "Brigar sem parar no começo e morrer várias vezes para o adversário de rota.",
      "Avançar até a torre inimiga sem sentinela no rio — o caçador inimigo adora isso.",
      "Ficar na rota farmando enquanto o time perde o barão ou a luta que decide o jogo.",
      "Perseguir o adversário com pouca vida até debaixo da torre dele.",
    ],
    checklist: [
      "Farming em dia, sem morrer à toa",
      "Sentinela no rio renovada",
      "Onda empurrada antes de sair da rota",
      "Ajudou no arauto quando deu",
      "Pressão lateral só com visão e fuga",
      "Presente nas lutas de barão e base",
    ],
  },
  {
    id: "selva",
    rotulo: "Selva",
    apelido: "caçadora",
    resumo:
      "Você não tem rota: seu trabalho é caçar os monstros da selva para ficar forte, aparecer nas rotas para ajudar (o famoso gank) e garantir dragão, arauto e barão para o time.",
    missao:
      "Sua missão: ficar forte caçando, ajudar as rotas a vencer e transformar vantagem em objetivo — dragão, arauto, barão e torres.",
    mapaDescricao:
      "Mapa esquemático com a selva destacada entre as rotas, os campos de monstros dos dois lados, o covil do dragão embaixo e o do arauto e barão em cima.",
    pontos: [
      { rotulo: "Buff inicial (azul ou vermelho)", x: 30, y: 62 },
      { rotulo: "Campos da sua selva", x: 42, y: 48 },
      { rotulo: "Covil do dragão", x: 57, y: 79 },
      { rotulo: "Covil do arauto / barão", x: 45, y: 23 },
      { rotulo: "Gank: aparecer numa rota", x: 72, y: 86 },
    ],
    etapas: [
      {
        titulo: "Onde começar: o caminho inicial",
        quando: "Primeiros minutos",
        texto:
          "Comece por um dos buffs grandes (o azul, que ajuda com mana e recarga, ou o vermelho, que ajuda no dano e deixa o inimigo lento) e vá limpando os campos da sua selva em sequência, andando em direção à rota que você quer ajudar primeiro. Use o Golpear (Smite) nos monstros grandes para não perder tempo nem vida.",
        dicas: [
          "Não precisa decorar rota perfeita: limpe os campos de um lado do mapa e termine perto de uma rota ou do rio.",
          "Se um aliado puder te ajudar nos primeiros golpes do buff, você sai mais rápido e com mais vida.",
        ],
      },
      {
        titulo: "Gank: aparecer para ajudar",
        quando: "Quando uma rota está pedindo ajuda",
        texto:
          "Gank é chegar de surpresa numa rota para lutar 2 contra 1 (ou 3 contra 2 embaixo). O melhor momento é quando o inimigo avançou demais, está longe da torre dele ou gastou a fuga. Avise com ping antes de entrar, para seu aliado acompanhar.",
        dicas: [
          "Se o inimigo recuou e não dá para pegar, não force: volte a farmar. Gank forçado vira morte de graça.",
          "Mesmo sem matar, fazer o inimigo gastar o Flash já ajuda sua rota. Volte depois, ele estará sem fuga.",
        ],
      },
      {
        titulo: "Na selva: farm, visão e aronguejo",
        quando: "Entre um gank e outro",
        texto:
          "Sua renda vem dos campos: não fique andando pelo mapa sem fazer nada. Entre as caçadas, coloque sentinelas nas entradas do rio e dispute o aronguejo (o monstro do rio) quando for seguro — ele dá visão e ouro para o time.",
        dicas: [
          "Olhe quais rotas estão empurradas: inimigo avançado é convite para gank; aliado avançado é quem o caçador inimigo vai atacar.",
          "Se o caçador inimigo aparecer de um lado do mapa, você pode roubar campos ou fazer objetivo do outro lado.",
        ],
      },
      {
        titulo: "Objetivos: dragão, arauto e barão",
        quando: "A parte mais importante do seu trabalho",
        texto:
          "Dragão (embaixo) deixa o time todo mais forte a cada um que vocês pegam; arauto (em cima) ajuda a derrubar torres; barão, mais tarde, é o empurrão para fechar o jogo. Prepare antes: farme por perto, coloque visão ao redor do covil e chame o time. Guarde o Golpear para o golpe final no objetivo.",
        dicas: [
          "Não comece objetivo com o time longe, sem visão ou com os inimigos vivos e por perto: roubar é fácil para o caçador deles.",
          "Se seu time está fraco para lutar pelo dragão, troque: faça o arauto ou empurre uma torre do outro lado.",
        ],
      },
      {
        titulo: "Depois das primeiras torres",
        quando: "Meio da partida",
        texto:
          "Com torres caindo, o mapa abre: ajude a empurrar rotas, proteja quem está farmando sozinho e fique perto dos objetivos que vão nascer. Seu Golpear continua sendo a ferramenta mais importante nas disputas de dragão e barão.",
        dicas: [
          "Não ande sozinha na selva inimiga sem saber onde os inimigos estão.",
          "Antes de um objetivo importante, volte à base, compre itens e chegue com vida e mana cheias.",
        ],
      },
      {
        titulo: "No fim da partida",
        quando: "Lutas em grupo",
        texto:
          "Nas lutas finais, entre junto com o time (não sozinha na frente de todos) e mire nos alvos frágeis ou proteja quem causa dano, conforme seu campeão. Se o barão ou o dragão ancião estiver em disputa, sua prioridade é o golpe final com o Golpear.",
        dicas: [
          "Morrer antes do objetivo nascer deixa seu time sem Golpear — jogue com calma nessa hora.",
        ],
      },
    ],
    erros: [
      "Ficar só farmando e nunca aparecer nas rotas — ou só gankar e ficar fraca sem farm.",
      "Começar dragão ou barão sozinha, sem visão e sem o time por perto.",
      "Gastar o Golpear num campo qualquer bem na hora em que o dragão vai ser disputado.",
      "Forçar gank em rota perdida e entregar mais uma morte para o inimigo forte.",
    ],
    checklist: [
      "Caminho inicial limpo, sem perder vida à toa",
      "Ping antes de entrar no gank",
      "Sentinelas nas entradas do rio",
      "Visão ao redor do covil antes do objetivo",
      "Golpear guardado para dragão/barão",
      "Presente e viva nas lutas decisivas",
    ],
  },
  {
    id: "meio",
    rotulo: "Meio",
    apelido: "rota solo do centro",
    resumo:
      "Você fica no centro do mapa, perto de tudo: da sua rota dá para ajudar em cima, embaixo e nos dois objetivos. É a rota de quem gosta de se mover e aparecer onde o time precisa.",
    missao:
      "Sua missão: farmar e segurar o centro, empurrar sua onda e rotacionar para ajudar as outras rotas e os objetivos.",
    mapaDescricao:
      "Mapa esquemático com a rota do Meio destacada na diagonal central, setas de rotação para as rotas de cima e de baixo e os covis dos objetivos nos dois lados do rio.",
    pontos: [
      { rotulo: "Sua rota (centro)", x: 50, y: 50 },
      { rotulo: "Rotação para cima (arauto)", x: 33, y: 40 },
      { rotulo: "Rotação para baixo (dragão)", x: 69, y: 62 },
      { rotulo: "Sentinelas nos arbustos do rio", x: 58, y: 42 },
    ],
    etapas: [
      {
        titulo: "Onde começar",
        quando: "Primeiros minutos",
        texto:
          "Vá para o centro e farme atrás dos seus minions. Sua rota é curta e fica no meio do mapa, então o caçador inimigo pode aparecer dos dois lados: jogue perto da sua torre até saber onde ele está.",
        dicas: [
          "Guarde sua habilidade de fuga ou controle para quando alguém pular em você.",
          "Se o adversário empurra muito rápido, farme debaixo da torre sem vergonha: perder minion é melhor que morrer.",
        ],
      },
      {
        titulo: "Na rota: empurrar para poder sair",
        quando: "Enquanto as torres estão de pé",
        texto:
          "Seu truque principal: limpe a onda de minions rápido (empurre até a torre inimiga) e use esse tempo livre para sair da rota. Enquanto o adversário está preso farmando debaixo da torre, você ajuda em outro lugar e volta antes de perder muita coisa.",
        dicas: [
          "Troque dano quando o adversário gastar as habilidades nos minions — e recue antes da resposta dele.",
          "Coloque sentinelas nos arbustos do rio dos dois lados: é por ali que o perigo (e a sua rotação) passa.",
        ],
      },
      {
        titulo: "Quando sair: rotacionar",
        quando: "Sua maior força",
        texto:
          "Com a onda empurrada, desça para ajudar a rota do dragão ou suba para a do barão — principalmente se os inimigos lá estiverem avançados ou com pouca vida. Avise com ping que está a caminho. Se não der para fazer nada, volte: não fique passeando e perdendo farm.",
        dicas: [
          "Siga seu caçador quando ele for invadir ou disputar o aronguejo: 2 contra 1 no rio ganha muita vantagem.",
          "Se o adversário do meio sumiu, avise o time com ping de \"inimigo desaparecido\" — ele pode estar indo gankar alguém.",
        ],
      },
      {
        titulo: "Objetivos: dragão e arauto",
        quando: "Você está perto dos dois",
        texto:
          "Do centro você chega rápido tanto no dragão (embaixo) quanto no arauto e no barão (em cima). Quando um objetivo estiver para ser disputado, empurre sua onda antes e chegue junto com o time, com vida e mana cheias.",
        dicas: [
          "Não chegue atrasada e sozinha num objetivo já dominado pelo inimigo: recue e defenda a torre do meio.",
          "Sua torre do meio é a mais importante do mapa: não a entregue de graça para rotacionar sem motivo.",
        ],
      },
      {
        titulo: "Depois de derrubar a torre",
        quando: "Mapa aberto",
        texto:
          "Com a torre do meio no chão, seu time ganha o centro do mapa: coloque visão profunda no rio e na selva inimiga (com companhia) e continue empurrando ondas antes de rotacionar. Você vira a peça que conecta o time inteiro.",
        dicas: [
          "Não ande sozinha pela selva inimiga sem visão: o centro aberto também é caminho para te pegarem.",
        ],
      },
      {
        titulo: "No fim da partida",
        quando: "Lutas em grupo",
        texto:
          "Nas lutas finais, fique atrás de quem aguenta dano e use suas habilidades nos alvos que importam: quem está causando muito dano ou quem está em cima do seu atirador. Posição segura vale mais que tentar a jogada impossível.",
        dicas: [
          "Antes da luta decisiva, empurre uma onda lateral: o inimigo terá que escolher entre defender a torre ou lutar.",
        ],
      },
    ],
    erros: [
      "Sair da rota sem empurrar a onda e perder farm e a torre do meio de graça.",
      "Rotacionar andando pelo rio sem visão e cair numa emboscada.",
      "Não avisar quando o adversário do meio some do mapa.",
      "Entrar na frente de todo mundo na luta e morrer antes de usar as habilidades.",
    ],
    checklist: [
      "Onda empurrada antes de rotacionar",
      "Sentinelas nos dois lados do rio",
      "Ping avisando rotação e sumiço do rival",
      "Presente no dragão e no arauto",
      "Torre do meio protegida",
      "Posição segura nas lutas finais",
    ],
  },
  {
    id: "dragao",
    rotulo: "Dragão / ADC",
    apelido: "atiradora da rota de baixo",
    resumo:
      "Você é a atiradora (ADC) da rota de baixo, ao lado do suporte e perto do covil do dragão. No começo você é frágil; no fim, é quem derrete torres e tanques — se conseguir farmar e se posicionar.",
    missao:
      "Sua missão: farmar com segurança, crescer sem morrer e, nas lutas, causar dano contínuo de uma posição protegida.",
    mapaDescricao:
      "Mapa esquemático com a rota do Dragão destacada embaixo e na lateral direita, o covil do dragão no rio de baixo e o ponto de farm seguro perto da torre aliada.",
    pontos: [
      { rotulo: "Sua rota (embaixo, com o suporte)", x: 70, y: 88 },
      { rotulo: "Covil do dragão", x: 57, y: 79 },
      { rotulo: "Sentinela no rio (visão)", x: 76, y: 66 },
      { rotulo: "Farm seguro perto da torre", x: 56, y: 94 },
    ],
    etapas: [
      {
        titulo: "Onde começar",
        quando: "Primeiros minutos",
        texto:
          "Vá para a rota de baixo junto com seu suporte e farme atrás dos minions. Seu dano no começo é baixo e você morre fácil: o plano é juntar ouro com calma, não brigar toda hora.",
        dicas: [
          "Fique perto do suporte: sozinha, você é o alvo favorito do caçador e do suporte inimigos.",
          "Se a dupla inimiga for muito agressiva, farme debaixo da torre. Ouro com calma ganha de morte por pressa.",
        ],
      },
      {
        titulo: "Na rota: farm seguro",
        quando: "Enquanto as torres estão de pé",
        texto:
          "Dê o golpe final nos minions e só troque dano quando o suporte acertar um controle ou o inimigo gastar as habilidades. Mantenha a onda no meio da rota ou perto da sua torre: avançar até a torre inimiga sem visão é pedir para ser gankada.",
        dicas: [
          "Olhe o minimapa: se o caçador ou o meio inimigo sumiram, recue para perto da torre.",
          "Combine com o suporte quem coloca a sentinela no rio — visão ali salva vocês duas.",
        ],
      },
      {
        titulo: "Quando sair da rota",
        quando: "Rotação com o time",
        texto:
          "Você sai da rota principalmente para o dragão e, depois da primeira torre, para empurrar o meio com o time. Não ande sozinha pelo rio ou pela selva: atiradora sozinha no mapa é presente para qualquer assassino.",
        dicas: [
          "Volte à base para comprar quando tiver ouro para um item importante ou quando a onda estiver empurrada — não fique com pouca vida na rota.",
          "Se o suporte sair para ajudar outro lugar (roaming), jogue colada na torre até ele voltar.",
        ],
      },
      {
        titulo: "Objetivos: os dragões",
        quando: "Perto da sua rota",
        texto:
          "O covil do dragão fica do seu lado do mapa, e seu dano contínuo é ótimo para derrubá-lo rápido. Quando o time for fazer o dragão, empurre sua onda antes, chegue junto e bata no dragão de uma posição segura, atrás dos aliados.",
        dicas: [
          "Se o time inimigo está fazendo o dragão e vocês não podem lutar, não entre sozinha para tentar roubar: farme e empurre a rota.",
          "Arauto e barão ficam longe de você: nesses, sua ajuda vem depois, empurrando torres com o buff do time.",
        ],
      },
      {
        titulo: "Depois de derrubar a torre",
        quando: "Troca de rota",
        texto:
          "Com a torre de baixo no chão, o comum é você e o suporte irem para o meio empurrar com o time, enquanto alguém forte sozinho cuida da lateral. Continue farmando as ondas que chegarem, mas sempre com alguém por perto.",
        dicas: [
          "Não volte sozinha para farmar longe na rota de baixo sem visão: é onde te pegam no meio da partida.",
          "Nas lutas por torre, bata na torre só quando os inimigos estiverem longe ou ocupados — sua vida vale mais que alguns golpes.",
        ],
      },
      {
        titulo: "No fim da partida: posicionamento",
        quando: "Lutas em grupo",
        texto:
          "Você é o dano principal: fique atrás dos aliados mais resistentes, bata em quem estiver ao seu alcance (mesmo que seja o tanque) e ande entre um ataque e outro para não virar alvo parado. Sobreviver à luta inteira vale mais que tentar matar o atirador inimigo atravessando todo mundo.",
        dicas: [
          "Guarde o Flash e sua fuga para sair de cima de quem pular em você.",
          "Se morrer no começo de toda luta, jogue ainda mais atrás: dano vivo ganha de dano morto.",
        ],
      },
    ],
    erros: [
      "Avançar até a torre inimiga sem visão e morrer para o caçador toda vez.",
      "Andar sozinha pelo rio ou pela selva no meio da partida.",
      "Entrar na frente do time na luta para tentar matar um alvo longe.",
      "Ficar na rota com pouca vida e muito ouro sem comprar, entregando morte de graça.",
    ],
    checklist: [
      "Farm constante, mortes evitadas",
      "Sempre perto do suporte ou do time",
      "Visão no rio antes de avançar",
      "Onda empurrada antes do dragão",
      "Posição atrás dos aliados nas lutas",
      "Flash guardado para fugir",
    ],
  },
  {
    id: "suporte",
    rotulo: "Suporte",
    apelido: "guardiã do time",
    resumo:
      "Você joga na rota de baixo protegendo a atiradora, mas seu trabalho é do time todo: visão pelo mapa, proteger quem causa dano e iniciar ou travar lutas na hora certa.",
    missao:
      "Sua missão: manter a atiradora viva e farmando, espalhar visão nos lugares certos e estar presente nos objetivos e nas lutas.",
    mapaDescricao:
      "Mapa esquemático com a rota do Suporte destacada embaixo ao lado da atiradora, pontos de sentinela no rio e nos arbustos e o caminho de roaming para o meio.",
    pontos: [
      { rotulo: "Sua rota (embaixo, com a ADC)", x: 70, y: 88 },
      { rotulo: "Sentinelas no rio e arbustos", x: 76, y: 66 },
      { rotulo: "Covil do dragão", x: 57, y: 79 },
      { rotulo: "Roaming: ajudar o meio", x: 58, y: 58 },
    ],
    etapas: [
      {
        titulo: "Onde começar",
        quando: "Primeiros minutos",
        texto:
          "Comece com o item de suporte (ele te dá ouro sem precisar farmar os minions — o farm é da atiradora) e vá para a rota de baixo com ela. Fique ao lado, um pouco à frente quando for seguro, pronta para proteger ou punir quem chegar perto.",
        dicas: [
          "Não dê o golpe final nos minions: esse ouro é da ADC. Seu ouro vem do item de suporte e das assistências.",
          "Use os arbustos da rota para pressionar: inimigo que não te vê joga com medo.",
        ],
      },
      {
        titulo: "Na rota: proteger e preparar jogadas",
        quando: "Enquanto as torres estão de pé",
        texto:
          "Seu trabalho é duplo: proteger a atiradora (curar, dar escudo, travar quem pular nela) e preparar abates quando o inimigo errar — um controle acertado na hora certa vira morte para a dupla inimiga. Comunique com ping antes de entrar.",
        dicas: [
          "Se sua ADC está farmando tranquila e a dupla inimiga é perigosa, jogue defensiva: empate na rota já é vitória para vocês.",
          "Não gaste todas as habilidades de uma vez sem motivo: sem elas, vocês ficam indefesas.",
        ],
      },
      {
        titulo: "Visão: sentinelas que salvam vidas",
        quando: "O tempo todo",
        texto:
          "Visão é seu superpoder: coloque sentinelas (wards) no arbusto do rio e nas entradas da selva para ver o caçador inimigo chegando, e destrua as sentinelas deles quando puder. Antes de um dragão, a visão ao redor do covil é responsabilidade sua junto com o caçador.",
        dicas: [
          "Não vá colocar visão sozinha em lugar escuro e perigoso: peça companhia ou espere o inimigo aparecer no mapa.",
          "Sentinela de controle (a que revela as outras) nos arbustos perto dos objetivos vale ouro.",
        ],
      },
      {
        titulo: "Quando sair: roaming",
        quando: "Ajudar outras rotas",
        texto:
          "Roaming é sair da rota para ajudar em outro lugar — geralmente o meio ou o caçador no rio. Só saia quando sua atiradora estiver segura: onda empurrada, ela perto da torre e sem perigo de morrer sozinha. Volte antes que ela fique em apuros.",
        dicas: [
          "Avise com ping que está saindo, para a ADC jogar recuada enquanto você não está.",
          "Se a ADC está sofrendo pressão, fique: roaming que custa a vida dela não compensa.",
        ],
      },
      {
        titulo: "Objetivos: dragão, arauto e barão",
        quando: "Você prepara o terreno",
        texto:
          "Antes do dragão, coloque visão ao redor do covil e fique perto da ADC durante a luta. No arauto e no barão, o mesmo: visão primeiro, proteção depois. Seu controle de grupo pode iniciar a luta boa — ou travar quem tentar roubar o objetivo.",
        dicas: [
          "Não inicie luta longe do time só porque acertou uma habilidade: confira se os aliados conseguem acompanhar.",
        ],
      },
      {
        titulo: "Depois da torre e no fim da partida",
        quando: "Colada em quem causa dano",
        texto:
          "Com a torre de baixo no chão, acompanhe a atiradora (geralmente para o meio) e continue espalhando visão com o time. Nas lutas finais, sua prioridade é manter viva a pessoa que causa mais dano — às vezes, segurar seu controle para travar o assassino que pular nela vale mais que iniciar a luta.",
        dicas: [
          "Morrer no lugar da ADC numa luta decisiva pode ser a troca certa; morrer sozinha colocando visão, não.",
          "Fique perto do time no fim: suporte sozinha no mapa é alvo fácil e o time fica sem proteção.",
        ],
      },
    ],
    erros: [
      "Farmar os minions da atiradora e atrasar o crescimento dela.",
      "Sair para roaming deixando a ADC sozinha contra dois e ela morrer.",
      "Ir colocar visão sozinha no escuro e ser emboscada.",
      "Iniciar lutas longe do time ou gastar todo o controle sem ninguém para acompanhar.",
    ],
    checklist: [
      "Item de suporte comprado, farm é da ADC",
      "Sentinelas no rio e nos objetivos",
      "ADC protegida e farmando",
      "Roaming só com a ADC segura",
      "Visão ao redor do covil antes do objetivo",
      "Controle guardado para proteger nas lutas",
    ],
  },
];

export const IDS_ROTAS_TUTORIAL = TUTORIAIS_ROTAS.map((r) => r.id);

/**
 * Tutorial de uma rota pelo id ("barao", "selva", "meio", "dragao",
 * "suporte"); null para id desconhecido, para a tela cair na rota
 * preferida em vez de quebrar com link/estado antigo.
 */
export function tutorialDaRota(id) {
  return TUTORIAIS_ROTAS.find((r) => r.id === id) ?? TUTORIAIS_ROTAS[0];
}
