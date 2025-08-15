/**
 * Utilidades para optimización de memoria en la aplicación
 */

// Función para limpiar memoria del navegador
export const cleanupMemory = async (): Promise<void> => {
  try {
    // Limpiar caches no utilizados
    if ('caches' in window) {
      const cacheNames = await caches.keys();
      for (const cacheName of cacheNames) {
        // Mantener solo los caches más recientes
        if (cacheName.includes('inacombustible') && 
            !cacheName.includes('v52') && 
            !cacheName.includes('v53')) {
          await caches.delete(cacheName);
        }
      }
    }

    // Limpiar localStorage de datos temporales
    const keysToClean = [
      'temp_upload_data',
      'pending_sync_data',
      'debug_logs',
      'performance_metrics'
    ];
    
    keysToClean.forEach(key => {
      if (localStorage.getItem(key)) {
        localStorage.removeItem(key);
      }
    });

    // Forzar garbage collection si está disponible
    if (typeof window !== 'undefined' && (window as any).gc) {
      (window as any).gc();
    }

    console.log('🧹 Memoria limpiada exitosamente');
  } catch (error) {
    console.error('Error al limpiar memoria:', error);
  }
};

// Función para monitorear el uso de memoria
export const getMemoryUsage = (): {
  used: number;
  total: number;
  limit: number;
  percentage: number;
} | null => {
  if (typeof window === 'undefined' || !(performance as any).memory) {
    return null;
  }

  const memory = (performance as any).memory;
  const used = memory.usedJSHeapSize;
  const total = memory.totalJSHeapSize;
  const limit = memory.jsHeapSizeLimit;
  const percentage = (used / limit) * 100;

  return { used, total, limit, percentage };
};

// Función para verificar si el uso de memoria es alto
export const isMemoryUsageHigh = (): boolean => {
  const memoryUsage = getMemoryUsage();
  if (!memoryUsage) return false;
  
  // Considerar alto si usa más del 80% de la memoria disponible
  return memoryUsage.percentage > 80;
};

// Función para optimizar imágenes antes de subir
export const optimizeImageForMemory = async (
  file: File, 
  maxSize: number = 1024 * 1024 // 1MB por defecto
): Promise<File> => {
  if (file.size <= maxSize) {
    return file;
  }

  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      // Calcular nuevas dimensiones manteniendo aspect ratio
      const ratio = Math.min(maxSize / file.size, 0.8);
      const newWidth = img.width * ratio;
      const newHeight = img.height * ratio;

      canvas.width = newWidth;
      canvas.height = newHeight;

      ctx?.drawImage(img, 0, 0, newWidth, newHeight);

      canvas.toBlob(
        (blob) => {
          if (blob) {
            const optimizedFile = new File([blob], file.name, {
              type: file.type,
              lastModified: Date.now(),
            });
            resolve(optimizedFile);
          } else {
            resolve(file);
          }
        },
        file.type,
        0.8 // Calidad de compresión
      );
    };

    img.src = URL.createObjectURL(file);
  });
};

// Función para limpiar URLs de objetos creados
export const cleanupObjectURLs = (urls: string[]): void => {
  urls.forEach(url => {
    if (url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  });
};

// Función para debounce con limpieza de memoria
export const debounceWithCleanup = <T extends (...args: any[]) => any>(
  func: T,
  delay: number
): T => {
  let timeoutId: NodeJS.Timeout;
  
  return ((...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
      func(...args);
      // Limpiar memoria después de ejecutar la función
      if (isMemoryUsageHigh()) {
        cleanupMemory();
      }
    }, delay);
  }) as T;
};

// Función para limpiar intervalos y timeouts
export const cleanupTimers = (): void => {
  // Esta función se puede llamar antes de cambiar de página
  // para limpiar cualquier timer pendiente
  const highestTimeoutId = setTimeout(() => {}, 0);
  const highestIntervalId = setInterval(() => {}, 0);
  
  for (let i = 0; i < highestTimeoutId; i++) {
    clearTimeout(i);
  }
  
  for (let i = 0; i < highestIntervalId; i++) {
    clearInterval(i);
  }
};

// Hook personalizado para limpiar memoria automáticamente
export const useMemoryCleanup = (intervalMs: number = 60000): void => {
  useEffect(() => {
    const cleanupInterval = setInterval(() => {
      if (isMemoryUsageHigh()) {
        cleanupMemory();
      }
    }, intervalMs);

    return () => {
      clearInterval(cleanupInterval);
    };
  }, [intervalMs]);
};
