import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "InaCombustible",
  description: "Aplicación web para la gestión de InaCombustible",
  icons: {
    icon: "/icons/icon.svg",
    shortcut: "/icons/icon.svg",
    apple: [
      { url: "/icons/icon.svg", sizes: "192x192", type: "image/svg+xml" },
      { url: "/icons/icon.svg", sizes: "512x512", type: "image/svg+xml" },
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
