"use client";

import React, { useState, useEffect } from "react";
import { getMemoryUsage, isMemoryUsageHigh, cleanupMemory } from "@/lib/memory-optimization";
import { AlertTriangle, Trash2, Activity } from "lucide-react";

interface MemoryInfo {
  used: number;
  total: number;
  limit: number;
  percentage: number;
}

export default function MemoryMonitor() {
  const [memoryInfo, setMemoryInfo] = useState<MemoryInfo | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;

    const updateMemoryInfo = () => {
      const info = getMemoryUsage();
      setMemoryInfo(info);
    };

    // Actualizar inmediatamente
    updateMemoryInfo();

    // Actualizar cada 5 segundos
    const interval = setInterval(updateMemoryInfo, 5000);

    return () => clearInterval(interval);
  }, []);

  const handleCleanup = async () => {
    setIsCleaning(true);
    try {
      await cleanupMemory();
      // Actualizar información después de la limpieza
      setTimeout(() => {
        const info = getMemoryUsage();
        setMemoryInfo(info);
      }, 1000);
    } catch (error) {
      console.error("Error al limpiar memoria:", error);
    } finally {
      setIsCleaning(false);
    }
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  if (process.env.NODE_ENV !== "development" || !memoryInfo) {
    return null;
  }

  const isHigh = isMemoryUsageHigh();
  const percentage = memoryInfo.percentage;

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {isVisible && (
        <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-4 mb-2 min-w-[280px]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
              <Activity className="w-4 h-4" />
              Uso de Memoria
            </h3>
            <button
              onClick={() => setIsVisible(false)}
              className="text-gray-400 hover:text-gray-600"
            >
              ×
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span>Usado:</span>
              <span className="font-mono">{formatBytes(memoryInfo.used)}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span>Total:</span>
              <span className="font-mono">{formatBytes(memoryInfo.total)}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span>Límite:</span>
              <span className="font-mono">{formatBytes(memoryInfo.limit)}</span>
            </div>
            
            <div className="mt-3">
              <div className="flex justify-between text-xs mb-1">
                <span>Porcentaje:</span>
                <span className={`font-semibold ${
                  isHigh ? 'text-red-600' : percentage > 60 ? 'text-yellow-600' : 'text-green-600'
                }`}>
                  {percentage.toFixed(1)}%
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all duration-300 ${
                    isHigh ? 'bg-red-500' : percentage > 60 ? 'bg-yellow-500' : 'bg-green-500'
                  }`}
                  style={{ width: `${Math.min(percentage, 100)}%` }}
                />
              </div>
            </div>

            {isHigh && (
              <div className="flex items-center gap-2 text-xs text-red-600 bg-red-50 p-2 rounded">
                <AlertTriangle className="w-3 h-3" />
                <span>Uso de memoria alto</span>
              </div>
            )}

            <button
              onClick={handleCleanup}
              disabled={isCleaning}
              className="w-full mt-3 flex items-center justify-center gap-2 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 text-white text-xs py-2 px-3 rounded transition-colors"
            >
              {isCleaning ? (
                <>
                  <div className="w-3 h-3 border border-white border-t-transparent rounded-full animate-spin" />
                  Limpiando...
                </>
              ) : (
                <>
                  <Trash2 className="w-3 h-3" />
                  Limpiar Memoria
                </>
              )}
            </button>
          </div>
        </div>
      )}

      <button
        onClick={() => setIsVisible(!isVisible)}
        className={`p-2 rounded-full shadow-lg transition-all ${
          isHigh 
            ? 'bg-red-500 hover:bg-red-600 text-white' 
            : percentage > 60 
              ? 'bg-yellow-500 hover:bg-yellow-600 text-white'
              : 'bg-green-500 hover:bg-green-600 text-white'
        }`}
        title="Monitor de Memoria"
      >
        <Activity className="w-4 h-4" />
      </button>
    </div>
  );
}
