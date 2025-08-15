"use client";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import {
  ArrowPathIcon,
  HomeIcon,
  TrashIcon,
  PencilIcon,
  XMarkIcon,
  ClipboardDocumentListIcon,
} from "@heroicons/react/24/outline";
import Link from "next/link";
import Button from "@/components/ui/button";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  DBStore,
  deleteReportesKimbo,
  getItems,
  saveItems,
} from "@/lib/db/indexedDB";
import { KimboData, KimboImagen } from "../kimbo/kimbo.type";
import { useSincronizarKimbo } from "./useSincronizarKimbo";
import ErrorBoundary from "@/components/common/ErrorBoundary";
import SyncDebugger from "@/components/debug/SyncDebugger";

export default function ListaSalidaPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [reportesKimbo, setReportesKimbo] = useState<KimboData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isClient, setIsClient] = useState(false);
  const [sincronizando, setSincronizando] = useState<string | null>(null);
  const [archivosEliminados, setArchivosEliminados] = useState<string[]>([]);
  const [selectedImage, setSelectedImage] = useState<{
    src: string;
    filename: string;
  } | null>(null);
  const { createReporteKimbo } = useSincronizarKimbo();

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
        let hasChanges = false;
        
        // Limpiar mensajes que tengan más de 6 segundos
        for (const [key, value] of newMap.entries()) {
          if (currentTime - value.timestamp > 6000) {
            newMap.delete(key);
            hasChanges = true;
          }
        }
        
        // Solo retornar nuevo Map si hubo cambios
        return hasChanges ? newMap : prev;
      });
    }, 5000); // Cambiar de 1 segundo a 5 segundos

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

      const reportes = await getItems<KimboData>(DBStore.REPORTES_KIMBO);

      setReportesKimbo(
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
      await deleteReportesKimbo(id);
      await cargarInformesLocales();
      toast.success("Informe eliminado correctamente");
    } catch (error) {
      console.error("Error al eliminar informe:", error);
      toast.error("Error al eliminar el informe");
    }
  };

  const editarInforme = (informe: KimboData) => {
    router.push(`/kimbo?edit=${informe.id}`);
  };

  const openImageModal = (image: { data: string; filename: string }) => {
    setSelectedImage({ src: image.data, filename: image.filename });
  };

  const closeImageModal = () => {
    setSelectedImage(null);
  };

  // Función para convertir KimboImagen a File con timeout
  const convertKimboImagenToFile = async (
    kimboImagen: KimboImagen
  ): Promise<File> => {
    try {
      console.log(`Convirtiendo imagen: ${kimboImagen.filename}`);

      // Crear un timeout para el procesamiento de cada imagen
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(
          () =>
            reject(
              new Error(`Timeout procesando imagen ${kimboImagen.filename}`)
            ),
          10000
        );
      });

      const processPromise = (async (): Promise<File> => {
        // Limpiar el base64 de espacios y caracteres extra
        let cleanBase64 = kimboImagen.data.replace(/\s/g, "");

        // Si no tiene el prefijo data:, agregarlo
        if (!cleanBase64.startsWith("data:")) {
          const mimeType = kimboImagen.mimetype || "image/jpeg";
          cleanBase64 = `data:${mimeType};base64,${cleanBase64}`;
        }

        // Convertir base64 a blob
        const response = await fetch(cleanBase64);
        if (!response.ok) {
          throw new Error(`Error al procesar imagen: ${response.status}`);
        }
        const blob = await response.blob();

        // Crear archivo
        const file = new File([blob], kimboImagen.filename, {
          type: kimboImagen.mimetype || "image/jpeg",
        });

        return file;
      })();

      return await Promise.race([processPromise, timeoutPromise]);
    } catch (error) {
      console.error(
        `Error al convertir imagen ${kimboImagen.filename}:`,
        error
      );
      throw new Error(
        `Error al procesar la imagen ${kimboImagen.filename}: ${
          error instanceof Error ? error.message : "Error desconocido"
        }`
      );
    }
  };

  const validarReporteKimbo = (reporteKimbo: KimboData) => {
    try {
      if (!reporteKimbo.data.reportante_id) {
        throw new Error("El reportante es requerido");
      }

      if (!reporteKimbo.data.usuario_id) {
        throw new Error("El usuario es requerido");
      }

      if (!reporteKimbo.data.nivel_kimbo) {
        throw new Error("El nivel de kimbo es requerido");
      }

      if (!reporteKimbo.fecha_fin) {
        throw new Error("Las imágenes son requeridas");
      }

      if (!reporteKimbo.fecha_inicio) {
        throw new Error("La fecha de inicio es requerida");
      }

      if (reporteKimbo.data.imagenes.length === 0) {
        throw new Error("Debe incluir al menos una imagen");
      }
    } catch (error: any) {
      throw new Error(error.message);
    }
  };

  const sincronizarInforme = async (reporteKimbo: KimboData) => {
    console.log("=== INICIO SINCRONIZACIÓN KIMBO ===");
    console.log(`ID del informe: ${reporteKimbo.id}`);
    console.log(`Estado actual: ${reporteKimbo.estado}`);
    console.log(`Usuario: ${user?.id || "No autenticado"}`);

    if (!user) {
      console.log("ERROR: Usuario no autenticado");
      toast.error("Debe iniciar sesión para sincronizar informes");
      router.push("/login");
      return;
    }

    if (reporteKimbo.estado === "sincronizado") {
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
      newSet.add(reporteKimbo.id);
      return newSet;
    });

    // Limpiar mensajes anteriores para este informe
    setMensajesSincronizacion((prev) => {
      const newMap = new Map(prev);
      newMap.delete(reporteKimbo.id);
      return newMap;
    });

    // Crear un timeout general para toda la operación
    // Calcular timeout dinámico basado en el número de archivos
    const totalArchivos = reporteKimbo.data.imagenes?.length || 0;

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
        newSet.delete(reporteKimbo.id);
        return newSet;
      });

      setMensajesSincronizacion((prev) => {
        const newMap = new Map(prev);
        newMap.set(reporteKimbo.id, {
          messageError:
            "La operación tardó demasiado tiempo. Verifique su conexión a internet.",
          timestamp: Date.now(),
        });
        return newMap;
      });

      toast.error(
        "La sincronización tardó demasiado tiempo. Verifique su conexión a internet."
      );
    }, operationTimeoutMs);

    try {
      console.log("Iniciando validación del informe de kimbo...");
      validarReporteKimbo(reporteKimbo);
      console.log("✓ Validación completada");

      console.log("Procesando archivos...");
      // Procesar archivos sin compresión adicional
      let imagenes = await Promise.all(
        reporteKimbo.data.imagenes.map(async (imagen, index) => {
          console.log(
            `Procesando imagen ${index + 1}/${
              reporteKimbo.data.imagenes.length
            }: ${imagen.filename}`
          );
          return await convertKimboImagenToFile(imagen);
        })
      );

      console.log(`Imágenes procesadas: ${imagenes.length}`);

      console.log("Preparando datos para envío...");
      const kimboParams = {
        reportante_id: reporteKimbo.data.reportante_id,
        usuario_id: reporteKimbo.data.usuario_id,
        nivel_kimbo: reporteKimbo.data.nivel_kimbo,
        estado: reporteKimbo.estado,
        fecha_inicio: new Date(
          reporteKimbo?.fecha_inicio || reporteKimbo.fecha_inicio
        ).toISOString(),
        fecha_fin: new Date(
          reporteKimbo?.fecha_fin || reporteKimbo.fecha_fin
        ).toISOString(),
        imagenes: imagenes,
        obra_id: reporteKimbo.data.obra_id,
      };

      console.log("Enviando datos al servidor...");
      const resultado = await createReporteKimbo(kimboParams);

      console.log("Respuesta del servidor recibida:", resultado);

      if (!resultado || !resultado.status) {
        throw new Error("No se recibió respuesta válida del servidor");
      }

      // Limpiar timeout ya que la operación fue exitosa
      clearTimeout(operationTimeout);

      console.log("Actualizando estado local...");
      // Obtener el estado más reciente de la base de datos antes de actualizar
      const reportesActuales = await getItems<KimboData>(
        DBStore.REPORTES_KIMBO
      );

      const nuevosInformes = reportesActuales.map((r: KimboData) =>
        r.id === reporteKimbo.id ? { ...r, estado: "sincronizado" as const } : r
      );

      await saveItems(DBStore.REPORTES_KIMBO, nuevosInformes);
      setReportesKimbo(
        nuevosInformes.sort((a, b) => (b.codigo || 0) - (a.codigo || 0))
      );
      setArchivosEliminados([]);

      // Guardar mensaje de éxito
      setMensajesSincronizacion((prev) => {
        const newMap = new Map(prev);
        newMap.set(reporteKimbo.id, {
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
      console.error(`ID del informe: ${reporteKimbo.id}`);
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
        newMap.set(reporteKimbo.id, {
          messageError: errorMessage,
          timestamp: Date.now(),
        });
        return newMap;
      });

      toast.error(errorMessage);
    } finally {
      console.log("=== LIMPIANDO ESTADO DE SINCRONIZACIÓN ===");
      console.log(`ID del informe: ${reporteKimbo.id}`);
      setLoadingSincronizacion((prev) => {
        const newSet = new Set(prev);
        newSet.delete(reporteKimbo.id);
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
                <ClipboardDocumentListIcon className="h-5 w-5 text-blue-500" />
              </div>
              <div>
                <span className="text-xs font-semibold text-white">
                  Reportes de Kimbo Guardados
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
          ) : reportesKimbo.length === 0 ? (
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 text-center">
              <p className="text-gray-400 text-xs">No hay informes guardados</p>
            </div>
          ) : (
            <div className="space-y-2">
              {reportesKimbo.map((reporteKimbo) => (
                <div
                  key={reporteKimbo.id}
                  className="bg-gray-800 border border-gray-800 rounded-lg p-3 shadow-sm hover:shadow-md transition-all duration-300"
                >
                  <div className="flex flex-col space-y-2">
                    <div className="flex justify-between items-start">
                      <div>
                        {/* codigo de kimbo */}
                        <div className="inline-flex items-center bg-gradient-to-r from-gray-800 to-gray-900 px-2 py-1 rounded-lg shadow-lg border border-gray-700/50 backdrop-blur-sm mb-2">
                          <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse mr-1.5"></div>
                          <span className="text-xs font-bold text-gray-200 tracking-wider">
                            {reporteKimbo.codigo
                              ? "RK" +
                                String(reporteKimbo.codigo).padStart(3, "0")
                              : reporteKimbo.id || "RSXXX"}
                          </span>
                        </div>

                        {/* Datos Del Reportante */}
                        <h3 className="text-xs font-medium text-white">
                          {reporteKimbo.reportante?.nombres}{" "}
                          {reporteKimbo.reportante?.apellidos}
                        </h3>

                        {/* Fecha */}
                        <p className="text-xs text-gray-400">
                          {new Date(reporteKimbo.fecha_fin).toLocaleString()}
                        </p>

                        {/* Obra */}
                        <p className="text-xs text-gray-400">
                          Obra: {reporteKimbo.obra?.nombre}
                        </p>

                        {/* Nivel de kimbo */}
                        <p className="text-xs text-gray-400">
                          Nivel de kimbo: {reporteKimbo.data.nivel_kimbo} cm
                        </p>
                      </div>
                      {/* Estado */}
                      <span
                        className={`px-2 py-0.5 text-[10px] font-medium rounded-md ${
                          reporteKimbo.estado === "sincronizado"
                            ? "bg-emerald-900/50 text-emerald-400 border border-emerald-800"
                            : reporteKimbo.estado === "error"
                            ? "bg-red-900/50 text-red-400 border border-red-800"
                            : "bg-yellow-900/50 text-yellow-400 border border-yellow-800"
                        }`}
                      >
                        {reporteKimbo.estado === "sincronizado"
                          ? "Sincronizado"
                          : reporteKimbo.estado === "error"
                          ? "Error"
                          : "Pendiente"}
                      </span>
                    </div>

                    {/* Imagenes del Kimbo */}
                    {reporteKimbo.data.imagenes &&
                      reporteKimbo.data.imagenes.length > 0 && (
                        <div className="mt-2">
                          <p className="text-xs text-gray-400 mb-2">
                            Imágenes del Kimbo:
                          </p>
                          <div className="flex flex-wrap gap-2 items-center">
                            {reporteKimbo.data.imagenes.map((imagen, index) => {
                              let cleanBase64 = (imagen.data || "").replace(
                                /\s/g,
                                ""
                              );
                              const imageSrc = cleanBase64.startsWith("data:")
                                ? cleanBase64
                                : `data:${
                                    imagen.mimetype || "image/jpeg"
                                  };base64,${cleanBase64}`;
                              return (
                                <div
                                  key={index}
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    cursor: "pointer",
                                  }}
                                  onClick={() =>
                                    openImageModal({
                                      data: imageSrc,
                                      filename: imagen.filename,
                                    })
                                  }
                                >
                                  <img
                                    src={imageSrc}
                                    alt={`Imagen ${index + 1} del Kimbo`}
                                    style={{
                                      width: "64px",
                                      height: "64px",
                                      objectFit: "contain",
                                      display: "block",
                                      background: "#fff",
                                      border: "1px solid #eee",
                                      borderRadius: "0.5rem",
                                      marginBottom: "2px",
                                    }}
                                    loading="lazy"
                                    onError={(e) => {
                                      const target =
                                        e.target as HTMLImageElement;
                                      target.style.display = "none";
                                      const parent = target.parentElement;
                                      if (parent) {
                                        parent.innerHTML = `
                                      <div class=\"w-full h-full flex items-center justify-center bg-gray-200\">
                                        <svg class=\"w-6 h-6 text-gray-500\" fill=\"none\" stroke=\"currentColor\" viewBox=\"0 0 24 24\">
                                          <path stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"2\" d=\"M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z\"></path>
                                        </svg>
                                      </div>
                                    `;
                                      }
                                    }}
                                  />
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                    {/* Mensajes de sincronización */}
                    {mensajesSincronizacion.has(reporteKimbo.id) && (
                      <div className="mt-2">
                        {mensajesSincronizacion.get(reporteKimbo.id)
                          ?.messageSuccess && (
                          <div className="bg-emerald-900/20 border border-emerald-800/50 rounded-md p-2">
                            <p className="text-xs text-emerald-400">
                              ✓{" "}
                              {
                                mensajesSincronizacion.get(reporteKimbo.id)
                                  ?.messageSuccess
                              }
                            </p>
                          </div>
                        )}
                        {mensajesSincronizacion.get(reporteKimbo.id)
                          ?.messageError && (
                          <div className="bg-red-900/20 border border-red-800/50 rounded-md p-2">
                            <p className="text-xs text-red-400">
                              ✗{" "}
                              {
                                mensajesSincronizacion.get(reporteKimbo.id)
                                  ?.messageError
                              }
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* botones */}
                    <div className="flex justify-between items-center">
                      {/* boton sincronizar */}
                      <div>
                        {reporteKimbo.estado === "pendiente" && (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => sincronizarInforme(reporteKimbo)}
                            disabled={
                              !user || getLoadingSincronizacion(reporteKimbo.id)
                            }
                            className="flex items-center gap-1 bg-red-600 hover:bg-red-700 text-white text-xs px-2 py-1 cursor-pointer"
                          >
                            {getLoadingSincronizacion(reporteKimbo.id) ? (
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
                      </div>

                      {/* botones de la derecha */}
                      <div className="flex gap-1.5">
                        {/* boton editar */}
                        {reporteKimbo.estado !== "sincronizado" && (
                          <Button
                            variant="info"
                            light
                            size="sm"
                            onClick={() => editarInforme(reporteKimbo)}
                            className="flex items-center gap-1 bg-gray-900 text-gray-300 hover:bg-gray-700 text-xs px-2 py-1 cursor-pointer"
                          >
                            <PencilIcon className="w-3.5 h-3.5" />
                            <span>Editar</span>
                          </Button>
                        )}

                        {/* boton eliminar */}
                        <Button
                          variant="danger"
                          light
                          size="sm"
                          onClick={() => eliminarInforme(reporteKimbo.id)}
                          className="p-1.5 bg-gray-900 text-red-400 hover:bg-gray-700 cursor-pointer"
                        >
                          <TrashIcon className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Modal para mostrar imagen en pantalla completa */}
          {selectedImage && (
            <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
              <div className="relative max-w-full max-h-full">
                <button
                  onClick={closeImageModal}
                  className="absolute -top-12 right-0 bg-gray-800 hover:bg-gray-700 text-white p-2 rounded-full transition-colors duration-200 z-10"
                >
                  <XMarkIcon className="w-6 h-6" />
                </button>
                <div className="bg-gray-900 rounded-lg p-2">
                  <img
                    src={selectedImage.src}
                    alt={selectedImage.filename}
                    className="max-w-full max-h-[80vh] object-contain rounded"
                  />
                  <p className="text-center text-white text-sm mt-2">
                    {selectedImage.filename}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      <SyncDebugger />
    </ErrorBoundary>
  );
}
