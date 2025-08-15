"use client";

import { useState, useEffect } from "react";
import Button from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Wifi,
  WifiOff,
  HardDrive,
  Activity,
  RefreshCw,
  Smartphone,
  Monitor,
  Database,
  Cpu,
  Network,
  Settings,
  CheckCircle,
  XCircle,
  Home,
} from "lucide-react";

interface ServiceWorkerInfo {
  registered: boolean;
  installing: boolean;
  waiting: boolean;
  active: boolean;
  controller: boolean;
  state: string;
}

interface CacheInfo {
  name: string;
  keys: string[];
  size?: number;
}

interface DebugInfo {
  sw: ServiceWorkerInfo;
  caches: CacheInfo[];
  navigator: {
    onLine: boolean;
    connection?: any;
    userAgent: string;
  };
  performance: {
    memory?: any;
    timing?: any;
  };
}

export default function DebugPage() {
  const [debugInfo, setDebugInfo] = useState<DebugInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isUpdatingSW, setIsUpdatingSW] = useState(false);

  const updateDebugInfo = async () => {
    setIsRefreshing(true);
    // Pequeño delay para que el loading sea visible
    await new Promise((resolve) => setTimeout(resolve, 300));
    try {
      // Información del Service Worker
      const swInfo: ServiceWorkerInfo = {
        registered: false,
        installing: false,
        waiting: false,
        active: false,
        controller: false,
        state: "unknown",
      };

      if ("serviceWorker" in navigator) {
        const registration = await navigator.serviceWorker.getRegistration();
        if (registration) {
          swInfo.registered = true;
          swInfo.installing = !!registration.installing;
          swInfo.waiting = !!registration.waiting;
          swInfo.active = !!registration.active;
          swInfo.controller = !!navigator.serviceWorker.controller;

          if (registration.active) {
            swInfo.state = registration.active.state;
          } else if (registration.waiting) {
            swInfo.state = registration.waiting.state;
          } else if (registration.installing) {
            swInfo.state = registration.installing.state;
          }
        }
      }

      // Información de Caches
      const cachesInfo: CacheInfo[] = [];
      if ("caches" in window) {
        const cacheNames = await caches.keys();
        for (const name of cacheNames) {
          const cache = await caches.open(name);
          const keys = await cache.keys();
          const urls = keys.map((request) => request.url);

          cachesInfo.push({
            name,
            keys: urls,
            size: urls.length,
          });
        }
      }

      // Información del Navegador
      const navigatorInfo = {
        onLine: navigator.onLine,
        connection:
          (navigator as any).connection ||
          (navigator as any).mozConnection ||
          (navigator as any).webkitConnection,
        userAgent: navigator.userAgent,
      };

      // Información de Performance
      const performanceInfo = {
        memory: (performance as any).memory,
        timing: (performance as any).timing,
      };

      setDebugInfo({
        sw: swInfo,
        caches: cachesInfo,
        navigator: navigatorInfo,
        performance: performanceInfo,
      });
    } catch (error) {
      console.error("Error obteniendo información de debug:", error);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    updateDebugInfo();

    // Actualizar cada 30 segundos en lugar de 10
    const interval = setInterval(() => {
      updateDebugInfo();
      setLastUpdate(new Date());
    }, 30000); // Cambiar de 10 segundos a 30 segundos

    return () => clearInterval(interval);
  }, []);

  const handleUpdateSW = async () => {
    if ("serviceWorker" in navigator) {
      try {
        setIsUpdatingSW(true);
        const registration = await navigator.serviceWorker.getRegistration();

        if (registration) {
          console.log("Iniciando actualización del Service Worker...");

          // Forzar la actualización del Service Worker
          await registration.update();
          console.log("Service Worker actualizado");

          // Esperar un momento para que se complete la instalación
          await new Promise((resolve) => setTimeout(resolve, 2000));

          // Verificar si hay un nuevo SW esperando
          if (registration.waiting) {
            console.log("Nuevo Service Worker detectado, activando...");
            registration.waiting.postMessage({ type: "SKIP_WAITING" });

            // Escuchar el cambio de controlador
            const controllerChangeHandler = () => {
              console.log("Nuevo Service Worker activado, recargando...");
              window.location.reload();
            };

            navigator.serviceWorker.addEventListener(
              "controllerchange",
              controllerChangeHandler,
              { once: true }
            );

            // Timeout de seguridad - recargar después de 3 segundos
            setTimeout(() => {
              console.log("Timeout de seguridad - recargando página...");
              window.location.reload();
            }, 3000);
          } else {
            console.log("No hay nueva versión disponible");
            // Recargar para verificar el estado actual
            setTimeout(() => {
              window.location.reload();
            }, 1000);
          }
        } else {
          console.log("No hay Service Worker registrado");
          alert(
            "No hay Service Worker registrado. Intenta recargar la página."
          );
        }
      } catch (error) {
        console.error("Error actualizando SW:", error);
        alert(
          "Error al actualizar el Service Worker: " +
            (error instanceof Error ? error.message : String(error))
        );
      } finally {
        setIsUpdatingSW(false);
      }
    } else {
      alert("Service Worker no es compatible con este navegador");
    }
  };

  const handleGoHome = () => {
    // Guardar la sesión actual en sessionStorage
    const currentPath = window.location.pathname;
    const currentSearch = window.location.search;
    const currentHash = window.location.hash;

    // Guardar información de la sesión actual
    sessionStorage.setItem(
      "debugSession",
      currentPath + currentSearch + currentHash
    );
    sessionStorage.setItem("debugTimestamp", Date.now().toString());

    // Redirigir a la página principal
    window.location.href = "/";
  };

  const handleRegisterSW = async () => {
    if ("serviceWorker" in navigator) {
      try {
        setIsUpdatingSW(true);
        console.log("Registrando Service Worker...");

        const registration = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
          updateViaCache: "none",
        });

        console.log("Service Worker registrado exitosamente:", registration);
        alert("Service Worker registrado exitosamente");

        // Recargar la página después de un momento
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      } catch (error) {
        console.error("Error registrando SW:", error);
        alert(
          "Error al registrar el Service Worker: " +
            (error instanceof Error ? error.message : String(error))
        );
      } finally {
        setIsUpdatingSW(false);
      }
    } else {
      alert("Service Worker no es compatible con este navegador");
    }
  };

  const getStatusIcon = (status: boolean) => {
    return status ? (
      <CheckCircle className="w-4 h-4 text-green-500" />
    ) : (
      <XCircle className="w-4 h-4 text-red-500" />
    );
  };

  const getStateColor = (state: string) => {
    switch (state) {
      case "activated":
        return "text-green-600 dark:text-green-400";
      case "activating":
        return "text-yellow-600 dark:text-yellow-400";
      case "installing":
        return "text-blue-600 dark:text-blue-400";
      case "waiting":
        return "text-orange-600 dark:text-orange-400";
      default:
        return "text-gray-600 dark:text-gray-300";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="container mx-auto p-6">
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center space-y-4">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
              <div className="text-lg font-medium text-gray-700 dark:text-gray-300">
                Cargando información de debug...
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <div className="container mx-auto p-6 space-y-8">
        {/* Header */}
        <div className="bg-white/80 dark:bg-slate-800/90 backdrop-blur-sm rounded-3xl shadow-xl border border-white/20 dark:border-slate-700/50 p-8">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="p-4 bg-gradient-to-br from-blue-500 to-indigo-600 dark:from-blue-600 dark:to-indigo-700 rounded-2xl shadow-lg">
                <Settings className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Debug - Service Worker
                </h1>
                <p className="text-gray-600 dark:text-gray-400">
                  Panel de control y monitoreo del sistema
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 w-full lg:w-auto">
              <div className="flex flex-col sm:flex-row gap-2 w-full lg:w-auto">
                <Button
                  onClick={handleGoHome}
                  outline
                  size="sm"
                  className="flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white border-0 shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer w-full sm:w-auto px-4 py-2 text-sm sm:text-base min-w-[120px]"
                >
                  <Home className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="hidden sm:inline">Ir a Inicio</span>
                  <span className="sm:hidden">Inicio</span>
                </Button>
                <Button
                  onClick={updateDebugInfo}
                  outline
                  size="sm"
                  disabled={isRefreshing}
                  className="flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white border-0 shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer w-full sm:w-auto px-4 py-2 text-sm sm:text-base min-w-[120px]"
                >
                  <RefreshCw
                    className={`w-4 h-4 sm:w-5 sm:h-5 ${
                      isRefreshing ? "animate-spin" : ""
                    }`}
                  />
                  <span className="hidden sm:inline">Refrescar Info</span>
                  <span className="sm:hidden">Refrescar</span>
                </Button>
                {debugInfo?.sw.registered ? (
                  <Button
                    onClick={handleUpdateSW}
                    outline
                    size="sm"
                    disabled={isUpdatingSW}
                    className="flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white border-0 shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer w-full sm:w-auto px-4 py-2 text-sm sm:text-base min-w-[120px]"
                  >
                    <RefreshCw
                      className={`w-4 h-4 sm:w-5 sm:h-5 ${
                        isUpdatingSW ? "animate-spin" : ""
                      }`}
                    />
                    <span className="hidden sm:inline">Actualizar SW</span>
                    <span className="sm:hidden">Actualizar</span>
                  </Button>
                ) : (
                  <Button
                    onClick={handleRegisterSW}
                    outline
                    size="sm"
                    disabled={isUpdatingSW}
                    className="flex items-center justify-center gap-2 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white border-0 shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer w-full sm:w-auto px-4 py-2 text-sm sm:text-base min-w-[120px]"
                  >
                    <RefreshCw
                      className={`w-4 h-4 sm:w-5 sm:h-5 ${
                        isUpdatingSW ? "animate-spin" : ""
                      }`}
                    />
                    <span className="hidden sm:inline">Registrar SW</span>
                    <span className="sm:hidden">Registrar</span>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Service Worker Status */}
        <Card className="bg-white/80 dark:bg-slate-800/90 backdrop-blur-sm shadow-xl border border-white/20 dark:border-slate-700/50 rounded-3xl">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-3 text-xl">
              <div className="p-3 bg-gradient-to-br from-indigo-500 to-purple-600 dark:from-indigo-600 dark:to-purple-700 rounded-xl shadow-lg">
                <Activity className="w-6 h-6 text-white" />
              </div>
              <span className="text-gray-900 dark:text-white">
                Service Worker
              </span>
              <Badge
                variant={debugInfo?.sw.registered ? "default" : "destructive"}
                className="ml-auto text-white"
              >
                {debugInfo?.sw.registered ? "Registrado" : "No Registrado"}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Status Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-slate-700 dark:to-slate-600 rounded-2xl p-6 border border-blue-100 dark:border-slate-600 shadow-lg hover:shadow-xl transition-all duration-300">
                <div className="flex items-center gap-2 mb-2">
                  {getStatusIcon(debugInfo?.sw.active || false)}
                  <div className="text-sm font-medium text-gray-900 dark:text-white">
                    Activo
                  </div>
                </div>
                <div
                  className={`text-sm ${getStateColor(
                    debugInfo?.sw.state || ""
                  )}`}
                >
                  {debugInfo?.sw.state || "unknown"}
                </div>
              </div>

              <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-slate-700 dark:to-slate-600 rounded-2xl p-6 border border-purple-100 dark:border-slate-600 shadow-lg hover:shadow-xl transition-all duration-300">
                <div className="flex items-center gap-2 mb-2">
                  {getStatusIcon(debugInfo?.sw.controller || false)}
                  <div className="text-sm font-medium text-gray-900 dark:text-white">
                    Controlador
                  </div>
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-300">
                  {debugInfo?.sw.controller ? "Sí" : "No"}
                </div>
              </div>

              <div className="bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-slate-700 dark:to-slate-600 rounded-2xl p-6 border border-emerald-100 dark:border-slate-600 shadow-lg hover:shadow-xl transition-all duration-300">
                <div className="flex items-center gap-2 mb-2">
                  {getStatusIcon(debugInfo?.sw.installing || false)}
                  <div className="text-sm font-medium text-gray-900 dark:text-white">
                    Instalando
                  </div>
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-300">
                  {debugInfo?.sw.installing ? "Sí" : "No"}
                </div>
              </div>

              <div className="bg-gradient-to-br from-amber-50 to-orange-50 dark:from-slate-700 dark:to-slate-600 rounded-2xl p-6 border border-amber-100 dark:border-slate-600 shadow-lg hover:shadow-xl transition-all duration-300">
                <div className="flex items-center gap-2 mb-2">
                  {getStatusIcon(debugInfo?.sw.waiting || false)}
                  <div className="text-sm font-medium text-gray-900 dark:text-white">
                    Esperando
                  </div>
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-300">
                  {debugInfo?.sw.waiting ? "Sí" : "No"}
                </div>
              </div>

              <div className="bg-gradient-to-br from-cyan-50 to-blue-50 dark:from-slate-700 dark:to-slate-600 rounded-2xl p-6 border border-cyan-100 dark:border-slate-600 shadow-lg hover:shadow-xl transition-all duration-300">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-5 h-5 rounded-full bg-gradient-to-r from-cyan-500 to-blue-500 shadow-lg"></div>
                  <div className="text-sm font-medium text-gray-900 dark:text-white">
                    Estado
                  </div>
                </div>
                <div
                  className={`text-sm ${getStateColor(
                    debugInfo?.sw.state || ""
                  )}`}
                >
                  {debugInfo?.sw.state || "unknown"}
                </div>
              </div>
            </div>

            <Separator />
          </CardContent>
        </Card>

        {/* Caches Information */}
        <Card className="bg-white/80 dark:bg-slate-800/90 backdrop-blur-sm shadow-xl border border-white/20 dark:border-slate-700/50 rounded-3xl">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-3 text-xl">
              <div className="p-3 bg-gradient-to-br from-emerald-500 to-teal-600 dark:from-emerald-600 dark:to-teal-700 rounded-xl shadow-lg">
                <Database className="w-6 h-6 text-white" />
              </div>
              <span className="text-gray-900 dark:text-white">
                Caches ({debugInfo?.caches.length || 0})
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {debugInfo?.caches.length === 0 ? (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                <HardDrive className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No hay caches disponibles</p>
              </div>
            ) : (
              <div className="grid gap-3 sm:gap-4">
                {debugInfo?.caches.map((cache, index) => (
                  <div
                    key={index}
                    className="bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-slate-700 dark:to-slate-600 rounded-2xl p-4 sm:p-6 border border-emerald-200 dark:border-slate-600 shadow-lg hover:shadow-xl transition-all duration-300"
                  >
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 mb-3">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <HardDrive className="w-4 h-4 text-gray-600 dark:text-gray-400 flex-shrink-0" />
                        <div className="font-medium text-gray-900 dark:text-white truncate">
                          {cache.name}
                        </div>
                      </div>
                      <Badge
                        variant="outline"
                        className="bg-white dark:bg-slate-600 text-gray-900 dark:text-white flex-shrink-0 w-fit"
                      >
                        <span className="hidden xs:inline">
                          {cache.size} elementos
                        </span>
                        <span className="xs:hidden">{cache.size}</span>
                      </Badge>
                    </div>
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {cache.keys.slice(0, 8).map((url, urlIndex) => (
                        <div
                          key={urlIndex}
                          className="text-xs text-gray-600 dark:text-gray-300 break-all bg-white/80 dark:bg-slate-600/80 backdrop-blur-sm px-3 py-2 rounded-lg border border-gray-200 dark:border-slate-500 shadow-sm hover:shadow-md transition-all duration-200"
                        >
                          <span className="block sm:truncate">{url}</span>
                        </div>
                      ))}
                      {cache.keys.length > 8 && (
                        <div className="text-xs text-gray-400 dark:text-gray-400 italic text-center sm:text-left">
                          ... y {cache.keys.length - 8} más
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Browser Information */}
        <Card className="bg-white/80 dark:bg-slate-800/90 backdrop-blur-sm shadow-xl border border-white/20 dark:border-slate-700/50 rounded-3xl">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-3 text-xl">
              <div className="p-3 bg-gradient-to-br from-purple-500 to-pink-600 dark:from-purple-600 dark:to-pink-700 rounded-xl shadow-lg">
                <Monitor className="w-6 h-6 text-white" />
              </div>
              <span className="text-gray-900 dark:text-white">Navegador</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-slate-700 dark:to-slate-600 rounded-2xl p-6 border border-purple-100 dark:border-slate-600 shadow-lg hover:shadow-xl transition-all duration-300">
                  <div className="flex items-center gap-2 mb-2">
                    {debugInfo?.navigator.onLine ? (
                      <Wifi className="w-4 h-4 text-green-500" />
                    ) : (
                      <WifiOff className="w-4 h-4 text-red-500" />
                    )}
                    <div className="text-sm font-medium text-gray-900 dark:text-white">
                      Conexión
                    </div>
                  </div>
                  <Badge
                    variant={
                      debugInfo?.navigator.onLine ? "default" : "destructive"
                    }
                    className="text-white"
                  >
                    {debugInfo?.navigator.onLine ? "En línea" : "Sin conexión"}
                  </Badge>
                </div>

                {debugInfo?.navigator.connection && (
                  <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-slate-700 dark:to-slate-600 rounded-2xl p-6 border border-purple-100 dark:border-slate-600 shadow-lg hover:shadow-xl transition-all duration-300">
                    <div className="flex items-center gap-2 mb-2">
                      <Network className="w-4 h-4 text-blue-500" />
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        Tipo de Conexión
                      </div>
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-300">
                      {debugInfo.navigator.connection.effectiveType ||
                        "Desconocido"}
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-gray-50 dark:bg-slate-700 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Smartphone className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                  <div className="text-sm font-medium text-gray-900 dark:text-white">
                    User Agent
                  </div>
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-300 break-all bg-white/80 dark:bg-slate-600/80 backdrop-blur-sm p-3 rounded-lg border border-gray-200 dark:border-slate-500 shadow-sm">
                  {debugInfo?.navigator.userAgent}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Performance Information */}
        {debugInfo?.performance.memory && (
          <Card className="bg-white/80 dark:bg-slate-800/90 backdrop-blur-sm shadow-xl border border-white/20 dark:border-slate-700/50 rounded-3xl">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-3 text-xl">
                <div className="p-3 bg-gradient-to-br from-amber-500 to-orange-600 dark:from-amber-600 dark:to-orange-700 rounded-xl shadow-lg">
                  <Cpu className="w-6 h-6 text-white" />
                </div>
                <span className="text-gray-900 dark:text-white">Memoria</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div className="bg-gradient-to-br from-amber-50 to-orange-50 dark:from-slate-700 dark:to-slate-600 rounded-2xl p-6 text-center border border-amber-100 dark:border-slate-600 shadow-lg hover:shadow-xl transition-all duration-300">
                  <div className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-1">
                    Usado
                  </div>
                  <div className="text-lg font-bold text-blue-600 dark:text-blue-400">
                    {Math.round(
                      debugInfo.performance.memory.usedJSHeapSize / 1024 / 1024
                    )}{" "}
                    MB
                  </div>
                </div>
                <div className="bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-slate-700 dark:to-slate-600 rounded-2xl p-6 text-center border border-emerald-100 dark:border-slate-600 shadow-lg hover:shadow-xl transition-all duration-300">
                  <div className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-1">
                    Total
                  </div>
                  <div className="text-lg font-bold text-green-600 dark:text-green-400">
                    {Math.round(
                      debugInfo.performance.memory.totalJSHeapSize / 1024 / 1024
                    )}{" "}
                    MB
                  </div>
                </div>
                <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-slate-700 dark:to-slate-600 rounded-2xl p-6 text-center border border-purple-100 dark:border-slate-600 shadow-lg hover:shadow-xl transition-all duration-300">
                  <div className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-1">
                    Límite
                  </div>
                  <div className="text-lg font-bold text-purple-600 dark:text-purple-400">
                    {Math.round(
                      debugInfo.performance.memory.jsHeapSizeLimit / 1024 / 1024
                    )}{" "}
                    MB
                  </div>
                </div>
                <div className="bg-gradient-to-br from-cyan-50 to-blue-50 dark:from-slate-700 dark:to-slate-600 rounded-2xl p-6 text-center border border-cyan-100 dark:border-slate-600 shadow-lg hover:shadow-xl transition-all duration-300">
                  <div className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-1">
                    Porcentaje
                  </div>
                  <div className="text-lg font-bold text-orange-600 dark:text-orange-400">
                    {Math.round(
                      (debugInfo.performance.memory.usedJSHeapSize /
                        debugInfo.performance.memory.jsHeapSizeLimit) *
                        100
                    )}
                    %
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
