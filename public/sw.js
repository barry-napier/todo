// Keeps a copy of the app on the device, so that it opens with no connection. The newest version is used whenever there is one.
const CACHE = "todo";
const plain = (url) => new URL(url).origin + new URL(url).pathname;

addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const page = await (await fetch("./", { cache: "reload" })).text();
    await (await caches.open(CACHE)).addAll(["./", ...[...page.matchAll(/\.\/assets\/[^"]+/g)].map(([url]) => url)]);
    await skipWaiting();
  })());
});
addEventListener("activate", (event) => event.waitUntil(clients.claim()));
addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const answer = await fetch(request);
      // Without what follows the "?", which holds a one-time code after signing in.
      if (answer.ok) await cache.put(plain(request.url), answer.clone());
      return answer;
    } catch (error) {
      const kept = await cache.match(plain(request.url));
      if (kept) return kept;
      throw error;
    }
  })());
});
