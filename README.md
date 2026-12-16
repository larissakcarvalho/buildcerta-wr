# BuildCerta WR

Assistente de builds para **League of Legends: Wild Rift** pensado para quem está
começando: em vez de copiar a build sugerida do jogo sem entender, a pessoa
escolhe **seu campeão** e o **campeão adversário**, e o app monta a build
adaptada à partida **explicando o porquê de cada item**, em linguagem simples.

> Projeto de fã, sem afiliação com a Riot Games. League of Legends: Wild Rift é
> marca da Riot Games. A Riot não publica API do Wild Rift, então não há conexão
> com conta nem leitura em tempo real: é um assistente rápido manual, baseado em
> regras e conhecimento, sem estatísticas de partida inventadas.

## Como funciona

Fluxo em 3 passos, mobile-first, para a tela de carregamento ou entre partidas:

1. **Seu campeão** — busca por nome + filtro por rota (Barão, Selva, Meio,
   Dragão/ADC, Suporte). São **144 campeões** do patch 7.3h.
2. **Campeão adversário** — mesma busca/filtro. O app infere o que ele traz
   (cura, escudo, controle, tanque, explosão de dano, dano mágico) e adapta.
3. **Problemas da partida (opcional)** — botões simples: muito tanque, muita
   cura, assassino forte, muito dano mágico, muito controle, muito escudo.

Resultado: build na **ordem de compra** (botas + 5 itens), itens situacionais
marcados como "resposta" com justificativa, e **modo iniciante** (ligado por
padrão) com explicação de cada item e de cada termo (CC, AP, burst, anti-cura…).

## Dados

- `src/data/patch-7.3h.json` — dados versionados por patch, gerados por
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

### Fontes (conferidas em 2026-12-16)

- Lista de campeões e rotas, patch 7.3h (144 campeões):
  https://www.wildriftalpha.com/champions · https://gamgem.com/wild-rift/champions
- Itens e nomes em pt-BR:
  https://www.wildriftmeta.com/pt-br/items/ · https://wildriftcore.com/pt-br/items/

### A validar jogando (Larissa + namorada)

- [ ] Nomes em pt-BR de todos os itens e botas no cliente (patch 7.3h)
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
```

## Estrutura

```
src/
  App.jsx                  interface mobile-first, visual hextech, acessível
  data/patch-7.3h.json     144 campeões, itens, situacionais (gerado)
  engine/recommend.js      motor de recomendação puro e testável
scripts/gerar-dados.py     fonte editável dos dados
test/recommend.test.js     testes (cobertura total + arquétipos + inferência)
public/                    PWA (manifest + service worker + ícone próprio)
```

## Acessibilidade

Alvos de toque de 48px ou mais, contraste alto, seleção por borda + marca ✓
(nunca só cor), foco visível, `aria-pressed`, resultado em `aria-live`,
respeito a `prefers-reduced-motion`, busca com rótulo e contagem anunciada.

## Próximas fases (plano)

- Núcleos específicos para os campeões mais jogados (a partir do uso real).
- Composição inimiga completa (5 adversários) com inferência somada.
- Leitura de print da tela de carregamento (com confirmação manual).
- Runas e feitiços de invocador situacionais.
