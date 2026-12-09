/* كلمات Kalimat — service worker
   غيّر رقم الإصدار أدناه كلما عدّلت أي ملف (الشعار مثلاً) ليتحدّث عند المستخدمين. */
const CACHE = "klm2-v28";
const FONTS = "klmfonts-v1"; /* ذاكرة الخطوط منفصلة: لا تُمسح عند تحديث الإصدار */
const SHELL = [
  "./",
  "index.html",
  "kalimat.webmanifest",
  "kalimat-logo.svg",
  "kalimat-wordmark.svg",
  "kalimat-wordmark-white.svg",
  "kalimat-icon-180.png",
  "kalimat-icon-192.png",
  "kalimat-icon-512.png",
  "kalimat-icon-maskable-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("klm2-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* الملفات من نفس الموقع: تُعرض من الذاكرة فوراً (حتى دون إنترنت) وتُحدَّث بالخلفية. */
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) {
    if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") e.respondWith(fontFetch(e, req));
    return;
  }
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req)
      .then((res) => { if (res && res.ok) cache.put(req, res.clone()); return res; })
      .catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    const res = await net;
    if (res) return res;
    if (req.mode === "navigate") { const home = await cache.match("index.html"); if (home) return home; }
    return Response.error();
  })());
});

/* الخطوط من Google: تُخزَّن عند أول تحميل وتُعرض دون إنترنت */
async function fontFetch(e, req) {
  const cache = await caches.open(FONTS);
  const hit = await cache.match(req, { ignoreVary: true });
  const net = fetch(req)
    .then((res) => { if (res && (res.ok || res.type === "opaque")) { try { cache.put(req, res.clone()).catch(() => {}); } catch (err) { /* ignore */ } } return res; })
    .catch(() => null);
  if (hit) { e.waitUntil(net); return hit; }
  return (await net) || Response.error();
}
