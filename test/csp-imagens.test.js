// Regressão 29/12: a CSP da auditoria tinha img-src https: mas o
// connect-src sem os CDNs de imagem. Como o service worker intercepta
// cada <img> com fetch() (para cache offline), esse fetch cai no
// connect-src — bloqueado, a imagem falhava e a interface mostrava só
// a inicial, para quem já tinha o SW ativo. Todo host de imagem do
// mapa de ícones precisa estar no connect-src E no img-src.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const icones = JSON.parse(
  readFileSync(new URL("../src/data/icones.json", import.meta.url), "utf8"),
);
const vercel = JSON.parse(
  readFileSync(new URL("../vercel.json", import.meta.url), "utf8"),
);
const csp = vercel.headers
  .flatMap((h) => h.headers)
  .find((h) => h.key === "Content-Security-Policy")?.value;

function diretiva(nome) {
  return csp
    ?.split(";")
    .map((d) => d.trim())
    .find((d) => d.startsWith(`${nome} `))
    ?.slice(nome.length + 1)
    .split(/\s+/);
}

function hostsDeImagem() {
  const hosts = new Set();
  const andar = (valor) => {
    if (typeof valor === "string" && valor.startsWith("https://")) {
      hosts.add(new URL(valor).origin);
    } else if (valor && typeof valor === "object") {
      Object.values(valor).forEach(andar);
    }
  };
  andar(icones);
  return hosts;
}

test("CSP libera os hosts de imagem no connect-src (fetch do service worker)", () => {
  assert.ok(csp, "vercel.json sem Content-Security-Policy");
  const connect = diretiva("connect-src") ?? [];
  for (const host of hostsDeImagem()) {
    assert.ok(
      connect.includes(host),
      `${host} fora do connect-src: o service worker não consegue buscar a imagem`,
    );
  }
});

test("CSP libera imagem https no img-src", () => {
  const img = diretiva("img-src") ?? [];
  assert.ok(img.includes("https:"), "img-src sem https:");
});
