"use client";

import {
  DocumentPlusIcon,
  ArrowRightStartOnRectangleIcon,
  ClipboardDocumentCheckIcon,
  DocumentTextIcon,
  HomeIcon,
  WifiIcon,
  UserCircleIcon,
  ChartBarIcon,
  ClipboardDocumentListIcon,
  DocumentMagnifyingGlassIcon,
  DocumentChartBarIcon,
  ArrowDownIcon,
  TruckIcon,
  ArchiveBoxArrowDownIcon,
  FireIcon,
  BeakerIcon,
  FunnelIcon,
  BoltIcon,
  CogIcon,
  WrenchScrewdriverIcon,
  ArrowDownTrayIcon,
  ArrowUpTrayIcon,
  RocketLaunchIcon,
  PowerIcon,
} from "@heroicons/react/24/outline";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  getReportes,
  getReportesPredictivos,
  getInformes,
  getReportesIngreso,
  getReportesSalida,
} from "@/lib/db/indexedDB";
import { useRouter } from "next/navigation";
import { ArrowUpIcon } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface Counters {
  reportesIngreso: number;
  reportesSalida: number;
}

export default function PanelPage() {
  const [userInfo, setUserInfo] = useState<User | null>(null);
  const [counters, setCounters] = useState<Counters>({
    reportesIngreso: 0,
    reportesSalida: 0,
  });
  const [loadingUser, setLoadingUser] = useState(true);
  const router = useRouter();
  const { logout } = useAuth();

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
        const [reportesIngreso, reportesSalida] = await Promise.all([
          getReportesIngreso(),
          getReportesSalida(),
        ]);

        setCounters({
          reportesIngreso: reportesIngreso.length,
          reportesSalida: reportesSalida.length,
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

  return (
    <div className="min-h-screen bg-gray-900 text-white relative overflow-hidden">
      <div className="max-w-md mx-auto p-3 relative">
        {/* Header */}
        <div className="bg-gray-900 border border-gray-700 rounded-lg p-3 mb-3 flex items-center justify-between shadow-sm hover:shadow-md transition-all duration-300">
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
          {loadingUser ? (
            <div className="h-8" />
          ) : userInfo ? (
            <div className="flex flex-col items-end gap-2">
              {/* icono de perfil y nombre del usuario en la misma linea */}
              <div className="flex items-center gap-2">
                <div className="bg-gray-800 p-1.5 rounded-md">
                  <UserCircleIcon className="w-4 h-4 text-gray-300" />
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold text-white">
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
              className="bg-red-600 text-white px-3 py-1.5 rounded-md flex items-center gap-1.5 text-xs font-medium hover:bg-red-700 transition-all duration-300"
            >
              <ArrowRightStartOnRectangleIcon className="w-4 h-4" />
              Iniciar sesión
            </button>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          <div className="bg-gray-800 border border-gray-700 rounded-lg p-2.5 flex items-center justify-between shadow-sm hover:shadow-md transition-all duration-300">
            <div>
              <p className="text-xs text-gray-400 mb-0.5 font-medium">
                Formularios
              </p>
              <p className="text-lg font-bold text-white">
                {counters.reportesIngreso + counters.reportesSalida}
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
                    <ClipboardDocumentListIcon className="w-4 h-4 text-red-500" />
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
                    <ClipboardDocumentListIcon className="w-4 h-4 text-emerald-500" />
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
          </div>
        </div>
      </div>
    </div>
  );
}
