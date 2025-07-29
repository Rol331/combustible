"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { InitialDataLoader } from "./InitialDataLoader";

export function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isOffline } = useAuth();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [hasCheckedAuth, setHasCheckedAuth] = useState(false);

  // Debug logs
  useEffect(() => {
    console.log("PrivateRoute - Estado actual:", {
      isAuthenticated,
      isOffline,
      isLoading,
      hasCheckedAuth,
      hasUserInLocalStorage:
        typeof window !== "undefined" && localStorage.getItem("user") !== null,
    });
  }, [isAuthenticated, isOffline, isLoading, hasCheckedAuth]);

  useEffect(() => {
    // Dar tiempo para que se restaure la sesión desde localStorage
    const timer = setTimeout(() => {
      setHasCheckedAuth(true);
      setIsLoading(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    // Solo redirigir si ya hemos verificado la autenticación y no está autenticado
    if (hasCheckedAuth && !isAuthenticated && !isOffline) {
      router.push("/");
    }
  }, [isAuthenticated, isOffline, hasCheckedAuth, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-500"></div>
          <p className="mt-4 text-gray-600">Cargando...</p>
        </div>
      </div>
    );
  }

  // Permitir acceso si está autenticado O si está offline y tiene datos locales
  const shouldAllowAccess =
    isAuthenticated ||
    (isOffline &&
      typeof window !== "undefined" &&
      localStorage.getItem("user") !== null);

  return shouldAllowAccess ? (
    <InitialDataLoader>{children}</InitialDataLoader>
  ) : null;
}
