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
import { useSincronizarReporte } from "./useSincronizarReportePredictivo";
import { useRouter } from "next/navigation";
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
    horometro: number;
    importancia: string;
    checklist: Record<string, Record<string, {
      valor: 'bueno' | 'regular' | 'malo' | null | number;
      observacion: string;
    }>>;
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
      const reportes = await getItems<ReporteLocal>(DBStore.REPORTES_PREDICTIVOS);
      setReportesLocales(reportes);
    } catch (error) {
      console.error("Error al cargar reportes predictivos locales:", error);
      toast.error("Error al cargar los reportes predictivos guardados");
    } finally {
      setIsLoading(false);
    }
  };

  const eliminarReporte = async (id: string) => {
    try {
      const nuevosReportes = reportesLocales.filter((r) => r.id !== id);
      await saveItems(DBStore.REPORTES_PREDICTIVOS, nuevosReportes);
      setReportesLocales(nuevosReportes);
      toast.success("Reporte predictivo eliminado correctamente");
    } catch (error) {
      console.error("Error al eliminar reporte predictivo:", error);
      toast.error("Error al eliminar el reporte predictivo");
    }
  };

  const editarReporte = (reporte: ReporteLocal) => {
    router.push(`/rpredictivo?edit=${reporte.id}`);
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
      const archivosProcesados = await Promise.all(reporte.data.archivos.map(async (archivo) => {
        if (archivo.file?.data) {
          try {
            const base64Data = archivo.file.data.split(',')[1] || archivo.file.data;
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
            
            return {
              id: archivo.id,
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
        }
        return null;
      }));

      const archivosFiltrados = archivosProcesados.filter((archivo): archivo is NonNullable<typeof archivo> => archivo !== null);

      // Crear el objeto de reporte para enviar
      const reporteParaEnviar = {
        ...reporte.data,
        tipo: "predictivo",
        maquinaria_id: typeof reporte.data.maquinaria_id === 'string' ? reporte.data.maquinaria_id : reporte.data.maquinaria_id.id,
        empleado_id: typeof reporte.data.empleado_id === 'string' ? reporte.data.empleado_id : reporte.data.empleado_id?.id || "",
        usuario_id: user.id,
        reporte_tipo_id: typeof reporte.data.reporte_tipo_id === 'string' ? reporte.data.reporte_tipo_id : reporte.data.reporte_tipo_id?.id || "",
        fecha: new Date(reporte.data.fecha),
        checklist: {
          ...reporte.data.checklist,
          selectedRol: typeof reporte.data.checklist?.selectedRol === 'string' ? reporte.data.checklist.selectedRol : ''
        },
        archivos: archivosFiltrados,
        estado: "pendiente" as const,
        descripcion: reporte.descripcion,
        horometro: Number(reporte.data.horometro) || 0,
        importancia: typeof reporte.data.importancia === 'string' ? reporte.data.importancia : "Media"
      };

      await createReporteCompleto(reporteParaEnviar);
      
      // Actualizar estado del reporte
      const nuevosReportes = reportesLocales.map((r) =>
        r.id === reporte.id ? { ...r, estado: "sincronizado" as const } : r
      );
      
      await saveItems(DBStore.REPORTES_PREDICTIVOS, nuevosReportes);
      setReportesLocales(nuevosReportes);
      
      toast.success("Reporte predictivo sincronizado correctamente");
    } catch (error) {
      console.error("Error al sincronizar reporte predictivo:", error);
      
      // Marcar reporte como error
      const nuevosReportes = reportesLocales.map((r) =>
        r.id === reporte.id ? { ...r, estado: "error" as const } : r
      );
      
      await saveItems(DBStore.REPORTES_PREDICTIVOS, nuevosReportes);
      setReportesLocales(nuevosReportes);
      
      toast.error("Error al sincronizar el reporte predictivo");
    } finally {
      setSincronizando(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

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
              <span className="text-xs font-semibold text-white">Reportes Predictivos Guardados</span>
            </div>
          </div>
          <Link href="/panel" className="bg-gray-800 p-1.5 rounded-md">
            <HomeIcon className="w-4 h-4 text-gray-300" />
          </Link>
        </div>

        {/* Lista de Reportes */}
        <div className="space-y-3">
          {reportesLocales.length === 0 ? (
            <div className="text-center p-4 bg-gray-800 rounded-lg">
              <p className="text-zinc-400 text-sm">No hay reportes predictivos guardados</p>
            </div>
          ) : (
            reportesLocales.map((reporte) => (
              <div
                key={reporte.id}
                className="bg-gray-900 border border-gray-800 rounded-lg p-3"
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="text-sm font-medium text-white">
                      {reporte.maquinaria.codigo} - {reporte.maquinaria.nombre}
                    </h3>
                    <p className="text-xs text-zinc-400">
                      {new Date(reporte.fecha).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="primary"
                      light
                      className="p-1.5 rounded-lg transition-colors duration-200 bg-gray-800 text-zinc-300 hover:bg-gray-700"
                      onClick={() => editarReporte(reporte)}
                    >
                      <PencilIcon className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="danger"
                      light
                      className="p-1.5 rounded-lg transition-colors duration-200 bg-gray-800 text-red-400 hover:bg-gray-700"
                      onClick={() => eliminarReporte(reporte.id)}
                    >
                      <TrashIcon className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                <p className="text-xs text-zinc-400 mb-2 line-clamp-2">
                  {reporte.descripcion}
                </p>
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs px-2 py-1 rounded ${
                        reporte.estado === "sincronizado"
                          ? "bg-green-900/50 text-green-400"
                          : reporte.estado === "error"
                          ? "bg-red-900/50 text-red-400"
                          : "bg-yellow-900/50 text-yellow-400"
                      }`}
                    >
                      {reporte.estado === "sincronizado"
                        ? "Sincronizado"
                        : reporte.estado === "error"
                        ? "Error"
                        : "Pendiente"}
                    </span>
                  </div>
                  {reporte.estado !== "sincronizado" && (
                    <Button
                      variant="primary"
                      light
                      className="p-1.5 rounded-lg transition-colors duration-200 bg-gray-800 text-zinc-300 hover:bg-gray-700 flex items-center gap-1"
                      onClick={() => sincronizarReporte(reporte)}
                      disabled={sincronizando === reporte.id}
                    >
                      {sincronizando === reporte.id ? (
                        <ArrowPathIcon className="w-4 h-4 animate-spin" />
                      ) : (
                        <ArrowPathIcon className="w-4 h-4" />
                      )}
                      <span className="text-xs">Sincronizar</span>
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
