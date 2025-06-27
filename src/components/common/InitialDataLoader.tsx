"use client";

import { useInitialData } from "@/hooks/useTipos";
import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import { SyncButton } from "./SyncButton";

export function InitialDataLoader({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const { isLoading, isDataLoaded } = useInitialData();
  const [loadingTime, setLoadingTime] = useState(0);

  // Efecto para mostrar el tiempo de carga
  useEffect(() => {
    console.log('isLoading', isLoading);
    let interval: NodeJS.Timeout;
    if (isLoading) {
      interval = setInterval(() => {
        setLoadingTime(prev => prev + 1);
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

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-500"></div>
          <p className="mt-4 text-gray-600">Cargando datos iniciales...</p>
          <p className="text-sm text-gray-500">Tiempo de espera: {loadingTime} segundos</p>
        </div>
      </div>
    );
  }

  if (!isDataLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-5xl mb-4">⚠️</div>
          <p className="text-gray-600">No se pudieron cargar los datos iniciales</p>
          <p className="text-sm text-gray-500 mt-2">Por favor, intenta sincronizar los datos</p>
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
      {children}
    </div>
  );
} 