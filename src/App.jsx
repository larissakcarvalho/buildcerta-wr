import { useEffect, useMemo, useRef, useState } from "react";
import dados from "./data/patch-7.3h.json";
import icones from "./data/icones.json";
import { recomendar } from "./engine/recommend.js";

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
      alt={`Ícone de ${nome}`}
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

const PASSOS = [
  { numero: 1, rotulo: "Seu campeão" },
  { numero: 2, rotulo: "Adversário" },
  { numero: 3, rotulo: "Problemas" },
  { numero: 4, rotulo: "Sua build" },
];

function SeletorCampeao({ id, numero, titulo, ajuda, selecionadoId, aoSelecionar, permitirLimpar, ativo }) {
  const [busca, setBusca] = useState("");
  const [rota, setRota] = useState("todas");
  const lista = useMemo(() => {
    const termo = normalizar(busca.trim());
    return dados.campeoes.filter(
      (c) =>
        (rota === "todas" || c.rotas.includes(rota)) &&
        (!termo || normalizar(c.nome).includes(termo)),
    );
  }, [busca, rota]);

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

      <div className="barra-busca">
        <label className="busca">
          <span className="rotulo-busca">Buscar campeão</span>
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Ex.: Ahri, Lee Sin, Soraka…"
            autoComplete="off"
          />
        </label>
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
          <p className="vazio">Nenhum campeão com esse nome nessa rota. Confira a escrita.</p>
        )}
      </div>
    </section>
  );
}

function SeloPatch({ balanceamento }) {
  if (!balanceamento) return null;
  return (
    <span className={`selo-patch selo-patch-${balanceamento.tipo}`}>
      {balanceamento.tipo === "buff" && "↑ buffado neste patch"}
      {balanceamento.tipo === "nerf" && "↓ nerfado neste patch"}
      {balanceamento.tipo === "ajuste" && "↕ ajustado neste patch"}
    </span>
  );
}

function Resultado({ resultado, iniciante, ativo, perdendoLane, aoAlternarPerdendo, favorito, aoFavoritar, aoCompartilhar, copiado }) {
  return (
    <section
      className={`painel painel-resultado${ativo ? " painel-ativo" : ""}`}
      aria-labelledby="resultado"
      aria-live="polite"
      data-passo="4"
    >
      <div className="painel-cabecalho">
        <h2 id="resultado">
          <span className="passo" aria-hidden="true">4</span>
          Sua build
        </h2>
        <span className="patch">Patch {dados.patch}</span>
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
          <p className="resumo">
            <IconeCampeao campeao={resultado.campeao} tamanho="grande" />
            <strong>{resultado.campeao.nome}</strong>
            <span className="resumo-tipo">{resultado.campeao.arquetipoRotulo}</span>
            {resultado.oponente && (
              <>
                <span className="resumo-vs" aria-hidden="true">×</span>
                <IconeCampeao campeao={resultado.oponente} tamanho="grande" />
                <strong>{resultado.oponente.nome}</strong>
              </>
            )}
          </p>

          <div className="acoes-build">
            <button type="button" className="filtro" aria-pressed={favorito} onClick={aoFavoritar}>
              {favorito ? "★ Favoritada" : "☆ Favoritar build"}
            </button>
            <button type="button" className="filtro" onClick={aoCompartilhar}>
              {copiado ? "✓ Resumo copiado" : "Copiar resumo p/ WhatsApp"}
            </button>
            <button type="button" className="filtro" aria-pressed={perdendoLane} onClick={aoAlternarPerdendo}>
              Estou perdendo a lane: {perdendoLane ? "ligado" : "desligado"}
            </button>
          </div>

          {resultado.oponente && resultado.perigosAdversario.length > 0 && (
            <div className="bloco-dicas cartao-adversario">
              <h3>Conheça o adversário: {resultado.oponente.nome}</h3>
              <ul className="dicas">
                {resultado.perigosAdversario.map((p) => (
                  <li key={p.traco}>{p.texto}</li>
                ))}
              </ul>
            </div>
          )}

          {perdendoLane && (
            <div className="bloco-dicas cartao-sobrevivencia">
              <h3>Perdendo a lane? Compre barato e sobreviva</h3>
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

          {iniciante && resultado.problemas.length > 0 && (
            <div className="bloco-dicas">
              <h3>O que estamos respondendo</h3>
              <ul className="dicas">
                {resultado.problemas.map((p) => (
                  <li key={p.id}>
                    <strong>{p.rotulo}:</strong> {p.explicacao}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <h3 className="titulo-ordem">Ordem de compra</h3>
          <ol className="build">
            {resultado.ordemCompra.map((passo, indice) => (
              <li key={passo.itemId} className={passo.situacional ? "situacional" : ""}>
                <span className="slot" aria-hidden="true">{indice + 1}</span>
                <Icone src={icones.itens[passo.itemId]} nome={passo.nome} tamanho="grande" />
                <div className="slot-conteudo">
                  <div className="item-linha">
                    <strong>{passo.nome}</strong>
                    <span className="etapa">{passo.etapa}</span>
                    {passo.situacional && (
                      <span className="selo">
                        resposta · {passo.situacional.rotuloProblema}
                      </span>
                    )}
<SeloPatch balanceamento={passo.balanceamento} />
                  </div>
                  {iniciante && passo.explicacao && (
                    <p className="justificativa">{passo.explicacao}</p>
                  )}
                  {passo.situacional && (
                    <p className="justificativa justificativa-resposta">
                      {passo.situacional.justificativa}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>

          <div className="botas">
            <Icone src={icones.itens[resultado.botas.itemId]} nome={resultado.botas.nome} tamanho="grande" />
            <span className="botas-rotulo">Botas</span>
            <p>
              <strong>{resultado.botas.nome}</strong>
              <span className="botas-motivo">{resultado.botas.motivo}</span>
            </p>
          </div>

          {resultado.runasFeiticos && (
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
            </div>
          )}

          <div className="bloco-dicas">
            <h3>Dicas rápidas</h3>
            <ul className="dicas">
              {resultado.dicas.map((dica) => <li key={dica}>{dica}</li>)}
            </ul>
          </div>
        </>
      )}
    </section>
  );
}

function LeituraPrint({ aoEscolher }) {
  const [estado, setEstado] = useState("ocioso"); // ocioso | lendo | pronto | erro
  const [detectados, setDetectados] = useState([]);
  const [mensagem, setMensagem] = useState("");

  const lerImagem = async (arquivo) => {
    if (!arquivo) return;
    setEstado("lendo");
    setMensagem("Lendo o print… pode levar alguns segundos.");
    setDetectados([]);
    try {
      // OCR no navegador via Tesseract.js carregado sob demanda (CDN).
      // Sem internet na primeira leitura, cai no erro honesto abaixo.
      const modulo = await import(
        /* @vite-ignore */ "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.esm.min.js"
      );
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
          ? `Encontrei ${achados.length} ${achados.length === 1 ? "campeão" : "campeões"} no print. Confirme quem é você e quem é o adversário:`
          : "Não reconheci nomes de campeões nesse print. Tente a tela de carregamento com os nomes visíveis, ou escolha manualmente nos passos 1 e 2.",
      );
    } catch {
      setEstado("erro");
      setMensagem(
        "Não consegui ler o print aqui (o leitor de texto precisa de internet na primeira vez). Escolha os campeões manualmente nos passos 1 e 2 — leva segundos.",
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
              <span>
                <button type="button" className="filtro" onClick={() => aoEscolher(c.id, "eu")}>
                  Sou eu
                </button>
                <button type="button" className="filtro" onClick={() => aoEscolher(c.id, "adversario")}>
                  Adversário
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const lerLocal = (chave, padrao) => {
  try {
    return JSON.parse(localStorage.getItem(chave)) ?? padrao;
  } catch {
    return padrao;
  }
};

export default function App() {
  const params = new URLSearchParams(window.location.search);
  const valido = (id) => dados.campeoes.some((c) => c.id === id);
  const [campeaoId, setCampeaoId] = useState(() =>
    valido(params.get("c")) ? params.get("c") : null,
  );
  const [oponenteId, setOponenteId] = useState(() =>
    valido(params.get("o")) ? params.get("o") : null,
  );
  const [problemas, setProblemas] = useState(() =>
    (params.get("p") ?? "").split(",").filter((p) => dados.problemas.some((x) => x.id === p)),
  );
  const [iniciante, setIniciante] = useState(true);
  const [perdendoLane, setPerdendoLane] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [favoritos, setFavoritos] = useState(() => lerLocal("buildcerta.favoritos", []));
  const [historico, setHistorico] = useState(() => lerLocal("buildcerta.historico", []));
  const [passoAtual, setPassoAtual] = useState(1);
  const topoRef = useRef(null);

  const chaveBuild = campeaoId
    ? `${campeaoId}|${oponenteId ?? ""}|${[...problemas].sort().join(",")}`
    : null;
  const favorito = chaveBuild ? favoritos.some((f) => f.chave === chaveBuild) : false;

  useEffect(() => {
    const url = new URL(window.location.href);
    if (campeaoId) url.searchParams.set("c", campeaoId); else url.searchParams.delete("c");
    if (oponenteId) url.searchParams.set("o", oponenteId); else url.searchParams.delete("o");
    if (problemas.length) url.searchParams.set("p", problemas.join(","));
    else url.searchParams.delete("p");
    window.history.replaceState(null, "", url);
  }, [campeaoId, oponenteId, problemas]);

  useEffect(() => {
    if (!campeaoId) return;
    setHistorico((atual) => {
      const entrada = { chave: chaveBuild, campeaoId, oponenteId, problemas };
      const novo = [entrada, ...atual.filter((h) => h.chave !== chaveBuild)].slice(0, 8);
      try { localStorage.setItem("buildcerta.historico", JSON.stringify(novo)); } catch { /* sem armazenamento */ }
      return novo;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveBuild]);

  const alternarFavorito = () => {
    if (!chaveBuild) return;
    setFavoritos((atual) => {
      const novo = favorito
        ? atual.filter((f) => f.chave !== chaveBuild)
        : [{ chave: chaveBuild, campeaoId, oponenteId, problemas }, ...atual].slice(0, 12);
      try { localStorage.setItem("buildcerta.favoritos", JSON.stringify(novo)); } catch { /* sem armazenamento */ }
      return novo;
    });
  };

  const aplicarBuild = (b) => {
    setCampeaoId(b.campeaoId);
    setOponenteId(b.oponenteId ?? null);
    setProblemas(b.problemas ?? []);
    setPassoAtual(4);
  };

  const compartilhar = async () => {
    if (!resultado) return;
    const linhas = [
      `BuildCerta WR — ${resultado.campeao.nome}${resultado.oponente ? ` contra ${resultado.oponente.nome}` : ""} (patch ${dados.patch})`,
      ...resultado.ordemCompra.map((p, i) => `${i + 1}. ${p.nome}${p.situacional ? ` (resposta: ${p.situacional.rotuloProblema})` : ""}`),
      `Botas: ${resultado.botas.nome}`,
      window.location.href,
    ];
    try {
      await navigator.clipboard.writeText(linhas.join("\n"));
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      setCopiado(false);
    }
  };

  const resultado = useMemo(() => {
    if (!campeaoId) return null;
    return recomendar(dados, { campeaoId, oponenteId, problemasMarcados: problemas });
  }, [campeaoId, oponenteId, problemas]);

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

  const podeAvancar = passoAtual !== 1 || Boolean(campeaoId);
  const rotuloAvancar =
    passoAtual === 3 ? "Ver minha build" : "Continuar";

  return (
    <div className="app">
      <header className="topo">
        <div className="topo-texto">
          <h1>BuildCerta <span>WR</span></h1>
          <p>
            Não sabe o que comprar? Escolha seu campeão e o adversário: a gente
            monta a build e explica o porquê de cada item.
          </p>
          <p className="topo-meta">
            Patch {dados.patch} · {dados.campeoes.length} campeões · todas as rotas
          </p>
        </div>
        <button
          type="button"
          className="filtro filtro-iniciante"
          aria-pressed={iniciante}
          onClick={() => setIniciante(!iniciante)}
        >
          Modo iniciante: {iniciante ? "ligado" : "desligado"}
          <small>{iniciante ? "explicações completas" : "só a build"}</small>
        </button>
      </header>

      <div ref={topoRef} className="area-trabalho">
        <nav className="progresso" aria-label="Etapas">
          <ol>
            {PASSOS.map((p) => {
              const concluido =
                (p.numero === 1 && campeaoId) ||
                (p.numero === 2 && oponenteId) ||
                (p.numero === 3 && problemas.length > 0);
              return (
                <li key={p.numero}>
                  <button
                    type="button"
                    className="progresso-item"
                    aria-current={passoAtual === p.numero ? "step" : undefined}
                    data-ativo={passoAtual === p.numero}
                    data-concluido={Boolean(concluido)}
                    onClick={() => irParaPasso(p.numero)}
                  >
                    <span className="progresso-numero" aria-hidden="true">
                      {concluido && passoAtual !== p.numero ? "✓" : p.numero}
                    </span>
                    <span className="progresso-rotulo">{p.rotulo}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          {(campeaoId || oponenteId || problemas.length > 0) && (
            <p className="resumo-escolhas" aria-live="polite">
              {campeaoId && <span>Você: <strong>{nomeCampeao(campeaoId)}</strong></span>}
              {oponenteId && <span>Adversário: <strong>{nomeCampeao(oponenteId)}</strong></span>}
              {problemas.length > 0 && (
                <span>
                  {problemas.length} {problemas.length === 1 ? "problema marcado" : "problemas marcados"}
                </span>
              )}
            </p>
          )}
        </nav>

        <main className="layout">
          <div className="coluna-escolhas">
            <SeletorCampeao
              id="passo1"
              numero={1}
              titulo="Seu campeão"
              ajuda="Quem você vai jogar? Busque pelo nome ou filtre pela rota."
              selecionadoId={campeaoId}
              aoSelecionar={setCampeaoId}
              ativo={passoAtual === 1}
            />

            <SeletorCampeao
              id="passo2"
              numero={2}
              titulo="Campeão adversário"
              ajuda="Quem está contra você na rota? O app já entende o que ele faz (cura, escudo, controle…) e adapta a build. Toque de novo para limpar."
              selecionadoId={oponenteId}
              aoSelecionar={setOponenteId}
              permitirLimpar
              ativo={passoAtual === 2}
            />

            <section
              className={`painel${passoAtual === 3 ? " painel-ativo" : ""}`}
              aria-labelledby="passo3"
              data-passo="3"
            >
              <div className="painel-cabecalho">
                <h2 id="passo3">
                  <span className="passo" aria-hidden="true">3</span>
                  Problemas da partida
                </h2>
                <span className="opcional">opcional</span>
              </div>
              <p className="ajuda">
                Marque o que o time inimigo inteiro tem de sobra. Não sabe? Pule —
                o adversário já ajuda bastante.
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
              resultado={resultado}
              iniciante={iniciante}
              ativo={passoAtual === 4}
              perdendoLane={perdendoLane}
              aoAlternarPerdendo={() => setPerdendoLane(!perdendoLane)}
              favorito={favorito}
              aoFavoritar={alternarFavorito}
              aoCompartilhar={compartilhar}
              copiado={copiado}
            />
          </div>
        </main>

        {(favoritos.length > 0 || historico.length > 0) && (
          <section className="painel painel-salvas" aria-label="Builds salvas e recentes">
            {favoritos.length > 0 && (
              <>
                <h3>★ Favoritas</h3>
                <div className="lista-salvas">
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
                <div className="lista-salvas">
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
          </section>
        )}

        <LeituraPrint
          aoEscolher={(id, destino) => {
            if (destino === "eu") { setCampeaoId(id); setPassoAtual(2); }
            else { setOponenteId(id); setPassoAtual(3); }
          }}
        />

        <div className="navegacao-passos">
          <button
            type="button"
            className="botao botao-voltar"
            disabled={passoAtual === 1}
            onClick={() => irParaPasso(passoAtual - 1)}
          >
            ← Voltar
          </button>
          {passoAtual < 4 ? (
            <button
              type="button"
              className="botao botao-avancar"
              disabled={!podeAvancar}
              onClick={() => irParaPasso(passoAtual + 1)}
            >
              {passoAtual === 1 && !campeaoId ? "Escolha seu campeão" : `${rotuloAvancar} →`}
            </button>
          ) : (
            <button
              type="button"
              className="botao botao-avancar"
              onClick={() => irParaPasso(1)}
            >
              Montar outra build
            </button>
          )}
        </div>
      </div>

      <footer>
        <p>
          Projeto de fã, sem afiliação com a Riot Games. League of Legends: Wild Rift é
          marca da Riot Games. Ícones de campeões e itens via Data Dragon, CDN público da Riot. Builds núcleo por tipo de campeão, a validar jogando —
          sem estatísticas inventadas, porque a Riot não publica API do Wild Rift.
        </p>
      </footer>
    </div>
  );
}
