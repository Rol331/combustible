import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "InaCombustible",
  description: "Aplicación web para la gestión de InaCombustible",
  icons: {
    icon: "/icons/icon.png",
    shortcut: "/icons/icon.png",
    apple: [
      { url: "/icons/icon.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon.png", sizes: "512x512", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "InaCombustible",
  },
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "rgb(255, 255, 255)" },
    { media: "(prefers-color-scheme: dark)", color: "rgb(26, 28, 30)" },
  ],
};
