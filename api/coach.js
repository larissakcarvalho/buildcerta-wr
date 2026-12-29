// Função serverless do coach (Vercel): único lugar que lê a chave
// de IA. A chave fica em variável de ambiente do servidor
// (IA_API_KEY), nunca no cliente, nunca no repositório e nunca em
// variável VITE_* (tudo que começa com VITE_ vai para o navegador).
//
// Sem IA_API_KEY configurada — ou com IA_COACH_ATIVO=false — o coach
// fica desligado e esta rota só devolve a build do motor de regras:
// o app continua idêntico ao de hoje, sem custo e sem chamada
// externa. Ligar é configurar a variável na Vercel e redeployar;
// desligar em emergência é IA_COACH_ATIVO=false, sem deploy novo
// de código (só a variável muda).
//
// Nada da pergunta é guardado nem registrado em log: processou,
// respondeu, descartou. Analytics continua só contagem agregada.
// A única coisa reaproveitada é a explicação já validada, num cache
// em memória por campeão/build/patch (sem pergunta, sem IP e sem
// dado pessoal; trocar o patch invalida tudo) — ver coach.js.

import dados from "../src/data/patch-7.3i.json" with { type: "json" };
import { recomendar } from "../src/engine/recommend.js";
import {
  chamarGemini,
  criarCacheExplicacoes,
  criarLimitador,
  processarCoach,
} from "../src/engine/coach.js";

// Limitador por instância serverless (melhor esforço contra abuso).
// Tetos ajustáveis por variável, sem mexer no código.
const numeroEnv = (nome, padrao) => {
  const valor = Number.parseInt(process.env[nome] ?? "", 10);
  return Number.isFinite(valor) && valor > 0 ? valor : padrao;
};
const limitador = criarLimitador({
  porHora: numeroEnv("IA_LIMITE_HORA", 10),
  porDia: numeroEnv("IA_LIMITE_DIA", 30),
  globalDia: numeroEnv("IA_LIMITE_GLOBAL_DIA", 400),
});

// Cache de explicações por instância serverless (melhor esforço,
// igual ao limitador): mesma build no mesmo patch reaproveita a
// explicação validada sem gastar cota da IA.
const cacheExplicacoes = criarCacheExplicacoes();

// IP de quem chamou: na Vercel, x-real-ip é preenchido pela plataforma
// e é a fonte mais confiável. O primeiro item do x-forwarded-for é o
// trecho mais fácil de forjar; sem x-real-ip, vale o último item, que
// é o que o proxy mais próximo acrescentou.
export function ipDaRequisicao(headers) {
  const real = headers?.["x-real-ip"];
  if (typeof real === "string" && real.trim()) return real.trim();
  const partes = String(headers?.["x-forwarded-for"] ?? "")
    .split(",")
    .map((parte) => parte.trim())
    .filter(Boolean);
  return partes.length ? partes[partes.length - 1] : "";
}

// Teto do corpo em bytes, medido no corpo de verdade — não só no
// content-length declarado, que pode vir omitido ou mentindo.
const LIMITE_CORPO_BYTES = 8192;

export default async function handler(req, res) {
  // Sem cache em nenhuma resposta: depende da partida e da pergunta.
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ fonte: "regras", ordemItens: [] });
  }

  // Corpo grande demais nem chega ao motor: pergunta tem teto de
  // 500 caracteres e o contexto é só ids. Status honesto (413/400) em
  // vez de 200 disfarçado: o cliente já cai para a build das regras em
  // qualquer resposta não-ok, e o monitoramento enxerga o abuso/erro.
  const declarado = Number(req.headers?.["content-length"] ?? 0);
  if (declarado > LIMITE_CORPO_BYTES) {
    return res
      .status(413)
      .json({ fonte: "regras", ordemItens: [], erro: "corpo grande demais" });
  }
  let corpo = req.body;
  if (typeof corpo === "string") {
    if (new TextEncoder().encode(corpo).byteLength > LIMITE_CORPO_BYTES) {
      return res
        .status(413)
        .json({ fonte: "regras", ordemItens: [], erro: "corpo grande demais" });
    }
    try {
      corpo = JSON.parse(corpo);
    } catch {
      return res
        .status(400)
        .json({ fonte: "regras", ordemItens: [], erro: "json inválido" });
    }
  } else if (
    corpo &&
    new TextEncoder().encode(JSON.stringify(corpo)).byteLength >
      LIMITE_CORPO_BYTES
  ) {
    return res
      .status(413)
      .json({ fonte: "regras", ordemItens: [], erro: "corpo grande demais" });
  }

  const chave = process.env.IA_API_KEY?.trim() ?? "";
  const ativo = process.env.IA_COACH_ATIVO !== "false";
  const ip = ipDaRequisicao(req.headers);

  const resposta = await processarCoach({
    dados,
    corpo,
    ip,
    chaveConfigurada: ativo && Boolean(chave),
    limitador,
    cache: cacheExplicacoes,
    recomendar,
    chamarIA: (prompt) =>
      chamarGemini({
        chave,
        modelo: process.env.IA_MODELO?.trim() || undefined,
        prompt,
      }),
  });

  return res.status(200).json(resposta);
}
