const V = "padelplus-v100";
const SHELL = ["./", "index.html", "core.js", "views.js", "rec.js", "nutri.js", "social.js", "shoes.js", "padel.js", "gear.js", "learn.js", "share.js", "pistas.js", "opinar.js", "tablon.js", "tienda.js", "recpala.js", "ligas.js", "reczapa.js", "stats.js", "subir.js", "data.js", "icons.js", "config.js", "manifest.json", "icon-192.png", "privacidad.html", "fonts.css", "guia.html", "lib/leaflet.js", "lib/leaflet.css", "og.jpg", "img/land1.jpg", "img/land2.jpg", "img/land3.jpg", "icon-512.png", "apple-touch-icon.png"];
// Instala la versión nueva descargándola fresca (sin caché del navegador)
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => Promise.all(SHELL.map(u => fetch(new Request(u, { cache: "reload" })).then(r => { if (r.ok) return c.put(u, r); })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== "padelplus-fotos").map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET") return;
  if (u.origin === location.origin && u.pathname.includes("/data/")) {
    // Catálogo: siempre el más reciente; si no hay red, el guardado
    e.respondWith(fetch(e.request).then(n => { const c = n.clone(); caches.open(V).then(x => x.put(e.request, c)); return n; }).catch(() => caches.match(e.request)));
    return;
  }
  if (u.origin === location.origin) {
    // Siempre la versión más nueva si hay internet (máx. 3,5 s); si no, la guardada en el móvil
    if (e.request.mode === "navigate" && /^\/[^/]+\/(index\.html)?$/.test(u.pathname)) return; // páginas en carpetas (clubs, liga…): directas de la red
    const nav = e.request.mode === "navigate"; const key = nav && /^\/(index\.html)?$/.test(u.pathname) ? "index.html" : nav ? u.pathname.split("/").pop() : e.request;
    e.respondWith(caches.open(V).then(c => {
      const net = fetch(e.request, { cache: "no-cache" }).then(n => { if (n.ok) c.put(key, n.clone()); return n; });
      const slow = new Promise(r => setTimeout(r, 3500)).then(() => c.match(key, { ignoreSearch: e.request.mode === "navigate" }));
      return Promise.race([net.catch(() => c.match(key, { ignoreSearch: e.request.mode === "navigate" })), slow.then(r => r || net)]).then(r => r || net);
    }));
    return;
  }
  if (u.host === "cdn.shopify.com" && e.request.destination === "image") {
    // Fotos de productos: guardadas en el móvil para que salgan al instante
    e.respondWith(caches.open("padelplus-fotos").then(c => c.match(e.request).then(r => r || fetch(e.request).then(n => { c.put(e.request, n.clone()); return n; }))));
    return;
  }
  if (/fonts\.(googleapis|gstatic)\.com|gstatic\.com\/firebasejs/.test(u.host + u.pathname)) e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(n => { const c = n.clone(); caches.open(V).then(x => x.put(e.request, c)); return n; })));
});
