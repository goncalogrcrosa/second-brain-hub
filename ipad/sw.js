// Guarda a app do hub no iPad, para abrir sem rede. Só os ficheiros da app e a letra: os dados e a chave não passam por aqui.
// VERSAO e FICHEIROS são preenchidos pelo montar-ipad.sh.
const VERSAO = 'b1812e45ee3d', FICHEIROS = ["abrir.js","agenda.css","agenda.js","cartao-cp.svg","cartao-debito.png","cartao-debito.svg","escola.css","escola.js","icone-192.png","icone-32.png","icone-48.png","icone-512.png","icone.svg","index.html","ipad.css","manifest.json","pdfjs-worker.js","pdfjs.js","ponte.js","whoop.png"];
const COFRE = 'hub-ipad-' + VERSAO, LETRA = 'hub-ipad-letra';
const BASE = self.registration.scope;

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(COFRE);
  // Ou entram todos os ficheiros da versão nova ou fica a antiga (addAll falha se um falhar)
  await c.addAll(FICHEIROS.map(f => new Request(BASE + f, { cache: 'reload' })));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('hub-ipad-') && k !== COFRE && k !== LETRA) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (/(^|\.)fontshare\.com$/.test(u.hostname)) {
    e.respondWith((async () => {
      const c = await caches.open(LETRA), g = await c.match(e.request.url); if (g) return g;
      const r = await fetch(e.request); if (r.ok) c.put(e.request.url, r.clone()); return r;
    })()); return;
  }
  if (!e.request.url.startsWith(BASE)) return;
  const nome = (u.origin + u.pathname).slice(BASE.length) || 'index.html';
  if (!FICHEIROS.includes(nome)) return;
  e.respondWith((async () => (await (await caches.open(COFRE)).match(BASE + nome)) || fetch(e.request))());
});
