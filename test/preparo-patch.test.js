// Preparo da virada de patch (ex.: 7.3i → 8.0): a estrutura de
// trocas de build já existe e o bloco "o que mudou" já lê o
// changelog; o que estes testes garantem é que registrar uma troca
// errada reprova alto (formato, campeão/rota/item inexistente,
// duplicada) em vez de sumir em silêncio da tela, e que o checklist
// de atualização está documentado no repo. Nenhuma mudança do 8.0 é
// afirmada aqui: a troca "válida" abaixo é só exemplo de formato
// com ids reais, para exercitar o validador.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import dados from "../src/data/patch-7.3i.json" with { type: "json" };
import {
  validarChangelogPatch,
  validarTrocasDeBuild,
} from "../src/engine/mudancas-patch.js";

const checklist = readFileSync(
  new URL("../docs/atualizacao-de-patch.md", import.meta.url),
  "utf8",
);
const conferidor = readFileSync(
  new URL("../scripts/conferir-changelog-patch.mjs", import.meta.url),
  "utf8",
);

// Exemplo de formato para o teste — NÃO é troca real de patch.
const trocaValida = {
  campeaoId: "sivir",
  rotaId: "dragao",
  patchAnterior: "7.3h",
  patchAtual: dados.patch,
  saiu: "canhao-fumegante",
  entrou: "colhedor-de-essencia",
  motivo: "Motivo de exemplo, só para exercitar o formato da troca.",
};

function comTrocas(trocasDeBuild) {
  return {
    ...dados,
    mudancasPatch: { ...dados.mudancasPatch, trocasDeBuild },
  };
}

test("changelog do patch atual está íntegro e sem troca inventada", () => {
  assert.deepEqual(dados.mudancasPatch.trocasDeBuild, []);
  assert.deepEqual(validarTrocasDeBuild(dados), []);
  assert.deepEqual(validarChangelogPatch(dados), []);
});

test("troca bem-formada com ids existentes passa na validação", () => {
  assert.deepEqual(validarTrocasDeBuild(comTrocas([trocaValida])), []);
  // Sem rota e sem patchAtual também vale: rota omitida = todas.
  const { rotaId, patchAtual, ...semOpcionais } = trocaValida;
  assert.deepEqual(validarTrocasDeBuild(comTrocas([semOpcionais])), []);
});

test("troca malformada é rejeitada campo a campo", () => {
  const casos = [
    [{ ...trocaValida, motivo: "" }, /"motivo"/],
    [{ ...trocaValida, motivo: "mudou" }, /motivo curto/],
    [{ ...trocaValida, campeaoId: "" }, /"campeaoId"/],
    [{ ...trocaValida, patchAnterior: "" }, /"patchAnterior"/],
    [{ ...trocaValida, motivoo: trocaValida.motivo }, /campo desconhecido "motivoo"/],
    ["sivir: canhao por colhedor", /não é um objeto/],
    [null, /não é um objeto/],
  ];
  for (const [troca, padrao] of casos) {
    const erros = validarTrocasDeBuild(comTrocas([troca]));
    assert.ok(
      erros.some((erro) => padrao.test(erro)),
      `${JSON.stringify(troca)} deveria reprovar com ${padrao}, veio: ${erros}`,
    );
  }
});

test("item, campeão ou rota inexistente é rejeitado", () => {
  const casos = [
    [{ ...trocaValida, saiu: "item-que-nao-existe" }, /"saiu" inexistente/],
    [{ ...trocaValida, entrou: "item-que-nao-existe" }, /"entrou" inexistente/],
    [{ ...trocaValida, campeaoId: "campeao-que-nao-existe" }, /campeão inexistente/],
    [{ ...trocaValida, rotaId: "rota-que-nao-existe" }, /rota inexistente/],
    // Sivir não joga na selva: rota existe, mas não para ela.
    [{ ...trocaValida, rotaId: "selva" }, /não joga na rota "selva"/],
    [
      { ...trocaValida, entrou: trocaValida.saiu },
      /"saiu" e "entrou" são o mesmo item/,
    ],
  ];
  for (const [troca, padrao] of casos) {
    const erros = validarTrocasDeBuild(comTrocas([troca]));
    assert.ok(
      erros.some((erro) => padrao.test(erro)),
      `${JSON.stringify(troca)} deveria reprovar com ${padrao}, veio: ${erros}`,
    );
  }
});

test("patch incoerente, duplicada e conflito são rejeitados", () => {
  const casos = [
    [
      [{ ...trocaValida, patchAnterior: dados.patch }],
      /patchAnterior .* é o patch atual/,
    ],
    [
      [{ ...trocaValida, patchAtual: "9.9" }],
      /patchAtual "9.9" difere do patch/,
    ],
    [[trocaValida, { ...trocaValida }], /troca duplicada/],
    [
      [
        trocaValida,
        { ...trocaValida, entrou: "gume-do-infinito" },
      ],
      /já sai para "colhedor-de-essencia"/,
    ],
  ];
  for (const [trocas, padrao] of casos) {
    const erros = validarTrocasDeBuild(comTrocas(trocas));
    assert.ok(
      erros.some((erro) => padrao.test(erro)),
      `deveria reprovar com ${padrao}, veio: ${erros}`,
    );
  }
});

test("trocasDeBuild ausente reprova: regenerar dados não apaga a estrutura", () => {
  const { trocasDeBuild, ...semTrocas } = dados.mudancasPatch;
  const erros = validarTrocasDeBuild({ ...dados, mudancasPatch: semTrocas });
  assert.ok(erros.some((erro) => /trocasDeBuild ausente/.test(erro)), erros);
  assert.ok(
    validarChangelogPatch({ ...dados, mudancasPatch: semTrocas }).length > 0,
  );
  assert.ok(validarTrocasDeBuild(comTrocas("nenhuma")).length > 0);
  assert.ok(validarTrocasDeBuild({}).length > 0);
});

test("changelog com balanceamento ou fonte quebrados é rejeitado", () => {
  const casos = [
    [
      {
        ...dados.mudancasPatch,
        campeoes: {
          "campeao-que-nao-existe": { tipo: "buff", resumo: "Resumo qualquer aqui." },
        },
      },
      /campeoes\.campeao-que-nao-existe: campeão inexistente/,
    ],
    [
      {
        ...dados.mudancasPatch,
        itens: {
          "item-que-nao-existe": { tipo: "nerf", resumo: "Resumo qualquer aqui." },
        },
      },
      /itens\.item-que-nao-existe: item inexistente/,
    ],
    [
      {
        ...dados.mudancasPatch,
        campeoes: { sivir: { tipo: "forte", resumo: "Resumo qualquer aqui." } },
      },
      /tipo "forte" inválido/,
    ],
    [
      { ...dados.mudancasPatch, fonte: "notas do patch (sem link)" },
      /fonte não é uma URL https/,
    ],
    [
      { ...dados.mudancasPatch, publicadoEm: "semana que vem" },
      /publicadoEm deve ser a data/,
    ],
  ];
  for (const [mudancasPatch, padrao] of casos) {
    const erros = validarChangelogPatch({ ...dados, mudancasPatch });
    assert.ok(
      erros.some((erro) => padrao.test(erro)),
      `deveria reprovar com ${padrao}, veio: ${erros}`,
    );
  }
});

test("checklist de atualização de patch cobre a virada inteira", () => {
  for (const trecho of [
    /notas oficiais/,
    /campeões, itens e preços/,
    /trocasDeBuild/,
    /conferir-patch/,
    /npm test/,
    /Verificado no patch/,
    /verificar produção/i,
    /nada de mudança, preço ou\s+troca de build inventada/i,
  ]) {
    assert.match(checklist, trecho);
  }
  // O conferidor usa o mesmo validador dos testes, sem regra paralela.
  assert.match(conferidor, /validarChangelogPatch/);
  assert.match(conferidor, /from "\.\.\/src\/engine\/mudancas-patch\.js"/);
});
