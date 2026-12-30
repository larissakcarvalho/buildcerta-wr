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
// registrar cada troca real no formato abaixo no arquivo do patch
// novo. O passo a passo completo da virada de patch está em
// docs/atualizacao-de-patch.md.
//
// Formato de cada troca em mudancasPatch.trocasDeBuild (JSON):
//   {
//     "campeaoId": "sivir",       // id do campeão em dados.campeoes
//     "rotaId": "dragao",         // opcional; sem rota, vale p/ todas
//     "patchAnterior": "7.3i",    // patch em que a build antiga valia
//     "patchAtual": "8.0",        // opcional; se vier, é o dados.patch
//     "saiu": "id-do-item-antigo",// id em dados.itens, fora da build nova
//     "entrou": "id-do-item-novo",// id em dados.itens, na build nova
//     "motivo": "frase simples do porquê da troca, para iniciante"
//   }
//
// Exemplo COMENTADO, só de formato — os ids de item são fictícios e
// nenhuma troca do 8.0 está registrada aqui. Não cole como está:
// troca de verdade só entra depois de confirmada nas notas
// oficiais e na build que o motor monta (validarTrocasDeBuild
// rejeita id inexistente, então este exemplo nem passaria).
//   {
//     "campeaoId": "sivir",
//     "rotaId": "dragao",
//     "patchAnterior": "7.3i",
//     "patchAtual": "8.0",
//     "saiu": "item-antigo-exemplo",
//     "entrou": "item-novo-exemplo",
//     "motivo": "Exemplo de formato: o item novo rende mais agora."
//   }
//
// Antes de publicar um patch novo, rode a conferência do changelog
// (npm run conferir-patch): ela usa validarChangelogPatch daqui e
// aponta troca malformada, item/campeão/rota inexistente e
// balanceamento apontando para id que não existe mais.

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

// --- Validação do changelog (preparo da virada de patch) ---
//
// mudancasDaBuild acima é tolerante de propósito: troca errada some
// da tela. Na virada de patch isso esconderia erro de digitação — a
// troca real simplesmente não apareceria e ninguém perceberia. Por
// isso a validação abaixo é o contrário: ela grita. Devolve a lista
// de erros (vazia = changelog íntegro) para o teste e para o script
// scripts/conferir-changelog-patch.mjs barrarem a publicação.

const CAMPOS_TROCA = new Set([
  "campeaoId",
  "rotaId",
  "patchAnterior",
  "patchAtual",
  "saiu",
  "entrou",
  "motivo",
]);
const CAMPOS_OBRIGATORIOS_TROCA = [
  "campeaoId",
  "patchAnterior",
  "saiu",
  "entrou",
  "motivo",
];
const TIPOS_BALANCEAMENTO = new Set(["buff", "nerf", "ajuste"]);

function textoPreenchido(valor) {
  return typeof valor === "string" && valor.trim().length > 0;
}

function objetoSimples(valor) {
  return valor !== null && typeof valor === "object" && !Array.isArray(valor);
}

// Confere só as trocas de build: formato, ids existentes (campeão,
// rota que o campeão joga, itens que saíram/entraram), patches
// coerentes e nada duplicado ou conflitante para o mesmo
// campeão/rota. Lista vazia é válida: patch sem troca de build não
// mostra o bloco, e isso é o correto — nunca inventar troca.
export function validarTrocasDeBuild(dados) {
  const erros = [];
  const mudancas = dados?.mudancasPatch;
  if (!objetoSimples(mudancas)) {
    return ["mudancasPatch ausente ou não é um objeto"];
  }
  const trocas = mudancas.trocasDeBuild;
  if (!Array.isArray(trocas)) {
    // Ausente costuma ser regeneração de dados apagando o campo:
    // barra aqui para a estrutura não sumir em silêncio.
    return [
      "mudancasPatch.trocasDeBuild ausente ou não é uma lista " +
        "(use [] quando o patch não trocou build nenhuma)",
    ];
  }

  const campeoes = new Map(
    (Array.isArray(dados.campeoes) ? dados.campeoes : [])
      .filter((c) => c?.id)
      .map((c) => [c.id, c]),
  );
  const rotas = new Set(
    (Array.isArray(dados.rotas) ? dados.rotas : [])
      .map((r) => r?.id)
      .filter(Boolean),
  );
  const itens = objetoSimples(dados.itens) ? dados.itens : {};

  const vistas = new Set();
  const saiuPorCampeaoRota = new Map();
  trocas.forEach((troca, indice) => {
    const onde = `trocasDeBuild[${indice}]`;
    if (!objetoSimples(troca)) {
      erros.push(`${onde}: troca não é um objeto`);
      return;
    }
    for (const campo of Object.keys(troca)) {
      if (!CAMPOS_TROCA.has(campo)) {
        erros.push(
          `${onde}: campo desconhecido "${campo}" ` +
            `(válidos: ${[...CAMPOS_TROCA].join(", ")})`,
        );
      }
    }
    for (const campo of CAMPOS_OBRIGATORIOS_TROCA) {
      if (!textoPreenchido(troca[campo])) {
        erros.push(`${onde}: campo obrigatório "${campo}" vazio ou não é texto`);
      }
    }
    for (const campo of ["rotaId", "patchAtual"]) {
      if (campo in troca && !textoPreenchido(troca[campo])) {
        erros.push(`${onde}: campo opcional "${campo}" vazio ou não é texto`);
      }
    }

    const campeao = campeoes.get(troca.campeaoId);
    if (textoPreenchido(troca.campeaoId) && !campeao) {
      erros.push(`${onde}: campeão inexistente "${troca.campeaoId}"`);
    }
    if (textoPreenchido(troca.rotaId)) {
      if (!rotas.has(troca.rotaId)) {
        erros.push(`${onde}: rota inexistente "${troca.rotaId}"`);
      } else if (
        campeao &&
        Array.isArray(campeao.rotas) &&
        !campeao.rotas.includes(troca.rotaId)
      ) {
        erros.push(
          `${onde}: ${troca.campeaoId} não joga na rota "${troca.rotaId}" ` +
            `(rotas dele: ${campeao.rotas.join(", ")})`,
        );
      }
    }
    for (const campo of ["saiu", "entrou"]) {
      if (textoPreenchido(troca[campo]) && !itens[troca[campo]]) {
        erros.push(
          `${onde}: item de "${campo}" inexistente "${troca[campo]}"`,
        );
      }
    }
    if (
      textoPreenchido(troca.saiu) &&
      textoPreenchido(troca.entrou) &&
      troca.saiu === troca.entrou
    ) {
      erros.push(`${onde}: "saiu" e "entrou" são o mesmo item "${troca.saiu}"`);
    }
    if (
      textoPreenchido(troca.patchAnterior) &&
      textoPreenchido(dados.patch) &&
      troca.patchAnterior === dados.patch
    ) {
      erros.push(
        `${onde}: patchAnterior "${troca.patchAnterior}" é o patch atual; ` +
          "a troca é do patch anterior para este",
      );
    }
    if (
      textoPreenchido(troca.patchAtual) &&
      textoPreenchido(dados.patch) &&
      troca.patchAtual !== dados.patch
    ) {
      erros.push(
        `${onde}: patchAtual "${troca.patchAtual}" difere do patch ` +
          `dos dados "${dados.patch}" (troca velha de outro patch?)`,
      );
    }
    if (textoPreenchido(troca.motivo) && troca.motivo.trim().length < 10) {
      erros.push(
        `${onde}: motivo curto demais para explicar a troca a um iniciante`,
      );
    }

    const chave = [
      troca.campeaoId,
      troca.rotaId ?? "",
      troca.saiu,
      troca.entrou,
    ].join("|");
    if (vistas.has(chave)) {
      erros.push(`${onde}: troca duplicada (${chave.replaceAll("|", " / ")})`);
    }
    vistas.add(chave);

    const chaveSaiu = [troca.campeaoId, troca.rotaId ?? "", troca.saiu].join("|");
    const entrouAntes = saiuPorCampeaoRota.get(chaveSaiu);
    if (entrouAntes && entrouAntes !== troca.entrou) {
      erros.push(
        `${onde}: "${troca.saiu}" já sai para "${entrouAntes}" neste ` +
          `campeão/rota; não pode sair também para "${troca.entrou}"`,
      );
    }
    saiuPorCampeaoRota.set(chaveSaiu, troca.entrou);
  });
  return erros;
}

// Confere o changelog inteiro do patch: fonte oficial, data, os
// selos de balanceamento de campeões/itens (id existente, tipo
// válido, resumo simples) e as trocas de build. É a conferência
// para rodar na virada de patch, antes de trocar o selo
// "Verificado no patch X" — selo novo só com changelog íntegro.
export function validarChangelogPatch(dados) {
  const erros = [];
  if (!objetoSimples(dados)) return ["dados do patch ausentes ou inválidos"];
  if (!textoPreenchido(dados.patch)) {
    erros.push("dados.patch vazio: é ele que alimenta o selo de patch");
  }
  const mudancas = dados.mudancasPatch;
  if (!objetoSimples(mudancas)) {
    return [...erros, "mudancasPatch ausente ou não é um objeto"];
  }

  if (!textoPreenchido(mudancas.fonte)) {
    erros.push("mudancasPatch.fonte vazia: link das notas oficiais do patch");
  } else {
    let fonteValida = false;
    try {
      fonteValida = new URL(mudancas.fonte).protocol === "https:";
    } catch {
      fonteValida = false;
    }
    if (!fonteValida) {
      erros.push(
        `mudancasPatch.fonte não é uma URL https: "${mudancas.fonte}"`,
      );
    }
  }
  if (
    !textoPreenchido(mudancas.publicadoEm) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(mudancas.publicadoEm) ||
    Number.isNaN(Date.parse(mudancas.publicadoEm))
  ) {
    erros.push(
      "mudancasPatch.publicadoEm deve ser a data das notas oficiais " +
        `no formato AAAA-MM-DD (veio: ${JSON.stringify(mudancas.publicadoEm)})`,
    );
  }

  const campeoes = new Set(
    (Array.isArray(dados.campeoes) ? dados.campeoes : [])
      .map((c) => c?.id)
      .filter(Boolean),
  );
  const itens = objetoSimples(dados.itens) ? dados.itens : {};
  const conferirBalanceamento = (secao, existe, rotulo) => {
    const entradas = mudancas[secao];
    if (!objetoSimples(entradas)) {
      erros.push(
        `mudancasPatch.${secao} ausente ou não é um objeto (use {} se ` +
          "o patch não mexeu em nada aqui)",
      );
      return;
    }
    for (const [id, entrada] of Object.entries(entradas)) {
      const onde = `mudancasPatch.${secao}.${id}`;
      if (!existe(id)) {
        erros.push(`${onde}: ${rotulo} inexistente nos dados do patch`);
      }
      if (!objetoSimples(entrada)) {
        erros.push(`${onde}: entrada não é um objeto { tipo, resumo }`);
        continue;
      }
      for (const campo of Object.keys(entrada)) {
        if (campo !== "tipo" && campo !== "resumo") {
          erros.push(`${onde}: campo desconhecido "${campo}"`);
        }
      }
      if (!TIPOS_BALANCEAMENTO.has(entrada.tipo)) {
        erros.push(
          `${onde}: tipo "${entrada.tipo}" inválido ` +
            `(válidos: ${[...TIPOS_BALANCEAMENTO].join(", ")})`,
        );
      }
      if (!textoPreenchido(entrada.resumo) || entrada.resumo.trim().length < 10) {
        erros.push(`${onde}: resumo vazio ou curto demais para o selo`);
      }
    }
  };
  conferirBalanceamento("campeoes", (id) => campeoes.has(id), "campeão");
  conferirBalanceamento("itens", (id) => Boolean(itens[id]), "item");

  return [...erros, ...validarTrocasDeBuild(dados)];
}
