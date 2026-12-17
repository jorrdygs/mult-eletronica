// MULT ELETRONICA - service worker simples
// Cache apenas do proprio app (mesma origem). Chamadas ao Supabase nunca sao cacheadas.
const CACHE = 'mult-eletronica-v1';
const ARQUIVOS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ARQUIVOS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // So trata GET da mesma origem; API/fotos do Supabase passam direto para a rede.
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // Navegacao: rede primeiro (pega versao nova), cache como reserva offline.
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((resposta) => {
          const copia = resposta.clone();
          caches.open(CACHE).then((cache) => cache.put('./index.html', copia));
          return resposta;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }
  // Demais arquivos do app: cache primeiro, rede como reserva.
  event.respondWith(
    caches.match(event.request).then((emCache) => emCache || fetch(event.request))
  );
});
