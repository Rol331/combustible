"use client";

import { useInitialData } from "@/hooks/useTipos";
import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import { SyncButton } from "./SyncButton";
import { getItems, DBStore } from "@/lib/db/indexedDB";

export function InitialDataLoader({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isOffline } = useAuth();
  const [loadingTime, setLoadingTime] = useState(0);
  const [hasLocalData, setHasLocalData] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [offlineDataLoaded, setOfflineDataLoaded] = useState(false);

  // Solo usar useInitialData si NO está offline para evitar errores de API
  let initialDataState = { isLoading: false, isDataLoaded: true };

  try {
    if (!isOffline) {
      initialDataState = useInitialData();
    }
  } catch (error) {
    console.error("Error en useInitialData:", error);
    setHasError(true);
  }

  const { isLoading, isDataLoaded } = initialDataState;

  // Verificar si hay datos locales en IndexedDB
  useEffect(() => {
    const checkLocalData = async () => {
      try {
        if (typeof window !== "undefined" && window.indexedDB) {
          // Verificar si hay datos básicos en IndexedDB
          const hasUserData = localStorage.getItem("user") !== null;
          const hasUserId = localStorage.getItem("user_id") !== null;

          if (hasUserData && hasUserId) {
            // Si está offline, verificar que hay datos en IndexedDB
            if (isOffline) {
              try {
                const [obras, cargos, usuarios, empleados] = await Promise.all([
                  getItems(DBStore.OBRAS),
                  getItems(DBStore.CARGOS),
                  getItems(DBStore.USUARIOS),
                  getItems(DBStore.EMPLEADOS),
                ]);

                const hasData =
                  obras.length > 0 ||
                  cargos.length > 0 ||
                  usuarios.length > 0 ||
                  empleados.length > 0;
                setHasLocalData(hasData);
                setOfflineDataLoaded(true);
              } catch (error) {
                console.error("Error verificando datos en IndexedDB:", error);
                setHasLocalData(false);
                setOfflineDataLoaded(true);
              }
            } else {
              setHasLocalData(true);
            }
          } else {
            setHasLocalData(false);
          }
        }
      } catch (error) {
        console.error("Error verificando datos locales:", error);
        setHasLocalData(false);
      }
    };

    checkLocalData();
  }, [isOffline]);

  // Debug logs
  useEffect(() => {
    console.log("InitialDataLoader - Estado actual:", {
      isAuthenticated,
      isOffline,
      isLoading,
      isDataLoaded,
      hasLocalData,
    });
  }, [isAuthenticated, isOffline, isLoading, isDataLoaded, hasLocalData]);

  // Efecto para mostrar el tiempo de carga
  useEffect(() => {
    console.log("isLoading", isLoading);
    let interval: NodeJS.Timeout;
    if (isLoading) {
      interval = setInterval(() => {
        setLoadingTime((prev) => prev + 1);
      }, 1000);
    } else {
      setLoadingTime(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isLoading]);

  if (!isAuthenticated) {
    return <>{children}</>;
  }

  // Si hay error, permitir acceso con advertencia
  if (hasError) {
    return (
      <div className="relative">
        <div className="fixed bottom-4 right-4 z-50">
          <SyncButton />
        </div>
        <div className="fixed top-4 right-4 z-50">
          <div className="bg-red-500 text-white px-3 py-1 rounded-md text-sm">
            Error de carga
          </div>
        </div>
        {children}
      </div>
    );
  }

  // Si está offline, permitir acceso sin verificar datos iniciales
  if (isOffline) {
    // Si aún no hemos verificado los datos offline, mostrar loading
    if (!offlineDataLoaded) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-yellow-500"></div>
            <p className="mt-4 text-gray-600">Verificando datos offline...</p>
          </div>
        </div>
      );
    }

    return (
      <div className="relative">
        <div className="fixed bottom-4 right-4 z-50">
          <SyncButton />
        </div>
        <div className="fixed top-4 right-4 z-50">
          <div
            className={`px-3 py-1 rounded-md text-sm ${
              hasLocalData
                ? "bg-yellow-500 text-white"
                : "bg-orange-500 text-white"
            }`}
          >
            {hasLocalData ? "Modo Offline" : "Sin datos locales"}
          </div>
        </div>
        {children}
      </div>
    );
  }

  // Si hay datos locales, permitir acceso incluso si no se cargan datos iniciales
  if (hasLocalData && !isLoading) {
    return (
      <div className="relative">
        <div className="fixed bottom-4 right-4 z-50">
          <SyncButton />
        </div>
        {children}
      </div>
    );
  }

  // Si no hay datos locales pero está cargando, mostrar loading
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-500"></div>
          <p className="mt-4 text-gray-600">Cargando datos iniciales...</p>
          <p className="text-sm text-gray-500">
            Tiempo de espera: {loadingTime} segundos
          </p>
        </div>
      </div>
    );
  }

  // Si no hay datos locales y no está cargando, permitir acceso con advertencia
  if (!hasLocalData && !isLoading && !isOffline) {
    return (
      <div className="relative">
        <div className="fixed bottom-4 right-4 z-50">
          <SyncButton />
        </div>
        <div className="fixed top-4 right-4 z-50">
          <div className="bg-orange-500 text-white px-3 py-1 rounded-md text-sm">
            Sin datos locales
          </div>
        </div>
        {children}
      </div>
    );
  }

  // Fallback: permitir acceso en cualquier caso
  return (
    <div className="relative">
      <div className="fixed bottom-4 right-4 z-50">
        <SyncButton />
      </div>
      {children}
    </div>
  );
}
