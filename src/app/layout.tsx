import type { Viewport } from "next";
import { Inter } from "next/font/google";
import "@/styles/globals.css";
import { Providers } from "@/context/Providers";
import { registerServiceWorker } from "@/lib/sw-register";
import { forceUpdateForOldClients } from "@/lib/force-update";
import { fixLocalUrls, checkUrlsConfiguration } from "@/lib/url-fix";
import MemoryMonitor from "@/components/debug/MemoryMonitor";
// import OfflineRedirect from "@/components/OfflineRedirect";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  weight: ["400", "500", "600", "700"],
  fallback: ["system-ui", "arial"],
  adjustFontFallback: true,
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "white" },
    { media: "(prefers-color-scheme: dark)", color: "rgb(26, 28, 30)" },
  ],
};

export const metadata = {
  title: "InaCombustible",
  description: "Sistema de gestión para InaCombustible",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Registrar Service Worker en el cliente
  if (typeof window !== "undefined") {
    registerServiceWorker();
  }

  return (
    <html lang="es" className={inter.className}>
      <head>
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="icon" href="/icons/pwa-icon.svg" type="image/svg+xml" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no"
        />
        <meta name="theme-color" content="#1a1c1e" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta
          name="apple-mobile-web-app-status-bar-style"
          content="black-translucent"
        />
        <meta name="apple-mobile-web-app-title" content="InaCombustible" />
        <link rel="apple-touch-icon" href="/icons/pwa-icon144.svg" />
      </head>
      <body className="antialiased">
        <Providers>{children}</Providers>
        <MemoryMonitor />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              // Verificar configuración de URLs
              (function() {
                ${fixLocalUrls.toString()}
                ${checkUrlsConfiguration.toString()}
                fixLocalUrls();
                checkUrlsConfiguration();
              })();
              
              // Forzar actualización para clientes antiguos
              (async function() {
                ${forceUpdateForOldClients.toString()}
                await forceUpdateForOldClients();
              })();
            `,
          }}
        />
      </body>
    </html>
  );
}
