"use client";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import {
  ArrowPathIcon,
  HomeIcon,
  TrashIcon,
  PencilIcon,
  ClipboardDocumentListIcon,
} from "@heroicons/react/24/outline";
import Link from "next/link";
import Button from "@/components/ui/button";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { DBStore, getItems, saveItems } from "@/lib/db/indexedDB";
import { Usuario } from "@/types/tipos.types";
import { Combustible } from "@/types/combustible.types";
import { SalidaCombustibleInput } from "../salida/salida.type";
import { useSincronizarSalida } from "./useSincronizarSalida";
import ErrorBoundary from "@/components/common/ErrorBoundary";
import SyncDebugger from "@/components/debug/SyncDebugger";

interface ReporteSalidaLocal {
  id: string;
  codigo?: number;
  fecha: string;
  fecha_inicio?: string;
  fecha_fin?: string;
  reportante: Usuario;
  combustible: Combustible;
  cantidad_galones: number;
  notas: string;
  estado: "pendiente" | "sincronizado" | "error";
  equipo: { id: string; codigo: string; nombre: string } | null;
  equipo_nuevo: string | null;
  data: SalidaCombustibleInput;
}

export default function ListaSalidaPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [reportesSalida, setReportesSalida] = useState<ReporteSalidaLocal[]>(
    []
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isClient, setIsClient] = useState(false);
  const [sincronizando, setSincronizando] = useState<string | null>(null);
  const [archivosEliminados, setArchivosEliminados] = useState<string[]>([]);
  const { createReporteSalidaCombustible } = useSincronizarSalida();

  // Estado para manejar mensajes de sincronización por ID con timestamp
  const [mensajesSincronizacion, setMensajesSincronizacion] = useState<
    Map<
      string,
      {
        messageError?: string;
        messageSuccess?: string;
        timestamp: number;
      }
    >
  >(new Map());

  // Estado para manejar el loading de sincronización por ID
  const [loadingSincronizacion, setLoadingSincronizacion] = useState<
    Set<string>
  >(new Set());

  // Manejar la hidratación del lado del cliente
  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!isClient) return;
    cargarInformesLocales();
  }, [isClient]);

  // Limpiar mensajes de sincronización después de 8 segundos
  useEffect(() => {
    const interval = setInterval(() => {
      setMensajesSincronizacion((prev) => {
        const newMap = new Map(prev);
        const currentTime = Date.now();
        // Limpiar mensajes que tengan más de 6 segundos
        for (const [key, value] of newMap.entries()) {
          if (currentTime - value.timestamp > 6000) {
            newMap.delete(key);
          }
        }
        return newMap;
      });
    }, 1000); // Verificar cada segundo

    return () => clearInterval(interval);
  }, []);

  const cargarInformesLocales = async () => {
    try {
      setIsLoading(true);

      // Verificar que IndexedDB esté disponible
      if (typeof window === "undefined" || !window.indexedDB) {
        console.error("IndexedDB no está disponible");
        toast.error("La base de datos local no está disponible");
        return;
      }

      const reportes = await getItems<ReporteSalidaLocal>(
        DBStore.REPORTES_SALIDA
      );

      setReportesSalida(
        reportes.sort((a, b) => (b.codigo || 0) - (a.codigo || 0))
      );
    } catch (error) {
      console.error("Error al cargar informes locales:", error);
      toast.error(
        "Error al cargar los informes guardados. Intente recargar la página."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const eliminarInforme = async (id: string) => {
    try {
      // Obtener el estado más reciente de la base de datos antes de eliminar
      const reportesActuales = await getItems<ReporteSalidaLocal>(
        DBStore.REPORTES_SALIDA
      );

      const nuevosInformes = reportesActuales.filter((r) => r.id !== id);
      await saveItems(DBStore.REPORTES_SALIDA, nuevosInformes);
      setReportesSalida(
        nuevosInformes.sort((a, b) => (b.codigo || 0) - (a.codigo || 0))
      );
      toast.success("Informe eliminado correctamente");
    } catch (error) {
      console.error("Error al eliminar informe:", error);
      toast.error("Error al eliminar el informe");
    }
  };

  const editarInforme = (informe: ReporteSalidaLocal) => {
    router.push(`/salida?edit=${informe.id}`);
  };

  const validarInformeSalida = (reporteSalida: SalidaCombustibleInput) => {
    try {
      if (!reporteSalida.user_id) {
        throw new Error("El usuario es requerido");
      }

      if (!reporteSalida.reportante_id) {
        throw new Error("El reportante es requerido");
      }

      if (!reporteSalida.responsable_id) {
        throw new Error("El responsable es requerido");
      }

      if (!reporteSalida.personal_id) {
        throw new Error("El empleado recibido es requerido");
      }

      if (!reporteSalida.obra_id) {
        throw new Error("La obra es requerida");
      }

      if (!reporteSalida.combustible_id) {
        throw new Error("El combustible es requerido");
      }

      if (!reporteSalida.tanqueo_id) {
        throw new Error("El tanqueo es requerido");
      }

      if (!reporteSalida.tipo_equipo) {
        throw new Error("La maquinaria es requerida");
      }

      if (!reporteSalida.cantidad_galones) {
        throw new Error("La cantidad de galones es requerida");
      }

      if (
        !reporteSalida.imagenes_sustento ||
        reporteSalida.imagenes_sustento.length === 0
      ) {
        throw new Error("El sustento es requerido");
      }
    } catch (error: any) {
      throw new Error(error.message);
    }
  };

  // Función para comprimir imágenes
  const compressImage = async (
    file: File,
    quality: number = 0.7
  ): Promise<File> => {
    return new Promise((resolve, reject) => {
      // Si no es una imagen, devolver el archivo original
      if (!file.type.startsWith("image/")) {
        resolve(file);
        return;
      }

      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        console.warn("Canvas 2D no disponible, usando archivo original");
        resolve(file);
        return;
      }

      const img = new Image();

      img.onload = () => {
        try {
          // Mantener proporción de aspecto
          const maxWidth = 1920;
          const maxHeight = 1080;
          let { width, height } = img;

          if (width > maxWidth) {
            height = (height * maxWidth) / width;
            width = maxWidth;
          }
          if (height > maxHeight) {
            width = (width * maxHeight) / height;
            height = maxHeight;
          }

          canvas.width = width;
          canvas.height = height;
          ctx.drawImage(img, 0, 0, width, height);

          canvas.toBlob(
            (blob) => {
              if (blob) {
                const compressedFile = new File([blob], file.name, {
                  type: "image/jpeg",
                  lastModified: Date.now(),
                });
                console.log(
                  `Imagen comprimida: ${file.name} - ${(
                    file.size /
                    1024 /
                    1024
                  ).toFixed(2)}MB → ${(
                    compressedFile.size /
                    1024 /
                    1024
                  ).toFixed(2)}MB`
                );
                resolve(compressedFile);
              } else {
                console.warn("Error al comprimir imagen, usando original");
                resolve(file);
              }
            },
            "image/jpeg",
            quality
          );
        } catch (error) {
          console.warn("Error comprimiendo imagen, usando original:", error);
          resolve(file);
        }
      };

      img.onerror = () => {
        console.warn("Error cargando imagen para compresión, usando original");
        resolve(file);
      };

      img.src = URL.createObjectURL(file);
    });
  };

  // Función para comprimir múltiples archivos en paralelo
  const compressFiles = async (files: File[]): Promise<File[]> => {
    console.log(`Comprimiendo ${files.length} archivos...`);
    const compressionPromises = files.map((file) => compressImage(file, 0.7));
    const compressedFiles = await Promise.all(compressionPromises);

    const totalOriginalSize = files.reduce((sum, file) => sum + file.size, 0);
    const totalCompressedSize = compressedFiles.reduce(
      (sum, file) => sum + file.size,
      0
    );
    const compressionRatio = (
      ((totalOriginalSize - totalCompressedSize) / totalOriginalSize) *
      100
    ).toFixed(1);

    console.log(
      `Compresión completada: ${(totalOriginalSize / 1024 / 1024).toFixed(
        2
      )}MB → ${(totalCompressedSize / 1024 / 1024).toFixed(
        2
      )}MB (${compressionRatio}% reducción)`
    );

    return compressedFiles;
  };

  // Convertir los archivos base64 a Promises de File con timeout
  const archivosFiltrados = (
    archivos: {
      id?: string;
      url?: string;
      tipo?: "imagen" | "documento";
      file?: {
        filename: string;
        mimetype: string;
        encoding: string;
        data: string; // Base64 data
      } | null;
    }[]
  ) => {
    try {
      return Promise.all(
        archivos
          ?.filter((archivo) => !archivosEliminados.includes(archivo.id || ""))
          .map(async (archivo, index) => {
            try {
              console.log(
                `Procesando archivo ${index + 1}/${archivos.length}: ${
                  archivo.file?.filename || "sin nombre"
                }`
              );

              if (archivo.file && "data" in archivo.file) {
                const base64Data =
                  (archivo.file as any).data.split(",")[1] ||
                  (archivo.file as any).data;

                // Crear un timeout para el procesamiento de cada archivo
                // Aumentar timeout para archivos grandes en móviles
                const isMobile =
                  /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(
                    navigator.userAgent ||
                      navigator.vendor ||
                      (window as any).opera
                  ) ||
                  "ontouchstart" in window ||
                  navigator.maxTouchPoints > 0 ||
                  (window as any).orientation !== undefined;

                const fileTimeoutMs = isMobile ? 20000 : 15000; // 20s en móvil, 15s en desktop

                const timeoutPromise = new Promise((_, reject) => {
                  setTimeout(
                    () =>
                      reject(
                        new Error(
                          `Timeout procesando archivo ${archivo.file?.filename}`
                        )
                      ),
                    fileTimeoutMs
                  );
                });

                const processPromise = (async () => {
                  const byteCharacters = atob(base64Data);
                  const byteArrays = [];

                  for (
                    let offset = 0;
                    offset < byteCharacters.length;
                    offset += 512
                  ) {
                    const slice = byteCharacters.slice(offset, offset + 512);
                    const byteNumbers = new Array(slice.length);

                    for (let i = 0; i < slice.length; i++) {
                      byteNumbers[i] = slice.charCodeAt(i);
                    }

                    const byteArray = new Uint8Array(byteNumbers);
                    byteArrays.push(byteArray);
                  }

                  const blob = new Blob(byteArrays, {
                    type: (archivo.file as any).mimetype,
                  });
                  const file = new File(
                    [blob],
                    (archivo.file as any).filename,
                    {
                      type: (archivo.file as any).mimetype,
                    }
                  );

                  return {
                    id: archivo.id,
                    tipo: archivo.tipo || "documento",
                    file: Promise.resolve({
                      filename: file.name,
                      mimetype: file.type,
                      encoding: "binary",
                      createReadStream: () =>
                        file.stream() as unknown as NodeJS.ReadableStream,
                    }),
                  };
                })();

                return await Promise.race([processPromise, timeoutPromise]);
              }

              return {
                id: archivo.id,
                tipo: archivo.tipo || "documento",
                file: null,
              };
            } catch (error) {
              console.error(
                `Error procesando archivo ${archivo.file?.filename}:`,
                error
              );
              throw new Error(
                `Error procesando archivo ${
                  archivo.file?.filename || "sin nombre"
                }: ${
                  error instanceof Error ? error.message : "Error desconocido"
                }`
              );
            }
          }) || []
      );
    } catch (error: any) {
      throw new Error(`Error procesando archivos: ${error.message}`);
    }
  };

  const sincronizarInforme = async (reporteSalida: ReporteSalidaLocal) => {
    console.log("=== INICIO SINCRONIZACIÓN SALIDA ===");
    console.log(`ID del informe: ${reporteSalida.id}`);
    console.log(`Estado actual: ${reporteSalida.estado}`);
    console.log(`Usuario: ${user?.id || "No autenticado"}`);

    if (!user) {
      console.log("ERROR: Usuario no autenticado");
      toast.error("Debe iniciar sesión para sincronizar informes");
      router.push("/login");
      return;
    }

    if (reporteSalida.estado === "sincronizado") {
      console.log("ERROR: Informe ya sincronizado");
      toast.error("Este informe ya está sincronizado");
      return;
    }

    // Verificar conexión a internet antes de iniciar
    if (!navigator.onLine) {
      console.log("ERROR: Sin conexión a internet");
      toast.error(
        "No hay conexión a internet. Verifique su conexión e intente nuevamente."
      );
      return;
    }

    console.log("Verificando conectividad con el servidor...");
    // Verificación adicional de conectividad
    try {
      const response = await fetch("/api/health", {
        method: "HEAD",
        cache: "no-cache",
        signal: AbortSignal.timeout(5000), // 5 segundos timeout
      });
      if (!response.ok) {
        throw new Error("Servidor no disponible");
      }
      console.log("✓ Conectividad verificada");
    } catch (error) {
      console.log("ERROR: No se puede conectar al servidor:", error);
      toast.error(
        "No se puede conectar al servidor. Verifique su conexión a internet."
      );
      return;
    }

    console.log("Configurando estado de loading...");
    setLoadingSincronizacion((prev) => {
      const newSet = new Set(prev);
      newSet.add(reporteSalida.id);
      return newSet;
    });

    // Limpiar mensajes anteriores para este informe
    setMensajesSincronizacion((prev) => {
      const newMap = new Map(prev);
      newMap.delete(reporteSalida.id);
      return newMap;
    });

    // Crear un timeout general para toda la operación
    // Calcular timeout dinámico basado en el número de archivos
    const totalArchivos =
      (reporteSalida.data.imagenes?.length || 0) +
      (reporteSalida.data.imagenes_sustento?.length || 0) +
      (reporteSalida.data.foto_equipo ? 1 : 0);

    console.log(`Total de archivos a procesar: ${totalArchivos}`);

    // Timeouts más conservadores para evitar problemas en móviles
    const fileSizeMB = 2; // Tamaño estimado por archivo (sin compresión adicional)
    const totalSizeMB = totalArchivos * fileSizeMB;
    const timeoutPerMB = 5000; // 5 segundos por MB (más conservador)
    const baseTimeout = 60000; // 60 segundos base (más conservador)
    let operationTimeoutMs = Math.max(baseTimeout, totalSizeMB * timeoutPerMB);

    // Ajustar timeout para móviles con conexiones lentas
    const isMobile =
      /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(
        navigator.userAgent || navigator.vendor || (window as any).opera
      ) ||
      "ontouchstart" in window ||
      navigator.maxTouchPoints > 0 ||
      (window as any).orientation !== undefined;

    if (isMobile) {
      // En móviles, aumentar el timeout un 25% adicional (más conservador)
      operationTimeoutMs = Math.round(operationTimeoutMs * 1.25);
      console.log(
        `Timeout de operación ajustado para móvil: ${operationTimeoutMs}ms`
      );
    }

    console.log(
      `Timeout de operación configurado: ${operationTimeoutMs}ms para ${totalArchivos} archivos (${totalSizeMB}MB total)`
    );

    const operationTimeout = setTimeout(() => {
      console.log("⚠️ TIMEOUT: La operación tardó demasiado tiempo");
      setLoadingSincronizacion((prev) => {
        const newSet = new Set(prev);
        newSet.delete(reporteSalida.id);
        return newSet;
      });

      // Detectar móvil en el timeout para mostrar mensaje apropiado
      const isMobileInTimeout =
        /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(
          navigator.userAgent || navigator.vendor || (window as any).opera
        ) ||
        "ontouchstart" in window ||
        navigator.maxTouchPoints > 0 ||
        (window as any).orientation !== undefined;

      const timeoutMessage = isMobileInTimeout
        ? "La sincronización tardó demasiado tiempo en móvil. Intente con menos archivos o mejor conexión."
        : "La operación tardó demasiado tiempo. Verifique su conexión a internet.";

      setMensajesSincronizacion((prev) => {
        const newMap = new Map(prev);
        newMap.set(reporteSalida.id, {
          messageError: timeoutMessage,
          timestamp: Date.now(),
        });
        return newMap;
      });

      toast.error(timeoutMessage);
    }, operationTimeoutMs);

    try {
      console.log("Iniciando validación del informe de salida...");
      validarInformeSalida(reporteSalida.data);
      console.log("✓ Validación completada");

      console.log("Procesando archivos...");
      // Procesar archivos sin compresión adicional
      let imagenes = await archivosFiltrados(reporteSalida.data.imagenes);
      let imagenesSustento = await archivosFiltrados(
        reporteSalida.data.imagenes_sustento
      );

      console.log(`Imágenes procesadas: ${imagenes.length}`);
      console.log(
        `Imágenes de sustento procesadas: ${imagenesSustento.length}`
      );

      console.log("Preparando datos para envío...");
      const salidaCombustibleParams = {
        user_id: reporteSalida.data.user_id,
        reportante_id: reporteSalida.data.reportante_id,
        combustible_id: reporteSalida.data.combustible_id,
        cantidad_galones: reporteSalida.data.cantidad_galones,
        notas: reporteSalida.data.notas,
        imagenes: imagenes,
        fecha_inicio: new Date(
          reporteSalida?.fecha_inicio || reporteSalida.fecha
        ).toISOString(),
        fecha_fin: new Date(
          reporteSalida?.fecha_fin || reporteSalida.fecha
        ).toISOString(),
        horometro: reporteSalida.data?.horometro || null,
        responsable_id: reporteSalida.data.responsable_id,
        personal_id: reporteSalida.data.personal_id,
        tanqueo_id: reporteSalida.data.tanqueo_id,
        ...(reporteSalida.data.recurso_activo_fijo_id
          ? {
              recurso_activo_fijo_id: reporteSalida.data.recurso_activo_fijo_id,
            }
          : {}),
        ...(reporteSalida.data.maquinaria_id
          ? { maquinaria_id: reporteSalida.data.maquinaria_id }
          : {}),
        tipo_equipo: reporteSalida.data.tipo_equipo,
        obra_id: reporteSalida.data.obra_id,
        ...(reporteSalida.data.nombre_equipo_nuevo
          ? { nombre_equipo_nuevo: reporteSalida.data.nombre_equipo_nuevo }
          : {}),
        imagenes_sustento: imagenesSustento,
        foto_equipo: reporteSalida.data.foto_equipo || null,
      };

      console.log("Enviando datos al servidor...");
      const resultado = await createReporteSalidaCombustible(
        salidaCombustibleParams as SalidaCombustibleInput
      );

      console.log("Respuesta del servidor recibida:", resultado);

      if (!resultado) {
        throw new Error("No se recibió respuesta del servidor");
      }

      // Limpiar timeout ya que la operación fue exitosa
      clearTimeout(operationTimeout);

      console.log("Actualizando estado local...");
      // Obtener el estado más reciente de la base de datos antes de actualizar
      const reportesActuales = await getItems<ReporteSalidaLocal>(
        DBStore.REPORTES_SALIDA
      );

      const nuevosInformes = reportesActuales.map((r: ReporteSalidaLocal) =>
        r.id === reporteSalida.id
          ? { ...r, estado: "sincronizado" as const }
          : r
      );

      await saveItems(DBStore.REPORTES_SALIDA, nuevosInformes);
      setReportesSalida(
        nuevosInformes.sort((a, b) => (b.codigo || 0) - (a.codigo || 0))
      );
      setArchivosEliminados([]);

      // Guardar mensaje de éxito
      setMensajesSincronizacion((prev) => {
        const newMap = new Map(prev);
        newMap.set(reporteSalida.id, {
          messageSuccess: "Informe sincronizado correctamente",
          timestamp: Date.now(),
        });
        return newMap;
      });

      console.log("=== SINCRONIZACIÓN COMPLETADA EXITOSAMENTE ===");
      toast.success("Informe sincronizado correctamente");
    } catch (error) {
      // Limpiar timeout
      clearTimeout(operationTimeout);

      console.error("=== ERROR EN SINCRONIZACIÓN ===");
      console.error(`ID del informe: ${reporteSalida.id}`);
      console.error(
        `Tipo de error: ${
          error instanceof Error ? error.constructor.name : typeof error
        }`
      );
      console.error(
        `Mensaje de error: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
      console.error(`Stack trace:`, error);

      const errorMessage =
        error instanceof Error
          ? error.message
          : "Error al sincronizar el informe";

      // Guardar mensaje de error
      setMensajesSincronizacion((prev) => {
        const newMap = new Map(prev);
        newMap.set(reporteSalida.id, {
          messageError: errorMessage,
          timestamp: Date.now(),
        });
        return newMap;
      });

      toast.error(errorMessage);
    } finally {
      console.log("=== LIMPIANDO ESTADO DE SINCRONIZACIÓN ===");
      console.log(`ID del informe: ${reporteSalida.id}`);
      setLoadingSincronizacion((prev) => {
        const newSet = new Set(prev);
        newSet.delete(reporteSalida.id);
        return newSet;
      });
      console.log("Estado de sincronización limpiado");
    }
  };

  const getLoadingSincronizacion = (id: string) => {
    if (loadingSincronizacion.has(id)) return true;
    return false;
  };

  // No renderizar hasta que esté en el cliente
  if (!isClient) {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-gray-900 text-white">
        <div className="max-w-md mx-auto p-3">
          {/* Header */}
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-3 mb-3 flex items-center justify-between shadow-sm hover:shadow-md transition-all duration-300">
            <div className="flex items-center gap-1">
              <div className="bg-gray-800 px-2 py-0.5 rounded-md text-red-500 font-bold">
                <ClipboardDocumentListIcon className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-semibold text-white">
                  Reportes de Salida Guardados
                </span>
              </div>
            </div>
            <Link href="/panel" className="bg-gray-800 p-1.5 rounded-md">
              <HomeIcon className="w-4 h-4 text-gray-300" />
            </Link>
          </div>

          {isLoading ? (
            <div className="flex justify-center items-center h-64">
              <LoadingSpinner size="lg" />
            </div>
          ) : reportesSalida.length === 0 ? (
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 text-center">
              <p className="text-gray-400 text-xs">No hay informes guardados</p>
            </div>
          ) : (
            <div className="space-y-2">
              {reportesSalida.map((reporteSalida) => (
                <div
                  key={reporteSalida.id}
                  className="bg-gray-800 border border-gray-800 rounded-lg p-3 shadow-sm hover:shadow-md transition-all duration-300"
                >
                  <div className="flex flex-col space-y-2">
                    <div className="flex justify-between items-start">
                      <div>
                        {/* codigo de salida de combustible */}
                        <div className="inline-flex items-center bg-gradient-to-r from-gray-800 to-gray-900 px-2 py-1 rounded-lg shadow-lg border border-gray-700/50 backdrop-blur-sm mb-2">
                          <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse mr-1.5"></div>
                          <span className="text-xs font-bold text-gray-200 tracking-wider">
                            {reporteSalida.codigo
                              ? "RS" +
                                String(reporteSalida.codigo).padStart(3, "0")
                              : reporteSalida.id || "RSXXX"}
                          </span>
                        </div>

                        <h3 className="text-xs font-medium text-white">
                          {reporteSalida?.equipo
                            ? reporteSalida.equipo.nombre
                            : reporteSalida.equipo_nuevo}
                        </h3>

                        <p className="text-xs text-gray-400">
                          {reporteSalida.reportante?.nombres}{" "}
                          {reporteSalida.reportante?.apellidos}
                        </p>

                        <p className="text-xs text-gray-400">
                          {new Date(reporteSalida.fecha).toLocaleString()}
                        </p>

                        <p className="text-xs text-gray-400">
                          {reporteSalida.combustible.nombre}:{" "}
                          {reporteSalida.cantidad_galones} galones
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-medium rounded-md ${
                          reporteSalida.estado === "sincronizado"
                            ? "bg-emerald-900/50 text-emerald-400 border border-emerald-800"
                            : reporteSalida.estado === "error"
                            ? "bg-red-900/50 text-red-400 border border-red-800"
                            : "bg-yellow-900/50 text-yellow-400 border border-yellow-800"
                        }`}
                      >
                        {reporteSalida.estado === "sincronizado"
                          ? "Sincronizado"
                          : reporteSalida.estado === "error"
                          ? "Error"
                          : "Pendiente"}
                      </span>
                    </div>

                    <p className="text-xs text-gray-400 line-clamp-2">
                      {reporteSalida.notas}
                    </p>

                    {/* Mensajes de sincronización */}
                    {mensajesSincronizacion.has(reporteSalida.id) && (
                      <div className="mt-2">
                        {mensajesSincronizacion.get(reporteSalida.id)
                          ?.messageSuccess && (
                          <div className="bg-emerald-900/20 border border-emerald-800/50 rounded-md p-2">
                            <p className="text-xs text-emerald-400">
                              ✓{" "}
                              {
                                mensajesSincronizacion.get(reporteSalida.id)
                                  ?.messageSuccess
                              }
                            </p>
                          </div>
                        )}
                        {mensajesSincronizacion.get(reporteSalida.id)
                          ?.messageError && (
                          <div className="bg-red-900/20 border border-red-800/50 rounded-md p-2">
                            <p className="text-xs text-red-400">
                              ✗{" "}
                              {
                                mensajesSincronizacion.get(reporteSalida.id)
                                  ?.messageError
                              }
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex justify-end gap-1.5">
                      {reporteSalida.estado !== "sincronizado" && (
                        <Button
                          variant="info"
                          light
                          size="sm"
                          onClick={() => editarInforme(reporteSalida)}
                          className="flex items-center gap-1 bg-gray-900 text-gray-300 hover:bg-gray-700 text-xs px-2 py-1 cursor-pointer"
                        >
                          <PencilIcon className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </Button>
                      )}
                      {reporteSalida.estado === "pendiente" && (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => sincronizarInforme(reporteSalida)}
                          disabled={
                            !user || getLoadingSincronizacion(reporteSalida.id)
                          }
                          className="flex items-center gap-1 bg-red-600 hover:bg-red-700 text-white text-xs px-2 py-1 cursor-pointer"
                        >
                          {getLoadingSincronizacion(reporteSalida.id) ? (
                            <>
                              <LoadingSpinner size="sm" />
                              <span>Sincronizando...</span>
                            </>
                          ) : !user ? (
                            <>
                              <span>Iniciar sesión para sincronizar</span>
                            </>
                          ) : (
                            <>
                              <ArrowPathIcon className="w-3.5 h-3.5" />
                              <span>Sincronizar</span>
                            </>
                          )}
                        </Button>
                      )}
                      <Button
                        variant="danger"
                        light
                        size="sm"
                        onClick={() => eliminarInforme(reporteSalida.id)}
                        className="p-1.5 bg-gray-900 text-red-400 hover:bg-gray-700 cursor-pointer"
                      >
                        <TrashIcon className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <SyncDebugger />
    </ErrorBoundary>
  );
}
