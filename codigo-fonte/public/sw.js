// A versão e a lista de arquivos são preenchidas no build (veja vite.config.ts).
const VERSAO = 'mundo-magico-' + '__VERSAO__';
const ARQUIVOS = [/*__ARQUIVOS__*/];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(ARQUIVOS.map((f) => new Request(f, { cache: 'reload' })))).then(() => (self.registration.active ? undefined : self.skipWaiting()))));
// A versão nova assume quando o app é fechado e aberto de novo: nunca troca no meio de uma atividade.
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('mundo-magico-') && k !== VERSAO).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(VERSAO).then(async (c) => {
    const hit = (await c.match(e.request, { ignoreSearch: true, ignoreVary: true })) || (e.request.mode === 'navigate' ? await c.match('./', { ignoreVary: true }) : undefined);
    return hit || fetch(e.request);
  }));
});
