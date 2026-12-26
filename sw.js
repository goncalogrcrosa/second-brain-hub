// Guarda uma cópia do hub no telemóvel, para abrir sempre (mesmo sem rede ou com rede fraca).
// Só guarda a página da app: os dados e as chaves nunca passam por aqui.
const COFRE = 'hub-app-v1';
const PAGINA = new URL('./', self.registration.scope).href;

// Só aceita uma página completa do hub (nunca um erro do GitHub, uma página vazia ou o portal de um Wi-Fi público)
async function guardar(r) {
  if (!r || !r.ok || r.redirected) return false;
  const t = await r.clone().text();
  if (!t.includes('id="app"') || !t.trimEnd().endsWith('</html>')) return false;
  await (await caches.open(COFRE)).put(PAGINA, new Response(t, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
  return true;
}
const renovar = () => fetch(PAGINA, { cache: 'reload' }).then(guardar).catch(() => false);

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(renovar()); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('hub-app-') && k !== COFRE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || (u.origin + u.pathname).replace(/index\.html$/, '') !== PAGINA) return;
  if (e.request.mode === 'navigate') {
    // Abrir a app: mostra logo a cópia guardada e procura a versão nova por trás
    e.respondWith((async () => (await (await caches.open(COFRE)).match(PAGINA)) || fetch(e.request))());
    e.waitUntil(renovar());
  } else {
    // A app a ver se há versão nova: vai à rede e guarda
    const r = fetch(e.request);
    e.respondWith(r.then(x => x.clone()));
    e.waitUntil(r.then(guardar).catch(() => {}));
  }
});
