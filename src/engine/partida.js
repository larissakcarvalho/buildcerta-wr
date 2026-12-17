// Persistência do estado da partida em andamento.
//
// Problema real de uso: jogando no celular, o navegador descarta a aba em
// segundo plano (ou recarrega) e tudo o que foi escolhido se perdia — a
// pessoa precisava inserir campeão, rota, equipes e problemas de novo no
// meio da partida. Aqui o estado inteiro é salvo a cada mudança e restaurado
// ao abrir, voltando exatamente onde ela estava (inclusive na build pronta).
//
// Este módulo é puro e testável: recebe um armazenamento estilo localStorage
// (getItem/setItem/removeItem) e os catálogos válidos para sanear o que foi
// salvo (campeão removido num patch futuro, passo inválido no ARAM etc.).

export const CHAVE_PARTIDA = "buildcerta.partida.v1";

// Parâmetros de link compartilhado: se vierem na URL, eles mandam e o
// estado salvo é ignorado na abertura (o link vira a partida atual).
const PARAMS_COMPARTILHADOS = ["c", "o", "a", "e", "p", "r", "m"];

/**
 * Diz se a URL traz escolhas de uma build compartilhada (campeão,
 * adversário, equipes, problemas, rota, modo). Parâmetro de tela
 * (?tela=rotas) ou de abertura (?abrir=build) não conta: são
 * navegação, não uma partida de outra pessoa.
 */
export const temLinkCompartilhado = (params) =>
  PARAMS_COMPARTILHADOS.some((p) => params.has(p));

// Estado inicial de uma partida nova. Congelado de propósito: quem
// usa copia com {...ESTADO_VAZIO} e muda a cópia, nunca o molde.
export const ESTADO_VAZIO = Object.freeze({
  campeaoId: null,
  oponenteId: null,
  aliadosIds: [],
  inimigosIds: [],
  problemas: [],
  rotaId: null,
  modoId: "normal",
  passoAtual: 1,
  tela: "build",
  abaResultado: "build",
  perdendoLane: false,
  ouro: "",
  iniciante: true,
});

const listaValida = (valor, validos, limite) =>
  [...new Set(Array.isArray(valor) ? valor : [])]
    .filter((id) => validos.has(id))
    .slice(0, limite);

// Saneia um estado qualquer (salvo, antigo ou adulterado) contra os
// catálogos atuais. Nunca lança: o pior caso é voltar ao estado vazio.
export function sanearEstado(bruto, catalogos) {
  const { campeoes, problemas, rotas, modos } = catalogos;
  const idsCampeoes = new Set(campeoes.map((c) => c.id));
  const idsProblemas = new Set(problemas.map((p) => p.id));
  const idsRotas = new Set(rotas.map((r) => r.id));
  const idsModos = new Set(modos.map((m) => m.id));
  const e = bruto && typeof bruto === "object" ? bruto : {};

  const modoId = idsModos.has(e.modoId) ? e.modoId : "normal";
  const ehAram = modoId === "aram";
  const campeaoId = idsCampeoes.has(e.campeaoId) ? e.campeaoId : null;
  const oponenteId =
    idsCampeoes.has(e.oponenteId) && e.oponenteId !== campeaoId
      ? e.oponenteId
      : null;
  const inimigosIds = listaValida(e.inimigosIds, idsCampeoes, ehAram ? 5 : 4)
    .filter((id) => id !== campeaoId && id !== oponenteId);
  const aliadosIds = listaValida(e.aliadosIds, idsCampeoes, 4).filter(
    (id) => id !== campeaoId && id !== oponenteId && !inimigosIds.includes(id),
  );

  // Passo salvo precisa existir no fluxo do modo: no ARAM não há rota (2)
  // nem adversário (4); cai na etapa equivalente seguinte, como na troca
  // de modo durante o uso.
  let passoAtual = Number.isInteger(e.passoAtual) ? e.passoAtual : 1;
  passoAtual = Math.min(7, Math.max(1, passoAtual));
  if (ehAram && passoAtual === 2) passoAtual = 3;
  if (ehAram && passoAtual === 4) passoAtual = 5;

  return {
    campeaoId,
    oponenteId,
    aliadosIds,
    inimigosIds,
    problemas: listaValida(e.problemas, idsProblemas, idsProblemas.size),
    rotaId: idsRotas.has(e.rotaId) ? e.rotaId : null,
    modoId,
    passoAtual,
    tela: ["ferramentas", "rotas"].includes(e.tela) ? e.tela : "build",
    abaResultado: ["build", "equipes", "dicas"].includes(e.abaResultado)
      ? e.abaResultado
      : "build",
    perdendoLane: e.perdendoLane === true,
    ouro: typeof e.ouro === "string" ? e.ouro : "",
    iniciante: e.iniciante !== false,
  };
}

// Salva o estado atual. Retorna true se gravou; armazenamento cheio ou
// indisponível (modo privado) só desliga a persistência, sem quebrar o app.
export function salvarPartida(armazenamento, estado, chave = CHAVE_PARTIDA) {
  try {
    armazenamento.setItem(
      chave,
      JSON.stringify({ ...estado, salvoEm: Date.now() }),
    );
    return true;
  } catch {
    return false;
  }
}

// Lê e saneia o estado salvo; null quando não há nada salvo ou está ilegível.
export function lerPartida(armazenamento, catalogos, chave = CHAVE_PARTIDA) {
  try {
    const bruto = armazenamento.getItem(chave);
    if (!bruto) return null;
    return sanearEstado(JSON.parse(bruto), catalogos);
  } catch {
    return null;
  }
}

// Limpa só a partida em andamento. Favoritos, histórico, recentes, itens
// comprados de outras builds e preferências vivem em outras chaves e não
// são tocados aqui.
export function limparPartida(armazenamento, chave = CHAVE_PARTIDA) {
  try {
    armazenamento.removeItem(chave);
    return true;
  } catch {
    return false;
  }
}

// O app sincroniza as escolhas na URL a cada mudança. Ao restaurar uma aba
// descartada, a URL volta junto e pareceria um link compartilhado — mas é a
// própria partida dela. Se os parâmetros conferem com o estado salvo, o
// salvo manda (ele tem etapa, aba, ouro e perdendoLane, que a URL não tem).
// Link de outra pessoa, com escolhas diferentes, continua tendo prioridade.
export function estadoConfereComLink(estado, params) {
  if (!estado) return false;
  const conjunto = (valor) =>
    new Set((valor ?? "").split(",").filter(Boolean));
  const mesmoConjunto = (a, b) =>
    a.size === b.size && [...a].every((x) => b.has(x));
  const ehAram = estado.modoId === "aram";
  return (
    (params.get("c") ?? null) === estado.campeaoId &&
    (params.get("o") ?? null) === (ehAram ? null : estado.oponenteId) &&
    (params.get("r") ?? null) === (ehAram ? null : estado.rotaId) &&
    (params.get("m") ?? "normal") === estado.modoId &&
    mesmoConjunto(conjunto(params.get("a")), new Set(estado.aliadosIds)) &&
    mesmoConjunto(conjunto(params.get("e")), new Set(estado.inimigosIds)) &&
    mesmoConjunto(conjunto(params.get("p")), new Set(estado.problemas))
  );
}
