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
import { IngresoCombustibleInput } from "../ingreso/ingreso.type";
import { useSincronizarIngreso } from "./useSincronizarIngreso";
import ErrorBoundary from "@/components/common/ErrorBoundary";
import SyncDebugger from "@/components/debug/SyncDebugger";

interface ReporteIngresoLocal {
  id: string;
  codigo?: number;
  fecha: string;
  fecha_inicio?: string;
  fecha_fin?: string;
  reportante: Usuario;
  combustible: Combustible;
  cantidad_galones: number;
  notas: string;
  codigo_ordenes_compra: string[];
  estado: "pendiente" | "sincronizado" | "error";
  data: IngresoCombustibleInput;
}

export default function ListaIngresoPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [reportesIngreso, setReportesIngreso] = useState<ReporteIngresoLocal[]>(
    []
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isClient, setIsClient] = useState(false);
  const [sincronizando, setSincronizando] = useState<string | null>(null);
  const [archivosEliminados, setArchivosEliminados] = useState<string[]>([]);
  const { createReporteIngresoCombustible } = useSincronizarIngreso();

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
          if (
            (value.messageSuccess || value.messageError) &&
            currentTime - value.timestamp > 6000
          ) {
            newMap.delete(key);
          }
        }
        return newMap;
      });
    }, 8000);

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

      const reportes = await getItems<ReporteIngresoLocal>(
        DBStore.REPORTES_INGRESO
      );
      setReportesIngreso(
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
      const reportesActuales = await getItems<ReporteIngresoLocal>(
        DBStore.REPORTES_INGRESO
      );

      const nuevosInformes = reportesActuales.filter((r) => r.id !== id);
      await saveItems(DBStore.REPORTES_INGRESO, nuevosInformes);
      setReportesIngreso(
        nuevosInformes.sort((a, b) => (b.codigo || 0) - (a.codigo || 0))
      );
      toast.success("Informe eliminado correctamente");
    } catch (error) {
      console.error("Error al eliminar informe:", error);
      toast.error("Error al eliminar el informe");
    }
  };

  const editarInforme = (informe: ReporteIngresoLocal) => {
    router.push(`/ingreso?edit=${informe.id}`);
  };

  const validarInformeIngreso = (reporteIngreso: ReporteIngresoLocal) => {
    try {
      if (!reporteIngreso.data.obra_id) {
        throw new Error("ID de obra no encontrado");
      }

      if (!reporteIngreso.data.combustible_id) {
        throw new Error("ID de combustible no encontrado");
      }

      if (!reporteIngreso.data.cantidad_galones) {
        throw new Error("La cantidad de galones es requerida");
      }

      if (!reporteIngreso.data.reportante_id) {
        throw new Error("El reportante es requerido");
      }

      if (!reporteIngreso.data.tanqueo_id) {
        throw new Error("El tanque es requerido");
      }

      if (!reporteIngreso.data.user_id) {
        throw new Error("El usuario es requerido");
      }

      if (!reporteIngreso.fecha) {
        throw new Error("La fecha es requerida");
      }

      if (
        !reporteIngreso.data.imagenes ||
        reporteIngreso.data.imagenes.length === 0
      ) {
        throw new Error("Debe incluir al menos una imagen adjunta");
      }
    } catch (error: any) {
      throw new Error(error.message);
    }
  };

  // Convertir los archivos base64 a Promises de File con optimización para móviles
  const archivosFiltrados = async (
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
      // Detectar si es móvil para optimizaciones
      const isMobile =
        /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(
          navigator.userAgent || navigator.vendor || (window as any).opera
        ) ||
        "ontouchstart" in window ||
        navigator.maxTouchPoints > 0;

      // Procesar archivos en lotes para evitar bloquear el UI
      const processBatch = async (batch: any[], batchIndex: number) => {
        console.log(
          `Procesando lote ${batchIndex + 1} con ${batch.length} archivos`
        );

        return Promise.all(
          batch.map(async (archivo, index) => {
            try {
              const globalIndex = batchIndex * 10 + index;
              console.log(
                `Procesando archivo ${globalIndex + 1}/${archivos.length}: ${
                  archivo.file?.filename || "sin nombre"
                }`
              );

              if (archivo.file && "data" in archivo.file) {
                const base64Data =
                  (archivo.file as any).data.split(",")[1] ||
                  (archivo.file as any).data;

                // Timeout más generoso para móviles
                const timeoutMs = isMobile ? 60000 : 30000; // 60s en móvil, 30s en desktop
                const timeoutPromise = new Promise((_, reject) => {
                  setTimeout(
                    () =>
                      reject(
                        new Error(
                          `Timeout procesando archivo ${archivo.file?.filename}`
                        )
                      ),
                    timeoutMs
                  );
                });

                const processPromise = (async () => {
                  // Optimización para móviles: procesar en chunks más pequeños
                  const chunkSize = isMobile ? 256 : 512;
                  const byteCharacters = atob(base64Data);
                  const byteArrays = [];

                  // Procesar en chunks más pequeños en móviles para evitar bloqueos
                  for (
                    let offset = 0;
                    offset < byteCharacters.length;
                    offset += chunkSize
                  ) {
                    const slice = byteCharacters.slice(
                      offset,
                      offset + chunkSize
                    );
                    const byteNumbers = new Array(slice.length);

                    for (let i = 0; i < slice.length; i++) {
                      byteNumbers[i] = slice.charCodeAt(i);
                    }

                    const byteArray = new Uint8Array(byteNumbers);
                    byteArrays.push(byteArray);

                    // En móviles, dar tiempo al UI thread cada 10 chunks
                    if (isMobile && byteArrays.length % 10 === 0) {
                      await new Promise((resolve) => setTimeout(resolve, 1));
                    }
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
          })
        );
      };

      // Filtrar archivos eliminados
      const archivosFiltrados =
        archivos?.filter(
          (archivo) => !archivosEliminados.includes(archivo.id || "")
        ) || [];

      // Procesar en lotes de 10 archivos para evitar bloquear el UI
      const batchSize = isMobile ? 5 : 10; // Lotes más pequeños en móviles
      const batches = [];

      for (let i = 0; i < archivosFiltrados.length; i += batchSize) {
        batches.push(archivosFiltrados.slice(i, i + batchSize));
      }

      // Procesar lotes secuencialmente para evitar sobrecarga
      const results = [];
      for (let i = 0; i < batches.length; i++) {
        const batchResults = await processBatch(batches[i], i);
        results.push(...batchResults);

        // Pausa entre lotes en móviles
        if (isMobile && i < batches.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
      }

      return results;
    } catch (error: any) {
      throw new Error(`Error procesando archivos: ${error.message}`);
    }
  };

  const sincronizarInforme = async (reporteIngreso: ReporteIngresoLocal) => {
    console.log("=== INICIO SINCRONIZACIÓN INGRESO ===");
    console.log(`ID del informe: ${reporteIngreso.id}`);
    console.log(`Estado actual: ${reporteIngreso.estado}`);
    console.log(`Usuario: ${user?.id || "No autenticado"}`);

    if (!user) {
      console.log("ERROR: Usuario no autenticado");
      toast.error("Debe iniciar sesión para sincronizar informes");
      router.push("/login");
      return;
    }

    if (reporteIngreso.estado === "sincronizado") {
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
      newSet.add(reporteIngreso.id);
      return newSet;
    });

    // Limpiar mensajes anteriores para este informe
    setMensajesSincronizacion((prev) => {
      const newMap = new Map(prev);
      newMap.delete(reporteIngreso.id);
      return newMap;
    });

    // Crear un timeout general para toda la operación
    // Calcular timeout dinámico basado en el número de archivos
    const totalArchivos =
      (reporteIngreso.data.documentos?.length || 0) +
      (reporteIngreso.data.imagenes?.length || 0);

    console.log(`Total de archivos a procesar: ${totalArchivos}`);

    // Detectar si es móvil para optimizaciones (igual que listaalmacenaje)
    const isMobile =
      /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(
        navigator.userAgent || navigator.vendor || (window as any).opera
      ) ||
      "ontouchstart" in window ||
      navigator.maxTouchPoints > 0 ||
      (window as any).orientation !== undefined;

    // Timeouts más generosos para evitar problemas de timeout
    const fileSizeMB = 3; // Tamaño estimado por archivo (más realista)
    const totalSizeMB = totalArchivos * fileSizeMB;
    const timeoutPerMB = 8000; // 8 segundos por MB (más generoso)
    const baseTimeout = 120000; // 2 minutos base (más generoso)
    let operationTimeoutMs = Math.max(baseTimeout, totalSizeMB * timeoutPerMB);

    // Para móviles con muchos archivos, aumentar significativamente el timeout
    if (isMobile && totalArchivos > 3) {
      operationTimeoutMs = Math.round(operationTimeoutMs * 2); // Doble tiempo en móviles con muchos archivos
      console.log(
        `Timeout extendido para móvil con muchos archivos: ${operationTimeoutMs}ms`
      );
    }

    // Ajustar timeout para móviles con conexiones lentas

    if (isMobile) {
      // En móviles, aumentar el timeout un 50% adicional (más generoso)
      operationTimeoutMs = Math.round(operationTimeoutMs * 1.5);
      console.log(
        `Timeout de operación ajustado para móvil: ${operationTimeoutMs}ms`
      );
    }

    // Para conexiones muy lentas, agregar tiempo extra
    if (totalArchivos > 5) {
      operationTimeoutMs = Math.round(operationTimeoutMs * 1.3);
      console.log(
        `Timeout extendido para muchos archivos: ${operationTimeoutMs}ms`
      );
    }

    console.log(
      `Timeout de operación configurado: ${operationTimeoutMs}ms (${Math.round(
        operationTimeoutMs / 1000
      )}s) para ${totalArchivos} archivos (${totalSizeMB}MB total)`
    );
    console.log(`Dispositivo móvil: ${isMobile ? "Sí" : "No"}`);
    console.log(
      `Conexión a internet: ${
        navigator.onLine ? "Disponible" : "No disponible"
      }`
    );

    const operationTimeout = setTimeout(() => {
      console.log("⚠️ TIMEOUT: La operación tardó demasiado tiempo");
      setLoadingSincronizacion((prev) => {
        const newSet = new Set(prev);
        newSet.delete(reporteIngreso.id);
        return newSet;
      });

      const timeoutMessage = isMobile
        ? "La sincronización tardó demasiado tiempo en móvil. Intente con menos archivos o mejor conexión."
        : "La operación tardó demasiado tiempo. Verifique su conexión a internet.";

      setMensajesSincronizacion((prev) => {
        const newMap = new Map(prev);
        newMap.set(reporteIngreso.id, {
          messageError: timeoutMessage,
          timestamp: Date.now(),
        });
        return newMap;
      });

      toast.error(timeoutMessage);
    }, operationTimeoutMs);

    try {
      console.log("Iniciando validación del informe de ingreso...");
      validarInformeIngreso(reporteIngreso);
      console.log("✓ Validación completada");

      console.log("Procesando archivos...");
      const startTime = Date.now();

      // Procesar archivos con optimización para móviles
      console.log("Procesando documentos...");
      let documentos = await archivosFiltrados(reporteIngreso.data.documentos);
      console.log("Procesando imágenes...");
      let imagenes = await archivosFiltrados(reporteIngreso.data.imagenes);

      const processingTime = Date.now() - startTime;
      console.log(
        `Documentos procesados: ${documentos.length} en ${processingTime}ms`
      );
      console.log(
        `Imágenes procesadas: ${imagenes.length} en ${processingTime}ms`
      );
      console.log(`Tiempo total de procesamiento: ${processingTime}ms`);

      // Advertencia si el procesamiento fue lento
      if (processingTime > 30000) {
        console.warn(
          "⚠️ Procesamiento lento detectado. Considerar optimizar archivos."
        );
      }

      console.log("Preparando datos para envío...");
      const ingresoCombustibleParams = {
        user_id: reporteIngreso.data.user_id,
        reportante_id: reporteIngreso.data.reportante_id,
        ids_OC: reporteIngreso.data.ids_OC,
        combustible_id: reporteIngreso.data.combustible_id,
        cantidad_galones: reporteIngreso.data.cantidad_galones,
        documentos: documentos,
        imagenes: imagenes,
        fecha_inicio: new Date(
          reporteIngreso?.fecha_inicio || reporteIngreso.fecha
        ).toISOString(),
        fecha_fin: new Date(
          reporteIngreso?.fecha_fin || reporteIngreso.fecha
        ).toISOString(),
        notas: reporteIngreso.data.notas,
        tipo_guia_remision: reporteIngreso.data.tipo_guia_remision || null,
        guia_remision: reporteIngreso.data.guia_remision || null,
        tanqueo_id: reporteIngreso.data.tanqueo_id,
        obra_id: reporteIngreso.data.obra_id,
      };

      console.log("Enviando datos al servidor...");
      const serverStartTime = Date.now();

      // Crear un timeout específico para la llamada al servidor
      const serverTimeout = Math.round(operationTimeoutMs * 0.7); // 70% del timeout total para el servidor
      console.log(
        `Timeout para servidor: ${serverTimeout}ms (${Math.round(
          serverTimeout / 1000
        )}s)`
      );

      const resultado = await Promise.race([
        createReporteIngresoCombustible(
          ingresoCombustibleParams as IngresoCombustibleInput
        ),
        new Promise((_, reject) =>
          setTimeout(
            () => reject(new Error("Timeout en llamada al servidor")),
            serverTimeout
          )
        ),
      ]);

      const serverTime = Date.now() - serverStartTime;
      console.log(`Tiempo de respuesta del servidor: ${serverTime}ms`);

      console.log("Respuesta del servidor recibida:", resultado);

      if (!resultado) {
        throw new Error("No se recibió respuesta del servidor");
      }

      // Limpiar timeout ya que la operación fue exitosa
      clearTimeout(operationTimeout);

      console.log("Actualizando estado local...");
      // Obtener el estado más reciente de la base de datos antes de actualizar
      const reportesActuales = await getItems<ReporteIngresoLocal>(
        DBStore.REPORTES_INGRESO
      );

      const nuevosInformes = reportesActuales.map((r: ReporteIngresoLocal) =>
        r.id === reporteIngreso.id
          ? { ...r, estado: "sincronizado" as const }
          : r
      );

      await saveItems(DBStore.REPORTES_INGRESO, nuevosInformes);
      setReportesIngreso(
        nuevosInformes.sort((a, b) => (b.codigo || 0) - (a.codigo || 0))
      );
      setArchivosEliminados([]);

      // Guardar mensaje de éxito
      setMensajesSincronizacion((prev) => {
        const newMap = new Map(prev);
        newMap.set(reporteIngreso.id, {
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
      console.error(`ID del informe: ${reporteIngreso.id}`);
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
        newMap.set(reporteIngreso.id, {
          messageError: errorMessage,
          timestamp: Date.now(),
        });
        return newMap;
      });

      toast.error(errorMessage);
    } finally {
      console.log("=== LIMPIANDO ESTADO DE SINCRONIZACIÓN ===");
      console.log(`ID del informe: ${reporteIngreso.id}`);
      setLoadingSincronizacion((prev) => {
        const newSet = new Set(prev);
        newSet.delete(reporteIngreso.id);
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
              <div className="bg-gray-800 px-2 py-0.5 rounded-md text-green-500 font-bold">
                <ClipboardDocumentListIcon className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-semibold text-white">
                  Reportes de Ingreso Guardados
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
          ) : reportesIngreso.length === 0 ? (
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 text-center">
              <p className="text-gray-400 text-xs">No hay informes guardados</p>
            </div>
          ) : (
            <div className="space-y-2">
              {reportesIngreso.map((reporteIngreso) => (
                <div
                  key={reporteIngreso.id}
                  className="bg-gray-800 border border-gray-800 rounded-lg p-3 shadow-sm hover:shadow-md transition-all duration-300"
                >
                  <div className="flex flex-col space-y-2">
                    <div className="flex justify-between items-start">
                      <div>
                        {/* codigo de salida de combustible */}
                        <div className="inline-flex items-center bg-gradient-to-r from-gray-800 to-gray-900 px-2 py-1 rounded-lg shadow-lg border border-gray-700/50 backdrop-blur-sm mb-2">
                          <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse mr-1.5"></div>
                          <span className="text-xs font-bold text-gray-200 tracking-wider">
                            {reporteIngreso.codigo
                              ? "RI" +
                                String(reporteIngreso.codigo).padStart(3, "0")
                              : reporteIngreso.id || "RIXXX"}
                          </span>
                        </div>

                        <h3 className="text-xs font-medium text-white">
                          {reporteIngreso.reportante?.nombres}{" "}
                          {reporteIngreso.reportante?.apellidos}
                        </h3>

                        <p className="text-xs text-gray-400">
                          {new Date(reporteIngreso.fecha).toLocaleString()}
                        </p>

                        <p className="text-xs text-gray-400">
                          {reporteIngreso.combustible.nombre}:{" "}
                          {reporteIngreso.cantidad_galones} galones
                        </p>

                        {reporteIngreso.codigo_ordenes_compra &&
                          reporteIngreso.codigo_ordenes_compra?.filter(
                            (oc) => oc !== ""
                          ).length > 0 && (
                            <p className="text-xs text-gray-400">
                              OC:{" "}
                              {reporteIngreso.codigo_ordenes_compra.join(", ")}
                            </p>
                          )}
                      </div>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-medium rounded-md ${
                          reporteIngreso.estado === "sincronizado"
                            ? "bg-emerald-900/50 text-emerald-400 border border-emerald-800"
                            : reporteIngreso.estado === "error"
                            ? "bg-red-900/50 text-red-400 border border-red-800"
                            : "bg-yellow-900/50 text-yellow-400 border border-yellow-800"
                        }`}
                      >
                        {reporteIngreso.estado === "sincronizado"
                          ? "Sincronizado"
                          : reporteIngreso.estado === "error"
                          ? "Error"
                          : "Pendiente"}
                      </span>
                    </div>

                    <p className="text-xs text-gray-400 line-clamp-2">
                      {reporteIngreso.notas}
                    </p>

                    {/* Mensajes de sincronización */}
                    {mensajesSincronizacion.has(reporteIngreso.id) && (
                      <div className="mt-2">
                        {mensajesSincronizacion.get(reporteIngreso.id)
                          ?.messageSuccess && (
                          <div className="bg-emerald-900/20 border border-emerald-800/50 rounded-md p-2">
                            <p className="text-xs text-emerald-400">
                              ✓{" "}
                              {
                                mensajesSincronizacion.get(reporteIngreso.id)
                                  ?.messageSuccess
                              }
                            </p>
                          </div>
                        )}
                        {mensajesSincronizacion.get(reporteIngreso.id)
                          ?.messageError && (
                          <div className="bg-red-900/20 border border-red-800/50 rounded-md p-2">
                            <p className="text-xs text-red-400">
                              ✗{" "}
                              {
                                mensajesSincronizacion.get(reporteIngreso.id)
                                  ?.messageError
                              }
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex justify-end gap-1.5">
                      {reporteIngreso.estado !== "sincronizado" && (
                        <Button
                          variant="info"
                          light
                          size="sm"
                          onClick={() => editarInforme(reporteIngreso)}
                          className="flex items-center gap-1 bg-gray-900 text-gray-300 hover:bg-gray-700 text-xs px-2 py-1 cursor-pointer"
                        >
                          <PencilIcon className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </Button>
                      )}
                      {reporteIngreso.estado === "pendiente" && (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => sincronizarInforme(reporteIngreso)}
                          disabled={
                            !user || getLoadingSincronizacion(reporteIngreso.id)
                          }
                          className="flex items-center gap-1 bg-red-600 hover:bg-red-700 text-white text-xs px-2 py-1 cursor-pointer"
                        >
                          {getLoadingSincronizacion(reporteIngreso.id) ? (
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
                        onClick={() => eliminarInforme(reporteIngreso.id)}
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
