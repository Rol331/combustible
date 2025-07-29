import { useState, useEffect } from "react";
import { initDB, checkDBStatus } from "@/lib/db/indexedDB";

export function useIndexedDB() {
  const [isReady, setIsReady] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const initializeDB = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Verificar que estamos en el cliente
        if (typeof window === "undefined") {
          setError("No se puede acceder a IndexedDB en el servidor");
          return;
        }

        // Verificar que IndexedDB esté disponible
        if (!window.indexedDB) {
          setError("IndexedDB no está disponible en este navegador");
          return;
        }

        // Inicializar la base de datos
        await initDB();

        // Verificar el estado de la base de datos
        const isDBReady = await checkDBStatus();

        if (!isDBReady) {
          setError("No se pudo inicializar la base de datos correctamente");
          return;
        }

        setIsReady(true);
      } catch (err) {
        console.error("Error al inicializar IndexedDB:", err);
        setError(
          err instanceof Error
            ? err.message
            : "Error desconocido al inicializar la base de datos"
        );
      } finally {
        setIsLoading(false);
      }
    };

    initializeDB();
  }, []);

  return {
    isReady,
    isLoading,
    error,
    retry: () => {
      setIsReady(false);
      setIsLoading(true);
      setError(null);
      // Reinicializar
      const initializeDB = async () => {
        try {
          await initDB();
          const isDBReady = await checkDBStatus();
          if (isDBReady) {
            setIsReady(true);
          } else {
            setError("No se pudo inicializar la base de datos correctamente");
          }
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : "Error desconocido al inicializar la base de datos"
          );
        } finally {
          setIsLoading(false);
        }
      };
      initializeDB();
    },
  };
}
