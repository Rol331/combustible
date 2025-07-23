"use client";

import {
  DocumentPlusIcon,
  ArrowRightStartOnRectangleIcon,
  ClipboardDocumentCheckIcon,
  UserCircleIcon,
  ClipboardDocumentListIcon,
  FireIcon,
  PowerIcon,
  ArrowPathIcon,
  CubeIcon,
  ArchiveBoxIcon,
} from "@heroicons/react/24/outline";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  getReportesAlmacenaje,
  getReportesIngreso,
  getReportesKimbo,
  getReportesSalida,
} from "@/lib/db/indexedDB";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { SyncButton } from "@/components/common/SyncButton";
import clsx from "clsx";
import { syncAllData } from "@/hooks";
import toast from "react-hot-toast";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface Counters {
  reportesIngreso: number;
  reportesSalida: number;
  reportesKimbo: number;
  reportesAlmacenaje: number;
}

export default function PanelPage() {
  const [userInfo, setUserInfo] = useState<User | null>(null);
  const [counters, setCounters] = useState<Counters>({
    reportesIngreso: 0,
    reportesSalida: 0,
    reportesKimbo: 0,
    reportesAlmacenaje: 0,
  });
  const [loadingUser, setLoadingUser] = useState(true);
  const router = useRouter();
  const { logout } = useAuth();

  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string>("");

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      setUserInfo(JSON.parse(storedUser));
    }
    setLoadingUser(false);
  }, []);

  useEffect(() => {
    const loadCounters = async () => {
      try {
        const [
          reportesIngreso,
          reportesSalida,
          reportesKimbo,
          reportesAlmacenaje,
        ] = await Promise.all([
          getReportesIngreso(),
          getReportesSalida(),
          getReportesKimbo(),
          getReportesAlmacenaje(),
        ]);

        setCounters({
          reportesIngreso: reportesIngreso.length,
          reportesSalida: reportesSalida.length,
          reportesKimbo: reportesKimbo.length,
          reportesAlmacenaje: reportesAlmacenaje.length,
        });
      } catch (error) {
        console.error("Error al cargar los contadores:", error);
      }
    };

    loadCounters();
  }, []);

  const handleLoginClick = () => {
    if (userInfo) {
      router.push("/home");
    } else {
      router.push("/login");
    }
  };

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const handleSync = async () => {
    console.log("Botón de sincronizar presionado");
    console.log("navigator.onLine:", navigator.onLine);

    // Validación simple y directa
    if (!navigator.onLine) {
      console.log("No hay conexión detectada por navigator.onLine");
      setErrorMessage(
        "❌ No hay conexión a internet. Por favor, conéctate a internet para sincronizar los datos."
      );

      // Ocultar el mensaje de error después de 5 segundos
      setTimeout(() => {
        setErrorMessage("");
      }, 5000);

      toast.error(
        "No hay conexión a internet. Por favor, conéctate a internet para sincronizar los datos."
      );
      return;
    }

    // Verificación adicional rápida
    let hasInternet = false;
    try {
      console.log("Intentando verificar conexión...");
      const response = await fetch("/api/health", {
        method: "HEAD",
        cache: "no-cache",
      });
      hasInternet = response.ok;
      console.log("Respuesta del health check:", response.status);
    } catch (error) {
      console.log("Error en health check:", error);
      hasInternet = false;
    }

    if (!hasInternet) {
      console.log("No se pudo verificar la conexión a internet");
      setErrorMessage(
        "❌ No hay conexión a internet. Por favor, conéctate a internet para recargar los datos."
      );

      // Ocultar el mensaje de error después de 5 segundos
      setTimeout(() => {
        setErrorMessage("");
      }, 5000);

      toast.error(
        "No hay conexión a internet. Por favor, conéctate a internet para sincronizar los datos."
      );
      return;
    }

    console.log("Conexión verificada, iniciando sincronización...");

    try {
      setIsSyncing(true);
      await syncAllData();
      toast.success("Datos sincronizados correctamente");

      // Mostrar mensaje de confirmación
      setSyncMessage("✅ Datos recargados correctamente");

      // Recargar la página después de 5 segundos
      setTimeout(() => {
        window.location.reload();
      }, 5000);
    } catch (error) {
      console.error("Error al sincronizar:", error);
      toast.error("Error al sincronizar los datos");
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white relative overflow-hidden">
      <div className="max-w-md mx-auto p-3 relative">
        {/* Header */}
        <div className="bg-gray-900 border border-gray-700 rounded-lg p-3 mb-3 flex gap-3 shadow-sm hover:shadow-md transition-all duration-300">
          {/* Columna izquierda: título y botón de sincronizar */}
          <div className="flex-1 flex flex-col gap-2">
            {/* titulo del panel */}
            <div className="flex items-center gap-1">
              <div className="bg-gray-800 px-2 py-0.5 rounded-md text-red-500 font-bold">
                IC
              </div>
              <Link href="/">
                <span className="text-xs font-semibold text-white">
                  Combustibles
                </span>
              </Link>
            </div>

            {userInfo && (
              <>
                {/* botón de sincronizar datos */}
                <div>
                  <button
                    onClick={handleSync}
                    disabled={isSyncing}
                    className={clsx(
                      "flex cursor-pointer items-center justify-center gap-1 text-xs p-2 rounded-md bg-gray-500/10 w-fit",
                      isSyncing && "opacity-50 cursor-not-allowed"
                    )}
                  >
                    <ArrowPathIcon
                      className={clsx("w-4", isSyncing && "animate-spin")}
                    />
                    <div>{isSyncing ? "Recargando..." : "Recargar datos"}</div>
                  </button>
                </div>

                {/* Mensaje de confirmación */}
                {syncMessage && (
                  <div className="mt-2 text-xs text-green-400 animate-fade-in bg-green-400/10 px-2 py-1 rounded-md border border-green-400/20">
                    {syncMessage}
                  </div>
                )}

                {/* Mensaje de error */}
                {errorMessage && (
                  <div className="mt-2 text-xs text-red-400 animate-fade-in bg-red-400/10 px-2 py-1 rounded-md border border-red-400/20">
                    {errorMessage}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Columna derecha: informacion del usuario */}
          <div className="flex-1 flex justify-end">
            {loadingUser ? (
              <div className="h-8" />
            ) : userInfo ? (
              <div className="flex flex-col items-end gap-2">
                {/* icono de perfil y nombre del usuario en la misma linea */}
                <div className="flex items-center justify-end flex-nowrap">
                  {/* icono de perfil */}
                  <div className="bg-gray-800 p-1.5 rounded-md flex-shrink-0">
                    <UserCircleIcon className="w-4 h-4 text-gray-300" />
                  </div>
                  {/* nombre del usuario */}
                  <div className="text-right flex-shrink-0">
                    <p className="text-xs font-semibold text-white whitespace-nowrap">
                      {userInfo.name}
                    </p>
                  </div>
                </div>
                {/* boton de cerrar sesion */}
                <button
                  onClick={handleLogout}
                  className="bg-red-600 text-white px-3 py-1.5 rounded-md flex items-center gap-1.5 text-xs font-medium hover:bg-red-700 transition-all duration-300 cursor-pointer"
                >
                  <PowerIcon className="w-4" />
                  Cerrar sesión
                </button>
              </div>
            ) : (
              <button
                onClick={handleLoginClick}
                className="bg-red-600 text-white px-3 py-1.5 rounded-md flex items-center gap-1.5 text-xs font-medium hover:bg-red-700 transition-all duration-300 cursor-pointer"
              >
                <ArrowRightStartOnRectangleIcon className="w-4 h-4" />
                Iniciar sesión
              </button>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          <div className="bg-gray-800 border border-gray-700 rounded-lg p-2.5 flex items-center justify-between shadow-sm hover:shadow-md transition-all duration-300">
            <div>
              <p className="text-xs text-gray-400 mb-0.5 font-medium">
                Formularios
              </p>
              <p className="text-lg font-bold text-white">
                {counters.reportesIngreso +
                  counters.reportesSalida +
                  counters.reportesKimbo +
                  counters.reportesAlmacenaje}
              </p>
            </div>
            <div className="bg-gray-800 p-1.5 rounded-md">
              <DocumentPlusIcon className="w-4 h-4 text-red-500" />
            </div>
          </div>
          <div className="bg-gray-800 border border-gray-700 rounded-lg p-2.5 flex items-center justify-between shadow-sm hover:shadow-md transition-all duration-300">
            <div>
              <p className="text-xs text-gray-400 mb-0.5 font-medium">
                Partes Diarios
              </p>
              <p className="text-lg font-bold text-white">0</p>
            </div>
            <div className="bg-gray-800 p-1.5 rounded-md">
              <ClipboardDocumentCheckIcon className="w-4 h-4 text-emerald-500" />
            </div>
          </div>
        </div>

        {/* Reports */}
        <div className="mb-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-white">
              Reportes e Informes
            </h3>
            <span className="text-xs text-gray-400">2 disponibles</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Link href="/ingreso">
              <div className="bg-gray-900 border border-gray-700 rounded-lg p-2 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="flex items-center gap-2">
                  <div className="bg-gray-800 p-1.5 rounded-md">
                    <FireIcon className="h-5 w-5 text-green-500" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-white">
                      R. Ingreso Combustible
                    </span>
                    <p className="text-xs text-gray-400">Crear nuevo</p>
                  </div>
                </div>
              </div>
            </Link>
            <Link href="/salida">
              <div className="bg-gray-900 border border-gray-700 rounded-lg p-2 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="flex items-center gap-2">
                  <div className="bg-gray-800 p-1.5 rounded-md">
                    <FireIcon className="h-5 w-5 text-red-500" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-white">
                      R. Salida Combustible
                    </span>
                    <p className="text-xs text-gray-400">Crear nuevo</p>
                  </div>
                </div>
              </div>
            </Link>
            <Link href="/kimbo">
              <div className="bg-gray-900 border border-gray-700 rounded-lg p-2 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="flex items-center gap-2">
                  <div className="bg-gray-800 p-1.5 rounded-md">
                    <CubeIcon className="h-5 w-5 text-blue-500" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-white">
                      R. Kimbo
                    </span>
                    <p className="text-xs text-gray-400">Crear nuevo</p>
                  </div>
                </div>
              </div>
            </Link>
            <Link href="/almacenaje">
              <div className="bg-gray-900 border border-gray-700 rounded-lg p-2 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="flex items-center gap-2">
                  <div className="bg-gray-800 p-1.5 rounded-md">
                    <ArchiveBoxIcon className="h-5 w-5 text-yellow-500" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-white">
                      R. Almacenaje
                    </span>
                    <p className="text-xs text-gray-400">Crear nuevo</p>
                  </div>
                </div>
              </div>
            </Link>
          </div>
        </div>

        {/* Lists */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-white">Listas</h3>
            <span className="text-xs text-gray-400">2 disponibles</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Link href="/listaingreso">
              <div className="bg-gray-900 border border-gray-700 rounded-lg p-2 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="flex items-center gap-2">
                  <div className="bg-gray-800 p-1.5 rounded-md">
                    <ClipboardDocumentListIcon className="w-4 h-4 text-emerald-500" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-white">
                      R. Ingreso Combustible
                    </span>
                    <p className="text-xs text-gray-400">
                      {counters.reportesIngreso} almacenados
                    </p>
                  </div>
                </div>
              </div>
            </Link>
            <Link href="/listasalida">
              <div className="bg-gray-900 border border-gray-700 rounded-lg p-2 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="flex items-center gap-2">
                  <div className="bg-gray-800 p-1.5 rounded-md">
                    <ClipboardDocumentListIcon className="w-4 h-4 text-red-500" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-white">
                      R. Salida Combustible
                    </span>
                    <p className="text-xs text-gray-400">
                      {counters.reportesSalida} almacenados
                    </p>
                  </div>
                </div>
              </div>
            </Link>

            <Link href="/listakimbo">
              <div className="bg-gray-900 border border-gray-700 rounded-lg p-2 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="flex items-center gap-2">
                  <div className="bg-gray-800 p-1.5 rounded-md">
                    <ClipboardDocumentListIcon className="w-4 h-4 text-blue-500" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-white">
                      R. Kimbo
                    </span>
                    <p className="text-xs text-gray-400">
                      {counters.reportesKimbo} almacenados
                    </p>
                  </div>
                </div>
              </div>
            </Link>

            <Link href="/listaalmacenaje">
              <div className="bg-gray-900 border border-gray-700 rounded-lg p-2 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="flex items-center gap-2">
                  <div className="bg-gray-800 p-1.5 rounded-md">
                    <ClipboardDocumentListIcon className="w-4 h-4 text-yellow-500" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-white">
                      R. Almacenaje
                    </span>
                    <p className="text-xs text-gray-400">
                      {counters.reportesAlmacenaje} almacenados
                    </p>
                  </div>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
