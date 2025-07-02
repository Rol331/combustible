import { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "InaCombustible",
    short_name: "InaCombustible",
    description: "Aplicación de InaCombustible",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#000000",
    icons: [
      {
        src: "/icons/pwa-icon.svg",
        sizes: "192x192",
        type: "image/svg+xml",
      },
      {
        src: "/icons/pwa-icon144.svg",
        sizes: "144x144",
        type: "image/svg+xml",
      },
      {
        src: "/icons/pwa-icon512.svg",
        sizes: "512x512",
        type: "image/svg+xml",
      },
    ],
    screenshots: [
      {
        src: "/icons/pwa-icon.svg",
        sizes: "192x192",
        type: "image/svg+xml",
      },
    ],
    lang: "es",
    scope: "/",
    orientation: "portrait",
    categories: ["business", "productivity"],
    shortcuts: [
      {
        name: "Panel",
        url: "/panel",
        description: "Ir al panel",
        icons: [{ src: "/icons/pwa-icon.svg", sizes: "192x192" }],
      },
      {
        name: "Reportes",
        url: "/reporte",
        description: "Crear reporte",
        icons: [{ src: "/icons/pwa-icon.svg", sizes: "192x192" }],
      },
      {
        name: "Lista de reportes",
        url: "/listareporte",
        description: "Ver reportes",
        icons: [{ src: "/icons/pwa-icon.svg", sizes: "192x192" }],
      },
      {
        name: "Lista de Ingreso de combustibles",
        url: "/listaingreso",
        description: "Ver ingreso de combustibles",
        icons: [{ src: "/icons/pwa-icon.svg", sizes: "192x192" }],
      },
      {
        name: "Lista de Salida de combustibles",
        url: "/listasalida",
        description: "Ver salida de combustibles",
        icons: [{ src: "/icons/pwa-icon.svg", sizes: "192x192" }],
      },
    ],
    related_applications: [],
    prefer_related_applications: false,
    display_override: ["window-controls-overlay"],
    launch_handler: {
      client_mode: ["auto", "focus-existing"],
    },
  };
}
