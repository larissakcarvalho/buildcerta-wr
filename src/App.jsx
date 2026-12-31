// BuildCerta WR — interface (React + Vite, PWA).
//
// Assistente manual de builds do Wild Rift para quem está começando:
// a pessoa escolhe campeão, rota, adversário/equipes e problemas da
// partida, e recebe a build adaptada com explicações em linguagem
// simples. Não há API do Wild Rift nem leitura do jogo: tudo é manual,
// a partir dos dados versionados por patch em src/data/.
//
// Organização deste arquivo:
// - componentes de apresentação e seleção (tutorial de rotas, glossário,
//   seletores de campeão/rota/equipe, resultado da build, ferramentas);
// - o componente App, que guarda o estado da partida e liga a interface
//   à engine pura em src/engine/ (recomendação, persistência da partida,
//   dados da usuária, notificação do próximo item).
// A lógica de regra fica na engine (testável sem navegador); aqui fica
// só estado de tela, efeitos (salvar, notificar, compartilhar) e JSX.

import { useEffect, useMemo, useRef, useState } from "react";
import dados from "./data/patch-7.3i.json";
import icones from "./data/icones.json";
import { recomendar, planejarCompra, MODOS_JOGO, passosDoModo } from "./engine/recommend.js";
import {
  buscarCampeoes, ordenarPorUso, registrarUso, GLOSSARIO, FRASES_CHAT,
  progressoCompra, exemploDoItem,
} from "./engine/experiencia.js";
import {
  temLinkCompartilhado, estadoConfereComLink, sanearEstado, salvarPartida, lerPartida,
  limparPartida, ESTADO_VAZIO,
} from "./engine/partida.js";
import {
  inicializarDados, salvarDados, alternarCampeaoAtalho,
  registrarNoHistorico, atualizarResultadoPartida,
  removerPartidaDoHistorico, estatisticasHistorico, dicaHistorico,
  textoFalaProximoItem, normalizarChaveBuild,
  CHAVE_DADOS, CHAVE_PARTIDA_ATUAL, CHAVES_LEGADO,
} from "./engine/usuario.js";
import {
  iniciarContadorIniciante, registrarAlternanciaIniciante,
  marcarEventoInicioEnviado, EVENTO_INICIO_PRIMEIRA_SEMANA,
} from "./engine/contador-iniciante.js";
import { TUTORIAIS_ROTAS, tutorialDaRota } from "./engine/rotas.js";
import { mudancasDaBuild } from "./engine/mudancas-patch.js";
import { registrarEvento } from "./engine/analytics.js";
import {
  montarEstadoNotificacao, notificacaoDoEstado, estadoSuporteNotificacao,
  MENSAGENS_NOTIFICACAO, TAG_NOTIFICACAO_BUILD, acoesNotificacaoBuild,
  suportaAcoesNotificacao, explicacaoAcoesNotificacao,
  salvarEstadoNotificacao, lerEstadoNotificacao, limparEstadoNotificacao,
} from "./engine/notificacao.js";

const formatarOuro = (valor) => `${valor.toLocaleString("pt-BR")} de ouro`;

// Autoria do projeto (assinatura da Larissa).
const AUTORA = {
  nome: "Larissa Carvalho",
  ano: 2026,
  links: [
    { rotulo: "GitHub", detalhe: "@larissakcarvalho", url: "https://github.com/larissakcarvalho" },
    { rotulo: "Instagram", detalhe: "@dev.larissakcarvalho", url: "https://www.instagram.com/dev.larissakcarvalho/" },
    { rotulo: "Portfólio", detalhe: "site pessoal", url: "https://muse.ai/s/site-portfolio-pessoal-xmxe6xwxaxixg8emxo/tltco81BxSHwxtWLnH7hP29PLrcnF0A7_-RHNXl0rl8" },
  ],
};

function LinksAutora({ className = "links-autora" }) {
  return (
    <ul className={className}>
      {AUTORA.links.map((link) => (
        <li key={link.rotulo}>
          <a href={link.url} target="_blank" rel="noreferrer">
            {link.rotulo} <span>{link.detalhe}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

// Seção "Sobre" discreta, na aba Ferramentas.
function SobreAutora() {
  return (
    <section className="painel painel-sobre" aria-labelledby="sobre-autora">
      <div className="painel-cabecalho">
        <h2 id="sobre-autora">Sobre</h2>
      </div>
      <p className="ajuda">
        O BuildCerta WR foi criado por <strong>{AUTORA.nome}</strong>,
        desenvolvedora full stack, para ajudar quem está começando no Wild Rift
        a montar a build entendendo o porquê de cada item — nasceu para ajudar
        a namorada dela, iniciante no jogo, e hoje é aberto para todo mundo.
      </p>
      <p className="ajuda">
        Achou algum nome de item diferente do jogo ou tem uma sugestão? Fale
        com ela por um destes canais:
      </p>
      <LinksAutora />
      <p className="assinatura-sobre">
        © {AUTORA.ano} {AUTORA.nome} — código e conteúdo original do app.
        Campeões, itens e imagens do jogo pertencem à Riot Games. Projeto
        de fã criado sob a política "Legal Jibber Jabber" da Riot Games,
        que não endossa nem patrocina este projeto.
      </p>
    </section>
  );
}

// ---------- Tutorial de rotas (ideia da Manu) ----------
// Mapa esquemático próprio em SVG, sem imagem do jogo: base aliada no
// canto inferior esquerdo, inimiga no superior direito, rio na diagonal,
// as três rotas e os covis dos objetivos. A rota escolhida aparece
// destacada em ciano tracejado (não depende só da cor) e os pontos
// numerados têm legenda em texto logo abaixo.
const CAMINHOS_ROTAS = {
  barao: "M10 90 L10 14 Q10 10 14 10 L90 10",
  meio: "M10 90 L90 10",
  dragao: "M10 90 L86 90 Q90 90 90 86 L90 10",
  suporte: "M10 90 L86 90 Q90 90 90 86 L90 10",
};

function MapaRota({ tutorial }) {
  const destaque = CAMINHOS_ROTAS[tutorial.id];
  return (
    <figure className="mapa-rota">
      <svg
        viewBox="0 0 100 100" role="img"
        aria-label={tutorial.mapaDescricao}
      >
        <title>{`Mapa esquemático da rota ${tutorial.rotulo}`}</title>
        <desc>{tutorial.mapaDescricao}</desc>
        <defs>
          <clipPath id="mapa-recorte">
            <rect x="1" y="1" width="98" height="98" rx="4" />
          </clipPath>
        </defs>
        <rect className="mapa-fundo" x="1" y="1" width="98" height="98" rx="4" />
        <g clipPath="url(#mapa-recorte)">
        {/* Selva: áreas entre as rotas */}
        <polygon className="mapa-selva" points="14,86 14,44 34,30 44,52 34,86" />
        <polygon className="mapa-selva" points="86,14 86,56 66,70 56,48 66,14" />
        {tutorial.id === "selva" && (
          <>
            <polygon className="mapa-selva-destaque" points="14,86 14,44 34,30 44,52 34,86" />
            <polygon className="mapa-selva-destaque" points="86,14 86,56 66,70 56,48 66,14" />
          </>
        )}
        {/* Rio */}
        <path className="mapa-rio" d="M26 2 Q42 30 52 50 Q62 70 76 98" />
        {/* Rotas */}
        <path className="mapa-linha" d={CAMINHOS_ROTAS.barao} />
        <path className="mapa-linha" d={CAMINHOS_ROTAS.meio} />
        <path className="mapa-linha" d={CAMINHOS_ROTAS.dragao} />
        {destaque && <path className="mapa-linha-destaque" d={destaque} />}
        {/* Covis dos objetivos */}
        <g className="mapa-covil">
          <circle cx="38" cy="30" r="5.2" />
          <text x="38" y="32.4">A/B</text>
        </g>
        <g className="mapa-covil">
          <circle cx="64" cy="72" r="5.2" />
          <text x="64" y="74.4">D</text>
        </g>
        {/* Bases */}
        <g className="mapa-base mapa-base-aliada">
          <rect x="2.5" y="84" width="13" height="11" rx="2" />
          <text x="9.5" y="92">Você</text>
        </g>
        <g className="mapa-base mapa-base-inimiga">
          <rect x="84.5" y="5" width="13" height="11" rx="2" />
          <text x="90.5" y="13">Rival</text>
        </g>
        </g>
        {/* Pontos numerados do tutorial */}
        {tutorial.pontos.map((ponto, i) => (
          <g key={ponto.rotulo} className="mapa-ponto">
            <circle cx={ponto.x} cy={ponto.y} r="4.4" />
            <text x={ponto.x} y={ponto.y + 1.7}>{i + 1}</text>
          </g>
        ))}
      </svg>
      <figcaption>
        <ol className="mapa-legenda">
          {tutorial.pontos.map((ponto) => (
            <li key={ponto.rotulo}>{ponto.rotulo}</li>
          ))}
        </ol>
        <p className="mapa-legenda-extra">
          A/B = covil do arauto e do barão · D = covil do dragão. Desenho
          esquemático para se orientar, não é o mapa do jogo.
        </p>
      </figcaption>
    </figure>
  );
}

// Tela "Rotas": tutorial por função (conteúdo em src/engine/rotas.js).
// Mostra mapa esquemático, passos numerados, erros comuns e checklist;
// o botão de montar build leva direto ao fluxo já com a rota escolhida.
function TutorialRotas({ rotaTutorialId, aoMudarRotaTutorial, iniciante, aoMontarBuildNaRota }) {
  const tutorial = tutorialDaRota(rotaTutorialId);
  const [marcados, setMarcados] = useState({});
  const alternarCheck = (indice) => {
    const chave = `${tutorial.id}:${indice}`;
    setMarcados((atual) => ({ ...atual, [chave]: !atual[chave] }));
  };
  const feitos = tutorial.checklist.filter(
    (_, i) => marcados[`${tutorial.id}:${i}`],
  ).length;
  return (
    <section className="rotas-tutorial" aria-label="Tutorial de rotas">
      <div className="painel painel-rotas-cabecalho">
        <div className="painel-cabecalho">
          <h2>Tutorial de rotas</h2>
        </div>
        <p className="ajuda">
          O passo a passo de cada rota, em linguagem simples: onde começar,
          quando sair para ajudar o time, os objetivos e o que fazer depois
          da torre. Escolha a rota que você vai jogar:
        </p>
        <div className="seletor-rotas-tutorial" role="group" aria-label="Escolher rota do tutorial">
          {TUTORIAIS_ROTAS.map((rota) => (
            <button
              key={rota.id} type="button" className="botao-rota-tutorial"
              aria-pressed={tutorial.id === rota.id}
              onClick={() => aoMudarRotaTutorial(rota.id)}
            >
              <strong>{rota.rotulo}</strong>
              <small>{rota.apelido}</small>
            </button>
          ))}
        </div>
      </div>

      <div className="rotas-conteudo">
        <div className="rotas-coluna-mapa">
          <div className="painel painel-mapa-rota">
            <div className="painel-cabecalho">
              <h3>{tutorial.rotulo} — {tutorial.apelido}</h3>
            </div>
            <p className="ajuda">{tutorial.resumo}</p>
            <MapaRota tutorial={tutorial} />
            <p className="missao-rota">{tutorial.missao}</p>
            <button
              type="button" className="filtro filtro-montar-rota"
              onClick={() => aoMontarBuildNaRota(tutorial.id)}
            >
              Montar build nesta rota →
            </button>
          </div>
        </div>

        <div className="rotas-coluna-etapas">
          <ol className="etapas-rota">
            {tutorial.etapas.map((etapa, i) => (
              <li key={etapa.titulo} className="painel etapa-rota">
                <div className="etapa-rota-cabecalho">
                  <span className="etapa-rota-numero" aria-hidden="true">{i + 1}</span>
                  <div>
                    <h3>{etapa.titulo}</h3>
                    <p className="etapa-rota-quando">{etapa.quando}</p>
                  </div>
                </div>
                <p className="ajuda">{etapa.texto}</p>
                {iniciante && etapa.dicas.length > 0 && (
                  <ul className="dicas-rota">
                    {etapa.dicas.map((dica) => (
                      <li key={dica}>{dica}</li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>

          <div className="rotas-fechamento">
            <div className="painel painel-erros-rota">
              <div className="painel-cabecalho">
                <h3>Erros comuns de iniciante</h3>
              </div>
              <ul className="lista-erros-rota">
                {tutorial.erros.map((erro) => (
                  <li key={erro}>{erro}</li>
                ))}
              </ul>
            </div>
            <div className="painel painel-checklist-rota">
              <div className="painel-cabecalho">
                <h3>Checklist rápido</h3>
              </div>
              <p className="ajuda">
                Marque durante a partida: {feitos} de {tutorial.checklist.length} feitos.
              </p>
              <ul className="checklist-rota">
                {tutorial.checklist.map((item, i) => {
                  const chave = `${tutorial.id}:${i}`;
                  return (
                    <li key={item}>
                      <label>
                        <input
                          type="checkbox"
                          checked={Boolean(marcados[chave])}
                          onChange={() => alternarCheck(i)}
                        />
                        <span>{item}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
              {feitos > 0 && (
                <button
                  type="button" className="filtro"
                  onClick={() => setMarcados((atual) => {
                    const novo = { ...atual };
                    tutorial.checklist.forEach((_, i) => {
                      delete novo[`${tutorial.id}:${i}`];
                    });
                    return novo;
                  })}
                >
                  Desmarcar tudo
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const normalizar = (texto) =>
  texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const nomeCampeao = (id) => dados.campeoes.find((c) => c.id === id)?.nome;

// Ícone do Data Dragon (CDN da Riot) com fallback elegante: sem ícone
// mapeado ou se a imagem falhar, mostra a inicial em losango.
function Icone({ src, nome, tamanho = "medio" }) {
  const [falhou, setFalhou] = useState(false);
  if (!src || falhou) {
    return (
      <span className={`inicial inicial-${tamanho}`} aria-hidden="true">
        {nome.charAt(0)}
      </span>
    );
  }
  return (
    <img
      className={`icone icone-${tamanho}`}
      src={src}
      // Decorativo: o nome do campeão/item já está em texto ao lado;
      // alt repetindo o nome só polui a leitura de tela.
      alt=""
      width={tamanho === "pequeno" ? 28 : tamanho === "grande" ? 52 : 44}
      height={tamanho === "pequeno" ? 28 : tamanho === "grande" ? 52 : 44}
      loading="lazy"
      decoding="async"
      onError={() => setFalhou(true)}
    />
  );
}

const IconeCampeao = ({ campeao, tamanho }) => (
  <Icone src={icones.campeoes[campeao.id]} nome={campeao.nome} tamanho={tamanho} />
);

// Exemplo antes/depois na home (feedback Indie Hackers, 29/12): prova
// real ao lado do fluxo, sem métrica inventada. Os itens e as
// explicações vêm do motor de regras com os dados do patch atual —
// se o patch mudar, o exemplo muda junto, nunca fica desatualizado.
// "Antes" é a build pronta que só lista nomes; "depois" é a mesma
// build com ordem de compra e o porquê de cada item, para iniciante.
function ExemploAntesDepois() {
  const exemplo = useMemo(
    () => recomendar(dados, { campeaoId: "sivir", rotaId: "dragao" }),
    [],
  );
  const itens = exemplo?.ordemCompra?.slice(0, 3) ?? [];
  if (itens.length === 0) return null;
  return (
    <section className="antes-depois" aria-label="Exemplo: build só com nomes e build explicada">
      <h2 className="antes-depois-titulo">
        Sivir na rota do dragão, patch {dados.patch}: o que muda aqui
      </h2>
      <div className="antes-depois-grade">
        <div className="antes-depois-lado antes">
          <h3>Antes: só os nomes</h3>
          <ul>
            {itens.map((item) => (
              <li key={item.itemId}>{item.nome}</li>
            ))}
          </ul>
          <p>Sem ordem, sem o porquê. Quem está começando trava na loja.</p>
        </div>
        <div className="antes-depois-lado depois">
          <h3>Depois: ordem e o porquê</h3>
          <ol>
            {itens.map((item) => (
              <li key={item.itemId}>
                <Icone src={icones.itens[item.itemId]} nome={item.nome} tamanho="pequeno" />
                <span>
                  <strong>{item.nome}</strong>
                  <small>{item.explicacao}</small>
                </span>
              </li>
            ))}
          </ol>
          <p>Primeiras compras na ordem certa, explicadas em linguagem simples.</p>
        </div>
      </div>
    </section>
  );
}

// "O que mudou na sua build": quando o patch troca um item da build
// base, a mudança aparece aqui, antes da ordem de compra — quem está
// começando vai no item que lembra, então a troca precisa ser vista
// antes da partida, não descoberta na loja. As trocas vêm do
// changelog do patch (dados.mudancasPatch.trocasDeBuild), conferidas
// contra a build atual pela engine; sem troca registrada para este
// campeão/rota, o bloco não aparece. No 7.3i a lista está vazia.
function OQueMudou({ resultado }) {
  const mudancas = mudancasDaBuild(dados, resultado);
  if (mudancas.length === 0) return null;
  return (
    <section className="o-que-mudou" aria-label="O que mudou na sua build neste patch">
      <h3>
        O que mudou na sua build
        {mudancas[0].patchAnterior
          ? ` (do patch ${mudancas[0].patchAnterior} para o ${dados.patch})`
          : ` no patch ${dados.patch}`}
      </h3>
      <ul>
        {mudancas.map((mudanca) => (
          <li key={`${mudanca.saiu.itemId}-${mudanca.entrou.itemId}`}>
            <span>
              Sai <strong>{mudanca.saiu.nome}</strong>, entra{" "}
              <strong>{mudanca.entrou.nome}</strong>. {mudanca.motivo}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// Passos canônicos do fluxo. No ARAM não há rota nem adversário de rota,
// então o fluxo encolhe (passosDoModo) e a numeração exibida se ajusta.
const PASSOS = [
  { id: "campeao", numero: 1, rotulo: "Seu campeão", curto: "Você" },
  { id: "rota", numero: 2, rotulo: "Rota", curto: "Rota" },
  { id: "equipe", numero: 3, rotulo: "Sua equipe", curto: "Time" },
  { id: "adversario", numero: 4, rotulo: "Adversário de rota", curto: "Rival" },
  { id: "inimigos", numero: 5, rotulo: "Equipe adversária", curto: "Rivais" },
  { id: "problemas", numero: 6, rotulo: "Problemas da partida", curto: "Problemas" },
  { id: "build", numero: 7, rotulo: "Sua build", curto: "Build" },
];


// Termo do glossário tocável: tocar mostra a explicação simples ali mesmo.
function TermoGlossario({ termo, definicao }) {
  const [aberto, setAberto] = useState(false);
  return (
    <span className="termo-glossario">
      <button
        type="button"
        className="termo-botao"
        aria-expanded={aberto}
        aria-label={`O que é ${termo}?`}
        onClick={() => setAberto(!aberto)}
      >
        {termo}
      </button>
      {aberto && <span className="termo-definicao" role="note">{definicao}</span>}
    </span>
  );
}

const REGEX_GLOSSARIO = new RegExp(
  `\\b(${[...GLOSSARIO].sort((a, b) => b.termo.length - a.termo.length)
    .map((g) => g.termo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|")})\\b`,
  "gi",
);

// Transforma termos conhecidos do texto em botões do glossário.
function TextoComGlossario({ texto }) {
  if (!texto) return null;
  const partes = String(texto).split(REGEX_GLOSSARIO);
  return (
    <>
      {partes.map((parte, i) => {
        const entrada = GLOSSARIO.find(
          (g) => g.termo.toLowerCase() === parte.toLowerCase(),
        );
        return entrada ? (
          <TermoGlossario key={i} termo={parte} definicao={entrada.definicao} />
        ) : (
          <span key={i}>{parte}</span>
        );
      })}
    </>
  );
}

// Glossário completo (Ferramentas): os mesmos termos que aparecem
// tocáveis nos textos da build, para consultar fora da partida.
function Glossario() {
  const [busca, setBusca] = useState("");
  const termo = normalizar(busca.trim());
  const lista = GLOSSARIO.filter(
    (g) => !termo || normalizar(g.termo).includes(termo) || normalizar(g.definicao).includes(termo),
  );
  return (
    <details className="painel painel-glossario">
      <summary>Glossário: o que significa isso?</summary>
      <p className="ajuda">
        CC, poke, farm, burst… toque num termo sublinhado em qualquer explicação
        do app, ou procure aqui.
      </p>
      <label className="busca">
        <span className="rotulo-busca">Buscar termo</span>
        <input
          type="search" value={busca} onChange={(e) => setBusca(e.target.value)}
          placeholder="Ex.: CC, farm, gank…" autoComplete="off"
        />
      </label>
      <dl className="lista-glossario">
        {lista.map((g) => (
          <div key={g.termo}>
            <dt>{g.termo}</dt>
            <dd>{g.definicao}</dd>
          </div>
        ))}
        {lista.length === 0 && <p className="vazio">Nenhum termo com esse nome.</p>}
      </dl>
    </details>
  );
}

// Frases prontas e educadas para colar no chat do jogo, com copiar
// em um toque — comunicação rápida sem digitar no meio da partida.
function FrasesChat() {
  const [copiada, setCopiada] = useState(null);
  const copiar = async (frase) => {
    try {
      await navigator.clipboard.writeText(frase.texto);
      setCopiada(frase.id);
      setTimeout(() => setCopiada(null), 2000);
    } catch { setCopiada(null); }
  };
  return (
    <details className="painel painel-frases">
      <summary>Frases prontas para o chat do jogo</summary>
      <p className="ajuda">Toque em copiar e cole no chat da partida. Curtas e educadas funcionam melhor.</p>
      <ul className="lista-frases">
        {FRASES_CHAT.map((f) => (
          <li key={f.id}>
            <span className="frase-categoria">{f.categoria}</span>
            <span className="frase-texto">{f.texto}</span>
            <button type="button" className="filtro" onClick={() => copiar(f)}>
              {copiada === f.id ? "✓ Copiada" : "Copiar"}
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}

// Convite para instalar o PWA. No iPhone a instalação na Tela de
// Início é o que libera a notificação do próximo item (iOS 16.4+),
// por isso o passo a passo aparece aqui e não só no botão de avisar.
function InstalarApp() {
  const [prompt, setPrompt] = useState(null);
  const [instalado, setInstalado] = useState(() => window.matchMedia("(display-mode: standalone)").matches);
  useEffect(() => {
    const aoPrompt = (e) => { e.preventDefault(); setPrompt(e); };
    const aoInstalar = () => { setInstalado(true); setPrompt(null); };
    window.addEventListener("beforeinstallprompt", aoPrompt);
    window.addEventListener("appinstalled", aoInstalar);
    return () => {
      window.removeEventListener("beforeinstallprompt", aoPrompt);
      window.removeEventListener("appinstalled", aoInstalar);
    };
  }, []);
  if (instalado) return null;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  return (
    <section className="painel painel-instalar" aria-labelledby="instalar-titulo">
      <div className="painel-cabecalho">
        <h2 id="instalar-titulo">Instalar como app</h2>
        <span className="opcional">opcional</span>
      </div>
      <p className="ajuda">
        Na tela inicial, o BuildCerta abre em um toque e funciona offline
        entre partidas — perfeito para a tela de carregamento.
      </p>
      {prompt ? (
        <button
          type="button" className="botao botao-avancar botao-instalar"
          onClick={async () => { await prompt.prompt(); setPrompt(null); }}
        >
          Instalar o BuildCerta
        </button>
      ) : (
        <p className="ajuda">
          {ios
            ? "No iPhone/iPad: toque em Compartilhar (o quadrado com a seta) e depois em “Adicionar à Tela de Início”."
            : "No Android/Chrome: toque no menu (⋮) e em “Instalar app” ou “Adicionar à tela inicial”."}
        </p>
      )}
    </section>
  );
}

// Modo rápido: campeão (+ adversário fora do ARAM) e a build aparece.
// Busca compacta do modo rápido: atalhos/recentes primeiro e filtro
// por nome ou apelido (ex.: "mf" acha Miss Fortune), sem grade enorme.
function BuscaRapida({ rotulo, selecionadoId, aoSelecionar, prioritarios }) {
  const [busca, setBusca] = useState("");
  const resultados = useMemo(
    () => ordenarPorUso(buscarCampeoes(dados.campeoes, busca), prioritarios).slice(0, 8),
    [busca, prioritarios],
  );
  return (
    <div className="busca-rapida">
      <label className="busca">
        <span className="rotulo-busca">{rotulo}</span>
        <input
          type="search" value={busca} onChange={(e) => setBusca(e.target.value)}
          placeholder="Nome ou apelido: MF, mumu, gata…" autoComplete="off"
        />
      </label>
      {selecionadoId && (
        <p className="escolha-atual">✓ {nomeCampeao(selecionadoId)}</p>
      )}
      <div className="grade-rapida" role="group" aria-label={rotulo}>
        {resultados.map((c) => (
          <button
            key={c.id} type="button" className="cartao-campeao"
            aria-pressed={selecionadoId === c.id}
            onClick={() => aoSelecionar(c.id)}
          >
            <IconeCampeao campeao={c} />
            <span className="cartao-texto"><strong>{c.nome}</strong></span>
          </button>
        ))}
        {resultados.length === 0 && <p className="vazio">Nenhum campeão com esse nome ou apelido.</p>}
      </div>
    </div>
  );
}

function ModoRapido({ campeaoId, oponenteId, aoCampeao, aoOponente, prioritarios, aoVerBuild, modoId, atalhos = [] }) {
  const ehAram = modoId === "aram";
  return (
    <section className="painel painel-rapido" aria-labelledby="rapido-titulo">
      <div className="painel-cabecalho">
        <h2 id="rapido-titulo">⚡ Rápido</h2>
        <span className="opcional">{ehAram ? "1 escolha e pronto" : "2 escolhas e pronto"}</span>
      </div>
      <p className="ajuda">
        {ehAram
          ? "No ARAM não tem rota nem adversário de rota: escolha o campeão que caiu para você e a build de luta em equipe aparece. Equipes e problemas continuam no fluxo completo."
          : "Sem passar por todas as etapas: seu campeão, o adversário da rota e a build aparece. Equipes, rota e problemas continuam no fluxo completo."}
      </p>
      {atalhos.length > 0 && (
        <div className="atalhos-campeoes" role="group" aria-label="Seus campeões">
          <span className="rotulo-busca">Seus campeões</span>
          <div className="linha-atalhos">
            {atalhos.map((c) => (
              <button
                key={c.id} type="button" className="atalho-campeao"
                aria-pressed={campeaoId === c.id}
                onClick={() => aoCampeao(c.id)}
              >
                <IconeCampeao campeao={c} tamanho="grande" />
                <span>{c.nome}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="grade-modo-rapido">
        <BuscaRapida rotulo={ehAram ? "Campeão que caiu para você" : "Seu campeão"} selecionadoId={campeaoId} aoSelecionar={aoCampeao} prioritarios={prioritarios} />
        {!ehAram && (
          <BuscaRapida rotulo="Adversário da rota" selecionadoId={oponenteId} aoSelecionar={aoOponente} prioritarios={prioritarios} />
        )}
      </div>
      <button
        type="button" className="botao botao-avancar botao-rapido"
        disabled={!campeaoId} onClick={aoVerBuild}
      >
        {campeaoId ? "Ver minha build →" : "Escolha seu campeão"}
      </button>
    </section>
  );
}

// Ícones simples de rota (SVG próprio, sem arte da Riot).
const ICONES_ROTA = {
  barao: "M12 3 20 6v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6Z",
  selva: "M5 19C5 10 11 4 20 4c0 9-6 15-15 15Zm0 0c3-6 7-10 12-12",
  meio: "M12 3l7 9-7 9-7-9Z",
  dragao: "M4 12h13M13 5l7 7-7 7M4 7v10",
  suporte: "M12 20s-7-4.3-9-9c-1.2-3 .8-6.5 4-6.5C9.4 4.5 11 6 12 7c1-1 2.6-2.5 5-2.5 3.2 0 5.2 3.5 4 6.5-2 4.7-9 9-9 9Z",
};

// Escolha da rota do campeão. Só oferece rotas em que o campeão joga;
// a rota muda a build de verdade (suporte leva item de missão, selva
// leva Golpear), então ela é um passo do fluxo, não um enfeite.
function SeletorRota({ campeao, rotaId, aoSelecionar, ativo }) {
  const rotaAtual = rotaId ?? campeao?.rotas[0] ?? null;
  return (
    <section
      className={`painel${ativo ? " painel-ativo" : ""}`}
      aria-labelledby="passo-rota"
      data-passo="2"
    >
      <div className="painel-cabecalho">
        <h2 id="passo-rota">
          <span className="passo" aria-hidden="true">2</span>
          Sua rota
        </h2>
        {rotaAtual && (
          <span className="escolha-atual">
            ✓ {dados.rotas.find((r) => r.id === rotaAtual)?.rotulo}
          </span>
        )}
      </div>
      <p className="ajuda">
        {campeao
          ? `Em qual rota você vai jogar de ${campeao.nome}? A rota muda a build: selva pede Golpear, suporte começa com item de missão e rota solo pede mais defesa. As rotas marcadas são as mais comuns para ${campeao.nome} — mas pode escolher outra.`
          : "Escolha seu campeão no passo 1 e depois a rota: ela muda a build (selva, suporte e rota solo jogam diferente)."}
      </p>
      <div className="grade-rotas" role="group" aria-label="Sua rota nesta partida">
        {dados.rotas.map((r) => {
          const comum = campeao?.rotas.includes(r.id);
          return (
            <button
              key={r.id}
              type="button"
              className="cartao-rota"
              data-comum={Boolean(comum)}
              aria-pressed={rotaAtual === r.id}
              onClick={() => aoSelecionar(r.id)}
            >
              <span className="rota-icone" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
                  <path d={ICONES_ROTA[r.id]} />
                </svg>
              </span>
              <strong>{r.rotulo}</strong>
              <small>{comum ? `comum p/ ${campeao.nome}` : r.descricao}</small>
            </button>
          );
        })}
      </div>
      {campeao && rotaAtual && (
        <p className="rota-resumo" aria-live="polite">
          <span>
            <strong>{campeao.nome} de {dados.rotas.find((r) => r.id === rotaAtual)?.rotulo}</strong>
            {campeao.rotas.includes(rotaAtual)
              ? " — rota comum para esse campeão."
              : " — rota fora do comum: a build se adapta, mas as trocas podem ser mais difíceis."}
          </span>
        </p>
      )}
    </section>
  );
}

// Grade de seleção de campeão (você ou adversário de rota): busca por
// nome/apelido, filtro por rota e atalhos/recentes no topo. Quem já
// foi escolhido do outro lado sai das opções para não duplicar.
function SeletorCampeao({ id, numero, titulo, ajuda, selecionadoId, aoSelecionar, permitirLimpar, ativo, prioritarios = [], mostrarFiltroRota = true, atalhos = [], rotaPreferidaRotulo = null, aoAtalho = null }) {
  const [busca, setBusca] = useState("");
  const [rota, setRota] = useState("todas");
  const lista = useMemo(() => {
    const achados = buscarCampeoes(dados.campeoes, busca).filter(
      (c) => rota === "todas" || c.rotas.includes(rota),
    );
    // Sem busca, recentes/favoritos primeiro; buscando, o apelido exato manda.
    return busca.trim() ? achados : ordenarPorUso(achados, prioritarios);
  }, [busca, rota, prioritarios]);

  return (
    <section
      className={`painel painel-seletor${ativo ? " painel-ativo" : ""}`}
      aria-labelledby={id}
      data-passo={numero}
    >
      <div className="painel-cabecalho">
        <h2 id={id}>
          <span className="passo" aria-hidden="true">{numero}</span>
          {titulo}
        </h2>
        {selecionadoId && (
          <span className="escolha-atual">
            ✓ {nomeCampeao(selecionadoId)}
          </span>
        )}
      </div>
      <p className="ajuda">{ajuda}</p>

      {atalhos.length > 0 && (
        <div className="atalhos-campeoes" role="group" aria-label="Seus campeões">
          <span className="rotulo-busca">
            Seus campeões
            {rotaPreferidaRotulo ? ` · rota ${rotaPreferidaRotulo} já selecionada` : ""}
          </span>
          <div className="linha-atalhos">
            {atalhos.map((c) => (
              <button
                key={c.id} type="button" className="atalho-campeao"
                aria-pressed={selecionadoId === c.id}
                onClick={() => (aoAtalho ?? aoSelecionar)(c.id)}
              >
                <IconeCampeao campeao={c} tamanho="grande" />
                <span>{c.nome}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="barra-busca">
        <label className="busca">
          <span className="rotulo-busca">Buscar campeão</span>
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Nome ou apelido: MF, mumu, gata…"
            autoComplete="off"
          />
        </label>
        {mostrarFiltroRota && (
        <div className="filtros" role="group" aria-label="Filtrar por rota">
          {[{ id: "todas", rotulo: "Todas" }, ...dados.rotas].map((r) => (
            <button
              key={r.id}
              type="button"
              className="filtro"
              aria-pressed={rota === r.id}
              onClick={() => setRota(r.id)}
            >
              {r.rotulo}
            </button>
          ))}
        </div>
        )}
        <p className="contagem" aria-live="polite">
          {lista.length} {lista.length === 1 ? "campeão" : "campeões"}
          {rota !== "todas" &&
            ` na rota ${dados.rotas.find((r) => r.id === rota)?.rotulo}`}
        </p>
      </div>

      <div className="grade-campeoes" role="group" aria-label={titulo}>
        {lista.map((c) => (
          <button
            key={c.id}
            type="button"
            className="cartao-campeao"
            aria-pressed={selecionadoId === c.id}
            onClick={() =>
              aoSelecionar(permitirLimpar && selecionadoId === c.id ? null : c.id)
            }
          >
            <IconeCampeao campeao={c} />
            <span className="cartao-texto">
              <strong>{c.nome}</strong>
              <small>
                {c.rotas
                  .map((r) => dados.rotas.find((x) => x.id === r)?.rotulo)
                  .join(" · ")}
              </small>
<SeloPatch balanceamento={c.balanceamento} />
            </span>
          </button>
        ))}
        {lista.length === 0 && (
          <p className="vazio">Nenhum campeão com esse nome ou apelido nessa rota. Confira a escrita.</p>
        )}
      </div>
    </section>
  );
}

// Seleção de equipe (sua ou adversária): principal já escolhido (você ou o
// adversário de rota) + até completar 5, com vagas visíveis. Opcional:
// quem só quer o básico pula sem travar.
function SeletorEquipe({
  id, numero, titulo, ajuda, selecionados, principalId, principalRotulo,
  principalVazio, bloqueados, aoAlternar, ativo, buscaRotulo, placeholder,
  maxSelecionados = 4,
}) {
  const [busca, setBusca] = useState("");
  const total = selecionados.length + (principalId ? 1 : 0);
  const cheio = selecionados.length >= maxSelecionados;
  const lista = useMemo(() => {
    const termo = normalizar(busca.trim());
    return dados.campeoes.filter(
      (c) => !termo || normalizar(c.nome).includes(termo),
    );
  }, [busca]);
  const vagas = Math.max(0, 5 - total);

  return (
    <section
      className={`painel painel-seletor${ativo ? " painel-ativo" : ""}`}
      aria-labelledby={id}
      data-passo={numero}
    >
      <div className="painel-cabecalho">
        <h2 id={id}>
          <span className="passo" aria-hidden="true">{numero}</span>
          {titulo}
        </h2>
        <span className="opcional">opcional · {total}/5</span>
      </div>
      <p className="ajuda">{ajuda}</p>

      <div className="equipe-slots" aria-label={`${titulo}: ${total} de 5 escolhidos`}>
        {principalId ? (
          <span className="slot-equipe slot-principal">
            <Icone src={icones.campeoes[principalId]} nome={nomeCampeao(principalId)} tamanho="pequeno" />
            <span><strong>{nomeCampeao(principalId)}</strong><small>{principalRotulo}</small></span>
          </span>
        ) : (
          <span className="slot-equipe slot-vazio">
            <span><strong>{principalRotulo}</strong><small>{principalVazio}</small></span>
          </span>
        )}
        {selecionados.map((selId) => (
          <button
            key={selId}
            type="button"
            className="slot-equipe slot-escolhido"
            onClick={() => aoAlternar(selId)}
            aria-label={`Remover ${nomeCampeao(selId)} da equipe`}
          >
            <Icone src={icones.campeoes[selId]} nome={nomeCampeao(selId)} tamanho="pequeno" />
            <span><strong>{nomeCampeao(selId)}</strong><small>remover ✕</small></span>
          </button>
        ))}
        {Array.from({ length: vagas }, (_, i) => (
          <span key={i} className="slot-equipe slot-vazio" aria-hidden="true">
            <span><strong>Vaga livre</strong><small>opcional</small></span>
          </span>
        ))}
      </div>

      <div className="barra-busca">
        <label className="busca">
          <span className="rotulo-busca">{buscaRotulo}</span>
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder={placeholder}
            autoComplete="off"
          />
        </label>
        <p className="contagem" aria-live="polite">
          {cheio
            ? "Equipe completa (5). Toque em um nome acima para trocar."
            : `${lista.length} ${lista.length === 1 ? "campeão" : "campeões"} — toque para adicionar ou remover`}
        </p>
      </div>
      <div className="grade-campeoes grade-time" role="group" aria-label={titulo}>
        {lista.map((c) => {
          const selecionado = selecionados.includes(c.id);
          const motivoBloqueio = bloqueados[c.id];
          const bloqueado = Boolean(motivoBloqueio) || (cheio && !selecionado);
          return (
            <button
              key={c.id}
              type="button"
              className="cartao-campeao"
              aria-pressed={selecionado}
              disabled={bloqueado}
              onClick={() => aoAlternar(c.id)}
            >
              <IconeCampeao campeao={c} />
              <span className="cartao-texto">
                <strong>{c.nome}</strong>
                <small>
                  {motivoBloqueio ??
                    c.rotas
                      .map((r) => dados.rotas.find((x) => x.id === r)?.rotulo)
                      .join(" · ")}
                </small>
                <SeloPatch balanceamento={c.balanceamento} />
              </span>
            </button>
          );
        })}
        {lista.length === 0 && (
          <p className="vazio">Nenhum campeão com esse nome ou apelido. Confira a escrita.</p>
        )}
      </div>
    </section>
  );
}

function SeloPatch({ balanceamento }) {
  if (!balanceamento) return null;
  return (
    <span className={`selo-patch selo-patch-${balanceamento.tipo}`}>
      {balanceamento.tipo === "buff" && "↑ buffado"}
      {balanceamento.tipo === "nerf" && "↓ nerfado"}
      {balanceamento.tipo === "ajuste" && "↕ ajustado"}
    </span>
  );
}

// Tela da build pronta: ordem de compra com o próximo item em
// destaque, justificativa de cada situacional, abas de apoio (dicas,
// rota, runas/feitiços) e ações (favoritar, compartilhar, notificar,
// registrar partida). Recebe tudo por props: quem decide é o App e
// quem calcula é a engine — aqui é só apresentação e toques.
// Coach em linguagem natural (fases 1 e 2 do plano de IA): a jogadora
// pergunta com as palavras dela, declara elo e estilo, e o servidor
// devolve a build do motor de regras reordenada para os dois times,
// o elo e o estilo — com troca de no máximo 2 situacionais por
// alternativas que o próprio motor listou. Sem chave configurada,
// sem rede ou com resposta inválida, o servidor responde "regras" e
// aqui aparece só o aviso gentil — a build acima continua valendo.
// A pergunta vai sem nome nem conta; nada é guardado no aparelho.
// Depois da resposta, o voto "ajudou / não ajudou" vai só como
// contagem agregada no Umami (sem a pergunta, sem cookie novo e
// sem dado pessoal), para medir se o coach ajuda de verdade.
function CoachIA({ resultado }) {
  const [pergunta, setPergunta] = useState("");
  const [eloId, setEloId] = useState("iniciante");
  const [estiloId, setEstiloId] = useState("equilibrado");
  const [estado, setEstado] = useState("ocioso"); // ocioso | perguntando | pronto
  const [resposta, setResposta] = useState(null);
  const [feedback, setFeedback] = useState(null); // null | "ajudou" | "nao-ajudou"

  const perguntar = async (evento) => {
    evento.preventDefault();
    const texto = pergunta.trim();
    if (!texto || estado === "perguntando") return;
    setEstado("perguntando");
    registrarEvento("coach_perguntou");
    const controle = new AbortController();
    const relogio = setTimeout(() => controle.abort(), 12000);
    try {
      const retorno = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controle.signal,
        body: JSON.stringify({
          pergunta: texto,
          eloId,
          estiloId,
          campeaoId: resultado.campeao.id,
          oponenteId: resultado.oponente?.id ?? null,
          inimigosIds: resultado.composicao.inimigos.map((i) => i.id),
          aliadosIds: resultado.equipe.aliados.map((a) => a.id),
          modoId: resultado.modo.id,
          rotaId: resultado.rota.id === "aram" ? null : resultado.rota.id,
          problemasMarcados: resultado.problemas
            .filter((p) => p.origem === "marcado")
            .map((p) => p.id),
        }),
      });
      const json = retorno.ok ? await retorno.json() : null;
      if (json?.fonte === "ia" && Array.isArray(json.ordemItens)) {
        // Resposta nova libera um voto novo; o anterior continua
        // valendo até aqui, para não votar duas vezes na mesma.
        setFeedback(null);
        setResposta(json);
      } else {
        registrarEvento("coach_fallback");
        setResposta({ fonte: "regras" });
      }
    } catch {
      registrarEvento("coach_fallback");
      setResposta({ fonte: "regras" });
    } finally {
      clearTimeout(relogio);
      setEstado("pronto");
    }
  };

  // Um voto por resposta, só nesta tela: sem cookie nem armazenamento
  // no aparelho, recarregar a página permite votar de novo. É um
  // termômetro agregado do coach, não votação à prova de repetição.
  const votar = (voto) => {
    if (feedback) return;
    setFeedback(voto);
    registrarEvento(voto === "ajudou" ? "coach_ajudou" : "coach_nao_ajudou");
  };

  const passoPorId = new Map(resultado.ordemCompra.map((p) => [p.itemId, p]));

  return (
    <div className="bloco-dicas cartao-coach">
      <h3>Pergunta pro coach</h3>
      <p className="ajuda">
        Escreva com suas palavras, ex.: “tô contra muito tanque, compro o
        quê primeiro?”. O coach pesa os dois times, seu elo e seu estilo,
        reordena a build acima e pode trocar item situacional por outra
        resposta que o app já conhece — ele não inventa item. A pergunta
        vai sem nome nem conta, então não escreva dados pessoais.
      </p>
      <div className="coach-ajustes">
        <label className="busca coach-ajuste">
          <span className="rotulo-busca">Seu elo</span>
          <select value={eloId} onChange={(e) => setEloId(e.target.value)}>
            <option value="iniciante">Iniciante</option>
            <option value="baixo">Ferro a Ouro</option>
            <option value="medio">Platina a Esmeralda</option>
            <option value="alto">Diamante ou acima</option>
          </select>
        </label>
        <label className="busca coach-ajuste">
          <span className="rotulo-busca">Seu estilo</span>
          <select value={estiloId} onChange={(e) => setEstiloId(e.target.value)}>
            <option value="equilibrado">Equilibrado</option>
            <option value="seguro">Jogo seguro</option>
            <option value="dano">Quero dano</option>
            <option value="morro-muito">Morro muito</option>
          </select>
        </label>
      </div>
      <form className="coach-formulario" onSubmit={perguntar}>
        <label className="busca coach-campo">
          <span className="rotulo-busca">Sua pergunta sobre esta build</span>
          <input
            type="text"
            value={pergunta}
            maxLength={500}
            onChange={(e) => setPergunta(e.target.value)}
            placeholder="Ex.: morro muito, o que compro primeiro?"
          />
        </label>
        <button
          type="submit"
          className="filtro coach-botao"
          disabled={!pergunta.trim() || estado === "perguntando"}
        >
          {estado === "perguntando" ? "Pensando…" : "Perguntar"}
        </button>
      </form>
      <div aria-live="polite">
        {resposta?.fonte === "ia" && (
          <div className="coach-resposta">
            <p>
              <span className="selo selo-coach">sugerido pelo coach IA</span>
            </p>
            <p className="justificativa">{resposta.explicacao}</p>
            <ol className="coach-ordem">
              {resposta.ordemItens.map((itemId) => (
                <li key={itemId}>
                  <strong>{resposta.nomes?.[itemId] ?? passoPorId.get(itemId)?.nome ?? itemId}</strong>
                  {resposta.motivos?.[itemId] && (
                    <span className="coach-motivo"> — {resposta.motivos[itemId]}</span>
                  )}
                </li>
              ))}
            </ol>
            {(resposta.trocas ?? []).map((troca) => (
              <p className="ajuda" key={troca.entra}>
                Troca sugerida: sai{" "}
                <strong>{resposta.nomes?.[troca.sai] ?? troca.sai}</strong>,
                entra{" "}
                <strong>{resposta.nomes?.[troca.entra] ?? troca.entra}</strong>.
              </p>
            ))}
            <p className="ajuda">
              O núcleo da build acima não muda. Botas e item de suporte
              continuam onde estavam.
            </p>
            <div className="coach-feedback">
              <p className="ajuda">
                Essa resposta ajudou? O voto é anônimo e só entra na
                contagem geral — a pergunta não vai junto.
              </p>
              <div
                className="coach-feedback-botoes"
                role="group"
                aria-label="Essa resposta ajudou?"
              >
                <button
                  type="button"
                  className="filtro coach-feedback-botao"
                  aria-pressed={feedback === "ajudou"}
                  disabled={feedback !== null}
                  onClick={() => votar("ajudou")}
                >
                  Ajudou
                </button>
                <button
                  type="button"
                  className="filtro coach-feedback-botao"
                  aria-pressed={feedback === "nao-ajudou"}
                  disabled={feedback !== null}
                  onClick={() => votar("nao-ajudou")}
                >
                  Não ajudou
                </button>
              </div>
              {feedback && (
                <p className="ajuda" role="status">
                  Obrigado pelo voto!
                </p>
              )}
            </div>
          </div>
        )}
        {resposta?.fonte === "regras" && (
          <p className="ajuda" role="status">
            O coach não respondeu agora — vale a build acima, montada pelas
            regras do app.
          </p>
        )}
      </div>
    </div>
  );
}

function Resultado({ numero = 7, resultado, iniciante, ativo, perdendoLane, aoAlternarPerdendo, favorito, aoFavoritar, aoCompartilhar, copiado, ouro, aoMudarOuro, rotaId, aoMudarRota, comprados = [], aoAlternarComprado, aoDesfazerCompra, aba = "build", aoMudarAba, notificarLigado = false, aoAlternarNotificar, mensagemNotificacao = "", aoRegistrarPartida, partidaRegistrada = false }) {
  const plano = resultado && ouro !== "" ? planejarCompra(resultado.ordemCompra, ouro) : null;
  const progresso = resultado ? progressoCompra(resultado.ordemCompra, comprados) : null;
  const [mensagemFala, setMensagemFala] = useState("");
  // Acessibilidade no jogo: ouvir o próximo item sem olhar para a tela.
  const ouvirProximoItem = () => {
    const texto = textoFalaProximoItem(progresso?.proximo ?? null);
    if (!("speechSynthesis" in window)) {
      setMensagemFala(`Seu navegador não lê em voz alta aqui. ${texto}`);
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const fala = new SpeechSynthesisUtterance(texto);
      fala.lang = "pt-BR";
      fala.rate = 0.95;
      const voz = window.speechSynthesis.getVoices()
        .find((v) => v.lang?.toLowerCase().startsWith("pt"));
      if (voz) fala.voice = voz;
      window.speechSynthesis.speak(fala);
      setMensagemFala(texto);
    } catch {
      setMensagemFala(texto);
    }
  };
  return (
    <section
      className={`painel painel-resultado${ativo ? " painel-ativo" : ""}`}
      aria-labelledby="resultado"
      aria-live="polite"
      data-passo={numero}
    >
      <div className="painel-cabecalho">
        <h2 id="resultado">
          <span className="passo" aria-hidden="true">{numero}</span>
          Sua build
        </h2>
        {/* Selo discreto na tela da build: esta build foi conferida
            para o patch atual, não é uma lista velha reaproveitada. */}
        <span className="patch">Verificado no patch {dados.patch}</span>
      </div>

      {!resultado && (
        <div className="estado-vazio">
          <span className="estado-vazio-icone" aria-hidden="true">◆</span>
          <p><strong>Escolha seu campeão no passo 1</strong></p>
          <p className="ajuda">
            A build aparece aqui, na ordem de compra, com a explicação de cada item.
          </p>
        </div>
      )}

      {resultado && (
        <>
          <div className="resumo">
            <span className="resumo-lado resumo-voce">
              <IconeCampeao campeao={resultado.campeao} tamanho="grande" />
              <span className="resumo-nomes">
                <strong>{resultado.campeao.nome}</strong>
                <span className="resumo-tipo">Você · {resultado.rota.rotulo}</span>
              </span>
            </span>
            {resultado.oponente && (
              <>
                <span className="resumo-vs" aria-hidden="true">VS</span>
                <span className="resumo-lado resumo-adversario">
                  <span className="resumo-nomes">
                    <strong>{resultado.oponente.nome}</strong>
                    <span className="resumo-tipo">Adversário de rota</span>
                  </span>
                  <IconeCampeao campeao={resultado.oponente} tamanho="grande" />
                </span>
              </>
            )}
          </div>

          <div className="acoes-build">
            <button type="button" className="filtro" aria-pressed={favorito} onClick={aoFavoritar}>
              {favorito ? "★ Favoritada" : "☆ Favoritar"}
            </button>
            <button type="button" className="filtro" onClick={aoCompartilhar} aria-label="Copiar resumo para WhatsApp">
              {copiado ? "✓ Copiado" : "WhatsApp"}
            </button>
            <button type="button" className="filtro" aria-pressed={perdendoLane} onClick={aoAlternarPerdendo}>
              {resultado.modo.id === "aram" ? "Perdendo a luta" : "Perdendo"}: {perdendoLane ? "sim" : "não"}
            </button>
            <button
              type="button" className="filtro" aria-pressed={notificarLigado}
              onClick={aoAlternarNotificar}
              aria-label={notificarLigado
                ? "Notificação da build ligada: tocar para desligar"
                : "Avisar no celular: mandar o próximo item para a barra de notificações"}
            >
              {notificarLigado ? "🔔 Avisando ✓" : "🔔 Avisar no celular"}
            </button>
          </div>
          {mensagemNotificacao && (
            <p className="ajuda aviso-notificacao" role="status">{mensagemNotificacao}</p>
          )}

          <div className="abas-resultado" role="tablist" aria-label="Partes do resultado">
            {[
              { id: "build", rotulo: "Build" },
              { id: "equipes", rotulo: resultado.modo.id === "aram" ? "Equipes" : "Equipes e ban" },
              { id: "dicas", rotulo: "Guia e dicas" },
            ].map((a) => (
              <button
                key={a.id}
                type="button"
                role="tab"
                aria-selected={aba === a.id}
                className="aba-resultado"
                onClick={() => aoMudarAba(a.id)}
              >
                {a.rotulo}
              </button>
            ))}
          </div>

          {aba === "equipes" && resultado.oponente && resultado.perigosAdversario.length > 0 && (
            <div className="bloco-dicas cartao-adversario">
              <h3>Conheça o adversário: {resultado.oponente.nome}</h3>
              <ul className="dicas">
                {resultado.perigosAdversario.map((p) => (
                  <li key={p.traco}><TextoComGlossario texto={p.texto} /></li>
                ))}
              </ul>
            </div>
          )}

          {aba === "build" && perdendoLane && (
            <div className="bloco-dicas cartao-sobrevivencia">
              <h3>{resultado.modo.id === "aram" ? "Perdendo as lutas? Compre barato e sobreviva" : "Perdendo a lane? Compre barato e sobreviva"}</h3>
              <p className="ajuda">
                Com pouco ouro, defesa e farm seguro valem mais que tentar virar a troca.
              </p>
              <ul className="dicas">
                {resultado.sobrevivencia.map((s) => (
                  <li key={s.problema} className="linha-compra">
                    {icones.emergencia[s.problema] && (
                      <Icone src={icones.emergencia[s.problema]} nome={s.compra} tamanho="pequeno" />
                    )}
                    <span><strong>{s.compra}:</strong> {s.motivo}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {aba === "equipes" && (resultado.equipe.aliados.length > 0 ||
            resultado.composicao.inimigos.length > (resultado.modo.id === "aram" ? 0 : 1)) && (
            <div className="bloco-dicas cartao-equipes">
              <h3>As duas equipes</h3>
              <div className="equipes-5v5">
                <div>
                  <h4>Sua equipe</h4>
                  <ul className="lista-equipe">
                    <li className="membro-equipe membro-destaque">
                      <IconeCampeao campeao={resultado.campeao} tamanho="pequeno" />
                      <span><strong>{resultado.campeao.nome}</strong><small>Você</small></span>
                    </li>
                    {resultado.equipe.aliados.map((a) => (
                      <li key={a.id} className="membro-equipe">
                        <Icone src={icones.campeoes[a.id]} nome={a.nome} tamanho="pequeno" />
                        <span><strong>{a.nome}</strong></span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4>Equipe adversária</h4>
                  <ul className="lista-equipe">
                    {resultado.composicao.inimigos.map((i) => (
                      <li
                        key={i.id}
                        className={`membro-equipe${resultado.oponente?.id === i.id ? " membro-destaque" : ""}`}
                      >
                        <Icone src={icones.campeoes[i.id]} nome={i.nome} tamanho="pequeno" />
                        <span>
                          <strong>{i.nome}</strong>
                          {resultado.modo.id !== "aram" && resultado.oponente?.id === i.id && <small>sua rota</small>}
                        </span>
                      </li>
                    ))}
                    {resultado.composicao.inimigos.length === 0 && (
                      <li className="membro-equipe"><span>Ninguém escolhido ainda</span></li>
                    )}
                  </ul>
                </div>
              </div>
              {resultado.equipe.observacoes.length > 0 && (
                <ul className="dicas observacoes-equipe">
                  {resultado.equipe.observacoes.map((o) => (
                    <li key={o.id}>
                      <span className={`selo-observacao selo-observacao-${o.tipo}`}>
                        {o.tipo === "alerta" ? "⚠ Atenção" : o.tipo === "vantagem" ? "✓ Vantagem" : "Dica"}
                      </span>{" "}
                      <strong>{o.titulo}:</strong> <TextoComGlossario texto={o.texto} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {aba === "equipes" && (
          <div className="bloco-dicas cartao-ban">
            <h3>
              {resultado.modo.temBan
                ? "Sugestão de ban"
                : resultado.modo.id === "aram"
                  ? "Ban no ARAM?"
                  : "Counters para ficar de olho"}
              {" · "}{resultado.modo.rotulo}
            </h3>
            <p className="ajuda">{resultado.bans.explicacao}</p>
            {resultado.modo.id !== "aram" && (
              <ul className="lista-ban">
                {resultado.bans.sugestoes.map((b, i) => (
                  <li key={b.id} className="membro-equipe">
                    <Icone src={icones.campeoes[b.id]} nome={b.nome} tamanho="pequeno" />
                    <span>
                      <strong>{i + 1}. {b.nome}</strong>
                      <small className="motivo-ban">{b.motivos.join(" · ")}</small>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          )}
          {aba === "equipes" && resultado.composicao.inimigos.length > (resultado.modo.id === "aram" ? 0 : 1) && (
            <div className="bloco-dicas cartao-composicao">
              <h3>Contra o time inimigo inteiro</h3>
              <p className="ajuda">
                {resultado.composicao.inimigos.map((i) => i.nome).join(" · ")}
              </p>
              {resultado.composicao.problemas.length > 0 ? (
                <ul className="dicas">
                  {resultado.composicao.problemas.map((p) => (
                    <li key={p.id}>
                      <strong>{p.rotulo}:</strong> {p.fontes.join(", ")} trazem isso
                      {resultado.modo.id === "aram"
                        ? " para a rota única, então a build responde na luta em equipe."
                        : " juntos, então a build responde mesmo fora da sua rota."}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="ajuda">
                  {resultado.modo.id === "aram"
                    ? "Nenhum problema forte no time inimigo escolhido: a build segue o núcleo de luta em equipe."
                    : "Nenhum problema se repete no time todo: a build segue focada no seu adversário de rota."}
                </p>
              )}
            </div>
          )}

          {aba === "equipes" && iniciante && resultado.problemas.length > 0 && (
            <div className="bloco-dicas">
              <h3>O que estamos respondendo</h3>
              <ul className="dicas">
                {resultado.problemas.map((p) => (
                  <li key={p.id}>
                    <strong>{p.rotulo}:</strong> <TextoComGlossario texto={p.explicacao} />
                    {p.origem === "composicao" && p.fontes.length > 0 &&
                      ` (vem do time todo: ${p.fontes.join(", ")})`}
                    {p.origem === "equipe" &&
                      " (vem do seu time: dano de um tipo só pede penetração)"}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {aba === "build" && (<>
          {resultado.rota.ajustes.length > 0 && (
            <div className="rota-resumo">
              <span>
                <strong>{resultado.modo.id === "aram" ? "Build de ARAM:" : `Build de ${resultado.rota.rotulo}:`}</strong>{" "}
                {resultado.rota.ajustes[resultado.rota.comum ? 0 : 1] ?? resultado.rota.ajustes[0]}
              </span>
            </div>
          )}
          {/* Antes da ordem de compra: se o patch trocou um item da
              build base, a troca é mostrada aqui, antes da partida. */}
          <OQueMudou resultado={resultado} />
          {/* A chave remonta o coach quando a build muda: resposta
              antiga falava de outra ordem de itens e não vale mais. */}
          <CoachIA
            key={`${resultado.campeao.id}:${resultado.ordemCompra.map((p) => p.itemId).join(",")}`}
            resultado={resultado}
          />
          <h3 className="titulo-ordem">Ordem de compra</h3>
          <div className="progresso-compra">
            <p aria-live="polite">
              {progresso.completo
                ? "Build completa! 🎉 Agora é jogar junto com o time."
                : progresso.feitos > 0
                  ? `${progresso.feitos} de ${progresso.total} itens comprados. Próximo: ${progresso.proximo.nome}.`
                  : "Marque “Comprei esse” ao comprar na loja."}
            </p>
            <div
              className="barra-progresso" role="progressbar"
              aria-valuenow={progresso.percentual} aria-valuemin="0" aria-valuemax="100"
              aria-label="Progresso da build"
            >
              <span style={{ width: `${progresso.percentual}%` }} />
            </div>
            {progresso.proximo && (
              <button
                type="button"
                className="filtro botao-comprei botao-comprei-proximo"
                onClick={() => aoAlternarComprado(progresso.proximo.itemId)}
                aria-label={`Marcar ${progresso.proximo.nome} como comprado`}
              >
                ✓ Comprei: {progresso.proximo.nome}
                {progresso.proximo.preco != null ? ` (${formatarOuro(progresso.proximo.preco)})` : ""}
              </button>
            )}
            {progresso.feitos > 0 && !progresso.completo && (
              <button type="button" className="filtro" onClick={aoDesfazerCompra}>
                Desfazer última marcação
              </button>
            )}
            <button
              type="button" className="filtro botao-ouvir"
              onClick={ouvirProximoItem}
              aria-label={progresso.proximo
                ? `Ouvir o próximo item: ${progresso.proximo.nome}`
                : "Ouvir: build completa"}
            >
              🔊 Ouvir próximo item
            </button>
            {mensagemFala && (
              <p className="ajuda" role="status">{mensagemFala}</p>
            )}
          </div>
          <ol className="build">
            {resultado.ordemCompra.map((passo, indice) => (
              <li
                key={passo.itemId}
                id={progresso.proximo?.itemId === passo.itemId ? "proximo-item" : undefined}
                className={[
                  passo.situacional ? "situacional" : "",
                  comprados.includes(passo.itemId) ? "item-comprado" : "",
                  progresso.proximo?.itemId === passo.itemId ? "item-proximo" : "",
                ].join(" ").trim()}
              >
                <span className="slot-inventario">
                  <Icone src={icones.itens[passo.itemId]} nome={passo.nome} tamanho="grande" />
                  <span className="slot-numero" aria-hidden="true">
                    {comprados.includes(passo.itemId) ? "✓" : indice + 1}
                  </span>
                </span>
                <div className="slot-conteudo">
                  <div className="item-linha">
                    <strong>{passo.nome}</strong>
                    <span className="etapa">{passo.etapa}</span>
                    <span className="preco">
                      {passo.preco != null ? formatarOuro(passo.preco) : "preço a conferir"}
                    </span>
                    {passo.situacional && (
                      <span className="selo">
                        resposta · {passo.situacional.rotuloProblema}
                      </span>
                    )}
<SeloPatch balanceamento={passo.balanceamento} />
                  </div>
                  {iniciante && passo.explicacao && (
                    <p className="justificativa"><TextoComGlossario texto={passo.explicacao} /></p>
                  )}
                  {passo.situacional && (
                    <p className="justificativa justificativa-resposta">
                      <TextoComGlossario texto={passo.situacional.justificativa} />
                    </p>
                  )}
                  {iniciante && (
                    <details className="exemplo-detalhes">
                      <summary>Exemplo nesta partida</summary>
                      <p className="justificativa exemplo-item">
                        <TextoComGlossario texto={exemploDoItem(passo, {
                          campeao: resultado.campeao,
                          oponente: resultado.oponente,
                          aliados: resultado.equipe.aliados,
                          inimigos: resultado.composicao.inimigos,
                        })} />
                      </p>
                    </details>
                  )}
                  <button
                    type="button"
                    className={`filtro botao-comprei${progresso.proximo?.itemId === passo.itemId ? " botao-comprei-proximo" : ""}`}
                    aria-pressed={comprados.includes(passo.itemId)}
                    onClick={() => aoAlternarComprado(passo.itemId)}
                  >
                    {comprados.includes(passo.itemId) ? "✓ Comprado — desfazer" : "Comprei esse"}
                  </button>
                </div>
              </li>
            ))}
          </ol>

          <div className="botas">
            <span className="slot-inventario slot-botas">
              <Icone src={icones.itens[resultado.botas.itemId]} nome={resultado.botas.nome} tamanho="grande" />
            </span>
            <span className="botas-rotulo">Botas</span>
            <p>
              <strong>{resultado.botas.nome}</strong>
              <span className="botas-motivo">{resultado.botas.motivo}</span>
            </p>
          </div>

          <details className="bloco-dicas cartao-ouro">
            <summary className="resumo-recolhivel">
              Custo da build: {formatarOuro(resultado.totalBuild)} · quanto ouro tenho?
            </summary>
            <p className="ajuda">
              <strong>Total: {formatarOuro(resultado.totalBuild)}</strong>
              {resultado.itensSemPreco > 0 &&
                ` (sem contar ${resultado.itensSemPreco} ${resultado.itensSemPreco === 1 ? "item" : "itens"} com preço a conferir)`}
              . Preços do Wild Rift, a validar na loja do jogo.
            </p>
            <label className="busca campo-ouro">
              <span className="rotulo-busca">Quanto ouro você tem agora?</span>
              <input
                type="number"
                inputMode="numeric"
                min="0"
                step="50"
                value={ouro}
                onChange={(e) => aoMudarOuro(e.target.value)}
                placeholder="Ex.: 1500"
              />
            </label>
            {plano && (
              <div aria-live="polite">
                {plano.completo ? (
                  <p className="ajuda">
                    <strong>Dá para comprar a build inteira</strong> com{" "}
                    {formatarOuro(plano.ouro)} (sobram{" "}
                    {formatarOuro(plano.ouro - resultado.totalBuild)}).
                  </p>
                ) : plano.cabem > 0 ? (
                  <p className="ajuda">
                    Com {formatarOuro(plano.ouro)}, seguindo a ordem, dá para fechar:{" "}
                    <strong>
                      {plano.passos.filter((p) => p.cabe).map((p) => p.nome).join(", ")}
                    </strong>
                    .
                  </p>
                ) : (
                  <p className="ajuda">
                    Com {formatarOuro(plano.ouro)} ainda não fecha o primeiro item
                    inteiro — compre um componente dele na loja e farme mais um pouco.
                  </p>
                )}
                {plano.proximo && (
                  <p className="ajuda">
                    Próximo da ordem: <strong>{plano.proximo.nome}</strong> (
                    {formatarOuro(plano.proximo.preco)}) — faltam{" "}
                    {formatarOuro(plano.proximo.falta)} para fechar ele junto com os
                    anteriores.
                  </p>
                )}
                <p className="ajuda">
                  Conta simples, sem descontar componentes que você já comprou: se já
                  tem parte do item, falta menos ouro que isso.
                </p>
              </div>
            )}
          </details>

          <div className="bloco-dicas registrar-partida">
            <h3>Acabou a partida?</h3>
            {partidaRegistrada ? (
              <p className="ajuda" role="status">
                ✓ Partida registrada no histórico. Dá para mudar
                vitória/derrota ou apagar em Ferramentas → Histórico de
                partidas.
              </p>
            ) : (
              <>
                <p className="ajuda">
                  Registre no histórico para ver, com o tempo, o que está
                  funcionando. Sem pressa: dá para decidir depois.
                </p>
                <div className="acoes-registrar">
                  <button type="button" className="filtro botao-vitoria" onClick={() => aoRegistrarPartida("vitoria")}>
                    ✓ Vitória
                  </button>
                  <button type="button" className="filtro botao-derrota" onClick={() => aoRegistrarPartida("derrota")}>
                    ✕ Derrota
                  </button>
                  <button type="button" className="filtro" onClick={() => aoRegistrarPartida(null)}>
                    Registrar e decidir depois
                  </button>
                </div>
              </>
            )}
          </div>

          </>)}
          {aba === "dicas" && resultado.guiaRota && (
            <div className="bloco-dicas cartao-guia">
              <h3>Guia rápido: {resultado.guiaRota.rotulo}</h3>
              {resultado.modo.id !== "aram" && resultado.campeao.rotas.length > 1 && (
                <div className="filtros" role="group" aria-label="Sua rota nesta partida">
                  {resultado.campeao.rotas.map((r) => (
                    <button
                      key={r}
                      type="button"
                      className="filtro"
                      aria-pressed={(rotaId ?? resultado.guiaRota.rotaId) === r}
                      onClick={() => aoMudarRota(r)}
                    >
                      {dados.rotas.find((x) => x.id === r)?.rotulo}
                    </button>
                  ))}
                </div>
              )}
              <ul className="dicas">
                <li><strong>Quando avançar:</strong> {resultado.guiaRota.avancar}</li>
                <li><strong>Quando recuar:</strong> {resultado.guiaRota.recuar}</li>
                <li>
                  <strong>Objetivos:</strong> {resultado.guiaRota.objetivos.join(" · ")}
                </li>
                <li><strong>Lembrete:</strong> {resultado.guiaRota.dica}</li>
              </ul>
            </div>
          )}

          {aba === "dicas" && resultado.runasFeiticos && (
            <div className="bloco-dicas">
              <h3>Runas e feitiços</h3>
              <p className="ajuda">
                <strong>Runas:</strong> {resultado.runasFeiticos.runas.join(" · ")}
              </p>
              <p className="ajuda">
                <strong>Feitiços:</strong> {resultado.runasFeiticos.feiticos.join(" + ")}.{" "}
                {resultado.runasFeiticos.motivo}
              </p>
              <p className="ajuda">
                <strong>Ordem de habilidades:</strong> {resultado.runasFeiticos.ordemHabilidades}{" "}
                <em>({resultado.runasFeiticos.origem})</em>
              </p>
              {resultado.runasFeiticos.modoNota && (
                <p className="ajuda">{resultado.runasFeiticos.modoNota}</p>
              )}
            </div>
          )}

          {aba === "dicas" && (
          <div className="bloco-dicas">
            <h3>Dicas rápidas</h3>
            <ul className="dicas">
              {resultado.dicas.map((dica) => <li key={dica}><TextoComGlossario texto={dica} /></li>)}
            </ul>
          </div>
          )}
        </>
      )}
    </section>
  );
}

// Leitura de print da tela de carregamento para preencher as equipes
// sem digitar nome por nome. É ajuda opcional: a seleção manual
// continua sendo o caminho principal e nada trava sem o print.
function LeituraPrint({ aoEscolher, modoId }) {
  const [estado, setEstado] = useState("ocioso"); // ocioso | lendo | pronto | erro
  const [detectados, setDetectados] = useState([]);
  const [mensagem, setMensagem] = useState("");

  const lerImagem = async (arquivo) => {
    if (!arquivo) return;
    // O accept="image/*" é só dica para o seletor; conferir tipo e
    // tamanho de verdade antes de mandar ao OCR, senão uma imagem
    // gigante (ou nem imagem) trava a aba.
    if (!arquivo.type?.startsWith("image/") || arquivo.size > 12 * 1024 * 1024) {
      setEstado("erro");
      setMensagem(
        "Esse arquivo não parece um print válido (imagem de até 12 MB). Tente a tela de carregamento em PNG ou JPG, ou escolha os campeões manualmente.",
      );
      return;
    }
    setEstado("lendo");
    setMensagem("Lendo o print… pode levar alguns segundos.");
    setDetectados([]);
    try {
      // OCR no navegador via Tesseract.js empacotado como
      // dependência (versão exata 5.1.1 no package.json, integridade
      // no lockfile) e carregado sob demanda: quem nunca lê print
      // não baixa o leitor. O worker e os dados de idioma do
      // Tesseract ainda vêm da rede na primeira leitura (limite
      // conhecido da biblioteca), por isso a CSP do vercel.json
      // mantém essas origens liberadas; sem internet, cai no erro
      // honesto abaixo.
      const modulo = await import("tesseract.js");
      const Tesseract = modulo.default ?? modulo;
      const { data } = await Tesseract.recognize(arquivo, "eng");
      const texto = normalizar(data.text ?? "");
      const achados = dados.campeoes.filter((c) =>
        texto.includes(normalizar(c.nome)),
      );
      setDetectados(achados);
      setEstado("pronto");
      setMensagem(
        achados.length
          ? `Encontrei ${achados.length} ${achados.length === 1 ? "campeão" : "campeões"} no print. Confirme quem é você, quem está no seu time e quem está no time adversário:`
          : "Não reconheci nomes de campeões nesse print. Tente a tela de carregamento com os nomes visíveis, ou escolha manualmente nos passos do fluxo.",
      );
    } catch {
      setEstado("erro");
      setMensagem(
        "Não consegui ler o print aqui (o leitor de texto precisa de internet na primeira vez). Escolha os campeões manualmente nos passos do fluxo — leva segundos.",
      );
    }
  };

  return (
    <section className="painel painel-print" aria-labelledby="print-titulo">
      <div className="painel-cabecalho">
        <h2 id="print-titulo">Tem um print da tela de carregamento?</h2>
        <span className="opcional">opcional</span>
      </div>
      <p className="ajuda">
        Envie o print e o app tenta reconhecer os nomes dos campeões. Nada é
        aplicado sem você confirmar.
      </p>
      <label className="botao-print">
        {estado === "lendo" ? "Lendo print…" : "Enviar print"}
        <input
          type="file"
          accept="image/*"
          disabled={estado === "lendo"}
          onChange={(e) => lerImagem(e.target.files?.[0])}
        />
      </label>
      {mensagem && <p className="ajuda" aria-live="polite">{mensagem}</p>}
      {detectados.length > 0 && (
        <ul className="lista-detectados">
          {detectados.map((c) => (
            <li key={c.id}>
              <IconeCampeao campeao={c} tamanho="pequeno" />
              <strong>{c.nome}</strong>
              <span className="acoes-detectado">
                <button type="button" className="filtro" onClick={() => aoEscolher(c.id, "eu")}>
                  Sou eu
                </button>
                <button type="button" className="filtro" onClick={() => aoEscolher(c.id, "aliado")}>
                  Meu time
                </button>
                {modoId !== "aram" && (
                  <button type="button" className="filtro" onClick={() => aoEscolher(c.id, "adversario")}>
                    Adversário
                  </button>
                )}
                <button type="button" className="filtro" onClick={() => aoEscolher(c.id, "inimigo")}>
                  Time inimigo
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}


// --- Seus campeões (atalhos), rota preferida e histórico ---
// App de uma pessoa só, sem perfis: atalhos e rota preferida são
// editáveis em Ferramentas e ficam salvos no aparelho.

// Editor dos seus campeões (atalhos): busca + toque para adicionar/remover.
function EditorCampeoes({ campeoesIds, aoAlternar }) {
  const [busca, setBusca] = useState("");
  const resultados = useMemo(
    () => buscarCampeoes(dados.campeoes, busca).slice(0, 12),
    [busca],
  );
  return (
    <div className="editor-campeoes">
      <span className="rotulo-busca">
        Seus campeões ({campeoesIds.length}/8) — aparecem no topo da seleção
      </span>
      {campeoesIds.length > 0 ? (
        <div className="linha-atalhos">
          {campeoesIds.map((id) => {
            const c = dados.campeoes.find((x) => x.id === id);
            if (!c) return null;
            return (
              <button
                key={id} type="button" className="atalho-campeao"
                aria-label={`Remover ${c.nome} dos seus campeões`}
                onClick={() => aoAlternar(id)}
              >
                <IconeCampeao campeao={c} tamanho="grande" />
                <span>{c.nome} ✕</span>
              </button>
            );
          })}
        </div>
      ) : (
        <p className="ajuda">
          Nenhum campeão ainda. Busque abaixo e toque para adicionar os que
          você mais joga.
        </p>
      )}
      <label className="busca">
        <span className="rotulo-busca">Adicionar campeão</span>
        <input
          type="search" value={busca} autoComplete="off"
          placeholder="Nome ou apelido: MF, lux, gata…"
          onChange={(e) => setBusca(e.target.value)}
        />
      </label>
      <div className="grade-rapida" role="group" aria-label="Adicionar campeão aos atalhos">
        {resultados.map((c) => (
          <button
            key={c.id} type="button" className="cartao-campeao"
            aria-pressed={campeoesIds.includes(c.id)}
            onClick={() => aoAlternar(c.id)}
          >
            <IconeCampeao campeao={c} />
            <span className="cartao-texto"><strong>{c.nome}</strong></span>
          </button>
        ))}
      </div>
    </div>
  );
}

// Seus campeões, rota preferida e histórico de partidas (Ferramentas).
function PainelFerramentasDados({ dadosUsuario, aoMudarRotaPreferida, aoAlternarCampeao, aoResultadoPartida, aoRemoverPartida, aoApagarHistorico, confirmarApagarHistorico }) {
  const stats = estatisticasHistorico(dadosUsuario.historicoPartidas);
  const dica = dicaHistorico(dadosUsuario.historicoPartidas, nomeCampeao);
  const rotuloModo = (id) => MODOS_JOGO.find((m) => m.id === id)?.rotulo ?? id;
  return (
    <section className="painel" aria-labelledby="seus-campeoes-ferramentas">
      <div className="painel-cabecalho">
        <h2 id="seus-campeoes-ferramentas">Seus campeões</h2>
      </div>
      <p className="ajuda">
        Aparecem no topo da seleção, com a rota preferida já marcada — a
        build em poucos toques. Fica salvo neste aparelho.
      </p>
      <div className="controle-acessibilidade" role="group" aria-label="Rota preferida">
        <span className="rotulo-busca">Rota preferida (já vem selecionada)</span>
        <div className="filtros">
          <button
            type="button" className="filtro"
            aria-pressed={dadosUsuario.rotaPreferida === null}
            onClick={() => aoMudarRotaPreferida(null)}
          >
            Sem preferência
          </button>
          {dados.rotas.map((r) => (
            <button
              key={r.id} type="button" className="filtro"
              aria-pressed={dadosUsuario.rotaPreferida === r.id}
              onClick={() => aoMudarRotaPreferida(r.id)}
            >
              {r.rotulo}
            </button>
          ))}
        </div>
      </div>
      <EditorCampeoes
        campeoesIds={dadosUsuario.campeoes}
        aoAlternar={aoAlternarCampeao}
      />

      <h3>Histórico de partidas</h3>
      {stats.total === 0 ? (
        <p className="ajuda">
          Nenhuma partida registrada. Ao terminar uma, toque em Vitória ou
          Derrota no fim da tela da build.
        </p>
      ) : (
        <>
          <div className="stats-historico" aria-label="Estatísticas do histórico">
            <span><strong>{stats.total}</strong><small>partidas</small></span>
            <span><strong className="texto-vitoria">{stats.vitorias}</strong><small>vitórias</small></span>
            <span>
              <strong>{stats.percentual != null ? `${stats.percentual}%` : "—"}</strong>
              <small>de vitória{stats.semResultado > 0 ? ` (${stats.semResultado} sem resultado)` : ""}</small>
            </span>
          </div>
          {dica && (
            <p className="dica-historico"><strong>O que está funcionando:</strong> {dica}</p>
          )}
          <ul className="lista-historico">
            {dadosUsuario.historicoPartidas.map((partida) => (
              <li
                key={partida.id}
                className={`cartao-historico${partida.resultado ? ` historico-${partida.resultado}` : ""}`}
              >
                <Icone src={icones.campeoes[partida.campeaoId]} nome={nomeCampeao(partida.campeaoId)} tamanho="grande" />
                <span className="historico-texto">
                  <strong>
                    {nomeCampeao(partida.campeaoId)}
                    {partida.oponenteId ? ` × ${nomeCampeao(partida.oponenteId)}` : ""}
                  </strong>
                  <small>
                    {partida.resultado === "vitoria" ? "Vitória" : partida.resultado === "derrota" ? "Derrota" : "Sem resultado"}
                    {" · "}{rotuloModo(partida.modoId)}
                    {partida.rotaId ? ` · ${dados.rotas.find((r) => r.id === partida.rotaId)?.rotulo}` : ""}
                    {partida.criadoEm ? ` · ${new Date(partida.criadoEm).toLocaleDateString("pt-BR")}` : ""}
                  </small>
                  {partida.itensNomes.length > 0 && (
                    <span className="historico-itens">
                      {partida.itensIds.slice(0, 3).map((itemId, i) => (
                        <Icone key={itemId} src={icones.itens[itemId]} nome={partida.itensNomes[i] ?? itemId} tamanho="pequeno" />
                      ))}
                      {partida.itensNomes.length > 3 && <small>+{partida.itensNomes.length - 3} itens</small>}
                    </span>
                  )}
                </span>
                <span className="historico-acoes">
                  <button
                    type="button" className="filtro" aria-pressed={partida.resultado === "vitoria"}
                    aria-label={`Marcar partida de ${nomeCampeao(partida.campeaoId)} como vitória`}
                    onClick={() => aoResultadoPartida(partida.id, "vitoria")}
                  >✓</button>
                  <button
                    type="button" className="filtro" aria-pressed={partida.resultado === "derrota"}
                    aria-label={`Marcar partida de ${nomeCampeao(partida.campeaoId)} como derrota`}
                    onClick={() => aoResultadoPartida(partida.id, "derrota")}
                  >✕</button>
                  <button
                    type="button" className="filtro"
                    aria-label={`Apagar partida de ${nomeCampeao(partida.campeaoId)} do histórico`}
                    onClick={() => aoRemoverPartida(partida.id)}
                  >Apagar</button>
                </span>
              </li>
            ))}
          </ul>
          <button type="button" className="filtro botao-excluir" onClick={aoApagarHistorico}>
            {confirmarApagarHistorico
              ? "Apagar todo o histórico? Toque de novo"
              : "Apagar histórico"}
          </button>
        </>
      )}
    </section>
  );
}

/**
 * Componente raiz: dono do estado da partida e das telas
 * (Montar build | Rotas | Ferramentas).
 *
 * Responsabilidades:
 * - restaurar a partida salva ou o link compartilhado na abertura
 *   (src/engine/partida.js) e salvar a cada mudança, para a aba
 *   descartada pelo celular no meio do jogo não apagar as escolhas;
 * - guardar os dados únicos do aparelho — atalhos, histórico,
 *   favoritos, comprados, preferências (src/engine/usuario.js);
 * - pedir a recomendação à engine (src/engine/recommend.js) e
 *   manter a notificação do próximo item sincronizada com a tela
 *   (src/engine/notificacao.js + public/sw.js).
 */
export default function App() {
  const catalogos = {
    campeoes: dados.campeoes, problemas: dados.problemas,
    rotas: dados.rotas, modos: MODOS_JOGO,
  };
  // Dados únicos no aparelho (sem perfis): na primeira abertura após a
  // remoção dos perfis, os dados do perfil da Larissa são migrados para
  // a chave única sem perder nada (src/engine/usuario.js).
  const [dadosIniciais] = useState(() => {
    // Aparelho novo é o que ainda não tem nada salvo do app. Quem já
    // usava antes entra fora da janela do contador do modo iniciante
    // (a primeira semana real dessa pessoa já passou) — a checagem
    // precisa vir antes de inicializarDados gravar a chave única.
    let usuarioNovo = true;
    try {
      usuarioNovo = ![
        CHAVE_DADOS, CHAVE_PARTIDA_ATUAL, ...Object.values(CHAVES_LEGADO),
      ].some((chave) => localStorage.getItem(chave) != null);
    } catch { /* sem armazenamento: trata como novo, sem quebrar */ }
    const contadorIniciante = iniciarContadorIniciante(localStorage, { usuarioNovo });
    return { ...inicializarDados(localStorage, catalogos), contadorIniciante };
  });
  const [dadosUsuario, setDadosUsuario] = useState(dadosIniciais.dados);
  // Abertura: link compartilhado (com parâmetros) tem prioridade; sem ele,
  // restaura a partida salva no aparelho — é o que evita "resetar" quando o
  // navegador do celular descarta a aba em segundo plano durante o jogo.
  const [inicial] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const telaParam = ["ferramentas", "rotas"].includes(params.get("tela"))
      ? params.get("tela")
      : null;
    // Toque na notificação da build: abre direto na build pronta, na aba
    // Build, com o próximo item em destaque (no iPhone é assim que se
    // marca a compra, já que lá a notificação não tem botão).
    const abrirBuild = params.get("abrir") === "build";
    const diretoNaBuild = (estado) => (abrirBuild
      ? { ...estado, tela: "build", passoAtual: 7, abaResultado: "build" }
      : estado);
    const salva = lerPartida(localStorage, catalogos);
    // Sem link, ou com a URL da própria partida restaurada: vale o salvo.
    // Link compartilhado com escolhas diferentes tem prioridade.
    if (!temLinkCompartilhado(params) || estadoConfereComLink(salva, params)) {
      if (salva) return diretoNaBuild(telaParam ? { ...salva, tela: telaParam } : salva);
      return diretoNaBuild({
        ...ESTADO_VAZIO, tela: telaParam ?? "build",
        rotaId: dadosIniciais.dados.rotaPreferida,
        iniciante: dadosIniciais.dados.preferencias.iniciante,
      });
    }
    const valido = (id) => dados.campeoes.some((c) => c.id === id);
    const campeaoId = valido(params.get("c")) ? params.get("c") : null;
    const modoId = MODOS_JOGO.some((m) => m.id === params.get("m"))
      ? params.get("m")
      : "normal";
    return diretoNaBuild(sanearEstado({
      campeaoId,
      oponenteId: valido(params.get("o")) ? params.get("o") : null,
      problemas: (params.get("p") ?? "").split(","),
      inimigosIds: (params.get("e") ?? "").split(","),
      aliadosIds: (params.get("a") ?? "").split(","),
      rotaId: params.get("r"),
      modoId,
      // Link compartilhado com campeão abre direto na build pronta.
      passoAtual: campeaoId ? 7 : 1,
      tela: telaParam ?? "build",
    }, catalogos));
  });
  const [campeaoId, setCampeaoId] = useState(inicial.campeaoId);
  const [oponenteId, setOponenteId] = useState(inicial.oponenteId);
  const [problemas, setProblemas] = useState(inicial.problemas);
  const [inimigosIds, setInimigosIds] = useState(inicial.inimigosIds);
  const [aliadosIds, setAliadosIds] = useState(inicial.aliadosIds);
  const [rotaId, setRotaId] = useState(inicial.rotaId);
  const [modoId, setModoId] = useState(inicial.modoId);
  const [ouro, setOuro] = useState(inicial.ouro);
  const [iniciante, setIniciante] = useState(inicial.iniciante);
  const [perdendoLane, setPerdendoLane] = useState(inicial.perdendoLane);
  const [copiado, setCopiado] = useState(false);
  const [partidaRegistrada, setPartidaRegistrada] = useState(false);
  const [confirmarApagarHistorico, setConfirmarApagarHistorico] = useState(false);
  const [passoAtual, setPassoAtual] = useState(inicial.passoAtual);
  const [tela, setTela] = useState(inicial.tela);
  const [abaResultado, setAbaResultado] = useState(inicial.abaResultado);
  const [ajustesAbertos, setAjustesAbertos] = useState(false);
  const [modoRapido, setModoRapido] = useState(false);
  const [confirmarLimpar, setConfirmarLimpar] = useState(false);
  // Favoritos, recentes, comprados e preferências vivem nos dados únicos
  // do aparelho e são gravados na chave única a cada mudança.
  const favoritos = dadosUsuario.favoritos;
  const historico = dadosUsuario.historicoBuilds;
  const recentes = dadosUsuario.recentes;
  const compradosPorBuild = dadosUsuario.compradosPorBuild;
  const preferencias = dadosUsuario.preferencias;
  const atualizarDados = (atualizar) => {
    setDadosUsuario((atual) => {
      const novo = atualizar(atual);
      salvarDados(localStorage, novo);
      return novo;
    });
  };
  const setPreferencias = (nova) =>
    atualizarDados((d) => ({
      ...d, preferencias: { ...d.preferencias, ...nova },
    }));
  // Um interruptor só, dois lugares: visível no fluxo principal
  // desde a primeira abertura e também nos Ajustes. Ligado por
  // padrão (usuario.js) e salvo nas preferências do aparelho.
  const alternarIniciante = () => {
    const novoValor = !iniciante;
    setIniciante(novoValor);
    setPreferencias({ iniciante: novoValor });
    // Contador da primeira semana: soma no aparelho e, só na
    // primeira vez em cada sentido, manda o evento anônimo ao
    // Umami (só o nome). Fora da janela, nada conta nem sai.
    const registro = registrarAlternanciaIniciante(localStorage, novoValor);
    if (registro.evento) registrarEvento(registro.evento);
  };
  // Evento de início da primeira semana (denominador do contador):
  // tenta na abertura e de novo depois de alguns segundos, porque o
  // script do Umami carrega de forma assíncrona. Se nunca carregar
  // (bloqueador, offline), fica pendente para a próxima abertura e
  // nada quebra.
  useEffect(() => {
    if (!dadosIniciais.contadorIniciante.eventoInicioPendente) return undefined;
    const tentarEnviar = () => {
      if (registrarEvento(EVENTO_INICIO_PRIMEIRA_SEMANA)) {
        marcarEventoInicioEnviado(localStorage);
        return true;
      }
      return false;
    };
    if (tentarEnviar()) return undefined;
    const espera = setTimeout(tentarEnviar, 3000);
    return () => clearTimeout(espera);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const atualizarDadosRef = useRef(atualizarDados);
  useEffect(() => {
    atualizarDadosRef.current = atualizarDados;
  });
  const [permissaoNotificacao, setPermissaoNotificacao] = useState(() =>
    typeof Notification !== "undefined" ? Notification.permission : "indisponivel",
  );
  const [mensagemNotificacao, setMensagemNotificacao] = useState("");

  // Salva a partida inteira a cada mudança, de forma síncrona: se o celular
  // matar a aba ao alternar para o jogo, nada se perde. pagehide e
  // visibilitychange são a rede de segurança na saída.
  const estadoPartida = {
    campeaoId, oponenteId, aliadosIds, inimigosIds, problemas, rotaId,
    modoId, passoAtual, tela, abaResultado, perdendoLane, ouro, iniciante,
  };
  const estadoPartidaRef = useRef(estadoPartida);
  useEffect(() => {
    estadoPartidaRef.current = estadoPartida;
    salvarPartida(localStorage, estadoPartida);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campeaoId, oponenteId, aliadosIds, inimigosIds, problemas, rotaId,
      modoId, passoAtual, tela, abaResultado, perdendoLane, ouro, iniciante]);
  useEffect(() => {
    const salvarNaSaida = () =>
      salvarPartida(localStorage, estadoPartidaRef.current);
    const aoEsconder = () => { if (document.hidden) salvarNaSaida(); };
    window.addEventListener("pagehide", salvarNaSaida);
    document.addEventListener("visibilitychange", aoEsconder);
    return () => {
      window.removeEventListener("pagehide", salvarNaSaida);
      document.removeEventListener("visibilitychange", aoEsconder);
    };
  }, []);

  // Fonte maior, modo claro e alto contraste — preferências persistidas
  // nos dados únicos do aparelho.
  useEffect(() => {
    const raiz = document.documentElement;
    raiz.dataset.tema = preferencias.altoContraste ? "contraste" : preferencias.tema;
    raiz.style.fontSize =
      preferencias.fonte === "muito-grande" ? "20px"
      : preferencias.fonte === "grande" ? "18px" : "16px";
  }, [preferencias]);

  const registrarRecente = (id) => {
    if (!id) return;
    atualizarDados((d) => ({ ...d, recentes: registrarUso(d.recentes, id) }));
  };
  const topoRef = useRef(null);

  const ehAram = modoId === "aram";
  // Identidade da build atual: é a chave de favoritos e de itens
  // comprados. Listas ordenadas para a mesma partida gerar sempre a
  // mesma chave, independente da ordem em que foram tocadas; no ARAM
  // adversário e rota não entram, porque lá eles não existem.
  const chaveBuild = campeaoId
    ? `${campeaoId}|${ehAram ? "" : (oponenteId ?? "")}|${[...problemas].sort().join(",")}|${[...inimigosIds].sort().join(",")}|${[...aliadosIds].sort().join(",")}|${modoId}|${ehAram ? "" : (rotaId ?? "")}`
    : null;
  const favorito = chaveBuild ? favoritos.some((f) => f.chave === chaveBuild) : false;
  const prioritarios = useMemo(
    () => [...new Set([
      ...dadosUsuario.campeoes,
      ...favoritos.map((f) => f.campeaoId),
      ...recentes,
      ...historico.map((h) => h.campeaoId),
    ])],
    [dadosUsuario.campeoes, favoritos, recentes, historico],
  );
  const atalhosCampeoes = dadosUsuario.campeoes
    .map((id) => dados.campeoes.find((c) => c.id === id))
    .filter(Boolean);
  const comprados = chaveBuild ? (compradosPorBuild[chaveBuild] ?? []) : [];
  // Última mudança de compra feita NESTE app: a releitura do estado
  // compartilhado (notificação) só aplica o que for mais novo que isso,
  // para nunca desfazer uma marcação feita na tela.
  const ultimaCompraLocalRef = useRef(0);
  const alternarComprado = (itemId) => {
    ultimaCompraLocalRef.current = Date.now();
    if (!chaveBuild) return;
    // Uso real na partida: marcou um item como comprado (desmarcar não conta).
    if (!comprados.includes(itemId)) registrarEvento("item_comprado_marcado");
    atualizarDados((d) => {
      const lista = d.compradosPorBuild[chaveBuild] ?? [];
      const nova = lista.includes(itemId)
        ? lista.filter((x) => x !== itemId)
        : [...lista, itemId];
      return { ...d, compradosPorBuild: { ...d.compradosPorBuild, [chaveBuild]: nova } };
    });
  };
  const desfazerCompra = () => {
    ultimaCompraLocalRef.current = Date.now();
    if (!chaveBuild) return;
    atualizarDados((d) => {
      const lista = d.compradosPorBuild[chaveBuild] ?? [];
      return {
        ...d,
        compradosPorBuild: { ...d.compradosPorBuild, [chaveBuild]: lista.slice(0, -1) },
      };
    });
  };

  useEffect(() => {
    const url = new URL(window.location.href);
    if (campeaoId) url.searchParams.set("c", campeaoId); else url.searchParams.delete("c");
    if (oponenteId && modoId !== "aram") url.searchParams.set("o", oponenteId);
    else url.searchParams.delete("o");
    if (problemas.length) url.searchParams.set("p", problemas.join(","));
    else url.searchParams.delete("p");
    if (inimigosIds.length) url.searchParams.set("e", inimigosIds.join(","));
    else url.searchParams.delete("e");
    if (aliadosIds.length) url.searchParams.set("a", aliadosIds.join(","));
    else url.searchParams.delete("a");
    if (rotaId && modoId !== "aram") url.searchParams.set("r", rotaId);
    else url.searchParams.delete("r");
    if (modoId !== "normal") url.searchParams.set("m", modoId);
    else url.searchParams.delete("m");
    window.history.replaceState(null, "", url);
  }, [campeaoId, oponenteId, problemas, inimigosIds, aliadosIds, rotaId, modoId]);

  useEffect(() => {
    if (!campeaoId) return;
    atualizarDados((d) => {
      const entrada = { chave: chaveBuild, campeaoId, oponenteId, problemas, inimigosIds, aliadosIds, modoId, rotaId };
      return {
        ...d,
        historicoBuilds: [entrada, ...d.historicoBuilds.filter((h) => h.chave !== chaveBuild)].slice(0, 8),
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveBuild]);

  const alternarFavorito = () => {
    if (!chaveBuild) return;
    atualizarDados((d) => ({
      ...d,
      favoritos: favorito
        ? d.favoritos.filter((f) => f.chave !== chaveBuild)
        : [{ chave: chaveBuild, campeaoId, oponenteId, problemas, inimigosIds, aliadosIds, modoId, rotaId }, ...d.favoritos].slice(0, 12),
    }));
  };

  const aplicarBuild = (b) => {
    setCampeaoId(b.campeaoId);
    setOponenteId(b.oponenteId ?? null);
    setProblemas(b.problemas ?? []);
    setInimigosIds((b.inimigosIds ?? []).filter((id) => id !== b.campeaoId && id !== b.oponenteId).slice(0, 4));
    setAliadosIds(
      (b.aliadosIds ?? [])
        .filter((id) => id !== b.campeaoId && id !== b.oponenteId && !(b.inimigosIds ?? []).includes(id))
        .slice(0, 4),
    );
    if (MODOS_JOGO.some((m) => m.id === b.modoId)) setModoId(b.modoId);
    setRotaId(dados.rotas.some((r) => r.id === b.rotaId) ? b.rotaId : null);
    setTela("build");
    setPassoAtual(7);
  };

  const compartilhar = async () => {
    if (!resultado) return;
    const linhas = [
      resultado.modo.id === "aram"
        ? `BuildCerta WR — ${resultado.campeao.nome} no ARAM (rota única, luta em equipe) · ${resultado.modo.rotulo} (patch ${dados.patch})`
        : `BuildCerta WR — ${resultado.campeao.nome} de ${resultado.rota.rotulo}${resultado.oponente ? ` contra ${resultado.oponente.nome}` : ""} · ${resultado.modo.rotulo} (patch ${dados.patch})`,
      ...(resultado.modo.temBan && resultado.bans.sugestoes.length
        ? [`Ban sugerido: ${resultado.bans.sugestoes.map((b) => b.nome).join(", ")}`]
        : []),
      ...(resultado.equipe.aliados.length > 0
        ? [`Sua equipe: ${resultado.campeao.nome} (você), ${resultado.equipe.aliados.map((a) => a.nome).join(", ")}`]
        : []),
      ...(resultado.composicao.inimigos.length > (resultado.modo.id === "aram" ? 0 : 1)
        ? [`Time inimigo: ${resultado.composicao.inimigos.map((i) => i.nome).join(", ")}`]
        : []),
      ...resultado.ordemCompra.map((p, i) => `${i + 1}. ${p.nome}${p.preco != null ? ` (${formatarOuro(p.preco)})` : ""}${p.situacional ? ` (resposta: ${p.situacional.rotuloProblema})` : ""}`),
      `Botas: ${resultado.botas.nome} · Total: ${formatarOuro(resultado.totalBuild)}`,
      window.location.href,
    ];
    try {
      await navigator.clipboard.writeText(linhas.join("\n"));
      registrarEvento("compartilhou");
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      setCopiado(false);
    }
  };

  const resultado = useMemo(() => {
    if (!campeaoId) return null;
    return recomendar(dados, { campeaoId, oponenteId, inimigosIds, aliadosIds, modoId, problemasMarcados: problemas, rotaId });
  }, [campeaoId, oponenteId, inimigosIds, aliadosIds, modoId, problemas, rotaId]);

  // Analytics de uso (agregado, sem dado pessoal): build gerada conta
  // uma vez por build vista na tela final; tutorial conta ao abrir a
  // tela Rotas. Sem o ID do Umami configurado, nada sai do aparelho.
  const ultimaBuildContadaRef = useRef(null);
  useEffect(() => {
    if (!resultado || tela !== "build" || passoAtual !== 7) return;
    if (ultimaBuildContadaRef.current === chaveBuild) return;
    ultimaBuildContadaRef.current = chaveBuild;
    registrarEvento("build_gerada");
  }, [resultado, tela, passoAtual, chaveBuild]);
  useEffect(() => {
    if (tela === "rotas") registrarEvento("tutorial_rota_aberto");
  }, [tela]);

  // Notificação local da build: sem servidor de push, o próprio app manda
  // a ordem de compra para a barra de notificações ao montar a build e
  // atualiza a mesma notificação (tag fixa) ao marcar "Comprei esse" —
  // assim ela lê o próximo item puxando a barra, sem sair do jogo.
  // No Android a notificação tem botão "✓ Comprei" (e "Desfazer") e a
  // imagem do próximo item: dá para marcar a compra direto da barra, sem
  // abrir o app (o service worker avança no estado compartilhado). No
  // iPhone o Safari não suporta botões em notificação web: o toque nela
  // abre o app direto na build, com o próximo item em destaque.
  // No iPhone só funciona com o app instalado na Tela de Início (iOS 16.4+).
  const ehIOS =
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const suporteNotificacao = estadoSuporteNotificacao({
    temNotification: typeof Notification !== "undefined",
    temServiceWorker: "serviceWorker" in navigator,
    ehIOS,
    instalado:
      window.matchMedia("(display-mode: standalone)").matches ||
      navigator.standalone === true,
  });
  const acoesNaNotificacao = suportaAcoesNotificacao({
    maxActions: typeof Notification !== "undefined" ? Notification.maxActions : 0,
    ehIOS,
  });
  const ultimaNotificacaoRef = useRef("");
  const cachesDoAparelho = () => ("caches" in window ? window.caches : null);
  const enviarNotificacaoBuild = async ({ forcar = false, renotify = false } = {}) => {
    const urlBuild = `${window.location.pathname}${window.location.search}`;
    const estado = montarEstadoNotificacao(resultado, comprados, {
      chaveBuild, url: urlBuild, iconesItens: icones.itens,
    });
    const notificacao = notificacaoDoEstado(estado);
    const permitida =
      typeof Notification !== "undefined" && Notification.permission === "granted";
    if (!notificacao || !permitida) return false;
    const assinatura = `${notificacao.titulo}\n${notificacao.corpo}`;
    if (!forcar && assinatura === ultimaNotificacaoRef.current) return true;
    try {
      const registro = await navigator.serviceWorker.getRegistration();
      if (!registro) return false;
      // Estado compartilhado com o service worker ANTES de mostrar: é ele
      // que o botão "✓ Comprei" da notificação avança sem abrir o app.
      await salvarEstadoNotificacao(cachesDoAparelho(), estado);
      const opcoes = {
        body: notificacao.corpo,
        // Ícone oficial do próximo item como ícone e imagem grande da
        // notificação (Android mostra grande ao expandir), para achar o
        // item na loja do jogo. No iPhone o ícone é o do app e vale o
        // nome em destaque na primeira linha.
        icon: notificacao.imagemProximoItem ?? "/icon-192.png",
        image: notificacao.imagemProximoItem ?? undefined,
        badge: "/icon-192.png",
        tag: notificacao.tag,
        renotify,
        requireInteraction: true,
        actions: acoesNotificacaoBuild({
          suportaAcoes: acoesNaNotificacao,
          proximoItemId: notificacao.proximoItemId,
          compradosIds: notificacao.compradosIds,
        }),
        data: { url: urlBuild, chaveBuild },
      };
      try {
        await registro.showNotification(notificacao.titulo, opcoes);
      } catch {
        // Plataforma que rejeita opção não suportada (ações/imagem):
        // mostra a notificação simples em vez de falhar em silêncio.
        const simples = { ...opcoes };
        delete simples.actions;
        delete simples.image;
        await registro.showNotification(notificacao.titulo, simples);
      }
      ultimaNotificacaoRef.current = assinatura;
      return true;
    } catch {
      return false;
    }
  };
  const fecharNotificacaoBuild = async () => {
    ultimaNotificacaoRef.current = "";
    limparEstadoNotificacao(cachesDoAparelho());
    try {
      const registro = await navigator.serviceWorker.getRegistration();
      const abertas = await registro?.getNotifications({ tag: TAG_NOTIFICACAO_BUILD });
      abertas?.forEach((n) => n.close());
    } catch { /* sem notificação aberta */ }
  };

  // Compras marcadas direto da notificação (Android): o service worker
  // avança no estado compartilhado e avisa por mensagem se o app estiver
  // aberto; ao voltar ao foco, o app relê o estado e reflete os itens.
  const aplicarCompradosDaNotificacao = (chaveBruta, compradosIds) => {
    if (!chaveBruta || !Array.isArray(compradosIds)) return;
    // Notificação antiga pode trazer a chave com prefixo de perfil:
    // normaliza para a chave única da build.
    const chave = normalizarChaveBuild(chaveBruta);
    atualizarDadosRef.current((d) => {
      const antes = d.compradosPorBuild[chave] ?? [];
      if (antes.length === compradosIds.length &&
          antes.every((id, i) => id === compradosIds[i])) return d;
      return { ...d, compradosPorBuild: { ...d.compradosPorBuild, [chave]: compradosIds } };
    });
  };
  useEffect(() => {
    let vivo = true;
    const relerEstadoCompartilhado = async () => {
      const estado = await lerEstadoNotificacao(cachesDoAparelho());
      if (!vivo || !estado?.chaveBuild) return;
      if ((estado.atualizadoEm ?? 0) <= ultimaCompraLocalRef.current) return;
      // A notificação já mostra este conteúdo: não reenviar igual.
      const notificacao = notificacaoDoEstado(estado);
      if (notificacao) {
        ultimaNotificacaoRef.current = `${notificacao.titulo}\n${notificacao.corpo}`;
      }
      aplicarCompradosDaNotificacao(estado.chaveBuild, estado.compradosIds);
    };
    const aoVoltar = () => { if (!document.hidden) relerEstadoCompartilhado(); };
    const aoReceberMensagem = (evento) => {
      if (evento.data?.type === "buildcerta-comprados-atualizados") {
        aplicarCompradosDaNotificacao(evento.data.chaveBuild, evento.data.compradosIds);
      }
    };
    relerEstadoCompartilhado();
    window.addEventListener("focus", aoVoltar);
    window.addEventListener("pageshow", aoVoltar);
    document.addEventListener("visibilitychange", aoVoltar);
    navigator.serviceWorker?.addEventListener("message", aoReceberMensagem);
    return () => {
      vivo = false;
      window.removeEventListener("focus", aoVoltar);
      window.removeEventListener("pageshow", aoVoltar);
      document.removeEventListener("visibilitychange", aoVoltar);
      navigator.serviceWorker?.removeEventListener("message", aoReceberMensagem);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Aberta pelo toque na notificação (?abrir=build): limpa o parâmetro da
  // URL e rola até o próximo item, para o botão "Comprei" já estar na
  // tela sem ela precisar procurar — é o caminho do iPhone.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("abrir") !== "build") return;
    url.searchParams.delete("abrir");
    window.history.replaceState(null, "", url);
    const timer = setTimeout(() => {
      document.getElementById("proximo-item")
        ?.scrollIntoView({ block: "center" });
    }, 350);
    return () => clearTimeout(timer);
  }, []);

  // Com a preferência ligada, dispara ao chegar na tela da build e
  // atualiza (sem apitar de novo) quando a build ou os comprados mudam.
  useEffect(() => {
    if (!preferencias.notificarBuild || passoAtual !== 7 || !resultado) return;
    const timer = setTimeout(() => { enviarNotificacaoBuild(); }, 500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resultado, comprados, preferencias.notificarBuild, passoAtual, permissaoNotificacao]);

  // Botão/toggle: a permissão só é pedida aqui, na hora certa — nunca ao abrir.
  const alternarNotificar = async () => {
    if (preferencias.notificarBuild) {
      setPreferencias({ ...preferencias, notificarBuild: false });
      setMensagemNotificacao(MENSAGENS_NOTIFICACAO.desligada);
      fecharNotificacaoBuild();
      return;
    }
    if (suporteNotificacao !== "ok") {
      setMensagemNotificacao(MENSAGENS_NOTIFICACAO[suporteNotificacao]);
      return;
    }
    let permissao = Notification.permission;
    if (permissao === "default") {
      try {
        permissao = await Notification.requestPermission();
      } catch {
        permissao = Notification.permission;
      }
      setPermissaoNotificacao(permissao);
    }
    if (permissao === "denied") {
      setMensagemNotificacao(MENSAGENS_NOTIFICACAO.negada);
      return;
    }
    if (permissao !== "granted") {
      setMensagemNotificacao(MENSAGENS_NOTIFICACAO.recusadaAgora);
      return;
    }
    setPermissaoNotificacao("granted");
    setPreferencias({ ...preferencias, notificarBuild: true });
    setMensagemNotificacao(
      `${MENSAGENS_NOTIFICACAO.ligada} ${explicacaoAcoesNotificacao({
        ehIOS, suportaAcoes: acoesNaNotificacao,
      })}`,
    );
    // Manda a build atual na hora, como confirmação do que ela vai ver.
    enviarNotificacaoBuild({ forcar: true, renotify: true });
  };

  const selecionarCampeao = (id) => {
    setCampeaoId(id);
    registrarRecente(id);
    if (id) {
      setAliadosIds((atual) => atual.filter((x) => x !== id));
      setInimigosIds((atual) => atual.filter((x) => x !== id));
      if (id === oponenteId) setOponenteId(null);
    }
  };

  const selecionarOponente = (id) => {
    setOponenteId(id);
    registrarRecente(id);
    if (id) {
      setAliadosIds((atual) => atual.filter((x) => x !== id));
      setInimigosIds((atual) => atual.filter((x) => x !== id));
    }
  };

  const alternarAliado = (id) => {
    registrarRecente(id);
    setAliadosIds((atual) =>
      atual.includes(id)
        ? atual.filter((x) => x !== id)
        : atual.length >= 4
          ? atual
          : [...atual, id],
    );
  };

  const alternarInimigo = (id) => {
    registrarRecente(id);
    setInimigosIds((atual) => {
      if (atual.includes(id)) return atual.filter((x) => x !== id);
      const total = atual.length + (!ehAram && oponenteId ? 1 : 0);
      return total >= 5 ? atual : [...atual, id];
    });
  };

  const alternarProblema = (id) =>
    setProblemas((atual) =>
      atual.includes(id) ? atual.filter((p) => p !== id) : [...atual, id],
    );

  const irParaPasso = (numero) => {
    setPassoAtual(numero);
    // No celular, cada passo é uma tela: volta ao topo da área de trabalho.
    if (window.matchMedia("(max-width: 899px)").matches) {
      topoRef.current?.scrollIntoView({ block: "start" });
    }
  };

  // Sequência de passos do modo atual (ARAM pula rota e adversário).
  const passosVisiveis = passosDoModo(modoId).map((id, indice) => ({
    ...PASSOS.find((p) => p.id === id),
    exibicao: indice + 1,
  }));
  const numeroExibicao = (canonico) =>
    passosVisiveis.find((p) => p.numero === canonico)?.exibicao ?? canonico;
  const indicePasso = Math.max(
    0,
    passosVisiveis.findIndex((p) => p.numero === passoAtual),
  );
  const passoAnterior = passosVisiveis[indicePasso - 1]?.numero ?? null;
  const passoSeguinte = passosVisiveis[indicePasso + 1]?.numero ?? null;

  const selecionarModo = (novoModo) => {
    setModoId(novoModo);
    // Trocar para ARAM no meio do fluxo: rota/adversário deixam de existir,
    // então cai na etapa equivalente seguinte, sem perder seleções.
    if (novoModo === "aram") {
      if (passoAtual === 2) setPassoAtual(3);
      else if (passoAtual === 4) setPassoAtual(5);
    }
  };

  // Nova partida: limpa só o estado atual (mantém modo, favoritos,
  // histórico, recentes e preferências). Dois toques para confirmar, para
  // um toque errado durante o jogo não apagar tudo.
  const confirmarLimparTimer = useRef(null);
  const novaPartida = () => {
    if (!confirmarLimpar) {
      setConfirmarLimpar(true);
      clearTimeout(confirmarLimparTimer.current);
      confirmarLimparTimer.current = setTimeout(() => setConfirmarLimpar(false), 4000);
      return;
    }
    clearTimeout(confirmarLimparTimer.current);
    setConfirmarLimpar(false);
    if (chaveBuild) {
      atualizarDados((d) => {
        const compradosPorBuild = { ...d.compradosPorBuild };
        delete compradosPorBuild[chaveBuild];
        return { ...d, compradosPorBuild };
      });
    }
    limparPartida(localStorage);
    fecharNotificacaoBuild();
    setCampeaoId(null);
    setOponenteId(null);
    setAliadosIds([]);
    setInimigosIds([]);
    setProblemas([]);
    setRotaId(dadosUsuario.rotaPreferida);
    setPartidaRegistrada(false);
    setOuro("");
    setPerdendoLane(false);
    setModoRapido(false);
    setAbaResultado("build");
    setTela("build");
    setPassoAtual(1);
  };

  // Atalho: campeão + rota preferida em um toque.
  const selecionarAtalho = (id) => {
    selecionarCampeao(id);
    if (!ehAram && dadosUsuario.rotaPreferida) setRotaId(dadosUsuario.rotaPreferida);
    setPartidaRegistrada(false);
  };


  const registrarPartida = (resultadoPartida) => {
    if (!resultado || partidaRegistrada) return;
    atualizarDados((d) => registrarNoHistorico(d, {
      id: `p-${Date.now()}`,
      criadoEm: Date.now(),
      campeaoId: resultado.campeao.id,
      oponenteId: resultado.oponente?.id ?? null,
      rotaId: ehAram ? null : (rotaId ?? resultado.rota.id),
      modoId,
      itensIds: resultado.ordemCompra.map((passo) => passo.itemId),
      itensNomes: resultado.ordemCompra.map((passo) => passo.nome),
      resultado: resultadoPartida,
    }));
    setPartidaRegistrada(true);
  };


  const podeAvancar = passoAtual !== 1 || Boolean(campeaoId);
  const rotuloAvancar =
    passoSeguinte === 7 ? "Ver minha build" : "Continuar";

  return (
    <div className="app">
      {/* Atalho para quem navega por teclado/leitor de tela pular o
          cabeçalho e ir direto ao fluxo de montar a build. */}
      <a className="pular-conteudo" href="#conteudo">
        Pular para o conteúdo
      </a>
      <header className="topo">
        <div className="topo-linha">
          <div className="topo-marca">
            <span className="emblema" aria-hidden="true">
              <svg viewBox="0 0 48 48" role="presentation">
                <path d="M24 3 42 12v14c0 10-8 16-18 19C14 42 6 36 6 26V12Z" fill="none" stroke="currentColor" strokeWidth="2.5" />
                <path d="M15 24.5 21.5 31 34 17" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="square" />
              </svg>
            </span>
            <div>
              <h1>BuildCerta <span>WR</span></h1>
              <p className="topo-sub">Patch {dados.patch} · {dados.campeoes.length} campeões</p>
            </div>
          </div>
          <button
            type="button" className="filtro botao-ajustes"
            aria-expanded={ajustesAbertos}
            onClick={() => setAjustesAbertos(!ajustesAbertos)}
          >
            ⚙ Ajustes
          </button>
        </div>

        <div className="topo-acoes">
          <nav className="nav-telas" aria-label="Áreas do app">
            <button
              type="button" aria-current={tela === "build" ? "page" : undefined}
              className="nav-tela" data-ativa={tela === "build"}
              onClick={() => setTela("build")}
            >
              Montar build
            </button>
            <button
              type="button" aria-current={tela === "rotas" ? "page" : undefined}
              className="nav-tela" data-ativa={tela === "rotas"}
              onClick={() => setTela("rotas")}
            >
              Rotas
            </button>
            <button
              type="button" aria-current={tela === "ferramentas" ? "page" : undefined}
              className="nav-tela" data-ativa={tela === "ferramentas"}
              onClick={() => setTela("ferramentas")}
            >
              Ferramentas
            </button>
          </nav>
          <button
            type="button" className="filtro filtro-rapido"
            aria-pressed={modoRapido}
            onClick={() => { setTela("build"); setModoRapido(!modoRapido); }}
          >
            ⚡ Rápido
          </button>
          <button
            type="button" className="filtro filtro-nova-partida"
            aria-label={confirmarLimpar ? "Confirmar: apagar a partida atual e começar do zero" : "Nova partida: limpar as escolhas atuais"}
            onClick={novaPartida}
          >
            {confirmarLimpar ? "Apagar tudo? Toque de novo" : "↺ Nova partida"}
          </button>
        </div>

        {ajustesAbertos && (
          <div className="painel-ajustes">
            <div className="controle-acessibilidade" role="group" aria-label="Tamanho da fonte">
              <span className="rotulo-busca">Fonte</span>
              <div className="filtros">
                {[
                  { id: "normal", rotulo: "A" },
                  { id: "grande", rotulo: "A+" },
                  { id: "muito-grande", rotulo: "A++" },
                ].map((f) => (
                  <button
                    key={f.id} type="button" className="filtro"
                    aria-pressed={preferencias.fonte === f.id}
                    aria-label={`Fonte ${f.id.replace("-", " ")}`}
                    onClick={() => setPreferencias({ ...preferencias, fonte: f.id })}
                  >
                    {f.rotulo}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button" className="filtro"
              aria-pressed={preferencias.tema === "claro"}
              onClick={() => setPreferencias({
                ...preferencias,
                tema: preferencias.tema === "claro" ? "escuro" : "claro",
              })}
            >
              {preferencias.tema === "claro" ? "🌙 Modo escuro" : "☀️ Modo claro"}
            </button>
            <button
              type="button"
              className="filtro filtro-iniciante"
              aria-pressed={Boolean(preferencias.altoContraste)}
              onClick={() => setPreferencias(preferencias.altoContraste
                ? { altoContraste: false }
                : { altoContraste: true, fonte: "muito-grande" })}
            >
              Alto contraste: {preferencias.altoContraste ? "ligado" : "desligado"}
              <small>fundo preto, texto amarelo/branco e fonte gigante — para ler no jogo</small>
            </button>
            <button
              type="button"
              className="filtro filtro-iniciante"
              aria-pressed={iniciante}
              onClick={alternarIniciante}
            >
              Modo iniciante: {iniciante ? "ligado" : "desligado"}
              <small>{iniciante ? "explicações completas" : "só a build"}</small>
            </button>
            <button
              type="button"
              className="filtro filtro-iniciante"
              aria-pressed={Boolean(preferencias.notificarBuild)}
              onClick={alternarNotificar}
            >
              🔔 Notificar ao montar a build: {preferencias.notificarBuild ? "ligado" : "desligado"}
              <small>
                {suporteNotificacao === "precisa-instalar"
                  ? "no iPhone, instale na Tela de Início antes (Compartilhar → Adicionar à Tela de Início)"
                  : `o próximo item na barra de notificações, com a imagem dele, sem sair do jogo. ${explicacaoAcoesNotificacao({
                      ehIOS, suportaAcoes: acoesNaNotificacao,
                    })}`}
              </small>
            </button>
            {mensagemNotificacao && (
              <p className="ajuda aviso-notificacao" role="status">{mensagemNotificacao}</p>
            )}
          </div>
        )}
      </header>

      {tela === "build" && modoRapido && (
        <ModoRapido
          campeaoId={campeaoId}
          oponenteId={oponenteId}
          atalhos={atalhosCampeoes}
          aoCampeao={selecionarAtalho}
          aoOponente={selecionarOponente}
          prioritarios={prioritarios}
          aoVerBuild={() => { setModoRapido(false); irParaPasso(7); }}
          modoId={modoId}
        />
      )}

      <div ref={topoRef} className="area-trabalho">
        {tela === "rotas" ? (
          <TutorialRotas
            rotaTutorialId={
              dadosUsuario.tutorialRotaId ?? dadosUsuario.rotaPreferida ?? "dragao"
            }
            aoMudarRotaTutorial={(rota) =>
              atualizarDados((d) => ({ ...d, tutorialRotaId: rota }))}
            iniciante={iniciante}
            aoMontarBuildNaRota={(rota) => {
              if (!ehAram) setRotaId(rota);
              setTela("build");
            }}
          />
        ) : tela === "ferramentas" ? (
          <section className="ferramentas" aria-label="Ferramentas">
            <p className="ajuda ferramentas-intro">
              Apoio para a partida, fora do caminho da build: seus campeões
              e histórico, print da tela de carregamento, favoritas e
              recentes, frases, glossário e instalação.
            </p>
        <PainelFerramentasDados
          dadosUsuario={dadosUsuario}
          aoMudarRotaPreferida={(rota) => {
            atualizarDados((d) => ({ ...d, rotaPreferida: rota }));
            if (!ehAram && rota) setRotaId(rota);
          }}
          aoAlternarCampeao={(id) =>
            atualizarDados((d) => alternarCampeaoAtalho(d, id))}
          aoResultadoPartida={(partidaId, resultadoPartida) =>
            atualizarDados((d) =>
              atualizarResultadoPartida(d, partidaId, resultadoPartida))}
          aoRemoverPartida={(partidaId) =>
            atualizarDados((d) => removerPartidaDoHistorico(d, partidaId))}
          confirmarApagarHistorico={confirmarApagarHistorico}
          aoApagarHistorico={() => {
            if (!confirmarApagarHistorico) {
              setConfirmarApagarHistorico(true);
              setTimeout(() => setConfirmarApagarHistorico(false), 4000);
              return;
            }
            setConfirmarApagarHistorico(false);
            atualizarDados((d) => ({ ...d, historicoPartidas: [] }));
          }}
        />
        {(favoritos.length > 0 || historico.length > 0) && (
          <details className="painel painel-favoritas">
            <summary>Favoritas e recentes</summary>
            {favoritos.length > 0 && (
              <>
                <h3>★ Favoritas</h3>
                <div className="lista-favoritas">
                  {favoritos.map((f) => (
                    <button key={f.chave} type="button" className="filtro filtro-build" onClick={() => aplicarBuild(f)}>
                      <Icone src={icones.campeoes[f.campeaoId]} nome={nomeCampeao(f.campeaoId)} tamanho="pequeno" />
                      {nomeCampeao(f.campeaoId)}
                      {f.oponenteId ? ` × ${nomeCampeao(f.oponenteId)}` : ""}
                    </button>
                  ))}
                </div>
              </>
            )}
            {historico.length > 0 && (
              <>
                <h3>Recentes</h3>
                <div className="lista-favoritas">
                  {historico.map((h) => (
                    <button key={h.chave} type="button" className="filtro filtro-build" onClick={() => aplicarBuild(h)}>
                      <Icone src={icones.campeoes[h.campeaoId]} nome={nomeCampeao(h.campeaoId)} tamanho="pequeno" />
                      {nomeCampeao(h.campeaoId)}
                      {h.oponenteId ? ` × ${nomeCampeao(h.oponenteId)}` : ""}
                    </button>
                  ))}
                </div>
              </>
            )}
          </details>
        )}

        <LeituraPrint
          modoId={modoId}
          aoEscolher={(id, destino) => { setTela("build");
            if (destino === "eu") { selecionarCampeao(id); setPassoAtual(ehAram ? 3 : 2); }
            else if (destino === "aliado") {
              if (id !== campeaoId && id !== oponenteId && !inimigosIds.includes(id) && !aliadosIds.includes(id)) {
                alternarAliado(id);
              }
              setPassoAtual(3);
            } else if (destino === "inimigo") {
              if (id !== campeaoId && id !== oponenteId && !aliadosIds.includes(id) && !inimigosIds.includes(id)) {
                alternarInimigo(id);
              }
              setPassoAtual(5);
            } else if (ehAram) {
              if (id !== campeaoId && !aliadosIds.includes(id) && !inimigosIds.includes(id)) {
                alternarInimigo(id);
              }
              setPassoAtual(6);
            } else { selecionarOponente(id); setPassoAtual(6); }
          }}
        />

        <FrasesChat />
        <Glossario />
        <InstalarApp />
        <SobreAutora />
          </section>
        ) : (
          <>
        {passoAtual === 1 && !modoRapido && <ExemploAntesDepois />}
        <div className="linha-modo">
          <span className="rotulo-busca" id="rotulo-modo">Modo</span>
          <div className="filtros filtros-modo" role="group" aria-labelledby="rotulo-modo">
            {MODOS_JOGO.map((m) => (
              <button
                key={m.id}
                type="button"
                className="filtro"
                title={m.descricao}
                aria-pressed={modoId === m.id}
                onClick={() => selecionarModo(m.id)}
              >
                {m.id === "aram" ? "ARAM" : m.rotulo}
              </button>
            ))}
          </div>
          {/* Modo iniciante visível desde a primeira abertura, no
              fluxo principal — não escondido nos Ajustes. Quem já
              conhece o jogo desliga aqui mesmo, em um toque. */}
          <button
            type="button"
            className="filtro filtro-iniciante filtro-iniciante-fluxo"
            aria-pressed={iniciante}
            aria-label={`Modo iniciante ${iniciante ? "ligado: explicações completas" : "desligado: só a build"}. Tocar para ${iniciante ? "desligar" : "ligar"}.`}
            onClick={alternarIniciante}
          >
            Iniciante: {iniciante ? "ligado" : "desligado"}
          </button>
        </div>
        <nav className="progresso" aria-label="Etapas">
          <ol>
            {passosVisiveis.map((p) => {
              const concluido =
                (p.id === "campeao" && campeaoId) ||
                (p.id === "rota" && rotaId) ||
                (p.id === "equipe" && aliadosIds.length > 0) ||
                (p.id === "adversario" && oponenteId) ||
                (p.id === "inimigos" && inimigosIds.length > 0) ||
                (p.id === "problemas" && problemas.length > 0);
              return (
                <li key={p.numero}>
                  <button
                    type="button"
                    className="progresso-item"
                    aria-label={`Passo ${p.exibicao} de ${passosVisiveis.length}: ${p.rotulo}`}
                    aria-current={passoAtual === p.numero ? "step" : undefined}
                    data-ativo={passoAtual === p.numero}
                    data-concluido={Boolean(concluido)}
                    onClick={() => irParaPasso(p.numero)}
                  >
                    <span className="progresso-numero" aria-hidden="true">
                      {concluido && passoAtual !== p.numero ? "✓" : p.exibicao}
                    </span>
                    <span className="progresso-rotulo">{p.curto}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          {(campeaoId || oponenteId || aliadosIds.length > 0 || problemas.length > 0 || modoId !== "normal") && (
            <p className="resumo-escolhas" aria-live="polite">
              <span>Modo: <strong>{MODOS_JOGO.find((m) => m.id === modoId)?.rotulo}</strong></span>
              {campeaoId && <span>Você: <strong>{nomeCampeao(campeaoId)}</strong></span>}
              {campeaoId && !ehAram && (
                <span>
                  Rota:{" "}
                  <strong>
                    {dados.rotas.find((r) => r.id === (rotaId ?? dados.campeoes.find((c) => c.id === campeaoId)?.rotas[0]))?.rotulo}
                  </strong>
                </span>
              )}
              {aliadosIds.length > 0 && (
                <span>Sua equipe: <strong>{aliadosIds.length + (campeaoId ? 1 : 0)}/5</strong></span>
              )}
              {!ehAram && oponenteId && <span>Adversário: <strong>{nomeCampeao(oponenteId)}</strong></span>}
              {inimigosIds.length > 0 && (
                <span>Time inimigo: <strong>{inimigosIds.length + (!ehAram && oponenteId ? 1 : 0)}/5</strong></span>
              )}
              {problemas.length > 0 && (
                <span>
                  {problemas.length} {problemas.length === 1 ? "problema marcado" : "problemas marcados"}
                </span>
              )}
            </p>
          )}
        </nav>

        <main className="layout" id="conteudo" tabIndex={-1}>
          <div className="coluna-escolhas">
            <SeletorCampeao
              id="passo1"
              numero={1}
              titulo={ehAram ? "Campeão que caiu para você" : "Seu campeão"}
              ajuda={ehAram
                ? "No ARAM o campeão vem aleatório (com rerolls) e todo mundo joga na mesma rota. Escolha o que ficou com você — sem rota e sem adversário de rota."
                : "Quem você vai jogar? Busque pelo nome ou filtre pela rota."}
              selecionadoId={campeaoId}
              aoSelecionar={selecionarCampeao}
              ativo={passoAtual === 1}
              prioritarios={prioritarios}
              mostrarFiltroRota={!ehAram}
              atalhos={atalhosCampeoes}
              rotaPreferidaRotulo={dadosUsuario.rotaPreferida
                ? dados.rotas.find((r) => r.id === dadosUsuario.rotaPreferida)?.rotulo
                : null}
              aoAtalho={selecionarAtalho}
            />

            {!ehAram && (
            <SeletorRota
              campeao={dados.campeoes.find((c) => c.id === campeaoId) ?? null}
              rotaId={rotaId}
              aoSelecionar={setRotaId}
              ativo={passoAtual === 2}
            />
            )}

            <SeletorEquipe
              id="passo3"
              numero={numeroExibicao(3)}
              titulo="Sua equipe"
              ajuda={ehAram
                ? "Quem caiu no seu time? Adicione até completar 5 com você. Na luta em equipe da rota única, o app vê o que seu time já cobre e o que falta. Não sabe? Pule."
                : "Quem está no seu time? Adicione até completar 5 com você. O app vê o que seu time já cobre (proteção, controle, tanque) e o que falta — e ajusta a build e as dicas. Não sabe? Pule."}
              selecionados={aliadosIds}
              principalId={campeaoId}
              principalRotulo="Você"
              principalVazio="escolha no passo 1"
              bloqueados={{
                ...(campeaoId ? { [campeaoId]: "é você" } : {}),
                ...(!ehAram && oponenteId ? { [oponenteId]: "é o adversário" } : {}),
                ...Object.fromEntries(inimigosIds.map((id) => [id, "está no time inimigo"])),
              }}
              aoAlternar={alternarAliado}
              ativo={passoAtual === 3}
              prioritarios={prioritarios}
              buscaRotulo="Buscar aliado"
              placeholder="Ex.: Lulu, Malphite, Ahri…"
            />

            {!ehAram && (
            <SeletorCampeao
              id="passo4"
              numero={4}
              titulo="Campeão adversário"
              ajuda="Quem está contra você na rota? O app já entende o que ele faz (cura, escudo, controle…) e adapta a build. Toque de novo para limpar."
              selecionadoId={oponenteId}
              aoSelecionar={selecionarOponente}
              permitirLimpar
              ativo={passoAtual === 4}
              prioritarios={prioritarios}
            />
            )}

            <SeletorEquipe
              id="passo5"
              numero={numeroExibicao(5)}
              titulo={ehAram ? "Time inimigo" : "Equipe adversária"}
              ajuda={ehAram
                ? "Quem caiu no time inimigo? Adicione até 5. Como é luta em equipe na rota única desde o início, a build responde ao time inteiro: cura, escudo, controle e tanque contam mesmo vindos de um campeão só."
                : "Complete o time inimigo até 5, contando o adversário da sua rota. Se o time inteiro cura, trava ou aguenta muito dano, a build se adapta — não só contra quem está na sua rota."}
              selecionados={inimigosIds}
              principalId={ehAram ? null : oponenteId}
              principalRotulo={ehAram ? "Time inimigo" : "Sua rota"}
              principalVazio={ehAram ? "adicione até 5" : "escolha acima"}
              maxSelecionados={ehAram ? 5 : 4}
              bloqueados={{
                ...(!ehAram && oponenteId ? { [oponenteId]: "já é seu adversário" } : {}),
                ...(campeaoId ? { [campeaoId]: "é o seu campeão" } : {}),
                ...Object.fromEntries(aliadosIds.map((id) => [id, "está no seu time"])),
              }}
              aoAlternar={alternarInimigo}
              ativo={passoAtual === 5}
              prioritarios={prioritarios}
              buscaRotulo="Buscar campeão inimigo"
              placeholder="Ex.: Soraka, Malphite, Zed…"
            />

            <section
              className={`painel${passoAtual === 6 ? " painel-ativo" : ""}`}
              aria-labelledby="passo6"
              data-passo={numeroExibicao(6)}
            >
              <div className="painel-cabecalho">
                <h2 id="passo6">
                  <span className="passo" aria-hidden="true">{numeroExibicao(6)}</span>
                  Problemas da partida
                </h2>
                <span className="opcional">opcional</span>
              </div>
              <p className="ajuda">
                {ehAram
                  ? "Marque o que o time inimigo tem de sobra nas lutas. Não sabe? Pule — os inimigos escolhidos já ajudam bastante."
                  : "Marque o que o time inimigo inteiro tem de sobra. Não sabe? Pule — o adversário já ajuda bastante."}
              </p>
              <div className="grade-problemas" role="group" aria-label="Problemas da partida">
                {dados.problemas.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="cartao-problema"
                    aria-pressed={problemas.includes(p.id)}
                    onClick={() => alternarProblema(p.id)}
                  >
                    <strong>{p.rotulo}</strong>
                    <small>{p.descricao}</small>
                  </button>
                ))}
              </div>
            </section>
          </div>

          <div className="coluna-resultado">
            <Resultado
              numero={numeroExibicao(7)}
              resultado={resultado}
              iniciante={iniciante}
              ativo={passoAtual === 7}
              perdendoLane={perdendoLane}
              aoAlternarPerdendo={() => setPerdendoLane(!perdendoLane)}
              favorito={favorito}
              aoFavoritar={alternarFavorito}
              aoCompartilhar={compartilhar}
              copiado={copiado}
              ouro={ouro}
              aoMudarOuro={setOuro}
              rotaId={rotaId}
              aoMudarRota={setRotaId}
              comprados={comprados}
              aoAlternarComprado={alternarComprado}
              aoDesfazerCompra={desfazerCompra}
              aba={abaResultado}
              aoMudarAba={setAbaResultado}
              notificarLigado={Boolean(preferencias.notificarBuild)}
              aoAlternarNotificar={alternarNotificar}
              mensagemNotificacao={mensagemNotificacao}
              aoRegistrarPartida={registrarPartida}
              partidaRegistrada={partidaRegistrada}
            />
          </div>
        </main>

        <div className="navegacao-passos">
          <button
            type="button"
            className="botao botao-voltar"
            disabled={passoAnterior === null}
            onClick={() => passoAnterior !== null && irParaPasso(passoAnterior)}
          >
            ← Voltar
          </button>
          {passoSeguinte !== null ? (
            <button
              type="button"
              className="botao botao-avancar"
              disabled={!podeAvancar}
              onClick={() => irParaPasso(passoSeguinte)}
            >
              {passoAtual === 1 && !campeaoId ? "Escolha seu campeão" : `${rotuloAvancar} →`}
            </button>
          ) : (
            <button
              type="button"
              className="botao botao-avancar"
              onClick={novaPartida}
            >
              {confirmarLimpar ? "Apagar tudo? Toque de novo" : "Nova partida"}
            </button>
          )}
        </div>
          </>
        )}
      </div>

      <footer>
        <p className="assinatura">
          © {AUTORA.ano} <strong>{AUTORA.nome}</strong> — BuildCerta WR, feito
          para ajudar iniciantes no Wild Rift.
        </p>
        <LinksAutora className="links-autora links-rodape" />
        <p>
          Projeto de fã, sem afiliação com a Riot Games. League of Legends: Wild Rift,
          seus campeões, itens e imagens são marcas e propriedade da Riot Games.
          Ícones de campeões e itens via Data Dragon, CDN público da Riot. Builds núcleo por tipo de campeão, a validar jogando —
          sem estatísticas inventadas, porque a Riot não publica API do Wild Rift.
        </p>
        {/* Aviso oficial da política "Legal Jibber Jabber" da Riot Games:
            projeto de fã precisa declarar que não é endossado nem
            patrocinado pela Riot e não reflete as opiniões dela. */}
        <p lang="en">
          BuildCerta WR was created under Riot Games' "Legal Jibber Jabber"
          policy using assets owned by Riot Games. Riot Games does not
          endorse or sponsor this project. BuildCerta WR isn't endorsed by
          Riot Games and doesn't reflect the views or opinions of Riot Games
          or anyone officially involved in producing or managing Riot Games
          properties. Riot Games, League of Legends and League of Legends:
          Wild Rift, and all associated properties are trademarks or
          registered trademarks of Riot Games, Inc.
        </p>
        {/* Aviso de privacidade visível: o analytics é o Umami, que não
            usa cookies nem coleta dado pessoal — só conta uso agregado
            (visitas e ações), para saber se o app está sendo usado.
            Suas escolhas e preferências ficam salvas só neste aparelho. */}
        <p>
          Privacidade: sem cookies e sem cadastro. As estatísticas de uso
          são agregadas e anônimas (Umami), sem dado pessoal, e suas
          escolhas ficam salvas só neste aparelho.
        </p>
      </footer>
    </div>
  );
}
