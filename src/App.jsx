import { useMemo, useState } from "react";
import dados from "./data/patch-7.3h.json";
import { recomendar } from "./engine/recommend.js";

const normalizar = (texto) =>
  texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function SeletorCampeao({ id, titulo, ajuda, selecionadoId, aoSelecionar, permitirLimpar }) {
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
    <section aria-labelledby={id}>
      <h2 id={id}>{titulo}</h2>
      <p className="ajuda">{ajuda}</p>
      <label className="busca">
        <span>Buscar campeão</span>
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
      <p className="ajuda" aria-live="polite">
        {lista.length} {lista.length === 1 ? "campeão" : "campeões"}
        {selecionadoId &&
          ` · selecionado: ${dados.campeoes.find((c) => c.id === selecionadoId)?.nome}`}
      </p>
      <div className="grade grade-campeoes" role="group" aria-label={titulo}>
        {lista.map((c) => (
          <button
            key={c.id}
            type="button"
            className="cartao cartao-campeao"
            aria-pressed={selecionadoId === c.id}
            onClick={() =>
              aoSelecionar(permitirLimpar && selecionadoId === c.id ? null : c.id)
            }
          >
            <strong>{c.nome}</strong>
            <small>
              {c.rotas
                .map((r) => dados.rotas.find((x) => x.id === r)?.rotulo)
                .join(" · ")}
            </small>
          </button>
        ))}
        {lista.length === 0 && (
          <p className="ajuda">Nenhum campeão com esse nome nessa rota. Confira a escrita.</p>
        )}
      </div>
    </section>
  );
}

export default function App() {
  const [campeaoId, setCampeaoId] = useState(null);
  const [oponenteId, setOponenteId] = useState(null);
  const [problemas, setProblemas] = useState([]);
  const [iniciante, setIniciante] = useState(true);

  const resultado = useMemo(() => {
    if (!campeaoId) return null;
    return recomendar(dados, { campeaoId, oponenteId, problemasMarcados: problemas });
  }, [campeaoId, oponenteId, problemas]);

  const alternarProblema = (id) =>
    setProblemas((atual) =>
      atual.includes(id) ? atual.filter((p) => p !== id) : [...atual, id],
    );

  return (
    <div className="app">
      <header className="topo">
        <h1>BuildCerta <span>WR</span></h1>
        <p>
          Não sabe o que comprar? Escolha seu campeão e o adversário: a gente monta
          a build e explica o porquê de cada item. Patch {dados.patch} ·{" "}
          {dados.campeoes.length} campeões, todas as rotas.
        </p>
        <button
          type="button"
          className="filtro filtro-iniciante"
          aria-pressed={iniciante}
          onClick={() => setIniciante(!iniciante)}
        >
          Modo iniciante: {iniciante ? "ligado (explicações completas)" : "desligado"}
        </button>
      </header>

      <main>
        <SeletorCampeao
          id="passo1"
          titulo={<><span className="passo">1</span> Seu campeão</>}
          ajuda="Quem você vai jogar? Busque pelo nome ou filtre pela rota."
          selecionadoId={campeaoId}
          aoSelecionar={setCampeaoId}
        />

        <SeletorCampeao
          id="passo2"
          titulo={<><span className="passo">2</span> Campeão adversário</>}
          ajuda="Quem está contra você na rota? O app já entende o que ele faz (cura, escudo, controle…) e adapta a build. Toque de novo para limpar."
          selecionadoId={oponenteId}
          aoSelecionar={setOponenteId}
          permitirLimpar
        />

        <section aria-labelledby="passo3">
          <h2 id="passo3"><span className="passo">3</span> Problemas da partida (opcional)</h2>
          <p className="ajuda">
            Marque o que o time inimigo inteiro tem de sobra. Não sabe? Pule — o
            adversário já ajuda bastante.
          </p>
          <div className="grade grade-compacta" role="group" aria-label="Problemas da partida">
            {dados.problemas.map((p) => (
              <button
                key={p.id}
                type="button"
                className="cartao cartao-problema"
                aria-pressed={problemas.includes(p.id)}
                onClick={() => alternarProblema(p.id)}
              >
                <strong>{p.rotulo}</strong>
                <small>{p.descricao}</small>
              </button>
            ))}
          </div>
        </section>

        <section aria-labelledby="resultado" aria-live="polite">
          <h2 id="resultado">Sua build, na ordem de compra</h2>
          {!resultado && <p className="ajuda">Escolha seu campeão no passo 1 para montar a build.</p>}
          {resultado && (
            <>
              <p className="resumo">
                <strong>{resultado.campeao.nome}</strong> ({resultado.campeao.arquetipoRotulo})
                {resultado.oponente && (
                  <> contra <strong>{resultado.oponente.nome}</strong></>
                )}
              </p>
              {iniciante && resultado.problemas.length > 0 && (
                <ul className="dicas">
                  {resultado.problemas.map((p) => (
                    <li key={p.id}>
                      <strong>{p.rotulo}:</strong> {p.explicacao}
                    </li>
                  ))}
                </ul>
              )}
              <ol className="build">
                {resultado.ordemCompra.map((passo) => (
                  <li key={passo.itemId} className={passo.situacional ? "situacional" : ""}>
                    <div className="item-linha">
                      <span className="etapa">{passo.etapa}</span>
                      <strong>{passo.nome}</strong>
                      {passo.situacional && (
                        <span className="selo">
                          resposta · {passo.situacional.rotuloProblema}
                        </span>
                      )}
                    </div>
                    {iniciante && passo.explicacao && (
                      <p className="justificativa">{passo.explicacao}</p>
                    )}
                    {passo.situacional && (
                      <p className="justificativa">{passo.situacional.justificativa}</p>
                    )}
                  </li>
                ))}
              </ol>
              <p className="ajuda">
                Botas: <strong>{resultado.botas.nome}</strong>. {resultado.botas.motivo}
              </p>
              <h3>Dicas rápidas</h3>
              <ul className="dicas">
                {resultado.dicas.map((dica) => <li key={dica}>{dica}</li>)}
              </ul>
            </>
          )}
        </section>
      </main>

      <footer>
        <p>
          Projeto de fã, sem afiliação com a Riot Games. League of Legends: Wild Rift é
          marca da Riot Games. Builds núcleo por tipo de campeão, a validar jogando —
          sem estatísticas inventadas, porque a Riot não publica API do Wild Rift.
        </p>
      </footer>
    </div>
  );
}
