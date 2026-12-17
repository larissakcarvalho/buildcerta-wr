// Ponto de entrada do BuildCerta WR: monta o App na página e, só em
// produção, registra o service worker (public/sw.js) que permite
// abrir offline entre partidas e marcar a compra pela notificação.
// Em desenvolvimento o SW fica fora para não cachear código velho
// enquanto a Larissa edita.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
