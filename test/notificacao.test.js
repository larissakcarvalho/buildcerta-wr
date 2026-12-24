// Notificação do próximo item (src/engine/notificacao.js): estado
// compartilhado com o service worker, avanço "✓ Comprei"/"Desfazer",
// ações por plataforma (Android x iPhone) e suporte por aparelho.
import test from "node:test";
import assert from "node:assert/strict";
import dados from "../src/data/patch-7.3i.json" with { type: "json" };
import { recomendar } from "../src/engine/recommend.js";
import {
  montarNotificacaoBuild, montarEstadoNotificacao, notificacaoDoEstado,
  aplicarAcaoNotificacao, avancarCompra, acoesNotificacaoBuild,
  suportaAcoesNotificacao, explicacaoAcoesNotificacao,
  salvarEstadoNotificacao, lerEstadoNotificacao, limparEstadoNotificacao,
  estadoSuporteNotificacao, TAG_NOTIFICACAO_BUILD,
  ACAO_COMPREI, ACAO_DESFAZER,
} from "../src/engine/notificacao.js";
import icones from "../src/data/icones.json" with { type: "json" };

const resultadoJinx = () =>
  recomendar(dados, { campeaoId: "jinx", oponenteId: "varus", rotaId: "dragao" });

test("notificação limpa: título com matchup, corpo só o próximo item", () => {
  const resultado = resultadoJinx();
  const n = montarNotificacaoBuild(resultado, []);
  assert.equal(n.titulo, "Build: Jinx × Varus");
  assert.equal(n.tag, TAG_NOTIFICACAO_BUILD);
  const primeiro = resultado.ordemCompra[0];
  // Só o próximo item: nome + preço, uma linha, sem a lista completa.
  assert.equal(
    n.corpo,
    `➡️ ${primeiro.nome} — ${primeiro.preco.toLocaleString("pt-BR")} de ouro`,
  );
  assert.ok(!n.corpo.includes("\n"), n.corpo);
  resultado.ordemCompra.slice(1).forEach((passo) => {
    assert.ok(!n.corpo.includes(passo.nome), n.corpo);
  });
});

test("notificação limpa: 'Comprei esse' troca para o item seguinte", () => {
  const resultado = resultadoJinx();
  const [primeiro, segundo] = resultado.ordemCompra;
  const n = montarNotificacaoBuild(resultado, [primeiro.itemId]);
  assert.equal(
    n.corpo,
    `➡️ ${segundo.nome} — ${segundo.preco.toLocaleString("pt-BR")} de ouro`,
  );
  assert.ok(!n.corpo.includes(primeiro.nome), n.corpo);
});

test("notificação limpa: build completa vira mensagem curta de conclusão", () => {
  const resultado = resultadoJinx();
  const todos = resultado.ordemCompra.map((p) => p.itemId);
  const n = montarNotificacaoBuild(resultado, todos);
  assert.equal(n.corpo, "🎉 Build completa! Boa luta 💜");
  assert.equal(n.completo, true);
  assert.equal(n.imagemProximoItem, null);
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
  assert.equal(n.corpo, "➡️ Item A");
  const n2 = montarNotificacaoBuild(resultado, ["a"]);
  assert.equal(n2.corpo, "➡️ Item B — 3.000 de ouro");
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

test("ações: Android tem '✓ Comprei' e 'Desfazer'; iPhone não tem botão", () => {
  const resultado = resultadoJinx();
  const primeiro = resultado.ordemCompra[0];
  assert.deepEqual(
    acoesNotificacaoBuild({ suportaAcoes: true, proximoItemId: primeiro.itemId, compradosIds: [] }),
    [{ action: ACAO_COMPREI, title: "✓ Comprei" }],
  );
  assert.deepEqual(
    acoesNotificacaoBuild({ suportaAcoes: true, proximoItemId: "x", compradosIds: [primeiro.itemId] })
      .map((a) => a.action),
    [ACAO_COMPREI, ACAO_DESFAZER],
  );
  // Build completa: só desfazer. Sem suporte (iPhone): nenhum botão.
  assert.deepEqual(
    acoesNotificacaoBuild({ suportaAcoes: true, proximoItemId: null, compradosIds: [primeiro.itemId] })
      .map((a) => a.action),
    [ACAO_DESFAZER],
  );
  assert.deepEqual(
    acoesNotificacaoBuild({ suportaAcoes: false, proximoItemId: primeiro.itemId, compradosIds: [] }),
    [],
  );
  assert.equal(suportaAcoesNotificacao({ maxActions: 2, ehIOS: false }), true);
  assert.equal(suportaAcoesNotificacao({ maxActions: 2, ehIOS: true }), false);
  assert.equal(suportaAcoesNotificacao({ maxActions: 0, ehIOS: false }), false);
  assert.match(explicacaoAcoesNotificacao({ suportaAcoes: true }), /Comprei/);
  assert.match(explicacaoAcoesNotificacao({ ehIOS: true }), /iPhone/);
});

test("avançar compra: 'comprei' marca o próximo; 'desfazer' volta um", () => {
  const resultado = resultadoJinx();
  const [a, b] = resultado.ordemCompra;
  assert.deepEqual(avancarCompra(resultado.ordemCompra, [], ACAO_COMPREI), [a.itemId]);
  assert.deepEqual(
    avancarCompra(resultado.ordemCompra, [a.itemId], ACAO_COMPREI),
    [a.itemId, b.itemId],
  );
  assert.deepEqual(
    avancarCompra(resultado.ordemCompra, [a.itemId, b.itemId], ACAO_DESFAZER),
    [a.itemId],
  );
  assert.deepEqual(avancarCompra(resultado.ordemCompra, [], ACAO_DESFAZER), []);
  const todos = resultado.ordemCompra.map((p) => p.itemId);
  assert.deepEqual(avancarCompra(resultado.ordemCompra, todos, ACAO_COMPREI), todos);
  // Ids estranhos/duplicados são saneados; ação desconhecida não mexe.
  assert.deepEqual(
    avancarCompra(resultado.ordemCompra, [a.itemId, a.itemId, "nada"], "outra"),
    [a.itemId],
  );
});

test("imagem: notificação leva o ícone oficial do próximo item e troca ao avançar", () => {
  const resultado = resultadoJinx();
  const [primeiro, segundo] = resultado.ordemCompra;
  const estado = montarEstadoNotificacao(resultado, [], {
    chaveBuild: "chave", url: "/?c=jinx", iconesItens: icones.itens,
  });
  const n1 = notificacaoDoEstado(estado);
  assert.equal(n1.proximoItemId, primeiro.itemId);
  assert.equal(n1.imagemProximoItem, icones.itens[primeiro.itemId]);
  assert.ok(n1.imagemProximoItem.startsWith("https://"), n1.imagemProximoItem);

  const aplicado = aplicarAcaoNotificacao(estado, ACAO_COMPREI);
  assert.deepEqual(aplicado.estado.compradosIds, [primeiro.itemId]);
  assert.equal(aplicado.notificacao.proximoItemId, segundo.itemId);
  assert.equal(aplicado.notificacao.imagemProximoItem, icones.itens[segundo.itemId]);
  assert.ok(aplicado.notificacao.corpo.includes(segundo.nome));
  assert.ok(!aplicado.notificacao.corpo.includes(primeiro.nome));

  const desfeito = aplicarAcaoNotificacao(aplicado.estado, ACAO_DESFAZER);
  assert.deepEqual(desfeito.estado.compradosIds, []);
  assert.equal(desfeito.notificacao.imagemProximoItem, icones.itens[primeiro.itemId]);
  assert.equal(aplicarAcaoNotificacao(estado, "fechar"), null);
  assert.equal(aplicarAcaoNotificacao(null, ACAO_COMPREI), null);
});

test("estado compartilhado: salva, lê e limpa na Cache API (app ↔ SW)", async () => {
  const guardado = new Map();
  const cachesFake = {
    open: async () => ({
      put: async (chave, resposta) => { guardado.set(chave, await resposta.text()); },
      match: async (chave) => (guardado.has(chave)
        ? new Response(guardado.get(chave), { headers: { "Content-Type": "application/json" } })
        : undefined),
      delete: async (chave) => guardado.delete(chave),
    }),
  };
  const resultado = resultadoJinx();
  const estado = montarEstadoNotificacao(resultado, [resultado.ordemCompra[0].itemId], {
    chaveBuild: "chave", url: "/?c=jinx", iconesItens: icones.itens,
  });
  assert.equal(await lerEstadoNotificacao(cachesFake), null);
  assert.equal(await salvarEstadoNotificacao(cachesFake, estado), true);
  const lido = await lerEstadoNotificacao(cachesFake);
  assert.equal(lido.chaveBuild, "chave");
  assert.deepEqual(lido.compradosIds, estado.compradosIds);
  assert.equal(lido.ordemCompra[0].icone, icones.itens[resultado.ordemCompra[0].itemId]);
  assert.equal(await limparEstadoNotificacao(cachesFake), true);
  assert.equal(await lerEstadoNotificacao(cachesFake), null);
  // Sem armazenamento: nunca quebra, só desliga o recurso.
  assert.equal(await salvarEstadoNotificacao(null, estado), false);
  assert.equal(await lerEstadoNotificacao(null), null);
});
