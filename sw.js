const cache = "charls-shell-1.0.0",
  files = [
    "./",
    "index.html",
    "style.css",
    "model.js",
    "media.js",
    "analysis.js",
    "ui.js",
    "manifest.webmanifest",
    "180.png",
    "192.png",
    "512.png",
  ];
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(cache)
      .then((c) =>
        c.addAll(files.map((f) => new Request(f, { cache: "reload" }))),
      ),
  );
self.onactivate = (e) =>
  e.waitUntil(
    (async () => {
      for (let k of await caches.keys())
        if (k.startsWith("charls-shell-") && k !== cache)
          await caches.delete(k);
      await clients.claim();
    })(),
  );
self.onfetch = (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  const file = files.find(
    (f) => new URL(f, self.location).pathname === url.pathname,
  );
  if (file)
    e.respondWith(
      caches
        .open(cache)
        .then(async (c) => (await c.match(file)) || fetch(e.request)),
    );
};
self.onmessage = async (e) => {
  let c = await caches.open(cache);
  e.source.postMessage(
    (await Promise.all(files.map((f) => c.match(f)))).every(Boolean),
  );
};
