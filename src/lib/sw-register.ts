export function registerServiceWorker() {
  if (typeof window !== "undefined" && "serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      // Limpiar caches antiguos al cargar
      if ("caches" in window) {
        caches.keys().then((cacheNames) => {
          const currentCaches = [
            "inacombustible-cache-v52",
            "inacombustible-api-cache-v53",
            "inacombustible-data-cache-v52",
          ];

          cacheNames.forEach((cacheName) => {
            if (
              cacheName.includes("inacombustible") &&
              !currentCaches.includes(cacheName)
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

// Función para redirigir a la página principal
export function redirectToHome() {
  if (typeof window !== "undefined") {
    window.location.href = "/";
  }
}

// Función para restaurar la sesión anterior
export function restoreSession() {
  if (typeof window !== "undefined") {
    const lastPath = sessionStorage.getItem("lastPath");
    if (lastPath) {
      sessionStorage.removeItem("lastPath");
      window.location.href = lastPath;
      return true;
    }
  }
  return false;
}

export function unregisterServiceWorker() {
  if (typeof window !== "undefined" && "serviceWorker" in navigator) {
    navigator.serviceWorker.ready.then((registration) => {
      registration.unregister();
    });
  }
}
