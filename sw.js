// Service Worker — Álbum Copa 2026
// Estratégia: network-first pro HTML (pega atualização quando tiver internet,
// usa o cache quando estiver offline); cache-first pros demais arquivos.

const CACHE = "album-copa-v1";
const ARQUIVOS = [
  "./album_copa_2026.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;

  const ehHTML = req.mode === "navigate" || (req.headers.get("accept") || "").includes("text/html");

  if (ehHTML) {
    // network-first: tenta a rede, cai pro cache se offline
    e.respondWith(
      fetch(req)
        .then((resp) => {
          const copia = resp.clone();
          caches.open(CACHE).then((c) => c.put(req, copia));
          return resp;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match("./album_copa_2026.html")))
    );
  } else {
    // cache-first: ícones, manifesto, fontes
    e.respondWith(
      caches.match(req).then((r) =>
        r ||
        fetch(req).then((resp) => {
          const copia = resp.clone();
          caches.open(CACHE).then((c) => c.put(req, copia));
          return resp;
        }).catch(() => r)
      )
    );
  }
});
