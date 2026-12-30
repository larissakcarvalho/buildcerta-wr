// "O que mudou na sua build": quando um patch novo troca um item da
// build base de um campeão, quem está começando vai no item que
// lembra do patch anterior. Este módulo compara a build anterior
// com a atual e entrega a troca para a interface mostrar antes da
// partida, em um bloco curto — a única mudança, sem rodeio.
//
// Os dados vêm do changelog do patch atual
// (dados.mudancasPatch.trocasDeBuild), preenchido à mão a cada
// patch a partir das notas oficiais — nunca inventado aqui. No
// 7.3i a lista está vazia (nenhuma troca de build registrada), o
// bloco não aparece, e a estrutura fica pronta para o 8.0: basta
// registrar cada troca no formato abaixo no arquivo do patch novo.
//
// Formato de cada troca no changelog:
//   {
//     campeaoId: "sivir",
//     rotaId: "dragao",          // opcional; sem rota, vale para todas
//     patchAnterior: "7.3i",     // patch em que a build antiga valia
//     saiu: "id-do-item-antigo",
//     entrou: "id-do-item-novo",
//     motivo: "frase simples do porquê da troca"
//   }

// Diff puro entre duas builds (listas de { itemId, nome } ou de ids):
// o que entrou e o que saiu, sem repetir e na ordem em que aparece.
// Serve para conferir o changelog contra a build que o motor monta
// hoje e para montar a troca quando o patch novo chegar.
export function compararBuilds(anterior, atual) {
  const normalizar = (lista) => {
    const vistos = new Set();
    const itens = [];
    for (const item of lista ?? []) {
      const itemId = typeof item === "string" ? item : item?.itemId;
      if (!itemId || vistos.has(itemId)) continue;
      vistos.add(itemId);
      itens.push({ itemId, nome: item?.nome ?? itemId });
    }
    return itens;
  };
  const antes = normalizar(anterior);
  const agora = normalizar(atual);
  const idsAntes = new Set(antes.map((i) => i.itemId));
  const idsAgora = new Set(agora.map((i) => i.itemId));
  return {
    entraram: agora.filter((i) => !idsAntes.has(i.itemId)),
    sairam: antes.filter((i) => !idsAgora.has(i.itemId)),
  };
}

// Trocas de build do patch atual que valem para esta build: mesmo
// campeão, mesma rota (ou troca sem rota, que vale para todas) e
// conferidas contra a build de verdade — o item que entrou precisa
// estar na ordem de compra atual e o que saiu não pode estar. Troca
// velha ou errada no changelog simplesmente não aparece, em vez de
// mostrar uma mudança que a build atual não tem.
export function mudancasDaBuild(dados, resultado) {
  const trocas = dados?.mudancasPatch?.trocasDeBuild;
  if (!Array.isArray(trocas) || !resultado?.campeao) return [];
  const naBuild = new Set(
    (resultado.ordemCompra ?? []).map((passo) => passo.itemId),
  );
  const mudancas = [];
  for (const troca of trocas) {
    if (!troca || troca.campeaoId !== resultado.campeao.id) continue;
    if (troca.rotaId && troca.rotaId !== resultado.rota?.id) continue;
    // Troca registrada para outro patch não é a mudança deste.
    if (troca.patchAtual && troca.patchAtual !== dados.patch) continue;
    if (!dados.itens?.[troca.saiu] || !dados.itens?.[troca.entrou]) continue;
    if (!naBuild.has(troca.entrou) || naBuild.has(troca.saiu)) continue;
    if (typeof troca.motivo !== "string" || !troca.motivo.trim()) continue;
    mudancas.push({
      patchAnterior: troca.patchAnterior ?? null,
      saiu: { itemId: troca.saiu, nome: dados.itens[troca.saiu].nome },
      entrou: { itemId: troca.entrou, nome: dados.itens[troca.entrou].nome },
      motivo: troca.motivo.trim(),
    });
  }
  return mudancas;
}
