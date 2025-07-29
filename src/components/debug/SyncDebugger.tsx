"use client";

import { useState, useEffect } from "react";

export default function SyncDebugger() {
  const [logs, setLogs] = useState<string[]>([]);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;

    // Interceptar console.log para capturar logs de sincronización
    const originalLog = console.log;
    const originalError = console.error;
    const originalWarn = console.warn;

    const addLog = (level: string, ...args: any[]) => {
      const message = args
        .map((arg) =>
          typeof arg === "object" ? JSON.stringify(arg, null, 2) : String(arg)
        )
        .join(" ");

      if (
        message.includes("SINCRONIZACIÓN") ||
        message.includes("TIMEOUT") ||
        message.includes("ERROR")
      ) {
        setLogs((prev) => [
          ...prev.slice(-50),
          `${new Date().toLocaleTimeString()} [${level}] ${message}`,
        ]);
      }
    };

    console.log = (...args) => {
      originalLog(...args);
      addLog("INFO", ...args);
    };

    console.error = (...args) => {
      originalError(...args);
      addLog("ERROR", ...args);
    };

    console.warn = (...args) => {
      originalWarn(...args);
      addLog("WARN", ...args);
    };

    return () => {
      console.log = originalLog;
      console.error = originalError;
      console.warn = originalWarn;
    };
  }, []);

  const clearLogs = () => {
    setLogs([]);
  };

  if (process.env.NODE_ENV !== "development") {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-4 z-50">
      {/* Botón para mostrar/ocultar */}
      <button
        onClick={() => setIsVisible(!isVisible)}
        className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-lg text-sm font-medium shadow-lg"
      >
        {isVisible ? "Ocultar" : "Mostrar"} Debug ({logs.length})
      </button>

      {/* Panel de logs */}
      {isVisible && (
        <div className="absolute bottom-12 left-0 w-96 h-96 bg-gray-900 border border-gray-700 rounded-lg shadow-xl overflow-hidden">
          <div className="bg-gray-800 px-4 py-2 border-b border-gray-700 flex justify-between items-center">
            <h3 className="text-white font-medium text-sm">Sync Debug Logs</h3>
            <div className="flex gap-2">
              <button
                onClick={clearLogs}
                className="text-red-400 hover:text-red-300 text-xs"
              >
                Limpiar
              </button>
              <button
                onClick={() => setIsVisible(false)}
                className="text-gray-400 hover:text-gray-300 text-xs"
              >
                ×
              </button>
            </div>
          </div>

          <div className="h-full overflow-y-auto p-2">
            {logs.length === 0 ? (
              <div className="text-gray-500 text-xs text-center py-8">
                No hay logs de sincronización
              </div>
            ) : (
              <div className="space-y-1">
                {logs.map((log, index) => (
                  <div
                    key={index}
                    className={`text-xs p-1 rounded ${
                      log.includes("[ERROR]")
                        ? "bg-red-900/50 text-red-300"
                        : log.includes("[WARN]")
                        ? "bg-yellow-900/50 text-yellow-300"
                        : "bg-gray-800/50 text-gray-300"
                    }`}
                  >
                    {log}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
