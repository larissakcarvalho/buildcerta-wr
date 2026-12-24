# BuildCerta WR

Assistente de builds para **League of Legends: Wild Rift** pensado para quem está
começando: em vez de copiar a build sugerida do jogo sem entender, a pessoa
escolhe **seu campeão**, monta as **duas equipes (5 contra 5)** e o app monta a build
adaptada à partida **explicando o porquê de cada item**, em linguagem simples.

> Projeto de fã, sem afiliação com a Riot Games. League of Legends: Wild Rift é
> marca da Riot Games. A Riot não publica API do Wild Rift, então não há conexão
> com conta nem leitura em tempo real: é um assistente rápido manual, baseado em
> regras e conhecimento, sem estatísticas de partida inventadas.

## Como funciona

Fluxo mobile-first, para a tela de carregamento ou entre partidas (tudo
opcional além do seu campeão — quem só quer o básico pula). No Normal e na
Ranqueada são 7 passos; **no ARAM o fluxo é outro, com 5 passos** (campeão que
caiu para você → sua equipe → time inimigo → problemas → build), sem etapa de
rota nem de adversário de rota, porque é rota única e luta em equipe desde o
início:

1. **Seu campeão** — busca por nome + filtro por rota (Barão, Selva, Meio,
   Dragão/ADC, Suporte). São **144 campeões** (lista do patch 7.3h, balanceamento do 7.3i).
2. **Sua rota** — Barão, Selva, Meio, Dragão/ADC ou Suporte, com as rotas
   comuns do campeão destacadas (rota fora do comum também pode). A rota muda
   a build de verdade: **selva** exige Golpear (Smite) — no Wild Rift não há
   item inicial de selva, o feitiço faz esse papel e evolui limpando campos;
   **suporte** começa com item de missão de 500 de ouro (Escudo Relíquia ou
   Foice Espectral, que evolui ao gerar 750 de ouro), entra com 4 itens finais
   e economia de utilidade; **rota solo** (Barão/Meio) prioriza sobrevivência.
   Guia de rota, feitiços, sugestão de ban e dicas seguem a rota escolhida,
   que entra no link (`&r=selva`), favoritos/histórico e resumo.
3. **Sua equipe (opcional)** — adicione até 4 aliados (5 com você, destacado
   como "Você"). O app lê o que o time já cobre ou falta: dano de um tipo só
   (pede penetração), ninguém para ficar na frente, pouco controle, proteção
   de suporte encantador, anti-cura combinável com um aliado.
4. **Campeão adversário (opcional)** — quem está contra você na rota.
5. **Equipe adversária (opcional)** — resto do time inimigo até 5, contando o
   adversário de rota. O app infere o que eles trazem (cura, escudo, controle,
   tanque, explosão de dano, dano mágico) e adapta.
6. **Problemas da partida (opcional)** — botões simples: muito tanque, muita
   cura, assassino forte, muito dano mágico, muito controle, muito escudo.
7. **Sua build** — com cartão "As duas equipes" (5v5) e observações da sua
   equipe nomeando aliados (alerta/vantagem/dica, nunca só cor).

Nenhum campeão pode estar nas duas equipes: escolher alguém de um lado bloqueia
no outro, e trocar seu campeão/adversário limpa conflitos automaticamente.

**Tutorial de rotas** (aba **Rotas** no topo, ideia da Manu): passo a passo
completo das 5 rotas em linguagem simples — onde começar, o que fazer na
rota, quando sair/rotacionar, dragão/arauto/barão (só orientação, sem
cronômetro), o que fazer depois de derrubar a torre, erros comuns de
iniciante e checklist rápido marcável. Cada rota tem mapa esquemático
próprio em SVG (sem imagem do jogo) com a rota destacada, pontos numerados
e legenda em texto; a última rota vista fica salva no aparelho e há atalho
para montar a build já naquela rota.

**Modos de jogo** (seletor no topo, entra no link como `&m=ranqueada|aram`):
**Normal** (5v5 sem ban, para treinar), **Ranqueada** (draft com bans; cartão
"Sugestão de ban" com top 3 derivados de rota + traços que punem seu arquétipo
+ buffs do patch — sugestão explicada, não estatística de counter; no Normal o
mesmo cartão vira "counters para ficar de olho") e **ARAM (AAA)** (campeão
aleatório com rerolls, uma rota só, augments, ritmo acelerado: **fluxo curto
próprio, sem pedir rota nem adversário de rota** — campeão que caiu, equipes
5v5 opcionais, problemas e build de luta em equipe; sem ban, sem item de
missão de suporte e sem Golpear, com feitiços do modo (Claridade para quem
joga de longe, Bola de Neve para quem luta de perto), guia próprio de ARAM e
anti-cura/anti-escudo/controle priorizados, contando mesmo um campeão só do
time inimigo). Trocar de modo no meio do fluxo não perde seleções: rota e
adversário ficam guardados e voltam ao sair do ARAM; link de ARAM não carrega
`o=`/`r=`.

Resultado em abas (**Build** | **Equipes e ban** | **Guia e dicas**): build na
**ordem de compra** como slots de inventário (botas + 5 itens; no suporte,
item de missão + botas + 4 itens), itens situacionais
marcados como "resposta" com justificativa, e **modo iniciante** (ligado por
padrão) com explicação de cada item e de cada termo (CC, AP, burst, anti-cura…).

Layout responsivo com direção de arte hextech (molduras douradas chanfradas,
brilhos e profundidade, Cinzel nos títulos), simplificado em 2026-12-16 após
auditoria visual (screenshots 390px/1280px): **topo enxuto** (marca,
**Montar build | Ferramentas**, modo rápido e **Ajustes** escondendo fonte,
tema e modo iniciante), modo de jogo em uma linha compacta e etapas com
rótulos curtos. No **celular**, a grade de campeões já aparece na primeira
tela e cada passo é uma tela; no **desktop**, escolhas à esquerda e build
fixa à direita. O secundário saiu do caminho principal: leitura de print,
favoritas e recentes, frases, glossário e instalação vivem na aba
**Ferramentas** (`?tela=ferramentas`); no resultado, exemplo de cada item e
custo/ouro são recolhíveis. Link compartilhado com campeão abre direto na
build pronta.

**Experiência na partida** (2026-12-16): **modo rápido** (campeão + adversário
→ build direto, sem as 7 etapas), **busca por apelido** (MF, mumu, gata, tf…
com termo curto casando só apelido exato, sem trazer meio elenco),
**recentes/favoritos primeiro** nos seletores, **“Comprei esse”** na ordem de
compra (marca comprados, destaca o próximo, barra de progresso, desfazer;
persistido por build no aparelho), **frases prontas para o chat** (copiar e
colar), **glossário tocável** (termos sublinhados nas explicações abrem a
definição simples + seção com busca), **“por que esse item?” com exemplo do
matchup** nomeando adversário/equipes, **fonte maior (A/A+/A++) e modo
claro** persistidos, e **convite para instalar como app** (prompt do navegador
quando disponível + instruções iOS/Android).

**Seus campeões, histórico e acessibilidade** (2026-12-16): app de uma
pessoa só, sem conta. **Atalhos** — Sivir, Jinx, Varus, Miss
Fortune e Samira aparecem no topo da seleção (e no modo rápido) com a rota
Dragão já marcada, build em poucos toques; campeões e rota preferida são
editáveis em **Ferramentas → Seus campeões**. **Histórico de partidas** —
Vitória/Derrota (ou decidir depois) no fim da tela da build, lista editável
com estatísticas (total, vitórias, %) e dica honesta só com dados
suficientes, com apagar histórico. **Acessibilidade** — alto contraste
(fundo preto, texto amarelo/branco) + fonte gigante (A/A+/A++) em Ajustes
e botão **🔊 Ouvir próximo item** (voz pt-BR do navegador, nome + preço)
na ordem de compra. Tudo fica salvo no aparelho numa chave única
(`buildcerta.dados.v1`, `src/engine/usuario.js`); quem já usava o app teve
os dados migrados automaticamente, sem perda.

**Partida salva automaticamente**: campeão, rota, equipes, modo, problemas,
etapa/aba, ouro e itens comprados são gravados no aparelho a cada mudança
(`src/engine/partida.js`) e restaurados ao abrir — se o navegador do celular
descartar a aba em segundo plano durante o jogo, nada se perde e o app volta
exatamente onde estava, inclusive na build pronta. Link compartilhado tem
prioridade sobre o salvo. O botão **↺ Nova partida** (dois toques para
confirmar) limpa só a partida atual, sem apagar favoritos/histórico.

**Notificação da build no celular** (2026-12-16): botão **🔔 Avisar no
celular** na tela da build (e toggle em Ajustes) manda o **próximo item**
para a barra de notificações — notificação limpa: título com o confronto,
nome do item + preço de ouro e a imagem dele, sem a lista completa — para
ler puxando a barra durante a partida, sem sair do jogo. É notificação **local** (Web Notifications API + service worker,
`src/engine/notificacao.js`), sem servidor de push: dispara ao chegar na
tela da build e a mesma notificação (tag fixa) se atualiza ao marcar
“Comprei esse”; Nova partida a fecha. A permissão só é pedida ao tocar no
botão. A notificação leva a **imagem do próximo item** (ícone oficial, o
mesmo do app) para reconhecer na loja do jogo, e a imagem troca ao avançar
a compra. No **Android** (Chrome) ela tem botões **“✓ Comprei”** e
**“Desfazer”**: marcar a compra direto da barra, sem abrir o app — o
service worker avança no estado compartilhado (Cache API, já que ele não
acessa localStorage; `public/sw.js`) e a notificação se atualiza para o
próximo item, em silêncio; ao voltar ao app, os itens marcados aparecem
refletidos. No **iPhone** só com o app instalado na Tela de Início
(iOS 16.4+) — fora dela, o app explica o passo a passo em vez de falhar em
silêncio — e o Safari **não suporta botões** em notificação web (o ícone é
sempre o do app): lá vale o nome do próximo item em destaque na primeira
linha, e um toque na notificação abre o app direto na build, já rolado
até o próximo item com o botão “✓ Comprei” em destaque.

Extras: **composição inimiga inteira** (problemas repetidos no time todo —
cura, escudo, tanque, CC, dano mágico, explosão — ajustam os situacionais com
explicação de quem traz cada um) e **leitura da sua equipe** (cobertura aliada
rebaixa a prioridade do situacional e vira combinação, sem presumir item de
aliado), **preços dos itens e total da build** com campo "quanto ouro você tem"
mostrando o que já dá para fechar na ordem e quanto falta para o próximo,
**guia rápido de rota** (quando avançar/recuar e objetivos, por função),
cartão **"conheça o adversário"** (perigos em linguagem simples),
modo **"estou perdendo a lane"** (compras baratas de sobrevivência),
**runas/feitiços** e **ordem de habilidades** por arquétipo (a validar),
**favoritos e histórico** no aparelho (localStorage), **compartilhar** por link
com parâmetros (`?c=jinx&a=lulu,malphite&o=leona&e=soraka,sona&p=muito-cc&r=dragao&m=ranqueada` — `a` = aliados, `e` = resto do time inimigo, `m` = modo) e resumo copiável para WhatsApp com modo, ban sugerido e as duas equipes,
e **leitura de print** da tela de carregamento com OCR no navegador
(Tesseract.js sob demanda; precisa de internet na primeira leitura e sempre
pede confirmação manual — limitação honesta: nomes estilizados podem falhar).

## Dados

- `src/data/patch-7.3i.json` — dados versionados por patch, gerados por
  `scripts/gerar-dados.py` (edite o script e rode de novo).
- Cada campeão: rotas, arquétipo/classe, tipo de dano e traços (cura, escudo,
  CC, tanque, explosão, poke) para inferência do adversário.
- **Build núcleo por arquétipo** (atirador, assassino AD/AP, lutador AD/AP, mago
  de explosão/contínuo, tanque, suporte encantador/tanque), exceto a pool ADC
  da Larissa (Sivir, Jinx, Varus, Miss Fortune, Samira), com núcleo específico.
- **Situacionais por problema × grupo**: anti-cura muda com o dano (Lembrete
  Mortal / Serrespada Quimiopunk / Morellonomicon / Armadura de Espinhos),
  anti-tanque (Lembranças de Dominik / Cutelo Negro / Cajado do Vazio),
  anti-escudo (Presa da Serpente / Tridente das Oceânides), defesa conforme a
  classe (Arco-escudo, Dança da Morte, Zhonya, Randuin, Medalhão…), botas por
  situação (Mercúrio contra CC/AP, Galvanizadas contra assassino).

### Balanceamento do patch 7.3i (notas oficiais Riot, 2026-12-23)

Fonte: https://wildrift.leagueoflegends.com/en-gb/news/game-updates/wild-rift-patch-notes-7-3i/

- **Buffados:** Kayle (alcance), Milio (escudo), Ziggs (armadura por nível),
  Diana (escudo base). **Nerfado:** Fizz (dano em monstros 100% → 85%).
  **Ajustados:** Ezreal (dano da 1ª para a 2ª habilidade, recarga menor),
  Seraphine (dano/recarga da 1ª habilidade, lentidão mais longa), Alistar
  (velocidade e cura).
- **Itens nerfados:** Ápice da Tempestade mais caro (2.800 → 2.900 de ouro —
  preço atualizado no app; continua no núcleo de assassino/mago de explosão),
  Virtude Radiante (cura 2,5% → 2% da vida máxima) e Juramento do Cavaleiro
  (dano redirecionado 12% → 10% — continua no núcleo do suporte tanque).
  Nerfs leves: nenhum dos três saiu das builds, só ganharam o selo de nerfado.
- Os selos e dicas falam "neste patch", então só as mudanças do patch atual
  ficam marcadas: o conjunto do 7.3h (Tryndamere, Lulu, Teleporte etc.) saiu
  dos selos, mas efeitos que continuam valendo seguem nas explicações
  (Espada do Rei buffada para corpo a corpo, recarga maior do Teleporte).
- O app sinaliza com selos "↑ buffado / ↓ nerfado neste patch" nos campeões e
  itens, e as dicas avisam quando você ou o adversário foi buffado/nerfado.

### Fontes (conferidas em 2026-12-16)

- Lista de campeões e rotas, patch 7.3h (144 campeões):
  https://www.wildriftalpha.com/champions · https://gamgem.com/wild-rift/champions
- Itens e nomes em pt-BR:
  https://www.wildriftmeta.com/pt-br/items/ · https://wildriftcore.com/pt-br/items/
- Modos de jogo (Ranqueada com draft/bans, Normal sem ban, AAA ARAM
  permanente aleatório com augments): https://gamgem.com/wild-rift/modes ·
  notas oficiais do AAA ARAM permanente:
  https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-1/
- Preços (ouro) dos itens, conferidos no patch 7.3h (Ápice da Tempestade
  atualizado para 2.900 no 7.3i): páginas de itens da WildRift Alpha
  (https://www.wildriftalpha.com/items), cruzadas com o catálogo pt-BR do
  WR-Meta. **64/65 itens com preço confirmado**; só "Botas da Rapidez" ficou
  sem preço — não existe correspondente na loja atual do Wild Rift (item fora
  das builds, mantido no catálogo com "preço a conferir"). Nomes pt-BR
  atualizados conforme a loja: Botas de Mana (bota de mago atual), Clivador
  Negro, A Sedenta por Sangue, Serrespada Quimiotéc, Orbe do Infinito,
  Cinzas do Destino.

### A validar jogando (Larissa + namorada)

- [ ] Nomes em pt-BR de todos os itens e botas no cliente (patch 7.3i)
- [ ] Núcleos por arquétipo fazem sentido para os campeões que ela jogar
      (principalmente os primeiros campeões dela — anotar e virar núcleo específico)
- [ ] Situacionais: a troca faz sentido na partida real? A explicação ficou clara
      para quem está começando?
- [ ] Traços inferidos do adversário (cura/escudo/CC/tanque/explosão) conferem
- [ ] Ordem de compra (botas logo após o 1º item) e botas por situação
- [ ] Na virada para o patch 8.0: revisar itens/campeões no script e regerar

## Como rodar

```bash
npm install
npm run dev     # desenvolvimento
npm test        # testes do motor (node --test)
npm run lint
npm run build   # produção em dist/
python3 scripts/gerar-dados.py   # regera os dados do patch
python3 scripts/gerar-icones.py  # regera o mapa de ícones (WR oficial + Data Dragon)
python3 scripts/gerar-icones-app.py  # regera o ícone do app (favicon/PWA)
```

## Estrutura

```
src/
  App.jsx                  interface mobile-first, visual hextech, acessível
  data/patch-7.3i.json     144 campeões, itens, situacionais (gerado)
  data/icones.json         mapa de ícones oficiais Riot + fallback (gerado)
  engine/recommend.js      motor de recomendação puro e testável
  engine/coach.js          coach IA: saneamento, prompt, validador, limites
api/coach.js               função serverless do coach (chave só no servidor)
  engine/experiencia.js    apelidos, glossário, frases, progresso
  engine/partida.js        persistência/restauração da partida em andamento
  engine/usuario.js        dados únicos no aparelho (atalhos, histórico, preferências)
  engine/rotas.js          tutorial completo das 5 rotas (conteúdo + mapa)
scripts/gerar-dados.py     fonte editável dos dados
test/recommend.test.js     testes (cobertura total + arquétipos + inferência)
test/experiencia.test.js   testes de experiência (apelidos, glossário, frases…)
test/usuario.test.js       testes dos dados únicos (migração, atalhos, histórico)
public/                    PWA (manifest + service worker + ícone próprio)
```

## Ícone do app (favicon e PWA)

Desenho próprio, sem arte da Riot: escudo dourado com gema e check hextech
sobre azul profundo (`public/icon.svg`). Os tamanhos binários — favicon
16/32 + `.ico`, apple-touch-icon 180, PWA 192/512 e maskable 512 — são
gerados por `scripts/gerar-icones-app.py` e emitidos no build pelo plugin
`scripts/favicon-vite-plugin.js` a partir de `scripts/icones-app-dados.js`
(o conector do GitHub só transporta texto, por isso os PNG/ICO não ficam
no repositório).

## Ícones de campeões e itens

Os retratos de campeão vêm por **hotlink da página oficial do Wild Rift**
(`wildrift.leagueoflegends.com`, imagens em `cmsassets.rgpub.io`) — os
**144/144 campeões**, incluindo exclusivos como a Norra — e os ícones de
item do **Data Dragon** (`ddragon.leagueoflegends.com`), o CDN público de
assets da Riot. Nenhuma arte é baixada ou redistribuída neste repositório,
e o service worker cacheia as imagens já vistas para uso offline. As
políticas da Riot para desenvolvedores listam o Data Dragon entre os assets
que podem ser usados em produtos de fã; o projeto é gratuito, sem
monetização, e mantém o aviso de não-afiliação. O mapeamento é gerado por
`scripts/gerar-icones.py` (versão do Data Dragon fixada).

Três itens exclusivos do Wild Rift sem ícone em fonte oficial pública —
Eco Harmônico (Harmonic Echo), Orbe Infinito (Infinity Orb) e Tridente das
Oceânides (Oceanid's Trident) — usam, com autorização da autora do projeto,
o ícone do **WildRift Alpha** (`wildriftalpha.com`, fonte de referência do
projeto) por hotlink, conferido visualmente contra o mesmo ícone no Wild
Rift Meta em 2026-12-16 (URLs verificadas: 200 `image/webp` 112×112,
hotlink permitido). Com isso são **65/65 itens** com ícone; a inicial em
losango continua como fallback automático se alguma imagem falhar.

## Acessibilidade

Alvos de toque de 48px ou mais, contraste alto, seleção por borda + marca ✓
(nunca só cor), foco visível, `aria-pressed`, resultado em `aria-live`,
respeito a `prefers-reduced-motion`, busca com rótulo e contagem anunciada,
fonte maior (A/A+/A++), modo claro para ler no sol, **modo alto contraste**
(fundo preto, texto amarelo/branco, fonte gigante) e **ouvir o próximo item**
em voz pt-BR — preferências salvas no aparelho.

## Coach em linguagem natural (IA opcional)

Na tela da build há a caixa **"Pergunta pro coach"**: a jogadora escreve com
as palavras dela ("tô contra muito tanque, compro o quê primeiro?"), declara
**elo e estilo** (equilibrado, jogo seguro, quero dano, morro muito) e recebe
a **build do motor de regras sob medida** para os dois times, o elo e o
estilo: reordenada e explicada em linguagem simples, com o selo "sugerido
pelo coach IA". A IA pode trocar no máximo 2 itens situacionais por
alternativas que o próprio motor listou para os problemas da partida — o
núcleo da build é intocável e, para iniciante, nenhuma troca é feita (build
simples primeiro). A IA não inventa item nem estatística: ela recebe listas
fechadas e qualquer resposta fora disso (item inventado, troca de núcleo,
JSON quebrado, porcentagem) é descartada no servidor, que devolve a build
das regras. Sem rede, sem cota ou com o coach desligado, o app funciona
exatamente como sempre, offline inclusive.

Como funciona por dentro: a pergunta vai para a função serverless
`api/coach.js` (mesma Vercel, sem servidor novo), que roda o motor de regras
primeiro, chama um modelo pequeno (Gemini Flash-Lite) com limite por IP e
teto global diário, valida a resposta contra os dados do patch e só então
responde. A pergunta não é guardada nem registrada; o analytics conta só
quantas perguntas, quantos fallbacks e quantos votos "ajudou / não ajudou"
depois da resposta, sem conteúdo e sem dado pessoal. A taxa que importa é
ajudou ÷ (ajudou + não ajudou). Um voto por resposta nesta tela, sem cookie
novo: recarregar permite votar de novo, então é termômetro agregado, não
votação à prova de repetição.

**Ligar o coach** (opcional): criar uma chave no Google AI Studio e definir
`IA_API_KEY` nas Environment Variables da Vercel (Production), depois
redeployar. A chave fica só no servidor — nunca no cliente, nunca no
repositório, nunca em variável `VITE_*`. Sem a variável, o coach nasce
desligado. Para desligar em emergência, `IA_COACH_ATIVO=false` na Vercel.
Modelo e limites são ajustáveis por `IA_MODELO`, `IA_LIMITE_HORA`,
`IA_LIMITE_DIA` e `IA_LIMITE_GLOBAL_DIA` (ver `.env.example`). Atenção: no
tier gratuito do provedor, o conteúdo enviado pode ser usado para melhorar
os produtos dele — por isso a caixa avisa para não escrever dados pessoais, e
só a pergunta de build e o contexto da partida (campeões e problemas) saem
do aparelho, sem nome nem conta.

## Próximas fases (plano)

- Núcleos específicos para os campeões mais jogados (a partir do uso real).
- Runas e feitiços de invocador situacionais.

## Autora

**Larissa Carvalho** — desenvolvedora full stack (React, Node.js, APIs REST),
de Jaguaruana, Ceará. O BuildCerta WR nasceu para ajudar a namorada dela,
iniciante no Wild Rift, a montar builds entendendo o porquê de cada item — e
virou projeto aberto para qualquer iniciante.

## Contato

- GitHub: https://github.com/larissakcarvalho
- LinkedIn: https://www.linkedin.com/in/larissa-carvalho-b77b4a1a2
- Instagram dev: https://www.instagram.com/dev.larissakcarvalho/ (@dev.larissakcarvalho)
- E-mail: larissak.decarvalho@gmail.com
- Portfólio: https://muse.ai/s/site-portfolio-pessoal-xmxe6xwxaxixg8emxo/tltco81BxSHwxtWLnH7hP29PLrcnF0A7_-RHNXl0rl8
- App no ar: https://buildcerta-wr.vercel.app

## Licença

© 2026 Larissa Carvalho. O código e o conteúdo original deste projeto estão
sob a licença **MIT** (ver [`LICENSE`](LICENSE)): como é um projeto público de
portfólio, a MIT deixa outras pessoas estudarem, usarem e adaptarem o código,
desde que mantenham o aviso de copyright com o nome da autora — a assinatura
viaja junto com o código.

A licença cobre só o que é da autora. League of Legends: Wild Rift, seus
campeões, itens, nomes e imagens são marcas e propriedade da **Riot Games**;
este é um projeto de fã, sem afiliação nem endosso da Riot, e os ícones são
carregados por hotlink dos CDNs públicos dela, sem redistribuição neste
repositório.
