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
import {
  DBStore,
  getEmpleados,
  getItems,
  getObras,
  getTanqueosCombustibles,
  getUsuarios,
  saveItems,
  checkDBStatus,
} from "@/lib/db/indexedDB";
import { Obra, Usuario } from "@/types/tipos.types";
import { Combustible } from "@/types/combustible.types";
import { SalidaCombustibleInput } from "../salida/salida.type";
import { useSincronizarSalida } from "./useSincronizarSalida";
import ErrorBoundary from "@/components/common/ErrorBoundary";
import SyncDebugger from "@/components/debug/SyncDebugger";
import { TanqueoCombustible } from "@/types/tanqueoCombustible.types";
import { Empleado } from "@/types/empleado.types";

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

  const [tanqueosCombustibles, setTanqueosCombustibles] = useState<
    TanqueoCombustible[]
  >([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [obras, setObras] = useState<Obra[]>([]);

  const [loadingExport, setLoadingExport] = useState(false);
  const [loadingExportRobusto, setLoadingExportRobusto] = useState(false);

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

      const reportes = await getItems<ReporteSalidaLocal>(
        DBStore.REPORTES_SALIDA
      );

      if (reportes.length > 0) {
        setReportesSalida(
          reportes.sort((a, b) => (b.codigo || 0) - (a.codigo || 0))
        );

        const [
          tanqueosCombustiblesData,
          usuariosData,
          empleadosData,
          obrasData,
        ] = await Promise.all([
          getTanqueosCombustibles().catch(() => []),
          getUsuarios().catch(() => []),
          getEmpleados().catch(() => []),
          getObras().catch(() => []),
        ]);

        if (tanqueosCombustiblesData.length > 0)
          setTanqueosCombustibles(tanqueosCombustiblesData);
        if (usuariosData.length > 0) setUsuarios(usuariosData);
        if (empleadosData.length > 0) setEmpleados(empleadosData);
        if (obrasData.length > 0) setObras(obrasData);
      }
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
  ): File[] => {
    return (
      archivos
        ?.filter((archivo) => !archivosEliminados.includes(archivo.id || ""))
        .map((archivo) => {
          if (archivo.file && "data" in archivo.file) {
            const base64Data =
              (archivo.file as any).data.split(",")[1] ||
              (archivo.file as any).data;
            const byteCharacters = atob(base64Data);
            const byteNumbers = new Array(byteCharacters.length);
            for (let i = 0; i < byteCharacters.length; i++) {
              byteNumbers[i] = byteCharacters.charCodeAt(i);
            }
            const byteArray = new Uint8Array(byteNumbers);
            const blob = new Blob([byteArray], {
              type: (archivo.file as any).mimetype,
            });
            return new File([blob], (archivo.file as any).filename, {
              type: (archivo.file as any).mimetype,
            });
          }
          return null;
        })
        .filter((file): file is File => file !== null) || []
    );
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
      // Procesar archivos en el formato correcto que espera transformToUpload
      let imagenes =
        reporteSalida.data.imagenes?.filter(
          (archivo) => !archivosEliminados.includes(archivo.id || "")
        ) || [];
      let imagenesSustento =
        reporteSalida.data.imagenes_sustento?.filter(
          (archivo) => !archivosEliminados.includes(archivo.id || "")
        ) || [];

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
        salidaCombustibleParams as any
      );

      console.log("Respuesta del servidor recibida:", resultado);

      if (!resultado || !resultado.status) {
        throw new Error(
          resultado?.message || "No se recibió respuesta del servidor"
        );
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

  const exportData = async () => {
    try {
      setLoadingExport(true);
      const dataStr = JSON.stringify(
        reportesSalida.map((reporte) => {
          let autorizado_por = usuarios.find(
            (u) => u.id == reporte.data.responsable_id
          );
          let empleado_recibido = empleados.find(
            (e) => e.id == reporte.data.personal_id
          );
          let obra = obras.find((o) => o.id == reporte.data.obra_id);

          let tanqueo = tanqueosCombustibles.find(
            (t) => t.id == reporte.data.tanqueo_id
          );

          let equipo = reporte.equipo
            ? reporte.equipo.nombre
            : reporte.equipo_nuevo;

          return {
            reportante:
              reporte.reportante.nombres + " " + reporte.reportante.apellidos,
            autorizado_por:
              autorizado_por?.nombres + " " + autorizado_por?.apellidos,
            empleado_recibido:
              empleado_recibido?.nombres + " " + empleado_recibido?.apellidos,
            obra: obra?.nombre,
            combustible: reporte.combustible.nombre,
            tanqueo: tanqueo?.nombre,
            maquinaria: equipo,
            tipo_maquinaria: reporte.data.nombre_equipo_nuevo
              ? "Nuevo"
              : "Existente",
            cantidad_galones: reporte.cantidad_galones,
            horometro: reporte.data.horometro || "",
            foto_equipo: reporte.data?.foto_equipo || "",
            archivos_sustento: reporte.data?.imagenes_sustento || [],
            notas_incidente: reporte.data.notas || "",
            imagenes_incidente: reporte.data?.imagenes || [],
            estado: reporte.estado,
          };
        }),
        null,
        2
      );
      const dataBlob = new Blob([dataStr], {
        type: "application/json",
      });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `reportes-salida-${
        new Date().toISOString().split("T")[0]
      }.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success("Datos exportados correctamente");
    } catch (error) {
      console.error(error);
    } finally {
      setLoadingExport(false);
    }
  };

  // Función para exportar solo datos JSON sin imágenes
  const exportDataJSON = async () => {
    try {
      setLoadingExportRobusto(true);
      
      // Verificar que IndexedDB esté disponible
      if (typeof window === "undefined" || !window.indexedDB) {
        toast.error("IndexedDB no está disponible en este navegador");
        return;
      }

      console.log("Iniciando exportación de datos JSON...");
      
      // Verificar el estado de la base de datos
      try {
        const dbStatus = await checkDBStatus();
        if (!dbStatus) {
          toast.error("La base de datos no está disponible. Intente recargar la página.");
          return;
        }
      } catch (dbError) {
        console.error("Error verificando estado de la base de datos:", dbError);
        toast.error("Error al verificar la base de datos. Intente recargar la página.");
        return;
      }
      
      // Obtener datos directamente desde IndexedDB sin procesar
      const reportesRaw = await getItems<ReporteSalidaLocal>(DBStore.REPORTES_SALIDA);
      console.log("Reportes obtenidos:", reportesRaw.length);
      
      if (reportesRaw.length === 0) {
        toast.error("No hay datos para exportar");
        return;
      }

      // Función auxiliar para obtener valor seguro de un objeto anidado
      const getSafeValue = (obj: any, path: string, defaultValue: any = "") => {
        try {
          return path.split('.').reduce((current, key) => {
            return current && current[key] !== undefined ? current[key] : defaultValue;
          }, obj);
        } catch {
          return defaultValue;
        }
      };

      // Función auxiliar para obtener nombre completo de forma segura
      const getFullName = (person: any) => {
        if (!person) return "No disponible";
        const nombres = getSafeValue(person, 'nombres', '');
        const apellidos = getSafeValue(person, 'apellidos', '');
        return `${nombres} ${apellidos}`.trim() || "No disponible";
      };

      // Función auxiliar para obtener información de referencia
      const getReferenceInfo = (id: string, referenceArray: any[], nameField: string = 'nombre') => {
        if (!id || !referenceArray || referenceArray.length === 0) return "No disponible";
        const item = referenceArray.find(item => item?.id === id);
        return getSafeValue(item, nameField, "No disponible");
      };

      console.log("Procesando datos JSON...");
      const processedData = reportesRaw.map((reporte, index) => {
        try {
          // Extraer información básica de forma segura
          const reportante = getSafeValue(reporte, 'reportante', {});
          const combustible = getSafeValue(reporte, 'combustible', {});
          const data = getSafeValue(reporte, 'data', {});
          const equipo = getSafeValue(reporte, 'equipo', null);

          // Obtener información de referencias de forma segura
          const autorizado_por = getReferenceInfo(
            getSafeValue(data, 'responsable_id'), 
            usuarios, 
            'nombres'
          );
          const empleado_recibido = getReferenceInfo(
            getSafeValue(data, 'personal_id'), 
            empleados, 
            'nombres'
          );
          const obra = getReferenceInfo(
            getSafeValue(data, 'obra_id'), 
            obras, 
            'nombre'
          );
          const tanqueo = getReferenceInfo(
            getSafeValue(data, 'tanqueo_id'), 
            tanqueosCombustibles, 
            'nombre'
          );

          // Determinar información del equipo
          let maquinaria = "No disponible";
          let tipo_maquinaria = "No disponible";
          
          if (equipo && equipo.nombre) {
            maquinaria = equipo.nombre;
            tipo_maquinaria = "Existente";
          } else if (getSafeValue(reporte, 'equipo_nuevo')) {
            maquinaria = getSafeValue(reporte, 'equipo_nuevo');
            tipo_maquinaria = "Nuevo";
          }

          // Construir objeto de datos procesados SIN imágenes
          const processedReport = {
            // Información básica del reporte
            id: getSafeValue(reporte, 'id', ''),
            codigo: getSafeValue(reporte, 'codigo', ''),
            fecha: getSafeValue(reporte, 'fecha', ''),
            estado: getSafeValue(reporte, 'estado', 'pendiente'),
            
            // Información de personas
            reportante: getFullName(reportante),
            autorizado_por: autorizado_por,
            empleado_recibido: empleado_recibido,
            
            // Información de ubicación y recursos
            obra: obra,
            combustible: getSafeValue(combustible, 'nombre', 'No disponible'),
            tanqueo: tanqueo,
            maquinaria: maquinaria,
            tipo_maquinaria: tipo_maquinaria,
            
            // Información de cantidad
            cantidad_galones: getSafeValue(reporte, 'cantidad_galones', 0),
            horometro: getSafeValue(data, 'horometro', ''),
            
            // Información de archivos (solo referencias, no contenido)
            tiene_foto_equipo: !!getSafeValue(data, 'foto_equipo', ''),
            tiene_archivos_sustento: !!(getSafeValue(data, 'imagenes_sustento', []).length > 0),
            tiene_imagenes_incidente: !!(getSafeValue(data, 'imagenes', []).length > 0),
            cantidad_archivos_sustento: getSafeValue(data, 'imagenes_sustento', []).length,
            cantidad_imagenes_incidente: getSafeValue(data, 'imagenes', []).length,
            
            // Información adicional
            notas_incidente: getSafeValue(data, 'notas', ''),
            
            // Datos raw para debugging (sin imágenes)
            datos_raw: {
              reportante_completo: reportante,
              combustible_completo: combustible,
              data_completa: {
                ...data,
                foto_equipo: data.foto_equipo ? '[IMAGEN_OMITIDA]' : '',
                imagenes_sustento: data.imagenes_sustento ? `[${data.imagenes_sustento.length} IMAGENES_OMITIDAS]` : [],
                imagenes: data.imagenes ? `[${data.imagenes.length} IMAGENES_OMITIDAS]` : []
              },
              equipo_completo: equipo
            }
          };

          return processedReport;
        } catch (error) {
          console.error(`Error procesando reporte ${index}:`, error);
          // Retornar un objeto con información mínima en caso de error
          return {
            id: getSafeValue(reporte, 'id', 'Error'),
            codigo: getSafeValue(reporte, 'codigo', 'Error'),
            fecha: getSafeValue(reporte, 'fecha', 'Error'),
            estado: 'error_procesamiento',
            reportante: 'Error en procesamiento',
            autorizado_por: 'Error en procesamiento',
            empleado_recibido: 'Error en procesamiento',
            obra: 'Error en procesamiento',
            combustible: 'Error en procesamiento',
            tanqueo: 'Error en procesamiento',
            maquinaria: 'Error en procesamiento',
            tipo_maquinaria: 'Error en procesamiento',
            cantidad_galones: 0,
            horometro: '',
            tiene_foto_equipo: false,
            tiene_archivos_sustento: false,
            tiene_imagenes_incidente: false,
            cantidad_archivos_sustento: 0,
            cantidad_imagenes_incidente: 0,
            notas_incidente: 'Error en procesamiento de datos',
            datos_raw: { error: 'Error al procesar este reporte' }
          };
        }
      });

      console.log("Datos JSON procesados:", processedData.length);

      // Crear archivo de exportación
      console.log("Creando archivo JSON de exportación...");
      const dataStr = JSON.stringify(processedData, null, 2);
      const dataBlob = new Blob([dataStr], {
        type: "application/json",
      });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `reportes-salida-datos-${
        new Date().toISOString().split("T")[0]
      }.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      console.log("Exportación JSON completada exitosamente");
      toast.success(`Datos JSON exportados correctamente (${processedData.length} registros)`);
    } catch (error) {
      console.error("Error al exportar datos JSON:", error);
      
      // Mostrar información más detallada del error
      let errorMessage = "Error al exportar los datos JSON.";
      
      if (error instanceof Error) {
        errorMessage += ` ${error.message}`;
      }
      
      // Verificar si es un error de IndexedDB
      if (error instanceof DOMException) {
        if (error.name === 'QuotaExceededError') {
          errorMessage = "Error: Espacio insuficiente en el navegador para exportar los datos.";
        } else if (error.name === 'InvalidStateError') {
          errorMessage = "Error: La base de datos no está disponible. Intente recargar la página.";
        } else if (error.name === 'VersionError') {
          errorMessage = "Error: La versión de la base de datos ha cambiado. Intente recargar la página.";
        }
      }
      
      toast.error(errorMessage);
    } finally {
      setLoadingExportRobusto(false);
    }
  };

  // Función para exportar solo imágenes como archivos separados
  const exportImages = async () => {
    try {
      setLoadingExportRobusto(true);
      
      // Verificar que IndexedDB esté disponible
      if (typeof window === "undefined" || !window.indexedDB) {
        toast.error("IndexedDB no está disponible en este navegador");
        return;
      }

      console.log("Iniciando exportación de imágenes...");
      
      // Verificar el estado de la base de datos
      try {
        const dbStatus = await checkDBStatus();
        if (!dbStatus) {
          toast.error("La base de datos no está disponible. Intente recargar la página.");
          return;
        }
      } catch (dbError) {
        console.error("Error verificando estado de la base de datos:", dbError);
        toast.error("Error al verificar la base de datos. Intente recargar la página.");
        return;
      }
      
      // Obtener datos directamente desde IndexedDB sin procesar
      const reportesRaw = await getItems<ReporteSalidaLocal>(DBStore.REPORTES_SALIDA);
      console.log("Reportes obtenidos:", reportesRaw.length);
      
      if (reportesRaw.length === 0) {
        toast.error("No hay datos para exportar");
        return;
      }

      // Función auxiliar para obtener valor seguro de un objeto anidado
      const getSafeValue = (obj: any, path: string, defaultValue: any = "") => {
        try {
          return path.split('.').reduce((current, key) => {
            return current && current[key] !== undefined ? current[key] : defaultValue;
          }, obj);
        } catch {
          return defaultValue;
        }
      };

      // Función para convertir base64 a Blob
      const base64ToBlob = (base64: string, mimeType: string = 'image/jpeg') => {
        try {
          const byteCharacters = atob(base64);
          const byteNumbers = new Array(byteCharacters.length);
          for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
          }
          const byteArray = new Uint8Array(byteNumbers);
          return new Blob([byteArray], { type: mimeType });
        } catch (error) {
          console.error("Error convirtiendo base64 a Blob:", error);
          return null;
        }
      };

      // Función para descargar una imagen
      const downloadImage = (blob: Blob, filename: string) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      };

      console.log("Procesando imágenes...");
      let totalImages = 0;
      let successfulImages = 0;
      let failedImages = 0;

      for (const reporte of reportesRaw) {
        try {
          const data = getSafeValue(reporte, 'data', {});
          const reporteId = getSafeValue(reporte, 'id', 'unknown');
          const fecha = getSafeValue(reporte, 'fecha', 'unknown').split('T')[0];
          
          // Procesar foto del equipo
          const fotoEquipo = getSafeValue(data, 'foto_equipo', '');
          if (fotoEquipo) {
            totalImages++;
            const blob = base64ToBlob(fotoEquipo);
            if (blob) {
              downloadImage(blob, `reporte-${reporteId}-foto-equipo-${fecha}.jpg`);
              successfulImages++;
            } else {
              failedImages++;
            }
          }

          // Procesar archivos de sustento
          const archivosSustento = getSafeValue(data, 'imagenes_sustento', []);
          if (Array.isArray(archivosSustento)) {
            archivosSustento.forEach((archivo: any, index: number) => {
              if (archivo && archivo.data) {
                totalImages++;
                const blob = base64ToBlob(archivo.data, archivo.mimetype || 'image/jpeg');
                if (blob) {
                  downloadImage(blob, `reporte-${reporteId}-sustento-${index + 1}-${fecha}.jpg`);
                  successfulImages++;
                } else {
                  failedImages++;
                }
              }
            });
          }

          // Procesar imágenes de incidente
          const imagenesIncidente = getSafeValue(data, 'imagenes', []);
          if (Array.isArray(imagenesIncidente)) {
            imagenesIncidente.forEach((imagen: any, index: number) => {
              if (imagen && imagen.data) {
                totalImages++;
                const blob = base64ToBlob(imagen.data, imagen.mimetype || 'image/jpeg');
                if (blob) {
                  downloadImage(blob, `reporte-${reporteId}-incidente-${index + 1}-${fecha}.jpg`);
                  successfulImages++;
                } else {
                  failedImages++;
                }
              }
            });
          }

        } catch (error) {
          console.error(`Error procesando imágenes del reporte ${reporte.id}:`, error);
          failedImages++;
        }
      }

      console.log(`Exportación de imágenes completada: ${successfulImages} exitosas, ${failedImages} fallidas de ${totalImages} total`);
      
      if (totalImages === 0) {
        toast.success("No se encontraron imágenes para exportar");
      } else {
        toast.success(`Imágenes exportadas: ${successfulImages} exitosas, ${failedImages} fallidas de ${totalImages} total`);
      }
    } catch (error) {
      console.error("Error al exportar imágenes:", error);
      toast.error("Error al exportar las imágenes. Verifique la consola para más detalles.");
    } finally {
      setLoadingExportRobusto(false);
    }
  };

  // Función para exportar un reporte específico
  const exportReporteEspecifico = async (reporte: ReporteSalidaLocal) => {
    try {
      setLoadingExportRobusto(true);
      
      console.log("Exportando reporte específico:", reporte.id);
      
      // Función auxiliar para obtener valor seguro de un objeto anidado
      const getSafeValue = (obj: any, path: string, defaultValue: any = "") => {
        try {
          return path.split('.').reduce((current, key) => {
            return current && current[key] !== undefined ? current[key] : defaultValue;
          }, obj);
        } catch {
          return defaultValue;
        }
      };

      // Función auxiliar para obtener nombre completo de forma segura
      const getFullName = (person: any) => {
        if (!person) return "No disponible";
        const nombres = getSafeValue(person, 'nombres', '');
        const apellidos = getSafeValue(person, 'apellidos', '');
        return `${nombres} ${apellidos}`.trim() || "No disponible";
      };

      // Función auxiliar para obtener información de referencia
      const getReferenceInfo = (id: string, referenceArray: any[], nameField: string = 'nombre') => {
        if (!id || !referenceArray || referenceArray.length === 0) return "No disponible";
        const item = referenceArray.find(item => item?.id === id);
        return getSafeValue(item, nameField, "No disponible");
      };

      // Extraer información básica de forma segura
      const reportante = getSafeValue(reporte, 'reportante', {});
      const combustible = getSafeValue(reporte, 'combustible', {});
      const data = getSafeValue(reporte, 'data', {});
      const equipo = getSafeValue(reporte, 'equipo', null);

      // Obtener información de referencias de forma segura
      const autorizado_por = getReferenceInfo(
        getSafeValue(data, 'responsable_id'), 
        usuarios, 
        'nombres'
      );
      const empleado_recibido = getReferenceInfo(
        getSafeValue(data, 'personal_id'), 
        empleados, 
        'nombres'
      );
      const obra = getReferenceInfo(
        getSafeValue(data, 'obra_id'), 
        obras, 
        'nombre'
      );
      const tanqueo = getReferenceInfo(
        getSafeValue(data, 'tanqueo_id'), 
        tanqueosCombustibles, 
        'nombre'
      );

      // Determinar información del equipo
      let maquinaria = "No disponible";
      let tipo_maquinaria = "No disponible";
      
      if (equipo && equipo.nombre) {
        maquinaria = equipo.nombre;
        tipo_maquinaria = "Existente";
      } else if (getSafeValue(reporte, 'equipo_nuevo')) {
        maquinaria = getSafeValue(reporte, 'equipo_nuevo');
        tipo_maquinaria = "Nuevo";
      }

      // Construir objeto de datos procesados
      const processedReport = {
        // Información básica del reporte
        id: getSafeValue(reporte, 'id', ''),
        codigo: getSafeValue(reporte, 'codigo', ''),
        fecha: getSafeValue(reporte, 'fecha', ''),
        estado: getSafeValue(reporte, 'estado', 'pendiente'),
        
        // Información de personas
        reportante: getFullName(reportante),
        autorizado_por: autorizado_por,
        empleado_recibido: empleado_recibido,
        
        // Información de ubicación y recursos
        obra: obra,
        combustible: getSafeValue(combustible, 'nombre', 'No disponible'),
        tanqueo: tanqueo,
        maquinaria: maquinaria,
        tipo_maquinaria: tipo_maquinaria,
        
        // Información de cantidad
        cantidad_galones: getSafeValue(reporte, 'cantidad_galones', 0),
        horometro: getSafeValue(data, 'horometro', ''),
        
        // Información de archivos (solo referencias, no contenido)
        tiene_foto_equipo: !!getSafeValue(data, 'foto_equipo', ''),
        tiene_archivos_sustento: !!(getSafeValue(data, 'imagenes_sustento', []).length > 0),
        tiene_imagenes_incidente: !!(getSafeValue(data, 'imagenes', []).length > 0),
        cantidad_archivos_sustento: getSafeValue(data, 'imagenes_sustento', []).length,
        cantidad_imagenes_incidente: getSafeValue(data, 'imagenes', []).length,
        
        // Información adicional
        notas_incidente: getSafeValue(data, 'notas', ''),
        
        // Datos raw para debugging (sin imágenes)
        datos_raw: {
          reportante_completo: reportante,
          combustible_completo: combustible,
          data_completa: {
            ...data,
            foto_equipo: data.foto_equipo ? '[IMAGEN_OMITIDA]' : '',
            imagenes_sustento: data.imagenes_sustento ? `[${data.imagenes_sustento.length} IMAGENES_OMITIDAS]` : [],
            imagenes: data.imagenes ? `[${data.imagenes.length} IMAGENES_OMITIDAS]` : []
          },
          equipo_completo: equipo
        }
      };

      // Crear archivo de exportación
      const dataStr = JSON.stringify(processedReport, null, 2);
      const dataBlob = new Blob([dataStr], {
        type: "application/json",
      });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `reporte-salida-${reporte.id}-${new Date().toISOString().split("T")[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      toast.success(`Reporte ${reporte.id} exportado correctamente`);
    } catch (error) {
      console.error("Error al exportar reporte específico:", error);
      toast.error("Error al exportar el reporte. Verifique la consola para más detalles.");
    } finally {
      setLoadingExportRobusto(false);
    }
  };

  // Función para exportar imágenes de un reporte específico
  const exportImagesReporteEspecifico = async (reporte: ReporteSalidaLocal) => {
    try {
      setLoadingExportRobusto(true);
      
      console.log("Exportando imágenes del reporte específico:", reporte.id);
      
      // Función auxiliar para obtener valor seguro de un objeto anidado
      const getSafeValue = (obj: any, path: string, defaultValue: any = "") => {
        try {
          return path.split('.').reduce((current, key) => {
            return current && current[key] !== undefined ? current[key] : defaultValue;
          }, obj);
        } catch {
          return defaultValue;
        }
      };

      // Función para convertir base64 a Blob
      const base64ToBlob = (base64: string, mimeType: string = 'image/jpeg') => {
        try {
          const byteCharacters = atob(base64);
          const byteNumbers = new Array(byteCharacters.length);
          for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
          }
          const byteArray = new Uint8Array(byteNumbers);
          return new Blob([byteArray], { type: mimeType });
        } catch (error) {
          console.error("Error convirtiendo base64 a Blob:", error);
          return null;
        }
      };

      // Función para descargar una imagen
      const downloadImage = (blob: Blob, filename: string) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      };

      const data = getSafeValue(reporte, 'data', {});
      const reporteId = getSafeValue(reporte, 'id', 'unknown');
      const fecha = getSafeValue(reporte, 'fecha', 'unknown').split('T')[0];
      
      let totalImages = 0;
      let successfulImages = 0;
      let failedImages = 0;

      // Procesar foto del equipo
      const fotoEquipo = getSafeValue(data, 'foto_equipo', '');
      if (fotoEquipo) {
        totalImages++;
        const blob = base64ToBlob(fotoEquipo);
        if (blob) {
          downloadImage(blob, `reporte-${reporteId}-foto-equipo-${fecha}.jpg`);
          successfulImages++;
        } else {
          failedImages++;
        }
      }

      // Procesar archivos de sustento
      const archivosSustento = getSafeValue(data, 'imagenes_sustento', []);
      if (Array.isArray(archivosSustento)) {
        archivosSustento.forEach((archivo: any, index: number) => {
          if (archivo && archivo.data) {
            totalImages++;
            const blob = base64ToBlob(archivo.data, archivo.mimetype || 'image/jpeg');
            if (blob) {
              downloadImage(blob, `reporte-${reporteId}-sustento-${index + 1}-${fecha}.jpg`);
              successfulImages++;
            } else {
              failedImages++;
            }
          }
        });
      }

      // Procesar imágenes de incidente
      const imagenesIncidente = getSafeValue(data, 'imagenes', []);
      if (Array.isArray(imagenesIncidente)) {
        imagenesIncidente.forEach((imagen: any, index: number) => {
          if (imagen && imagen.data) {
            totalImages++;
            const blob = base64ToBlob(imagen.data, imagen.mimetype || 'image/jpeg');
            if (blob) {
              downloadImage(blob, `reporte-${reporteId}-incidente-${index + 1}-${fecha}.jpg`);
              successfulImages++;
            } else {
              failedImages++;
            }
          }
        });
      }

      if (totalImages === 0) {
        toast.success("Este reporte no tiene imágenes para exportar");
      } else {
        toast.success(`Imágenes del reporte ${reporteId} exportadas: ${successfulImages} exitosas, ${failedImages} fallidas de ${totalImages} total`);
      }
    } catch (error) {
      console.error("Error al exportar imágenes del reporte específico:", error);
      toast.error("Error al exportar las imágenes del reporte. Verifique la consola para más detalles.");
    } finally {
      setLoadingExportRobusto(false);
    }
  };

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

          {/* Export Data Buttons */}
          {reportesSalida.length > 0 && (
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-3 mb-3 space-y-2">
              <Button
                variant="primary"
                size="sm"
                disabled={loadingExport}
                onClick={exportData}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs py-2 cursor-pointer"
              >
                {loadingExport ? (
                  <>
                    <LoadingSpinner size="sm" />
                    <span>Exportando...</span>
                  </>
                ) : (
                  "📊 Exportar Data"
                )}
              </Button>
              
              <Button
                variant="primary"
                size="sm"
                disabled={loadingExportRobusto}
                onClick={exportDataJSON}
                className="w-full bg-green-600 hover:bg-green-700 text-white text-xs py-2 cursor-pointer"
              >
                {loadingExportRobusto ? (
                  <>
                    <LoadingSpinner size="sm" />
                    <span>Exportando...</span>
                  </>
                ) : (
                  "📊 Exportar Data JSON"
                )}
              </Button>
              
              <Button
                variant="primary"
                size="sm"
                disabled={loadingExportRobusto}
                onClick={exportImages}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs py-2 cursor-pointer"
              >
                {loadingExportRobusto ? (
                  <>
                    <LoadingSpinner size="sm" />
                    <span>Exportando...</span>
                  </>
                ) : (
                  "🖼️ Exportar Imágenes"
                )}
              </Button>
            </div>
          )}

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
                      
                      <Button
                        variant="info"
                        light
                        size="sm"
                        onClick={() => exportReporteEspecifico(reporteSalida)}
                        disabled={loadingExportRobusto}
                        className="flex items-center gap-1 bg-gray-900 text-gray-300 hover:bg-gray-700 text-xs px-2 py-1 cursor-pointer"
                        title="Exportar datos del reporte"
                      >
                        📊
                      </Button>
                      
                      <Button
                        variant="info"
                        light
                        size="sm"
                        onClick={() => exportImagesReporteEspecifico(reporteSalida)}
                        disabled={loadingExportRobusto}
                        className="flex items-center gap-1 bg-gray-900 text-gray-300 hover:bg-gray-700 text-xs px-2 py-1 cursor-pointer"
                        title="Exportar imágenes del reporte"
                      >
                        🖼️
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
