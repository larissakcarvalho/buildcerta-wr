// Conferência do changelog do patch, para a virada de patch
// (ex.: 7.3i → 8.0): lê o JSON de dados do patch e valida
// mudancasPatch inteiro — fonte oficial, data, selos de
// balanceamento de campeões/itens e as trocas de build
// (trocasDeBuild) contra os campeões, rotas e itens que existem
// nos dados. Troca malformada ou id inexistente reprova aqui,
// antes de publicar, em vez de sumir em silêncio da tela.
//
// Uso:
//   npm run conferir-patch
//   node scripts/conferir-changelog-patch.mjs [caminho-do-json]
//
// Sem caminho, procura o único src/data/patch-*.json do repo; se
// houver mais de um (virada em andamento), pede o caminho para não
// conferir o arquivo errado. Sai com código 1 se houver erro e 2
// se nem der para ler o arquivo. Passo a passo completo em
// docs/atualizacao-de-patch.md.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validarChangelogPatch } from "../src/engine/mudancas-patch.js";

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function arquivoDeDados() {
  const caminho = process.argv[2];
  if (caminho) return resolve(caminho);
  const candidatos = readdirSync(join(raiz, "src/data"))
    .filter((nome) => /^patch-.+\.json$/.test(nome))
    .sort();
  if (candidatos.length !== 1) {
    console.error(
      `Esperava 1 arquivo src/data/patch-*.json, achei ${candidatos.length}` +
        (candidatos.length ? `: ${candidatos.join(", ")}` : "") +
        ". Passe o caminho: node scripts/conferir-changelog-patch.mjs <json>",
    );
    process.exit(2);
  }
  return join(raiz, "src/data", candidatos[0]);
}

const arquivo = arquivoDeDados();
let dados;
try {
  dados = JSON.parse(readFileSync(arquivo, "utf8"));
} catch (erro) {
  console.error(`Não deu para ler ${arquivo}: ${erro.message}`);
  process.exit(2);
}

const mudancas = dados.mudancasPatch ?? {};
const trocas = Array.isArray(mudancas.trocasDeBuild)
  ? mudancas.trocasDeBuild
  : [];
console.log(`Arquivo: ${arquivo}`);
console.log(
  `Patch ${dados.patch ?? "?"} · fonte: ${mudancas.fonte ?? "(sem fonte)"} · ` +
    `publicado em ${mudancas.publicadoEm ?? "?"}`,
);
console.log(
  `Balanceamento: ${Object.keys(mudancas.campeoes ?? {}).length} campeões, ` +
    `${Object.keys(mudancas.itens ?? {}).length} itens · ` +
    `trocas de build registradas: ${trocas.length}`,
);
for (const troca of trocas) {
  console.log(
    `  troca: ${troca.campeaoId}` +
      `${troca.rotaId ? ` (${troca.rotaId})` : ""} ` +
      `${troca.saiu} → ${troca.entrou} ` +
      `(desde o ${troca.patchAnterior}): ${troca.motivo}`,
  );
}
if (trocas.length === 0) {
  console.log(
    "  nenhuma troca de build registrada — ok se o patch não trocou " +
      "build nenhuma; o bloco \"o que mudou\" só não aparece.",
  );
}

const erros = validarChangelogPatch(dados);
if (erros.length > 0) {
  console.error(`\nChangelog reprovado (${erros.length} erro(s)):`);
  for (const erro of erros) console.error(`  - ${erro}`);
  process.exit(1);
}
console.log("\nChangelog íntegro: nenhum erro de formato ou id inexistente.");
