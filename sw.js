/* Europa 2026: el ayudante que el teléfono deja corriendo. Guarda una copia para abrir sin conexión y muestra los avisos. */
const V = "eu26-42d5b26873", BASE = ["./", "manifest.webmanifest", "icono-192.png", "icono-512.png", "icono-180.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(BASE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V && k !== "eu26-numero" && k !== "eu26-guias").map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;   /* lo del servidor de Google y el clima no pasa por aquí */
  if (r.mode === "navigate") { e.respondWith(fetch(r).then((res) => { if (res.ok) { const copia = res.clone(); caches.open(V).then((c) => c.put("./", copia)); } return res; }).catch(() => caches.match("./"))); return; }
  if (/[/]guias[/]uay[a-z]+[0-9a-f]{6}[.]txt$/.test(u.pathname)) { e.respondWith(caches.open("eu26-guias").then((c) => c.match(r).then((x) => x || fetch(r).then((res) => { if (res.ok) c.put(r, res.clone()); return res; })))); return; }
  e.respondWith(caches.match(r, { ignoreSearch: true }).then((c) => c || fetch(r)));
});
self.addEventListener("push", (e) => {
  let m = {}; try { m = e.data ? e.data.json() : {}; } catch (x) { m = {}; }
  const t = typeof m.t === "string" && m.t ? m.t : "Eurotrip 2026";
  /* una invitación nueva a un plan: el número del ícono sube uno (la app pone el número exacto al abrirse) */
  const sube = /^idea-/.test(m.tag || "") ? caches.open("eu26-numero").then((c) => c.match("numero").then((r) => (r ? r.text() : "0")).then((x) => { const n = (parseInt(x, 10) || 0) + 1; return c.put("numero", new Response(String(n))).then(() => { try { if (self.navigator.setAppBadge) return self.navigator.setAppBadge(n).catch(() => {}); } catch (z) {} }); })).catch(() => {}) : Promise.resolve();
  e.waitUntil(sube);
  /* si la app está abierta, también se lo enseña ahí (con la app al frente, el iPhone a veces no saca el aviso) */
  self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((cs) => cs.forEach((c) => { if (c.visibilityState === "visible") c.postMessage({ aviso: { t: t, b: typeof m.b === "string" ? m.b : "" } }); })).catch(() => {});
  e.waitUntil(self.registration.showNotification(t, { body: typeof m.b === "string" && m.b ? m.b : "Toca para abrir la app del viaje.", tag: typeof m.tag === "string" ? m.tag : "aviso", renotify: true, icon: "icono-192.png", lang: "es", data: { go: /^[a-z]{1,12}$/.test(m.go || "") ? m.go : "hoy" } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close(); const go = (e.notification.data && e.notification.data.go) || "hoy";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((cs) => {
    const c = cs.find((x) => x.url.indexOf(self.registration.scope) === 0);
    if (c) { c.postMessage({ go: go }); return c.focus(); }
    return self.clients.openWindow("./?go=" + go);
  }));
});
