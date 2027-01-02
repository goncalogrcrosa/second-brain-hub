// Guarda a app do hub no iPad, para abrir sem rede. Só os ficheiros da app: os dados e a chave não passam por aqui.
// VERSAO e FICHEIROS são preenchidos pelo montar-ipad.sh.
const VERSAO = '4533a688f75a', FICHEIROS = ["app.js","cartao-debito.png","dados.js","dia.js","estilo.css","icone-192.png","icone-512.png","icone.svg","index.html","manifest.json","paginas.js","pdfjs-worker.js","pdfjs.js","ponte.js"];
const COFRE = 'hub-ipad-' + VERSAO;
const BASE = self.registration.scope;

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(COFRE);
  // Ou entram todos os ficheiros da versão nova ou fica a antiga (addAll falha se um falhar)
  await c.addAll(FICHEIROS.map(f => new Request(BASE + f, { cache: 'reload' })));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('hub-ipad-') && k !== COFRE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (!e.request.url.startsWith(BASE)) return;
  const nome = (u.origin + u.pathname).slice(BASE.length) || 'index.html';
  if (!FICHEIROS.includes(nome)) return;
  e.respondWith((async () => (await (await caches.open(COFRE)).match(BASE + nome)) || fetch(e.request))());
});
