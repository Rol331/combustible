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
import { useSincronizarReporte } from "./useSincronizarInforme";
import { useRouter } from "next/navigation";
import { ReporteMaquinariaCompletoInput } from "@/types/reporte-maquinaria.types";
import { ArchivoBase64, ArchivoStream } from "../informe/informe-offline.types";
import { useAuth } from "@/context/AuthContext";
import { DBStore, getItems, saveItems } from "@/lib/db/indexedDB";

interface InformeLocal {
  id: string;
  fecha: string;
  maquinaria: {
    nombre: string;
    codigo: string;
  };
  descripcion: string;
  estado: "pendiente" | "sincronizado" | "error";
  data: ReporteMaquinariaCompletoInput & {
    maquinaria_id: string | { id: string };
    empleado_id?: string | { id: string };
    reporte_tipo_id: string;
  };
}

export default function ListaInformePage() {
  const router = useRouter();
  const { user } = useAuth();
  const [informesLocales, setInformesLocales] = useState<InformeLocal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sincronizando, setSincronizando] = useState<string | null>(null);
  const [archivosEliminados, setArchivosEliminados] = useState<string[]>([]);
  const { createReporteCompleto } = useSincronizarReporte();

  useEffect(() => {
    cargarInformesLocales();
  }, []);

  const cargarInformesLocales = async () => {
    try {
      const informes = await getItems<InformeLocal>(DBStore.INFORME);
      setInformesLocales(informes);
    } catch (error) {
      console.error("Error al cargar informes locales:", error);
      toast.error("Error al cargar los informes guardados");
    } finally {
      setIsLoading(false);
    }
  };

  const eliminarInforme = async (id: string) => {
    try {
      const nuevosInformes = informesLocales.filter((r) => r.id !== id);
      await saveItems(DBStore.INFORME, nuevosInformes);
      setInformesLocales(nuevosInformes);
      toast.success("Informe eliminado correctamente");
    } catch (error) {
      console.error("Error al eliminar informe:", error);
      toast.error("Error al eliminar el informe");
    }
  };

  const editarInforme = (informe: InformeLocal) => {
    router.push(`/informe?edit=${informe.id}`);
  };

  const sincronizarInforme = async (informe: InformeLocal) => {
    if (!user) {
      toast.error("Debe iniciar sesión para sincronizar informes");
      router.push("/login");
      return;
    }

    if (informe.estado === "sincronizado") {
      toast.error("Este informe ya está sincronizado");
      return;
    }

    setSincronizando(informe.id);
    try {
      if (!informe.data.maquinaria_id) {
        throw new Error("ID de maquinaria no encontrado");
      }

      const reporteTipoId =
        typeof informe.data.reporte_tipo_id === "string"
          ? informe.data.reporte_tipo_id
          : (informe.data.reporte_tipo_id as { id: string })?.id;

      if (!reporteTipoId) {
        throw new Error("ID de tipo de informe no encontrado");
      }

      if (!informe.data.descripcion) {
        throw new Error("La descripción es requerida");
      }

      if (!informe.data.actividades || informe.data.actividades.length === 0) {
        throw new Error("Debe incluir al menos una actividad");
      }

      // Convertir los archivos base64 a Promises de File
      const archivosFiltrados = await Promise.all(
        informe.data.archivos
          ?.filter((archivo) => !archivosEliminados.includes(archivo.id || ""))
          .map(async (archivo) => {
            if (archivo.file && "data" in archivo.file) {
              const base64Data =
                (archivo.file as any).data.split(",")[1] ||
                (archivo.file as any).data;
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
              const file = new File([blob], (archivo.file as any).filename, {
                type: (archivo.file as any).mimetype,
              });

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
            }
            return {
              id: archivo.id,
              tipo: archivo.tipo || "documento",
              file: null,
            };
          }) || []
      );

      // Crear el objeto de informe para enviar
      const informeParaEnviar: ReporteMaquinariaCompletoInput = {
        ...informe.data,
        maquinaria_id:
          typeof informe.data.maquinaria_id === "string"
            ? informe.data.maquinaria_id
            : (informe.data.maquinaria_id as { id: string }).id,
        empleado_id:
          typeof informe.data.empleado_id === "string"
            ? informe.data.empleado_id
            : (informe.data.empleado_id as { id: string })?.id || "",
        usuario_id: user.id,
        reporte_tipo_id: reporteTipoId,
        fecha: new Date(informe.data.fecha).toISOString(),
        actividades: informe.data.actividades.map((actividad) => ({
          id:
            actividad.id && !actividad.id.startsWith("nueva-")
              ? actividad.id
              : undefined,
          descripcion: actividad.descripcion,
        })),
        sistemas_maquinaria:
          informe.data.sistemas_maquinaria?.map((sistema) => ({
            sistema_maquinaria_id: sistema.sistema_maquinaria_id,
            descripcion: sistema.descripcion || "",
          })) || [],
        archivos: archivosFiltrados,
        estado: "pendiente",
        descripcion: informe.descripcion,
        horometro: Number(informe.data.horometro) || 0,
        importancia: informe.data.importancia || "Media",
        codigo_ot: informe.data.codigo_ot || "",
      };

      const resultado = await createReporteCompleto(informeParaEnviar);

      if (!resultado) {
        throw new Error("No se recibió respuesta del servidor");
      }

      // Actualizar estado del informe
      const nuevosInformes = informesLocales.map((r) =>
        r.id === informe.id ? { ...r, estado: "sincronizado" as const } : r
      );

      await saveItems(DBStore.INFORME, nuevosInformes);
      setInformesLocales(nuevosInformes);
      setArchivosEliminados([]);

      toast.success("Informe sincronizado correctamente");
    } catch (error) {
      console.error("Error al sincronizar informe:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Error al sincronizar el informe"
      );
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
              <span className="text-xs font-semibold text-white">
                Informes Guardados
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
        ) : informesLocales.length === 0 ? (
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 text-center">
            <p className="text-gray-400 text-xs">No hay informes guardados</p>
          </div>
        ) : (
          <div className="space-y-2">
            {informesLocales.map((informe) => (
              <div
                key={informe.id}
                className="bg-gray-800 border border-gray-800 rounded-lg p-3 shadow-sm hover:shadow-md transition-all duration-300"
              >
                <div className="flex flex-col space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-xs font-medium text-white">
                        {informe.maquinaria.codigo} -{" "}
                        {informe.maquinaria.nombre}
                      </h3>
                      <p className="text-xs text-gray-400">
                        {new Date(informe.fecha).toLocaleDateString()}
                      </p>
                      {informe.data.codigo_ot && (
                        <p className="text-xs text-gray-500">
                          OT: {informe.data.codigo_ot}
                        </p>
                      )}
                    </div>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-medium rounded-md ${
                        informe.estado === "sincronizado"
                          ? "bg-emerald-900/50 text-emerald-400 border border-emerald-800"
                          : informe.estado === "error"
                          ? "bg-red-900/50 text-red-400 border border-red-800"
                          : "bg-yellow-900/50 text-yellow-400 border border-yellow-800"
                      }`}
                    >
                      {informe.estado === "sincronizado"
                        ? "Sincronizado"
                        : informe.estado === "error"
                        ? "Error"
                        : "Pendiente"}
                    </span>
                  </div>

                  <p className="text-xs text-gray-400 line-clamp-2">
                    {informe.descripcion}
                  </p>

                  <div className="flex justify-end gap-1.5">
                    {informe.estado !== "sincronizado" && (
                      <Button
                        variant="info"
                        light
                        size="sm"
                        onClick={() => editarInforme(informe)}
                        className="flex items-center gap-1 bg-gray-900 text-gray-300 hover:bg-gray-700 text-xs px-2 py-1"
                      >
                        <PencilIcon className="w-3.5 h-3.5" />
                        <span>Editar</span>
                      </Button>
                    )}
                    {informe.estado === "pendiente" && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => sincronizarInforme(informe)}
                        disabled={sincronizando === informe.id || !user}
                        className="flex items-center gap-1 bg-red-600 hover:bg-red-700 text-white text-xs px-2 py-1"
                      >
                        {sincronizando === informe.id ? (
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
                      onClick={() => eliminarInforme(informe.id)}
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
