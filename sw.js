// A versão e a lista de arquivos são preenchidas no build (veja vite.config.ts).
const VERSAO = 'mundo-magico-' + "0792332113";
const ARQUIVOS = ["./","./assets/abeezee-latin-400-normal-BKyb0mjj.woff2","./assets/baloo-2-latin-wght-normal-BLAU-FGs.woff2","./assets/index-B0Syx7L6.js","./assets/index-DjOsGCbP.css","./assets/luma-rosto.webp","./assets/luma.webp","./assets/nunito-latin-wght-normal-DSmfDcam.woff2","./icons/apple-touch-icon.png","./icons/icon-192.png","./icons/icon-512.png","./icons/icon-maskable.png","./index.html","./manifest.webmanifest","./voz/base-4212a371.mp3","./voz/frases-b0fadea7.mp3","./voz/historias-f1b998b5.mp3","./voz/palavras-d689451f.mp3"];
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
