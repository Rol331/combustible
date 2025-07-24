export function registerServiceWorker() {
  if (typeof window !== "undefined" && "serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      // Limpiar caches antiguos al cargar
      if ("caches" in window) {
        caches.keys().then((cacheNames) => {
          cacheNames.forEach((cacheName) => {
            if (
              cacheName.includes("inacombustible-cache-v") &&
              !cacheName.includes("v25")
            ) {
              console.log("Eliminando cache antiguo:", cacheName);
              caches.delete(cacheName);
            }
          });
        });
      }

      navigator.serviceWorker
        .register("/sw.js", {
          scope: "/",
          updateViaCache: "none",
        })
        .then((registration) => {
          console.log("SW registrado exitosamente:", registration);

          // Forzar actualización inmediata para clientes antiguos
          if (registration.waiting) {
            console.log("Forzando actualización del SW para cliente antiguo");
            registration.waiting.postMessage({ type: "SKIP_WAITING" });
            window.location.reload();
          }

          // Verificar actualizaciones
          registration.addEventListener("updatefound", () => {
            const newWorker = registration.installing;
            if (newWorker) {
              newWorker.addEventListener("statechange", () => {
                if (
                  newWorker.state === "installed" &&
                  navigator.serviceWorker.controller
                ) {
                  // Hay una nueva versión disponible
                  console.log("Nueva versión del SW disponible");

                  // Forzar actualización
                  newWorker.postMessage({ type: "SKIP_WAITING" });

                  // Recargar la página para aplicar la nueva versión
                  window.location.reload();
                }
              });
            }
          });
        })
        .catch((error) => {
          console.error("Error registrando SW:", error);
        });
    });

    // Manejar mensajes del Service Worker
    navigator.serviceWorker.addEventListener("message", (event) => {
      if (event.data && event.data.type === "RELOAD_PAGE") {
        window.location.reload();
      }
    });
  }
}

export function unregisterServiceWorker() {
  if (typeof window !== "undefined" && "serviceWorker" in navigator) {
    navigator.serviceWorker.ready.then((registration) => {
      registration.unregister();
    });
  }
}
