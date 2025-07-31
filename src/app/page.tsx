"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Button from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { restoreSession } from "@/lib/sw-register";
import {
  Download,
  Smartphone,
  Wifi,
  WifiOff,
  CheckCircle,
  Globe,
  Zap,
  Terminal,
  Settings,
} from "lucide-react";

export default function Home() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();

  // Estados para InstallPrompt
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallPrompt, setShowInstallPrompt] = useState(false);

  // Estados para OfflineStatus
  const [isOnline, setIsOnline] = useState(true);
  const [cacheStatus, setCacheStatus] = useState<"loading" | "ready" | "error">(
    "loading"
  );

  // Estados para PWAFeatures
  const [swRegistered, setSwRegistered] = useState(false);
  const [cacheProgress, setCacheProgress] = useState(0);
  const [updateAvailable, setUpdateAvailable] = useState(false);

  // Función para limpiar caché y actualizar
  const clearCache = async () => {
    if ("serviceWorker" in navigator) {
      try {
        const registration = await navigator.serviceWorker.getRegistration();
        if (registration) {
          // Forzar la actualización del Service Worker
          await registration.update();
          // Limpiar caché
          registration.active?.postMessage({ type: "CLEAR_CACHE" });
          // Redirigir a la página principal
          window.location.href = "/";
        }
      } catch (error) {
        console.error("Error al limpiar caché:", error);
      }
    }
  };

  // Efecto para restaurar sesión
  useEffect(() => {
    // Intentar restaurar la sesión anterior
    const restored = restoreSession();
    if (restored) {
      console.log("Sesión restaurada exitosamente");
    }
  }, []);

  // Efectos para InstallPrompt
  useEffect(() => {
    setIsIOS(
      /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream
    );
    setIsStandalone(window.matchMedia("(display-mode: standalone)").matches);

    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallPrompt(true);
    };

    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  // Efectos para OfflineStatus y Service Worker
  useEffect(() => {
    const checkOnlineStatus = () => {
      setIsOnline(navigator.onLine);
    };

    const handleOnline = () => {
      setIsOnline(true);
      // Verificar actualizaciones cuando volvemos a estar online
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.getRegistration().then((registration) => {
          if (registration) {
            registration.update();
          }
        });
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
      // Redirigir a la versión offline si estamos en una ruta que no es offline
      const currentPath = window.location.pathname;
      const offlineRoutes = ["/panel", "/reporte", "/listareporte"];

      if (!offlineRoutes.includes(currentPath)) {
        router.push("/panel");
      }
    };

    // Verificar estado inicial
    checkOnlineStatus();

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Configurar Service Worker
    if ("serviceWorker" in navigator) {
      // Intentar registrar el Service Worker
      const swUrl = new URL("/sw.js", window.location.origin).href;
      navigator.serviceWorker
        .register(swUrl, { scope: "/" })
        .then((registration) => {
          console.log("Service Worker registrado exitosamente:", registration);
          setSwRegistered(true);
          setCacheProgress(100);
          setCacheStatus("ready");

          // Escuchar actualizaciones
          registration.addEventListener("updatefound", () => {
            const newWorker = registration.installing;
            if (newWorker) {
              newWorker.addEventListener("statechange", () => {
                if (
                  newWorker.state === "installed" &&
                  navigator.serviceWorker.controller
                ) {
                  setUpdateAvailable(true);
                  // Aplicar actualización automáticamente
                  window.location.reload();
                }
              });
            }
          });
        })
        .catch((error) => {
          console.error("Error al registrar Service Worker:", error);
          setCacheStatus("error");
        });
    } else {
      // Si el Service Worker no está disponible
      setCacheStatus("error");
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [router]);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      setDeferredPrompt(null);
      setShowInstallPrompt(false);
    }
  };

  // Características adaptadas como "productos"
  const features = [
    {
      icon: <Download className="h-5 w-5" />,
      title: "Instalación",
      content: isStandalone ? (
        <div className="flex items-center gap-2 text-green-600">
          <CheckCircle className="h-4 w-4" /> App instalada en tu dispositivo.
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-sm text-gray-400">
            Instala esta app en tu dispositivo para una mejor experiencia.
          </p>
          {showInstallPrompt && deferredPrompt ? (
            <Button
              onClick={handleInstallClick}
              className="w-full font-semibold text-sm bg-gradient-to-r from-blue-700 to-sky-600 hover:from-blue-700 hover:to-sky-800 transition-all duration-300 cursor-pointer"
              size="md"
            >
              <Download className="mr-2 h-4 w-4" />
              Agregar a Pantalla de Inicio
            </Button>
          ) : (
            <Button disabled className="w-full" size="md">
              <Download className="mr-2 h-4 w-4" />
              Instalación no disponible
            </Button>
          )}
          {isIOS && (
            <div className="mt-2 text-xs text-blue-300">
              Para iOS: Compartir &rarr; "Agregar a pantalla de inicio"
            </div>
          )}
        </div>
      ),
    },
    {
      icon: isOnline ? (
        <Wifi className="h-5 w-5" />
      ) : (
        <WifiOff className="h-5 w-5 text-red-500" />
      ),
      title: "Estado de Conexión",
      content: (
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-400">Conexión:</span>
            <Badge
              variant={isOnline ? "default" : "destructive"}
              className="px-3 py-1"
            >
              {isOnline ? "En línea" : "Sin conexión"}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-400">Caché:</span>
            <Badge
              variant={
                cacheStatus === "ready"
                  ? "default"
                  : cacheStatus === "error"
                  ? "destructive"
                  : "secondary"
              }
              className="px-3 py-1"
            >
              {cacheStatus === "ready"
                ? "Listo"
                : cacheStatus === "error"
                ? "Error"
                : "Cargando"}
            </Badge>
          </div>
          {!isOnline && (
            <div className="mt-2 text-xs text-yellow-300 flex items-center gap-1">
              <WifiOff className="h-4 w-4" />
              Estás offline, pero la app sigue funcionando gracias al caché.
            </div>
          )}
        </div>
      ),
    },
    {
      icon: <Globe className="h-5 w-5" />,
      title: "PWA y Offline",
      content: (
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <CheckCircle
              className={`h-4 w-4 ${
                swRegistered ? "text-green-500" : "text-gray-400"
              }`}
            />
            Service Worker {swRegistered ? "activo" : "no registrado"}
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <Zap className="h-4 w-4" />
            Caché: {cacheProgress}%
          </div>
          {updateAvailable && (
            <Button
              onClick={clearCache}
              className="mt-2 w-full text-sm bg-blue-600 hover:bg-blue-700"
              size="sm"
            >
              Actualizar PWA
            </Button>
          )}
        </div>
      ),
    },
    {
      icon: <Smartphone className="h-5 w-5" />,
      title: "Responsive",
      content: (
        <span className="text-sm text-gray-400">
          Funciona en cualquier dispositivo
        </span>
      ),
    },
    {
      icon: <Terminal className="h-5 w-5" />,
      title: "Debug Console",
      content: (
        <div className="space-y-2">
          <span className="text-sm text-gray-400">
            Accede a información detallada del Service Worker y rendimiento del
            sistema.
          </span>
          <Link href="/debug">
            <Button
              className="w-full text-sm bg-slate-700 hover:bg-slate-600 border border-slate-600 hover:border-slate-500 transition-all duration-300 cursor-pointer"
              size="sm"
            >
              <Settings className="mr-2 h-4 w-4" />
              Abrir Debug Console
            </Button>
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-[#18181b] text-white flex items-center justify-center">
      <div className="max-w-5xl w-full mx-auto px-4 py-16">
        {/* Encabezado */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-8 mb-12">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-4">
              <span className="bg-zinc-800 w-12 h-12 flex items-center justify-center rounded-full text-red-500 text-3xl font-bold">
                IC
              </span>
              <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
                InaCombustible App
              </h1>
            </div>
            <p className="text-zinc-400 text-lg max-w-xl">
              Gestiona tus ingresos y salidas de combustibles, con la
              experiencia online y offline con las mejores prácticas de PWA,
              instalación y estado de conexión.
            </p>
          </div>
          <div className="flex flex-col gap-4 min-w-[220px]">
            {!isAuthenticated ? (
              <Button
                className="w-full bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
                onClick={() => router.push("/login")}
                disabled={!isOnline}
              >
                Iniciar sesión
              </Button>
            ) : (
              <Button
                className="w-full bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
                onClick={() => router.push("/panel")}
              >
                Ir a perfil
              </Button>
            )}
          </div>
        </div>

        {/* Sección de productos/características */}
        <h2 className="text-xl font-semibold mb-6">Características</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {features.map((feature, idx) => (
            <div
              key={idx}
              className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 flex flex-col gap-3 shadow-sm hover:shadow-md transition-all duration-300"
            >
              <div className="flex items-center gap-3 mb-2">
                <span className="p-2 rounded-lg bg-zinc-800 text-red-400">
                  {feature.icon}
                </span>
                <h3 className="text-lg font-semibold text-white">
                  {feature.title}
                </h3>
              </div>
              <div>{feature.content}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
