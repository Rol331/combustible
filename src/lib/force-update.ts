// Script para forzar actualización en clientes antiguos
export async function forceUpdateForOldClients() {
  if (typeof window === "undefined") return;

  // Limpiar todos los caches antiguos silenciosamente
  if ("caches" in window) {
    caches.keys().then((cacheNames) => {
      cacheNames.forEach((cacheName) => {
        if (
          (cacheName.includes("inacombustible-cache-v") &&
            !cacheName.includes("v25")) ||
          (cacheName.includes("inacombustible-api-cache-v") &&
            !cacheName.includes("v26"))
        ) {
          caches.delete(cacheName);
        }
      });
    });
  }

  // Forzar recarga del Service Worker
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      registrations.forEach((registration) => {
        registration.unregister().then(() => {
          window.location.reload();
        });
      });
    });
  }
}
