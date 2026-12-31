// Contador simples do interruptor "Modo iniciante" na primeira
// semana de uso — a pergunta é só esta: quem chega novo desliga as
// explicações completas logo no começo, ou mantém?
//
// Como funciona, sem coletar dado pessoal nenhum:
// - no aparelho fica só um contador local (quantas vezes ligou e
//   desligou) e a data da primeira abertura, numa chave própria;
// - para a contagem agregada (Umami, ver analytics.js) sai apenas
//   o nome do evento, uma única vez por aparelho em cada sentido:
//   o primeiro desligamento e a primeira religação dentro dos
//   7 dias. Assim o número aproxima "quantas pessoas", e não
//   "quantos toques" de quem fica ligando e desligando;
// - um evento de início da primeira semana, também uma vez por
//   aparelho novo, dá o denominador: desligamentos ÷ inícios;
// - quem já usava o app antes desta contagem existir não entra na
//   janela (a primeira semana dessa pessoa já passou) — o contador
//   nasce encerrado para ela e nenhum evento sai.
//
// Nenhum nome, e-mail, campeão, build ou identificador acompanha o
// contador ou os eventos. Se o armazenamento estiver indisponível
// (modo privado, cheio), nada quebra: o interruptor segue normal.

export const CHAVE_CONTADOR_INICIANTE = "buildcerta.contador-iniciante.v1";

// Janela da contagem: os primeiros 7 dias a partir da primeira
// abertura do aparelho novo.
export const JANELA_PRIMEIRA_SEMANA_MS = 7 * 24 * 60 * 60 * 1000;

// Nomes dos eventos agregados no Umami (só o nome sai do aparelho).
export const EVENTO_INICIO_PRIMEIRA_SEMANA = "beginner_first_week_started";
export const EVENTO_DESLIGOU_PRIMEIRA_SEMANA = "beginner_toggle_off_first_week";
export const EVENTO_LIGOU_PRIMEIRA_SEMANA = "beginner_toggle_on_first_week";

const numeroValido = (valor) =>
  typeof valor === "number" && Number.isFinite(valor) && valor >= 0
    ? Math.floor(valor)
    : 0;

// Saneia o contador salvo: lixo ou formato antigo cai para um
// contador encerrado (fora da janela), nunca para "primeira semana"
// de novo — recomeçar a janela contaria a mesma pessoa duas vezes.
export function sanearContadorIniciante(bruto) {
  if (!bruto || typeof bruto !== "object") return null;
  if (typeof bruto.inicioEm !== "number" || !Number.isFinite(bruto.inicioEm)) {
    return null;
  }
  return {
    inicioEm: bruto.inicioEm,
    ligou: numeroValido(bruto.ligou),
    desligou: numeroValido(bruto.desligou),
    eventoInicioPendente: bruto.eventoInicioPendente === true,
    eventoLigouEnviado: bruto.eventoLigouEnviado === true,
    eventoDesligouEnviado: bruto.eventoDesligouEnviado === true,
  };
}

const lerContador = (armazenamento) => {
  try {
    const bruto = armazenamento.getItem(CHAVE_CONTADOR_INICIANTE);
    return bruto ? sanearContadorIniciante(JSON.parse(bruto)) : null;
  } catch {
    return null;
  }
};

const gravarContador = (armazenamento, contador) => {
  try {
    armazenamento.setItem(CHAVE_CONTADOR_INICIANTE, JSON.stringify(contador));
    return true;
  } catch {
    return false;
  }
};

// A janela vale do instante da primeira abertura até completar
// 7 dias (o dia 8 já não conta). Relógio andando para trás também
// fica fora: melhor não contar do que contar errado.
export function dentroDaPrimeiraSemana(contador, agora = Date.now()) {
  if (!contador) return false;
  const decorrido = agora - contador.inicioEm;
  return decorrido >= 0 && decorrido < JANELA_PRIMEIRA_SEMANA_MS;
}

/**
 * Abre o contador na primeira abertura do app. Aparelho novo começa
 * a janela agora, com o evento de início pendente de envio. Quem já
 * tinha dados salvos (usava o app antes da contagem) nasce fora da
 * janela: a primeira semana real dessa pessoa não é esta.
 * Chamadas seguintes devolvem o contador já salvo, sem reiniciar.
 */
export function iniciarContadorIniciante(
  armazenamento,
  { agora = Date.now(), usuarioNovo = true } = {},
) {
  const existente = lerContador(armazenamento);
  if (existente) return existente;
  const contador = {
    inicioEm: usuarioNovo ? agora : agora - JANELA_PRIMEIRA_SEMANA_MS,
    ligou: 0,
    desligou: 0,
    eventoInicioPendente: usuarioNovo === true,
    eventoLigouEnviado: false,
    eventoDesligouEnviado: false,
  };
  gravarContador(armazenamento, contador);
  return contador;
}

/**
 * Registra um toque no interruptor. Dentro da primeira semana,
 * soma no contador local e devolve o nome do evento agregado só
 * na primeira vez em cada sentido (depois disso, evento é null e
 * nada sai do aparelho). Fora da janela, não conta nem emite.
 */
export function registrarAlternanciaIniciante(
  armazenamento,
  ligado,
  { agora = Date.now() } = {},
) {
  const contador =
    lerContador(armazenamento) ??
    iniciarContadorIniciante(armazenamento, { agora, usuarioNovo: true });
  if (!dentroDaPrimeiraSemana(contador, agora)) {
    return { contou: false, evento: null, contador };
  }
  const atualizado = {
    ...contador,
    ligou: contador.ligou + (ligado ? 1 : 0),
    desligou: contador.desligou + (ligado ? 0 : 1),
  };
  let evento = null;
  if (!ligado && !contador.eventoDesligouEnviado) {
    evento = EVENTO_DESLIGOU_PRIMEIRA_SEMANA;
    atualizado.eventoDesligouEnviado = true;
  }
  if (ligado && !contador.eventoLigouEnviado) {
    evento = EVENTO_LIGOU_PRIMEIRA_SEMANA;
    atualizado.eventoLigouEnviado = true;
  }
  gravarContador(armazenamento, atualizado);
  return { contou: true, evento, contador: atualizado };
}

/**
 * Marca o evento de início como enviado (só depois que o Umami
 * confirmou o envio). Sem isso, a próxima abertura tenta de novo —
 * o script do analytics pode ainda não ter carregado na primeira.
 */
export function marcarEventoInicioEnviado(armazenamento) {
  const contador = lerContador(armazenamento);
  if (!contador || !contador.eventoInicioPendente) return contador;
  const atualizado = { ...contador, eventoInicioPendente: false };
  gravarContador(armazenamento, atualizado);
  return atualizado;
}
