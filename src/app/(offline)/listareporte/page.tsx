"use client";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import {
  ArrowPathIcon,
  HomeIcon,
  TrashIcon,
  PencilIcon,
} from "@heroicons/react/24/outline";
import Link from "next/link";
import Button from "@/components/ui/button";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { useSincronizarReporte } from "./useSincronizarReporte";
import { useRouter } from "next/navigation";
import { ReporteMaquinariaCompletoInput } from "@/types/reporte-maquinaria.types";
import { useAuth } from "@/context/AuthContext";
import { DBStore, getItems, saveItems } from "@/lib/db/indexedDB";

interface ReporteLocal {
  id: string;
  fecha: string;
  maquinaria: {
    nombre: string;
    codigo: string;
  };
  descripcion: string;
  estado: "pendiente" | "sincronizado" | "error";
  data: {
    maquinaria_id: string | { id: string };
    empleado_id?: string | { id: string };
    usuario_id: string | { id: string };
    reporte_tipo_id: string | { id: string };
    fecha: string;
    sistemas_maquinaria?: SistemaMaquinariaFormateado[];
    archivos: Array<{
      id?: string;
      tipo: string;
      url?: string;
      filename?: string;
      file?: {
        data: string;
        mimetype: string;
      };
    }>;
    [key: string]: unknown;
  };
}

interface SistemaMaquinariaFormateado {
  sistema_maquinaria_id: string;
  descripcion: string;
}

export default function ListaReportePage() {
  const router = useRouter();
  const { user } = useAuth();
  const [reportesLocales, setReportesLocales] = useState<ReporteLocal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sincronizando, setSincronizando] = useState<string | null>(null);
  const { createReporteCompleto } = useSincronizarReporte();

  useEffect(() => {
    cargarReportesLocales();
  }, []);

  const cargarReportesLocales = async () => {
    try {
      const reportes = await getItems<ReporteLocal>(DBStore.REPORTES);
      setReportesLocales(reportes);
    } catch (error) {
      console.error("Error al cargar reportes locales:", error);
      toast.error("Error al cargar los reportes guardados");
    } finally {
      setIsLoading(false);
    }
  };

  const eliminarReporte = async (id: string) => {
    try {
      const nuevosReportes = reportesLocales.filter((r) => r.id !== id);
      await saveItems(DBStore.REPORTES, nuevosReportes);
      setReportesLocales(nuevosReportes);
      toast.success("Reporte eliminado correctamente");
    } catch (error) {
      console.error("Error al eliminar reporte:", error);
      toast.error("Error al eliminar el reporte");
    }
  };

  const editarReporte = (reporte: ReporteLocal) => {
    // Redirigir a la página de edición con el ID del reporte
    router.push(`/reporte?edit=${reporte.id}`);
  };

  const sincronizarReporte = async (reporte: ReporteLocal) => {
    if (!user) {
      toast.error("Debe iniciar sesión para sincronizar reportes");
      router.push("/login");
      return;
    }

    if (reporte.estado === "sincronizado") {
      toast.error("Este reporte ya está sincronizado");
      return;
    }

    setSincronizando(reporte.id);
    try {
      // Verificar campos requeridos
      if (!reporte.data.maquinaria_id) {
        throw new Error("ID de maquinaria no encontrado");
      }

      if (!reporte.data.reporte_tipo_id) {
        throw new Error("ID de tipo de reporte no encontrado");
      }

      // Procesar los archivos
      console.log("Archivos originales:", reporte.data.archivos);
      
      const archivosProcesados = await Promise.all(reporte.data.archivos.map(async (archivo) => {
        console.log("Procesando archivo:", archivo);
        if (archivo.file?.data) {
          try {
            // Convertir base64 a Blob
            const base64Data = archivo.file.data.split(',')[1] || archivo.file.data;
            console.log("Base64 data encontrada");
            const byteCharacters = atob(base64Data);
            const byteArrays = [];
            
            for (let offset = 0; offset < byteCharacters.length; offset += 512) {
              const slice = byteCharacters.slice(offset, offset + 512);
              const byteNumbers = new Array(slice.length);
              
              for (let i = 0; i < slice.length; i++) {
                byteNumbers[i] = slice.charCodeAt(i);
              }
              
              const byteArray = new Uint8Array(byteNumbers);
              byteArrays.push(byteArray);
            }
            
            const blob = new Blob(byteArrays, { type: archivo.file.mimetype || 'application/octet-stream' });
            console.log("Blob creado exitosamente");
            
            return {
              tipo: (archivo.tipo || 'documento') as "documento" | "imagen",
              file: Promise.resolve({
                filename: archivo.filename || `archivo_${Date.now()}.${archivo.file.mimetype?.split('/')[1] || 'bin'}`,
                mimetype: archivo.file.mimetype || 'application/octet-stream',
                encoding: 'binary',
                createReadStream: () => {
                  const stream = new ReadableStream({
                    start(controller) {
                      const reader = new FileReader();
                      reader.onload = () => {
                        const buffer = reader.result as ArrayBuffer;
                        controller.enqueue(new Uint8Array(buffer));
                        controller.close();
                      };
                      reader.readAsArrayBuffer(blob);
                    }
                  });
                  return stream as unknown as NodeJS.ReadableStream;
                }
              })
            };
          } catch (error) {
            console.error("Error procesando archivo:", error);
            return null;
          }
        } else {
          console.log("Archivo sin datos:", archivo);
        }
        return null;
      }));

      // Filtrar archivos nulos
      const archivosFiltrados = archivosProcesados.filter((archivo): archivo is NonNullable<typeof archivo> => archivo !== null);
      console.log("Archivos filtrados:", archivosFiltrados);

      if (archivosFiltrados.length === 0) {
        throw new Error("Debe incluir al menos un archivo en el reporte");
      }

      // Crear el objeto de reporte para enviar
      const reporteParaEnviar: ReporteMaquinariaCompletoInput = {
        ...reporte.data,
        maquinaria_id: typeof reporte.data.maquinaria_id === 'string' ? reporte.data.maquinaria_id : reporte.data.maquinaria_id.id,
        empleado_id: typeof reporte.data.empleado_id === 'string' ? reporte.data.empleado_id : reporte.data.empleado_id?.id || "",
        usuario_id: user.id,
        reporte_tipo_id: typeof reporte.data.reporte_tipo_id === 'string' ? reporte.data.reporte_tipo_id : reporte.data.reporte_tipo_id?.id || "",
        fecha: new Date(reporte.data.fecha),
        sistemas_maquinaria: reporte.data.sistemas_maquinaria?.map((sistema: SistemaMaquinariaFormateado) => ({
          sistema_maquinaria_id: sistema.sistema_maquinaria_id,
          descripcion: sistema.descripcion || ''
        })) || [],
        archivos: archivosFiltrados,
        estado: "pendiente",
        descripcion: reporte.descripcion,
        horometro: Number(reporte.data.horometro) || 0,
        importancia: typeof reporte.data.importancia === 'string' ? reporte.data.importancia : "Media"
      };

      console.log("Reporte para enviar:", JSON.stringify(reporteParaEnviar, null, 2));

      await createReporteCompleto(reporteParaEnviar);
      
      // Actualizar estado del reporte
      const nuevosReportes = reportesLocales.map((r) =>
        r.id === reporte.id ? { ...r, estado: "sincronizado" as const } : r
      );
      
      await saveItems(DBStore.REPORTES, nuevosReportes);
      setReportesLocales(nuevosReportes);
      
      toast.success("Reporte sincronizado correctamente");
    } catch (error) {
      console.error("Error al sincronizar reporte:", error);
      
      // Marcar reporte como error
      const nuevosReportes = reportesLocales.map((r) =>
        r.id === reporte.id ? { ...r, estado: "error" as const } : r
      );
      
      await saveItems(DBStore.REPORTES, nuevosReportes);
      setReportesLocales(nuevosReportes);
      
      toast.error("Error al sincronizar el reporte");
    } finally {
      setSincronizando(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <div className="max-w-md mx-auto p-3">
        {/* Header */}
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-3 mb-3 flex items-center justify-between shadow-sm hover:shadow-md transition-all duration-300">
          <div className="flex items-center gap-1">
            <div className="bg-gray-800 px-2 py-0.5 rounded-md text-red-500 font-bold">
              V
            </div>
            <div>
              <span className="text-xs font-semibold text-white">Reportes Guardados</span>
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
        ) : reportesLocales.length === 0 ? (
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 text-center">
            <p className="text-gray-400 text-xs">No hay reportes guardados</p>
          </div>
        ) : (
          <div className="space-y-2">
            {reportesLocales.map((reporte) => (
              <div
                key={reporte.id}
                className="bg-gray-800 border border-gray-800 rounded-lg p-3 shadow-sm hover:shadow-md transition-all duration-300"
              >
                <div className="flex flex-col space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-xs font-medium text-white">
                        {reporte.maquinaria.codigo} - {reporte.maquinaria.nombre}
                      </h3>
                      <p className="text-xs text-gray-400">
                        {new Date(reporte.fecha).toLocaleDateString()}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-medium rounded-md ${
                        reporte.estado === "sincronizado"
                          ? "bg-emerald-900/50 text-emerald-400 border border-emerald-800"
                          : reporte.estado === "error"
                          ? "bg-red-900/50 text-red-400 border border-red-800"
                          : "bg-yellow-900/50 text-yellow-400 border border-yellow-800"
                      }`}
                    >
                      {reporte.estado === "sincronizado"
                        ? "Sincronizado"
                        : reporte.estado === "error"
                        ? "Error"
                        : "Pendiente"}
                    </span>
                  </div>

                  <p className="text-xs text-gray-400 line-clamp-2">
                    {reporte.descripcion}
                  </p>

                  <div className="flex justify-end gap-1.5">
                    {reporte.estado !== "sincronizado" && (
                      <Button
                        variant="info"
                        light
                        size="sm"
                        onClick={() => editarReporte(reporte)}
                        className="flex items-center gap-1 bg-gray-900 text-gray-300 hover:bg-gray-700 text-xs px-2 py-1"
                      >
                        <PencilIcon className="w-3.5 h-3.5" />
                        <span>Editar</span>
                      </Button>
                    )}
                    {reporte.estado === "pendiente" && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => sincronizarReporte(reporte)}
                        disabled={sincronizando === reporte.id || !user}
                        className="flex items-center gap-1 bg-red-600 hover:bg-red-700 text-white text-xs px-2 py-1"
                      >
                        {sincronizando === reporte.id ? (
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
                      onClick={() => eliminarReporte(reporte.id)}
                      className="p-1.5 bg-gray-900 text-red-400 hover:bg-gray-700"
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
  );
}
