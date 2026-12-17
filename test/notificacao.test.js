import test from "node:test";
import assert from "node:assert/strict";
import dados from "../src/data/patch-7.3h.json" with { type: "json" };
import { recomendar } from "../src/engine/recommend.js";
import {
  montarNotificacaoBuild, estadoSuporteNotificacao, TAG_NOTIFICACAO_BUILD,
} from "../src/engine/notificacao.js";

const resultadoJinx = () =>
  recomendar(dados, { campeaoId: "jinx", oponenteId: "varus", rotaId: "dragao" });

test("notificação: título com matchup e próximo item primeiro", () => {
  const resultado = resultadoJinx();
  const n = montarNotificacaoBuild(resultado, []);
  assert.equal(n.titulo, "Build: Jinx × Varus");
  assert.equal(n.tag, TAG_NOTIFICACAO_BUILD);
  const linhas = n.corpo.split("\n");
  const primeiro = resultado.ordemCompra[0];
  assert.ok(linhas[0].startsWith(`➡️ Próximo: ${primeiro.nome}`), linhas[0]);
  assert.ok(linhas[0].includes(primeiro.preco.toLocaleString("pt-BR")), linhas[0]);
  // Sequência completa numerada, com preços, logo abaixo do destaque.
  assert.equal(linhas.length, resultado.ordemCompra.length + 1);
  resultado.ordemCompra.forEach((passo, i) => {
    assert.ok(linhas[i + 1].startsWith(`${i + 1}. ${passo.nome}`), linhas[i + 1]);
    if (passo.preco != null) {
      assert.ok(linhas[i + 1].includes(`(${passo.preco.toLocaleString("pt-BR")})`), linhas[i + 1]);
    }
  });
});

test("notificação: 'Comprei esse' marca ✓ e destaca o próximo da ordem", () => {
  const resultado = resultadoJinx();
  const [primeiro, segundo] = resultado.ordemCompra;
  const n = montarNotificacaoBuild(resultado, [primeiro.itemId]);
  const linhas = n.corpo.split("\n");
  assert.ok(linhas[0].startsWith(`➡️ Próximo: ${segundo.nome}`), linhas[0]);
  assert.ok(linhas[1].startsWith(`1. ✓ ${primeiro.nome}`), linhas[1]);
  assert.ok(linhas[2].startsWith(`2. ${segundo.nome}`), linhas[2]);
});

test("notificação: build completa celebra e marca todos", () => {
  const resultado = resultadoJinx();
  const todos = resultado.ordemCompra.map((p) => p.itemId);
  const n = montarNotificacaoBuild(resultado, todos);
  const linhas = n.corpo.split("\n");
  assert.match(linhas[0], /Build completa/);
  assert.ok(linhas.slice(1).every((l) => /^\d+\. ✓ /.test(l)), n.corpo);
});

test("notificação: sem adversário usa a rota; ARAM nomeia o modo", () => {
  const semOponente = recomendar(dados, { campeaoId: "jinx", rotaId: "dragao" });
  assert.match(montarNotificacaoBuild(semOponente, []).titulo, /^Build: Jinx · /);
  const aram = recomendar(dados, { campeaoId: "jinx", modoId: "aram" });
  assert.equal(montarNotificacaoBuild(aram, []).titulo, "Build: Jinx no ARAM");
});

test("notificação: item sem preço não inventa valor; sem build, null", () => {
  const resultado = {
    campeao: { nome: "Jinx" },
    oponente: null,
    modo: { id: "normal" },
    rota: { rotulo: "Dragão (ADC)" },
    ordemCompra: [
      { itemId: "a", nome: "Item A", preco: null },
      { itemId: "b", nome: "Item B", preco: 3000 },
    ],
  };
  const n = montarNotificacaoBuild(resultado, []);
  assert.equal(n.corpo.split("\n")[0], "➡️ Próximo: Item A");
  assert.ok(n.corpo.includes("2. Item B (3.000)"), n.corpo);
  assert.equal(montarNotificacaoBuild(null, []), null);
  assert.equal(montarNotificacaoBuild({ ordemCompra: [] }, []), null);
});

test("suporte: iPhone fora da Tela de Início pede instalação", () => {
  assert.equal(
    estadoSuporteNotificacao({ temNotification: true, temServiceWorker: true }),
    "ok",
  );
  assert.equal(
    estadoSuporteNotificacao({ ehIOS: true, instalado: false }),
    "precisa-instalar",
  );
  assert.equal(
    estadoSuporteNotificacao({ ehIOS: true, instalado: true }),
    "indisponivel",
  );
  assert.equal(estadoSuporteNotificacao({}), "indisponivel");
});
