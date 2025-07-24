// Script para detectar y corregir URLs locales en usuarios antiguos
export function fixLocalUrls() {
  if (typeof window === "undefined") return;

  // Verificar si está usando URL local
  const currentGraphQLUrl = process.env.NEXT_PUBLIC_GRAPHQL_URL;
  const currentApiUrl = process.env.NEXT_PUBLIC_API_URL;

  if (
    currentGraphQLUrl?.includes("127.0.0.1") ||
    currentGraphQLUrl?.includes("localhost")
  ) {
    console.warn(
      "⚠️ Detectada URL local en usuario antiguo, forzando actualización..."
    );

    // Mostrar advertencia en consola
    console.error(`
🚨 PROBLEMA DETECTADO:
Usuario antiguo detectado con URL local (${currentGraphQLUrl})
Forzando actualización para obtener la nueva URL de producción...

SOLUCIÓN AUTOMÁTICA:
1. Limpiando cache del navegador
2. Recargando página para obtener nueva configuración
    `);

    // Forzar limpieza de cache y recarga
    if ("caches" in window) {
      caches.keys().then((cacheNames) => {
        cacheNames.forEach((cacheName) => {
          caches.delete(cacheName);
        });
      });
    }

    // Limpiar localStorage si tiene datos antiguos
    if (localStorage.getItem("inacombustible-backup")) {
      localStorage.removeItem("inacombustible-backup");
    }

    // Recargar después de un breve delay
    setTimeout(() => {
      window.location.reload();
    }, 1000);
  }
}

// Función para verificar si las URLs están configuradas correctamente
export function checkUrlsConfiguration(): boolean {
  const graphqlUrl = process.env.NEXT_PUBLIC_GRAPHQL_URL;
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;

  if (!graphqlUrl) {
    console.error("❌ NEXT_PUBLIC_GRAPHQL_URL no está configurada");
    return false;
  }

  if (graphqlUrl.includes("127.0.0.1") || graphqlUrl.includes("localhost")) {
    console.error("❌ Usuario antiguo detectado con URL local");
    return false;
  }

  console.log("✅ URLs configuradas correctamente:", {
    graphql: graphqlUrl,
    api: apiUrl,
  });

  return true;
}
