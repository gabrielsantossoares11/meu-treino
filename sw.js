/* Permite abrir o aplicativo sem internet */
const CACHE = 'meu-treino-v1';
const ARQUIVOS = ['./', './index.html', './manifest.webmanifest', './icone-192.png', './icone-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(ARQUIVOS.map((u) => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((nomes) => Promise.all(nomes.filter((n) => n.startsWith('meu-treino-') && n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

/* Usa a versão da internet; sem sinal, ou se demorar mais de 3 s, usa a cópia salva */
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const abrirCache = caches.open(CACHE);
  const rede = fetch(e.request).then(async (resposta) => {
    if (resposta.ok) await (await abrirCache).put(e.request, resposta.clone());
    return resposta;
  });
  e.waitUntil(rede.catch(() => {}));
  e.respondWith(abrirCache.then(async (cache) => {
    const copia = await cache.match(e.request, { ignoreSearch: true });
    if (!copia) return rede;
    const limite = new Promise((resolver) => setTimeout(() => resolver(copia), 3000));
    return Promise.race([rede.then((r) => (r.ok ? r : copia), () => copia), limite]);
  }));
});
