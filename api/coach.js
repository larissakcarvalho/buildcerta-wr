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

import dados from "../src/data/patch-7.3i.json" with { type: "json" };
import { recomendar } from "../src/engine/recommend.js";
import {
  chamarGemini,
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

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ fonte: "regras", ordemItens: [] });
  }

  // Corpo grande demais nem chega ao motor: pergunta tem teto de
  // 500 caracteres e o contexto é só ids.
  const tamanho = Number(req.headers?.["content-length"] ?? 0);
  if (tamanho > 8192) {
    return res.status(200).json({ fonte: "regras", ordemItens: [] });
  }
  let corpo = req.body;
  if (typeof corpo === "string") {
    try {
      corpo = JSON.parse(corpo);
    } catch {
      corpo = null;
    }
  }

  const chave = process.env.IA_API_KEY?.trim() ?? "";
  const ativo = process.env.IA_COACH_ATIVO !== "false";
  const ip = String(req.headers?.["x-forwarded-for"] ?? "")
    .split(",")[0]
    .trim();

  const resposta = await processarCoach({
    dados,
    corpo,
    ip,
    chaveConfigurada: ativo && Boolean(chave),
    limitador,
    recomendar,
    chamarIA: (prompt) =>
      chamarGemini({
        chave,
        modelo: process.env.IA_MODELO?.trim() || undefined,
        prompt,
      }),
  });

  // Sem cache: resposta depende da partida e da pergunta.
  res.setHeader("Cache-Control", "no-store");
  return res.status(200).json(resposta);
}
