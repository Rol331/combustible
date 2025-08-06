const CACHE_NAME = "inacombustible-cache-v57";
const API_CACHE_NAME = "inacombustible-api-cache-v57";
const DATA_CACHE_NAME = "inacombustible-data-cache-v57";

// Función para limpiar todas las caches antiguas
const clearAllOldCaches = async () => {
  try {
    const cacheNames = await caches.keys();
    console.log("Caches encontradas:", cacheNames);

    const currentCaches = [CACHE_NAME, API_CACHE_NAME, DATA_CACHE_NAME];
    console.log("Caches actuales:", currentCaches);

    const oldCaches = cacheNames.filter(
      (name) =>
        name !== CACHE_NAME &&
        name !== API_CACHE_NAME &&
        name !== DATA_CACHE_NAME &&
        name.includes("inacombustible")
    );

    console.log("Caches antiguas a eliminar:", oldCaches);

    if (oldCaches.length > 0) {
      await Promise.all(
        oldCaches.map((name) => {
          console.log("Eliminando cache antigua:", name);
          return caches.delete(name);
        })
      );
      console.log("Limpieza de caches completada");
    } else {
      console.log("No hay caches antiguas para eliminar");
    }
  } catch (error) {
    console.error("Error limpiando caches:", error);
  }
};

// Función helper para manejar rutas con parámetros
const handleRouteWithParams = async (request, url, path) => {
  // Primero buscar en cache (para funcionar offline)
  const cachedResponse = await caches.match(request);
  if (cachedResponse) {
    return cachedResponse;
  }

  // Si no hay en cache, intentar fetch directo (solo si hay internet)
  try {
    const response = await fetch(request);
    if (response && response.status === 200) {
      const responseToCache = response.clone();
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request, responseToCache);
      return response;
    }
  } catch (error) {
    console.log("Fetch falló para:", url.href, "- intentando ruta base");
  }

  // Si falla fetch o no hay internet, buscar ruta base
  if (url.search) {
    const baseUrl = new URL(path, url.origin);
    const baseResponse = await caches.match(baseUrl);
    if (baseResponse) {
      console.log("Sirviendo ruta base para:", url.href);
      return baseResponse;
    }
  }

  return null;
};

// Función para precargar rutas comunes con parámetros
const precacheCommonEditRoutes = async (cache) => {
  const commonEditRoutes = [
    "/ingreso?edit=common",
    "/salida?edit=common",
    "/kimbo?edit=common",
    "/almacenaje?edit=common",
  ];

  for (const route of commonEditRoutes) {
    try {
      const response = await fetch(route);
      if (response && response.status === 200) {
        await cache.put(route, response.clone());
        console.log("Precachead:", route);
      }
    } catch (error) {
      console.log("No se pudo precachear:", route);
    }
  }
};

// URLs a cachear - solo recursos estáticos y página principal
const urlsToCache = [
  "/",
  "/manifest.webmanifest",
  "/icons/pwa-icon.svg",
  "/icons/pwa-icon144.svg",
  "/icons/pwa-icon512.svg",
  "/icons/icon.svg",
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
  console.log(
    "Iniciando instalación del Service Worker v57 - Con optimización automática de archivos grandes y timeouts extendidos para móviles en todos los módulos - VERSIÓN ACTUALIZADA CON MEJORAS DE RENDIMIENTO"
  );

  event.waitUntil(
    (async () => {
      // Limpiar todas las caches antiguas primero
      await clearAllOldCaches();

      // Abrir la nueva cache
      const cache = await caches.open(CACHE_NAME);
      console.log("Cache abierto, intentando cachear recursos");

      // Cachear URLs básicas
      await Promise.all(
        urlsToCache.map((url) => {
          console.log(`Intentando cachear: ${url}`);
          return cache.add(url).catch((error) => {
            console.log(`Error cacheando ${url}:`, error);
            return Promise.resolve();
          });
        })
      );

      // No precargar rutas dinámicas durante la instalación
      // Se cargarán bajo demanda cuando el usuario las visite
    })()
  );

  // Forzar activación inmediata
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

  // Estrategia: Network First con fallback a cache para rutas offline
  if (offlineRoutes.includes(path)) {
    event.respondWith(
      (async () => {
        try {
          // Primero intentar fetch desde la red
          const networkResponse = await fetch(event.request);
          if (networkResponse && networkResponse.status === 200) {
            // Cachear la respuesta exitosa
            const responseToCache = networkResponse.clone();
            const cache = await caches.open(CACHE_NAME);
            await cache.put(event.request, responseToCache);
            return networkResponse;
          }
        } catch (error) {
          console.log("Error en fetch para:", url.href, error);
        }

        // Si falla la red, buscar en cache
        const cachedResponse = await caches.match(event.request);
        if (cachedResponse) {
          return cachedResponse;
        }

        // Si no hay en cache, intentar servir la página principal
        const fallbackResponse = await caches.match("/");
        if (fallbackResponse) {
          return fallbackResponse;
        }

        // Fallback final: página de error offline
        return new Response(
          `
          <!DOCTYPE html>
          <html>
          <head>
            <title>Modo Offline</title>
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <style>
              body { 
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; 
                text-align: center; 
                padding: 20px; 
                background: #f5f5f5;
                margin: 0;
              }
              .container {
                max-width: 400px;
                margin: 50px auto;
                background: white;
                padding: 30px;
                border-radius: 10px;
                box-shadow: 0 2px 10px rgba(0,0,0,0.1);
              }
              .error { 
                color: #666; 
                margin: 20px 0; 
                line-height: 1.5;
              }
              .retry { 
                background: #007bff; 
                color: white; 
                padding: 12px 24px; 
                border: none; 
                border-radius: 6px; 
                cursor: pointer; 
                font-size: 16px;
                transition: background 0.2s;
              }
              .retry:hover {
                background: #0056b3;
              }
              .icon {
                font-size: 48px;
                margin-bottom: 20px;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="icon">📱</div>
              <h2>Modo Offline</h2>
              <p class="error">Esta página no está disponible sin conexión. Conecta a internet para acceder.</p>
              <button class="retry" onclick="window.location.reload()">Reintentar</button>
            </div>
          </body>
          </html>
          `,
          {
            status: 503,
            statusText: "Service Unavailable",
            headers: { "Content-Type": "text/html" },
          }
        );
      })()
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

  // Para peticiones GraphQL, usar Network First sin caché para evitar problemas de sincronización
  if (url.pathname.includes("/graphql")) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          // Solo cachear respuestas exitosas de consultas GET (no mutaciones)
          if (response.ok && event.request.method === "POST") {
            try {
              // Intentar leer el body para verificar si es una mutación
              const clonedRequest = event.request.clone();
              clonedRequest
                .text()
                .then((body) => {
                  if (body && !body.includes("mutation")) {
                    // Solo cachear consultas, no mutaciones
                    const responseToCache = response.clone();
                    caches.open(API_CACHE_NAME).then((cache) => {
                      cache.put(event.request, responseToCache);
                    });
                  }
                })
                .catch(() => {
                  // Si no se puede leer el body, no cachear
                });
            } catch (error) {
              // Si hay error, no cachear
            }
          }
          return response;
        })
        .catch((error) => {
          console.error("Error en petición GraphQL:", error);
          // Para GraphQL, siempre intentar red de nuevo, no usar caché
          return new Response(
            JSON.stringify({
              error: "Error de conexión",
              details: error.message,
            }),
            {
              status: 503,
              headers: { "Content-Type": "application/json" },
            }
          );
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
  console.log(
    "Service Worker activado v57 - Con timeouts dinámicos sincronizados entre páginas y hooks, optimización móvil mejorada y detección automática de dispositivos - VERSIÓN ACTUALIZADA CON MEJORAS DE RENDIMIENTO"
  );

  event.waitUntil(
    (async () => {
      // Limpiar todas las caches antiguas de forma más agresiva
      await clearAllOldCaches();

      // Forzar recarga de todas las páginas abiertas
      const clients = await self.clients.matchAll();
      clients.forEach((client) => {
        console.log("Forzando recarga del cliente:", client.id);
        client.postMessage({ type: "FORCE_RELOAD" });
      });
    })()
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
