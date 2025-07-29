"use client";

import { useInitialData } from "@/hooks/useTipos";
import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import { SyncButton } from "./SyncButton";

export function InitialDataLoader({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isOffline } = useAuth();
  const { isLoading, isDataLoaded } = useInitialData();
  const [loadingTime, setLoadingTime] = useState(0);
  const [hasLocalData, setHasLocalData] = useState(false);

  // Verificar si hay datos locales en IndexedDB
  useEffect(() => {
    const checkLocalData = async () => {
      try {
        if (typeof window !== "undefined" && window.indexedDB) {
          // Verificar si hay datos básicos en IndexedDB
          const hasUserData = localStorage.getItem("user") !== null;
          const hasUserId = localStorage.getItem("user_id") !== null;
          setHasLocalData(hasUserData && hasUserId);
        }
      } catch (error) {
        console.error("Error verificando datos locales:", error);
      }
    };

    checkLocalData();
  }, []);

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

  // Si está offline, permitir acceso sin verificar datos iniciales
  if (isOffline) {
    return (
      <div className="relative">
        <div className="fixed bottom-4 right-4 z-50">
          <SyncButton />
        </div>
        <div className="fixed top-4 right-4 z-50">
          <div className="bg-yellow-500 text-white px-3 py-1 rounded-md text-sm">
            Modo Offline
          </div>
        </div>
        {/* Debug info temporal - Comentado para producción */}
        {/*
        <div className="fixed top-4 left-4 z-50 bg-black bg-opacity-75 text-white p-2 rounded text-xs">
          <div>Auth: {isAuthenticated ? "✅" : "❌"}</div>
          <div>Offline: {isOffline ? "🔴" : "🟢"}</div>
          <div>Loading: {isLoading ? "⏳" : "✅"}</div>
          <div>Data: {isDataLoaded ? "✅" : "❌"}</div>
          <div>Local: {hasLocalData ? "✅" : "❌"}</div>
        </div>
        */}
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
        {/* Debug info temporal - Comentado para producción */}
        {/*
        <div className="fixed top-4 left-4 z-50 bg-black bg-opacity-75 text-white p-2 rounded text-xs">
          <div>Auth: {isAuthenticated ? "✅" : "❌"}</div>
          <div>Offline: {isOffline ? "🔴" : "🟢"}</div>
          <div>Loading: {isLoading ? "⏳" : "✅"}</div>
          <div>Data: {isDataLoaded ? "✅" : "❌"}</div>
          <div>Local: {hasLocalData ? "✅" : "❌"}</div>
        </div>
        */}
        {children}
      </div>
    );
  }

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

  if (!isDataLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-5xl mb-4">⚠️</div>
          <p className="text-gray-600">
            No se pudieron cargar los datos iniciales
          </p>
          <p className="text-sm text-gray-500 mt-2">
            Por favor, intenta sincronizar los datos
          </p>
          <div className="mt-4">
            <SyncButton />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="fixed bottom-4 right-4 z-50">
        <SyncButton />
      </div>
      {/* Debug info temporal - Comentado para producción */}
      {/*
      <div className="fixed top-4 left-4 z-50 bg-black bg-opacity-75 text-white p-2 rounded text-xs">
        <div>Auth: {isAuthenticated ? "✅" : "❌"}</div>
        <div>Offline: {isOffline ? "🔴" : "🟢"}</div>
        <div>Loading: {isLoading ? "⏳" : "✅"}</div>
        <div>Data: {isDataLoaded ? "✅" : "❌"}</div>
        <div>Local: {hasLocalData ? "✅" : "❌"}</div>
      </div>
      */}
      {children}
    </div>
  );
}
