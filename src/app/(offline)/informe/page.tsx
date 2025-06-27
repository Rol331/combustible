"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useEffect, useCallback } from "react";
import { toast } from "react-hot-toast";
import {
  PaperClipIcon,
  TrashIcon,
  DocumentIcon,
  HomeIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
  PlusIcon,
} from "@heroicons/react/24/outline";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import React, { Suspense } from "react";

import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Select from "@/components/ui/select";
import Textarea from "@/components/ui/textarea";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { useAuth } from "@/context/AuthContext";
import {
  SistemaMaquinaria,
  InformeMaquinariaCompletoInput,
  InformeMaquinariaInputSchema,
  informeMaquinariaInputSchema,
} from "./informe-offline.types";

import {
  getMaquinarias,
  getReporteTipos,
  getSistemaMaquinarias,
  initDB,
  DBStore,
} from "@/lib/db/indexedDB";

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
const ALLOWED_FILE_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "image/jpeg",
  "image/png",
];

function InformeContent(): React.ReactElement {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isEditing = searchParams.get("edit") !== null;
  const informeId = searchParams.get("edit");
  const { user } = useAuth();

  const [maquinarias, setMaquinarias] = useState<
    {
      id: string;
      nombre: string;
      codigo: string;
      placa?: string;
      estado: boolean;
      empleado_asignado?: {
        id: string;
        nombres: string;
        apellidos: string;
        dni: string;
      };
    }[]
  >([]);
  const [isLoadingMaquinarias, setIsLoadingMaquinarias] = useState(true);
  const [reporteTipos, setReporteTipos] = useState<
    {
      id: string;
      nombre: string;
    }[]
  >([]);
  const [isLoadingReporteTipos, setIsLoadingReporteTipos] = useState(true);
  const [sistemaMaquinarias, setSistemaMaquinarias] = useState<
    SistemaMaquinaria[]
  >([]);
  const [isLoadingSistemaMaquinarias, setIsLoadingSistemaMaquinarias] =
    useState(true);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [selectedSistemas, setSelectedSistemas] = useState<
    { id?: string; sistema_maquinaria_id: string; descripcion: string }[]
  >([]);
  const [error, setError] = useState<string>("");
  const [isLoading, setIsLoading] = useState(isEditing);
  const [archivosOriginales, setArchivosOriginales] = useState<
    Array<{
      id: string;
      tipo: "imagen" | "documento";
      url?: string;
      filename: string;
      thumbnailUrl?: string;
      originalFile?: {
        data: string;
        mimetype: string;
      };
    }>
  >([]);
  const [archivosEliminados, setArchivosEliminados] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [showMaquinariaSearch, setShowMaquinariaSearch] = useState(false);
  const [filteredMaquinarias, setFilteredMaquinarias] = useState(
    maquinarias.filter((m) => m.estado === true)
  );

  const [actividades, setActividades] = useState<
    { id?: string; descripcion: string }[]
  >([]);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    getValues,
  } = useForm<InformeMaquinariaInputSchema>({
    resolver: zodResolver(informeMaquinariaInputSchema),
    defaultValues: {
      usuario_id: user?.id || "",
      estado: "pendiente",
      horometro: 0,
      fecha: new Date().toISOString().split("T")[0],
      reporte_tipo_id: "",
      maquinaria_id: "",
      descripcion: "",
      importancia: "Media",
      codigo_ot: "",
    },
  });

  const validateFile = (file: File): boolean => {
    if (file.size > MAX_FILE_SIZE) {
      toast.error("El archivo no debe superar los 50MB");
      return false;
    }

    if (!ALLOWED_FILE_TYPES.includes(file.type)) {
      toast.error("Tipo de archivo no permitido");
      return false;
    }

    return true;
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files).filter(validateFile);

      try {
        const processedFiles = await Promise.all(
          newFiles.map(async (file) => {
            return new Promise<File>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => {
                const base64Data = reader.result as string;
                if (!base64Data) {
                  reject(
                    new Error(
                      `Error al convertir el archivo ${file.name} a base64`
                    )
                  );
                  return;
                }
                const fileWithBase64 = Object.assign(file, { base64Data });
                resolve(fileWithBase64);
              };
              reader.onerror = () => {
                reject(new Error(`Error al leer el archivo ${file.name}`));
              };
              reader.readAsDataURL(file);
            });
          })
        );

        setSelectedFiles((prev) => [...prev, ...processedFiles]);
      } catch (error) {
        console.error("Error al procesar los archivos:", error);
        toast.error(
          "Error al procesar los archivos. Por favor, intente nuevamente."
        );
      }
    }
  };

  const removeFile = (
    index: number,
    isOriginal: boolean = false,
    fileId?: string
  ) => {
    if (isOriginal && fileId) {
      setArchivosEliminados((prev) => [...prev, fileId]);
      setArchivosOriginales((prev) => prev.filter((_, i) => i !== index));
    } else {
      setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const handleAddSistema = (sistemaId: string) => {
    const sistema = sistemaMaquinarias.find(
      (s: SistemaMaquinaria) => s.id === sistemaId
    );
    if (
      sistema &&
      !selectedSistemas.some((s) => s.sistema_maquinaria_id === sistemaId)
    ) {
      setSelectedSistemas([
        ...selectedSistemas,
        {
          id: "",
          sistema_maquinaria_id: sistemaId,
          descripcion: "",
        },
      ]);
    }
  };

  const handleRemoveSistema = (sistemaId: string) => {
    setSelectedSistemas(
      selectedSistemas.filter((s) => s.sistema_maquinaria_id !== sistemaId)
    );
  };

  const handleMaquinariaSelect = (maquinariaId: string) => {
    setValue("maquinaria_id", maquinariaId, { shouldValidate: true });
    setShowMaquinariaSearch(false);
    setSearchTerm("");
  };

  const handleGuardarClick = async () => {
    const formData = getValues();
    await onSubmit(formData);
  };

  const cargarInformeParaEdicion = useCallback(async () => {
    try {
      if (!informeId) {
        console.error("No se proporcionó ID de informe para editar");
        router.push("/listainforme");
        return;
      }

      const db = await initDB();
      const transaction = db.transaction(DBStore.INFORME, "readonly");
      const store = transaction.objectStore(DBStore.INFORME);

      const informe = await new Promise<any>((resolve, reject) => {
        const request = store.get(informeId);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => {
          console.error("Error al obtener informe:", request.error);
          reject(request.error);
        };
      });

      if (!informe) {
        console.error("No se encontró el informe con ID:", informeId);
        toast.error("No se encontró el informe a editar");
        router.push("/listainforme");
        return;
      }

      if (informe.estado === "sincronizado") {
        toast.error("No se puede editar un informe ya sincronizado");
        router.push("/listainforme");
        return;
      }

      const maquinariaId = informe.data.maquinaria_id;

      if (maquinarias.length > 0) {
        setValue("maquinaria_id", maquinariaId);
      } else {
        const checkMaquinarias = setInterval(() => {
          if (maquinarias.length > 0) {
            setValue("maquinaria_id", maquinariaId);
            clearInterval(checkMaquinarias);
          }
        }, 100);
      }

      setValue("reporte_tipo_id", informe.data.reporte_tipo_id);
      setValue("importancia", informe.data.importancia || "Media");
      setValue("horometro", informe.data.horometro || 0);
      setValue(
        "fecha",
        new Date(informe.data.fecha).toISOString().split("T")[0]
      );
      setValue("descripcion", informe.data.descripcion || "");

      if (informe.data.actividades) {
        setActividades(
          informe.data.actividades.map(
            (actividad: { id?: string; descripcion: string }) => ({
              id: actividad.id || `nueva-${Date.now()}`,
              descripcion: actividad.descripcion,
            })
          )
        );
      }

      if (informe.data.sistemas_maquinaria) {
        setSelectedSistemas(informe.data.sistemas_maquinaria);
      }

      if (informe.data.archivos && informe.estado !== "sincronizado") {
        const archivosProcesados = informe.data.archivos.map(
          (archivo: {
            id?: string;
            tipo: string;
            url?: string;
            filename?: string;
            file?: {
              data: string;
              mimetype: string;
            };
          }) => {
            const esImagen =
              archivo.tipo === "imagen" ||
              (archivo.file?.mimetype &&
                archivo.file.mimetype.startsWith("image/"));

            const nombreArchivo =
              archivo.filename ||
              `archivo_${Date.now()}.${esImagen ? "jpg" : "pdf"}`;

            return {
              id: archivo.id || crypto.randomUUID(),
              filename: nombreArchivo,
              tipo: esImagen ? ("imagen" as const) : ("documento" as const),
              originalFile: archivo.file
                ? {
                    data: archivo.file.data,
                    mimetype:
                      archivo.file.mimetype ||
                      (esImagen ? "image/jpeg" : "application/pdf"),
                  }
                : undefined,
            };
          }
        );

        setArchivosOriginales(archivosProcesados);
      }
    } catch (error) {
      console.error("Error al cargar el informe para edición:", error);
      toast.error("Error al cargar el informe para edición");
    } finally {
      setIsLoading(false);
    }
  }, [router, setValue, maquinarias, informeId]);

  const onSubmit = async (data: InformeMaquinariaInputSchema) => {
    try {
      if (!data.maquinaria_id) {
        toast.error("Debe seleccionar una maquinaria");
        return;
      }

      if (!data.reporte_tipo_id) {
        toast.error("Debe seleccionar un tipo de informe");
        return;
      }

      if (!data.descripcion) {
        toast.error("Debe ingresar una descripción");
        return;
      }

      const processedNewFiles = selectedFiles.map((file) => {
        const base64Data = (file as any).base64Data;

        if (!base64Data) {
          throw new Error(
            `No se encontraron datos base64 para el archivo ${file.name}`
          );
        }

        const processedFile = {
          tipo: file.type.startsWith("image/")
            ? ("imagen" as const)
            : ("documento" as const),
          file: {
            filename: file.name,
            mimetype: file.type,
            encoding: "binary",
            data: base64Data,
          },
        };

        return processedFile;
      });

      const processedOriginalFiles = archivosOriginales
        .filter((archivo) => !archivosEliminados.includes(archivo.id))
        .map((archivo) => {
          if (!archivo.originalFile?.data) {
            return null;
          }

          const processedFile = {
            id: archivo.id,
            tipo: archivo.tipo,
            file: {
              filename: archivo.filename,
              mimetype: archivo.originalFile.mimetype,
              encoding: "binary",
              data: archivo.originalFile.data,
            },
          };

          return processedFile;
        })
        .filter((file): file is NonNullable<typeof file> => file !== null);

      const archivosValidos = [...processedOriginalFiles, ...processedNewFiles];

      if (archivosValidos.length === 0) {
        toast.error("Debe incluir al menos un archivo en el informe");
        return;
      }

      const maquinariaSeleccionada = maquinarias.find(
        (m) => m.id === data.maquinaria_id
      );

      if (!maquinariaSeleccionada) {
        throw new Error("Maquinaria no encontrada");
      }

      const informeCompleto: InformeMaquinariaCompletoInput = {
        ...data,
        maquinaria_id: data.maquinaria_id,
        empleado_id:
          maquinarias.find((m) => m.id === data.maquinaria_id)
            ?.empleado_asignado?.id || "",
        usuario_id: data.usuario_id,
        reporte_tipo_id: data.reporte_tipo_id,
        fecha: data.fecha,
        actividades: actividades.map((actividad) => ({
          id: actividad.id?.startsWith("nueva-") ? undefined : actividad.id,
          descripcion: actividad.descripcion,
        })),
        sistemas_maquinaria: selectedSistemas.map((sistema) => ({
          sistema_maquinaria_id: sistema.sistema_maquinaria_id,
          descripcion: sistema.descripcion,
        })),
        archivos: archivosValidos,
      };

      const informeLocal = {
        id: isEditing ? informeId : crypto.randomUUID(),
        fecha: data.fecha,
        maquinaria: {
          nombre: maquinariaSeleccionada.nombre,
          codigo: maquinariaSeleccionada.codigo,
        },
        descripcion: data.descripcion,
        estado: "pendiente" as const,
        data: informeCompleto,
      };

      const db = await initDB();
      const transaction = db.transaction(DBStore.INFORME, "readwrite");
      const store = transaction.objectStore(DBStore.INFORME);

      if (isEditing) {
        await store.put(informeLocal);
      } else {
        await store.add(informeLocal);
      }

      toast.success(
        isEditing
          ? "Informe actualizado correctamente"
          : "Informe guardado localmente"
      );
      router.push("/listainforme");
    } catch (error) {
      console.error("Error al guardar el informe:", error);
      setError("Error al guardar el informe");
      toast.error("Error al guardar el informe");
    }
  };

  const handleAddActividad = () => {
    const nuevaActividad = {
      id: `nueva-${Date.now()}`,
      descripcion: "",
    };
    setActividades([...actividades, nuevaActividad]);
  };

  const handleUpdateActividad = (
    actividadId: string | undefined,
    field: "descripcion",
    value: string
  ) => {
    if (!actividadId) return;
    setActividades(
      actividades.map((actividad) => {
        if (actividad.id === actividadId) {
          return {
            ...actividad,
            [field]: value,
          };
        }
        return actividad;
      })
    );
  };

  const handleRemoveActividad = (actividadId: string | undefined) => {
    if (!actividadId) return;
    setActividades(actividades.filter((a) => a.id !== actividadId));
  };

  useEffect(() => {
    if (isEditing && informeId) {
      cargarInformeParaEdicion();
    }
  }, [isEditing, informeId, cargarInformeParaEdicion]);

  useEffect(() => {
    if (isEditing && !isLoadingMaquinarias && maquinarias.length > 0) {
      const informeEdicion = localStorage.getItem("informe_edicion");
      if (informeEdicion) {
        const informe = JSON.parse(informeEdicion);
        setValue("maquinaria_id", informe.data.maquinaria_id);
      }
    }
  }, [isEditing, isLoadingMaquinarias, maquinarias, setValue]);

  useEffect(() => {
    setFilteredMaquinarias(
      maquinarias
        .filter((m) => m.estado === true)
        .filter(
          (m) =>
            m.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
            m.codigo.toLowerCase().includes(searchTerm.toLowerCase()) ||
            m.placa?.toLowerCase().includes(searchTerm.toLowerCase())
        )
    );
  }, [searchTerm, maquinarias]);

  useEffect(() => {
    const cargarDatos = async () => {
      try {
        const [maquinariasData, reporteTiposData, sistemaMaquinariasData] =
          await Promise.all([
            getMaquinarias(),
            getReporteTipos(),
            getSistemaMaquinarias(),
          ]);

        // setMaquinarias(maquinariasData.filter(m => m.estado === true));
        setReporteTipos(reporteTiposData);
        setSistemaMaquinarias(sistemaMaquinariasData);

        setIsLoadingMaquinarias(false);
        setIsLoadingReporteTipos(false);
        setIsLoadingSistemaMaquinarias(false);

        if (
          maquinariasData.length === 0 ||
          reporteTiposData.length === 0 ||
          sistemaMaquinariasData.length === 0
        ) {
          toast.error(
            "Algunos datos no están disponibles. El formulario puede tener funcionalidad limitada."
          );
        }
      } catch (error) {
        console.error("Error al cargar los datos de IndexedDB:", error);
        setIsLoadingMaquinarias(false);
        setIsLoadingReporteTipos(false);
        setIsLoadingSistemaMaquinarias(false);
      }
    };

    void cargarDatos();
  }, []);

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
              <span className="text-xs font-semibold text-white">
                {isEditing ? "Editar Informe" : "Crear Informe"}
              </span>
            </div>
          </div>
          <Link href="/panel" className="bg-gray-800 p-1.5 rounded-md">
            <HomeIcon className="w-4 h-4 text-gray-300" />
          </Link>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          {error && (
            <div className="p-2 bg-red-900/50 border border-red-800 text-red-400 rounded text-xs">
              {error}
            </div>
          )}

          {/* Datos del Informe */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-white">
              Datos del Informe
            </h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-3">
              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    Maquinaria *
                  </label>
                  <div className="relative">
                    <div
                      className="w-full p-2 bg-gray-800 border border-zinc-700 rounded-lg cursor-pointer flex items-center justify-between"
                      onClick={() =>
                        setShowMaquinariaSearch(!showMaquinariaSearch)
                      }
                    >
                      <div className="flex flex-col">
                        {maquinarias.find(
                          (m) => m.id === watch("maquinaria_id")
                        ) ? (
                          <>
                            <span className="text-xs font-medium text-white">
                              {
                                maquinarias.find(
                                  (m) => m.id === watch("maquinaria_id")
                                )?.codigo
                              }
                            </span>
                            <span className="text-xs text-zinc-400">
                              {
                                maquinarias.find(
                                  (m) => m.id === watch("maquinaria_id")
                                )?.nombre
                              }
                            </span>
                            {maquinarias.find(
                              (m) => m.id === watch("maquinaria_id")
                            )?.placa && (
                              <span className="text-xs text-zinc-500">
                                Placa:{" "}
                                {
                                  maquinarias.find(
                                    (m) => m.id === watch("maquinaria_id")
                                  )?.placa
                                }
                              </span>
                            )}
                          </>
                        ) : (
                          <span className="text-xs text-zinc-500">
                            Seleccione una maquinaria
                          </span>
                        )}
                      </div>
                      <MagnifyingGlassIcon className="w-4 h-4 text-zinc-400" />
                    </div>

                    {showMaquinariaSearch && (
                      <div className="absolute z-10 w-full mt-1 bg-gray-900 border border-gray-800 rounded-lg shadow-lg">
                        <div className="p-2 border-b border-gray-800">
                          <input
                            type="text"
                            className="w-full p-2 text-xs bg-gray-800 border border-zinc-700 rounded-lg text-white placeholder-zinc-500"
                            placeholder="Buscar maquinaria..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                          />
                        </div>
                        <div className="max-h-60 overflow-y-auto">
                          {filteredMaquinarias.length === 0 ? (
                            <div className="p-2 text-xs text-center text-zinc-500">
                              No se encontraron maquinarias
                            </div>
                          ) : (
                            filteredMaquinarias.map((maq) => (
                              <div
                                key={maq.id}
                                className="p-2 hover:bg-gray-800 cursor-pointer text-xs border-b border-gray-800"
                                onClick={() => handleMaquinariaSelect(maq.id)}
                              >
                                <div className="font-medium text-white">
                                  {maq.codigo}
                                </div>
                                <div className="text-zinc-400">
                                  {maq.nombre}
                                </div>
                                {maq.placa && (
                                  <div className="text-zinc-500">
                                    Placa: {maq.placa}
                                  </div>
                                )}
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  {errors.maquinaria_id?.message && (
                    <p className="mt-1 text-xs text-red-400">
                      {errors.maquinaria_id.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    Tipo de Informe *
                  </label>
                  <Select
                    {...register("reporte_tipo_id")}
                    className="w-full bg-gray-800 border border-zinc-700 text-white text-xs rounded-lg"
                  >
                    <option value="">Seleccione un tipo de informe</option>
                    {reporteTipos
                      .filter(
                        (tipo) =>
                          tipo.id !== "67edaf4d83907ed975bcea4b" &&
                          tipo.id !== "682b6df45e2787779afed99c" &&
                          tipo.id !== "6834adb6fbb6478a7dd156a1" &&
                          tipo.id !== "6834d801fbb6478a7dd156a4"
                      )
                      .map((tipo) => (
                        <option key={tipo.id} value={tipo.id}>
                          {tipo.nombre}
                        </option>
                      ))}
                  </Select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    Importancia *
                  </label>
                  <Select
                    {...register("importancia")}
                    className="w-full bg-gray-800 border border-zinc-700 text-white text-xs rounded-lg"
                  >
                    <option value="">Seleccione la importancia</option>
                    <option value="Alta">Alta</option>
                    <option value="Media">Media</option>
                    <option value="Baja">Baja</option>
                  </Select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    Ultimo Horómetro *
                  </label>
                  <Input
                    type="number"
                    {...register("horometro", { valueAsNumber: true })}
                    className="w-full bg-gray-800 border border-zinc-700 text-white text-xs rounded-lg"
                    onFocus={(e) => e.target.select()}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    Fecha *
                  </label>
                  <Input
                    type="date"
                    {...register("fecha")}
                    value={new Date().toISOString().split("T")[0]}
                    className="w-full bg-gray-800 border border-zinc-700 text-white text-xs rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    Código OT{" "}
                    <span className="text-red-500">(Enlace a la OT)</span>
                  </label>
                  <Input
                    type="text"
                    {...register("codigo_ot")}
                    className="w-full bg-gray-800 border border-zinc-700 text-white text-xs rounded-lg"
                    placeholder="Ingrese el código OT"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Actividades */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-white">
              Actividades realizadas *
            </h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-3">
              <div className="space-y-4">
                <div className="space-y-2">
                  {actividades.map((actividad) => (
                    <div
                      key={actividad.id}
                      className="flex items-start gap-2 p-2 bg-gray-800 border border-gray-700 rounded-lg"
                    >
                      <div className="flex-1">
                        <Input
                          type="text"
                          value={actividad.descripcion}
                          onChange={(e) =>
                            handleUpdateActividad(
                              actividad.id,
                              "descripcion",
                              e.target.value
                            )
                          }
                          className="w-full px-2 py-1 text-xs bg-gray-900 border border-gray-700 rounded text-white"
                          placeholder="Ingrese la descripción de la actividad"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveActividad(actividad.id)}
                        className="p-1.5 text-red-400 hover:text-red-300 rounded-lg hover:bg-gray-700 transition-colors"
                        title="Eliminar actividad"
                      >
                        <XMarkIcon className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <div>
                  <button
                    type="button"
                    onClick={handleAddActividad}
                    className="w-full flex items-center justify-center gap-1 p-2 text-xs text-red-500 hover:bg-gray-800 rounded border border-dashed border-gray-700"
                  >
                    <PlusIcon className="w-4 h-4" />
                    <span>Añadir actividad</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Sistemas de Maquinaria */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-white">
              Sistemas de Maquinaria
            </h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-3">
              <div className="space-y-3">
                <Select
                  className="w-full bg-gray-800 border border-zinc-700 text-white text-xs rounded-lg"
                  onChange={(e) => {
                    if (e.target.value) {
                      handleAddSistema(e.target.value);
                    }
                  }}
                >
                  <option value="">Seleccione un sistema</option>
                  {sistemaMaquinarias
                    .filter(
                      (sistema: SistemaMaquinaria) =>
                        !selectedSistemas.some(
                          (s) => s.sistema_maquinaria_id === sistema.id
                        )
                    )
                    .map((sistema: SistemaMaquinaria) => (
                      <option key={sistema.id} value={sistema.id}>
                        {sistema.nombre}
                      </option>
                    ))}
                </Select>

                {selectedSistemas.length > 0 && (
                  <div className="flex flex-wrap gap-2 p-2 bg-gray-800 border border-zinc-700 rounded-lg">
                    {selectedSistemas.map((sistema) => {
                      const sistemaInfo = sistemaMaquinarias.find(
                        (s: SistemaMaquinaria) =>
                          s.id === sistema.sistema_maquinaria_id
                      );
                      return (
                        <div
                          key={`sistema-${sistema.sistema_maquinaria_id}-${
                            sistema.id || "new"
                          }`}
                          className="flex items-center gap-2 px-2 py-1 bg-gray-900 text-zinc-300 rounded-md text-xs font-medium"
                        >
                          <span>
                            {sistemaInfo?.nombre ||
                              sistema.sistema_maquinaria_id}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleRemoveSistema(sistema.sistema_maquinaria_id)
                            }
                            className="text-zinc-400 hover:text-zinc-300 transition-colors"
                          >
                            <TrashIcon className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Descripción */}
          <div className="space-y-2">
            <label
              htmlFor="descripcion"
              className="block text-xs font-medium text-zinc-400"
            >
              Descripción final *
            </label>
            <Textarea
              {...register("descripcion")}
              className="w-full bg-gray-800 border border-zinc-700 text-white text-xs rounded-lg"
              rows={3}
              placeholder="Ingrese la descripción del informe..."
            />
          </div>

          {/* Archivos */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-white">
              Archivos Adjuntos *
            </h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-3">
              <div className="flex justify-end">
                <input
                  type="file"
                  className="hidden"
                  id="file-upload"
                  onChange={handleFileChange}
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
                  multiple
                />
                <Button
                  variant="info"
                  light
                  className="p-2 rounded-lg transition-colors duration-200 cursor-pointer gap-1.5 bg-gray-800 text-zinc-300 hover:bg-zinc-700"
                  type="button"
                  onClick={() =>
                    document.getElementById("file-upload")?.click()
                  }
                >
                  <PaperClipIcon className="w-4 h-4" />
                  Seleccionar archivo
                </Button>
              </div>

              {(selectedFiles.length > 0 || archivosOriginales.length > 0) && (
                <div className="mt-3 space-y-2">
                  <h4 className="text-xs font-medium text-zinc-400">
                    Archivos a subir
                  </h4>
                  <div className="grid grid-cols-1 gap-2">
                    {/* Archivos originales */}
                    {archivosOriginales.map((file, index) => (
                      <div
                        key={`original-${file.id || index}`}
                        className="flex items-center justify-between p-2 bg-gray-800 border border-zinc-700 rounded-lg"
                      >
                        <div className="flex items-center gap-2">
                          {file.tipo === "imagen" ? (
                            <div className="relative w-8 h-8 bg-gray-900 rounded overflow-hidden">
                              {file.originalFile?.data ? (
                                <div className="relative w-20 h-20">
                                  <Image
                                    src={file.originalFile.data}
                                    alt={file.filename}
                                    fill
                                    className="object-cover rounded"
                                    onError={(e) => {
                                      const target =
                                        e.target as HTMLImageElement;
                                      target.src = "/placeholder-image.png";
                                    }}
                                  />
                                </div>
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-zinc-500">
                                  <DocumentIcon className="w-5 h-5" />
                                </div>
                              )}
                            </div>
                          ) : (
                            <DocumentIcon className="w-5 h-5 text-zinc-400" />
                          )}
                          <span className="text-xs text-zinc-300 truncate max-w-[150px]">
                            {file.filename}
                          </span>
                        </div>
                        <Button
                          variant="danger"
                          light
                          className="p-1.5 rounded-lg transition-colors duration-200 bg-gray-900 text-red-400 hover:bg-gray-800"
                          onClick={() => removeFile(index, true, file.id)}
                        >
                          <TrashIcon className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}

                    {/* Nuevos archivos */}
                    {selectedFiles.map((file, index) => (
                      <div
                        key={`new-${index}-${file.name}`}
                        className="flex items-center justify-between p-2 bg-gray-800 border border-zinc-700 rounded-lg"
                      >
                        <div className="flex items-center gap-2">
                          {file.type.startsWith("image/") ? (
                            <div className="relative w-8 h-8 bg-gray-900 rounded overflow-hidden">
                              <Image
                                src={(file as any).base64Data}
                                alt={file.name}
                                width={32}
                                height={32}
                                className="object-cover"
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  target.src = "/placeholder-image.png";
                                }}
                              />
                            </div>
                          ) : (
                            <DocumentIcon className="w-5 h-5 text-zinc-400" />
                          )}
                          <span className="text-xs text-zinc-300 truncate max-w-[150px]">
                            {file.name}
                          </span>
                        </div>
                        <Button
                          variant="danger"
                          light
                          className="p-1.5 rounded-lg transition-colors duration-200 bg-gray-900 text-red-400 hover:bg-gray-800"
                          onClick={() => removeFile(index)}
                        >
                          <TrashIcon className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 mt-4">
            <Button
              type="button"
              variant="primary"
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-medium rounded-lg transition-all duration-300"
              onClick={handleGuardarClick}
            >
              {isEditing ? "Actualizar Informe" : "Guardar Informe"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function InformePageContent(): React.ReactElement {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center items-center h-screen">
          <LoadingSpinner size="lg" />
        </div>
      }
    >
      <InformeContent />
    </Suspense>
  );
}
