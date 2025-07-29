const CACHE_NAME = "inacombustible-cache-v28";
const API_CACHE_NAME = "inacombustible-api-cache-v29";
const DATA_CACHE_NAME = "inacombustible-data-cache-v28";

// URLs a cachear - incluyendo explícitamente archivos CSS
const urlsToCache = [
  "/",
  "/manifest.webmanifest",
  "/icons/pwa-icon.svg",
  "/icons/pwa-icon144.svg",
  "/icons/pwa-icon512.svg",
  "/icons/icon.svg",
  "/panel",
  "/reporte",
  "/listareporte",
  "/rpredictivo",
  "/informe",
  "/ingreso",
  "/salida",
  "/kimbo",
  "/listaingreso",
  "/listasalida",
  "/listakimbo",
  "/almacenaje",
  "/listaalmacenaje",
];

// Lista de rutas que sabemos que son offline
const offlineRoutes = [
  "/panel",
  "/reporte",
  "/listareporte",
  "/rpredictivo",
  "/informe",
  "/ingreso",
  "/salida",
  "/kimbo",
  "/listaingreso",
  "/listasalida",
  "/listakimbo",
  "/almacenaje",
  "/listaalmacenaje",
];

// Instalación del Service Worker
self.addEventListener("install", (event) => {
  console.log("Iniciando instalación del Service Worker v28");

  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log("Cache abierto, intentando cachear recursos");
      return Promise.all(
        urlsToCache.map((url) => {
          console.log(`Intentando cachear: ${url}`);
          return cache.add(url).catch((error) => {
            console.log(`Error cacheando ${url}:`, error);
            return Promise.resolve();
          });
        })
      );
    })
  );

  // Evitar esperar a que se active el nuevo Service Worker
  self.skipWaiting();
});

// Evento de fetch - servir desde caché cuando está offline
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  const path = url.pathname;

  // Ignorar solicitudes de extensiones y otros esquemas no soportados
  if (!url.protocol.startsWith("http")) {
    return;
  }

  // Para archivos CSS, usar estrategia Network First sin interferir
  if (
    event.request.destination === "style" ||
    event.request.url.includes(".css") ||
    event.request.url.includes("_next/static/css")
  ) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const responseToCache = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseToCache);
            });
          }
          return response;
        })
        .catch(() => {
          return caches.match(event.request);
        })
    );
    return;
  }

  // Estrategia: Cache First para rutas offline
  if (offlineRoutes.includes(path)) {
    event.respondWith(
      caches.match(event.request).then((response) => {
        if (response) {
          return response;
        }

        // Si no encuentra la URL exacta, intentar buscar la ruta base sin parámetros
        if (url.search) {
          const baseUrl = new URL(path, url.origin);
          return caches.match(baseUrl).then((baseResponse) => {
            if (baseResponse) {
              return baseResponse;
            }
            return fetch(event.request)
              .then((networkResponse) => {
                if (
                  networkResponse &&
                  networkResponse.status === 200 &&
                  networkResponse.type === "basic"
                ) {
                  const responseToCache = networkResponse.clone();
                  caches.open(CACHE_NAME).then((cache) => {
                    cache.put(event.request, responseToCache);
                  });
                }
                return networkResponse;
              })
              .catch(() => {
                // Solo devolver '/' como fallback si es navegación
                if (event.request.mode === "navigate") {
                  return caches.match("/");
                }
                // Para archivos estáticos, devolver error vacío
                return new Response("", {
                  status: 503,
                  statusText: "Service Unavailable",
                });
              });
          });
        }

        return fetch(event.request)
          .then((networkResponse) => {
            if (
              networkResponse &&
              networkResponse.status === 200 &&
              networkResponse.type === "basic"
            ) {
              const responseToCache = networkResponse.clone();
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(event.request, responseToCache);
              });
            }
            return networkResponse;
          })
          .catch(() => {
            // Solo devolver '/' como fallback si es navegación
            if (event.request.mode === "navigate") {
              return caches.match("/");
            }
            // Para archivos estáticos, devolver error vacío
            return new Response("", {
              status: 503,
              statusText: "Service Unavailable",
            });
          });
      })
    );
    return;
  }

  // Para solicitudes de API
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(
      fetch(event.request).catch(() => {
        if (url.pathname.startsWith("/api/offline/")) {
          return caches.match(event.request).then((response) => {
            if (response) {
              return response;
            }
            return new Response(
              JSON.stringify({ error: "No hay datos en caché" }),
              {
                status: 404,
                headers: { "Content-Type": "application/json" },
              }
            );
          });
        }
        return new Response(JSON.stringify({ error: "Offline mode" }), {
          status: 503,
          headers: { "Content-Type": "application/json" },
        });
      })
    );
    return;
  }

  // Para otras rutas, usar estrategia Network First con caché
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (
          response &&
          response.status === 200 &&
          event.request.method === "GET" &&
          response.type === "basic"
        ) {
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return response;
      })
      .catch(() => {
        if (event.request.method === "GET") {
          return caches.match(event.request).then((response) => {
            if (response) {
              return response;
            }

            // Si no encuentra la URL exacta, intentar buscar la ruta base sin parámetros
            if (url.search) {
              const baseUrl = new URL(path, url.origin);
              return caches.match(baseUrl).then((baseResponse) => {
                if (baseResponse) {
                  return baseResponse;
                }
                // Solo devolver '/' como fallback si es navegación
                if (event.request.mode === "navigate") {
                  return caches.match("/");
                }
                // Para archivos estáticos, devolver error vacío
                return new Response("", {
                  status: 503,
                  statusText: "Service Unavailable",
                });
              });
            }

            // Solo devolver '/' como fallback si es navegación
            if (event.request.mode === "navigate") {
              return caches.match("/");
            }
            // Para archivos estáticos, devolver error vacío
            return new Response("", {
              status: 503,
              statusText: "Service Unavailable",
            });
          });
        }
        return new Response("", {
          status: 503,
          statusText: "Service Unavailable",
        });
      })
  );
});

// Evento de activate - limpiar caché antigua
self.addEventListener("activate", (event) => {
  console.log("Service Worker activado v28");

  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (
            cacheName !== CACHE_NAME &&
            cacheName !== API_CACHE_NAME &&
            cacheName !== DATA_CACHE_NAME
          ) {
            console.log("Eliminando caché antigua:", cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  // Tomar control inmediatamente
  self.clients.claim();
});

// Manejar mensajes del cliente
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    console.log("Recibido SKIP_WAITING, tomando control inmediatamente");
    self.skipWaiting();
  }

  if (event.data && event.data.type === "CLEAR_CACHE") {
    event.waitUntil(
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (
              cacheName !== CACHE_NAME &&
              cacheName !== API_CACHE_NAME &&
              cacheName !== DATA_CACHE_NAME
            ) {
              console.log("Limpiando caché:", cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
    );
  }
});
