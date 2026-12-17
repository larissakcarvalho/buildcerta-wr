// Service worker simples: cache do app shell para abrir offline entre partidas.
const CACHE = "buildcerta-wr-v13";
// Ícones vêm por hotlink das fontes aprovadas (Riot oficial + WildRift Alpha); o cache abaixo guarda
// as imagens já vistas para o app continuar bonito offline entre partidas.

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(["/", "/manifest.webmanifest", "/icon.svg", "/favicon-32x32.png", "/apple-touch-icon.png", "/icon-192.png", "/icon-512.png", "/icon-maskable-512.png"])),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))),
    ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request)
      .then((resposta) => {
        const copia = resposta.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copia));
        return resposta;
      })
      .catch(() => caches.match(event.request)),
  );
});

// Toque na notificação da build: foca o app já aberto (navegando para a
// build da notificação) ou abre o app direto nela.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const destino = new URL(event.notification.data?.url ?? "/", self.location.origin).href;
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then(async (janelas) => {
        const aberta = janelas.find((j) => new URL(j.url).origin === self.location.origin);
        if (aberta) {
          try {
            await aberta.navigate(destino);
          } catch { /* já está no app; só focar */ }
          return aberta.focus();
        }
        return self.clients.openWindow(destino);
      }),
  );
});
