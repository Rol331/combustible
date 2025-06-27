"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import {
  PaperClipIcon,
  TrashIcon,
  DocumentIcon,
  PhotoIcon,
  TruckIcon,
  UserIcon,
  PlusIcon,
  XMarkIcon
} from "@heroicons/react/24/outline";
import { useQueryClient } from "@tanstack/react-query";

import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Select from "@/components/ui/select";
import Textarea from "@/components/ui/textarea";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { useAuth } from "@/context/AuthContext";
import { useMaquinaria } from "@/hooks/useMaquinaria";
import { useInformeMaquinaria } from "@/hooks/useInformeMaquinaria";
import { useReporteTipos, useSistemaMaquinarias } from "@/hooks/useTipos";
import { ReporteMaquinariaCompletoInput, SistemaMaquinaria } from "@/types/reporte-maquinaria.types";
import { InformeMaquinariaInputSchema, informeMaquinariaInputSchema } from "../schemas/informe-maquinaria.schema";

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

interface InformeMaquinariaFormProps {
  onClose: () => void;
  reporte?: ReporteMaquinariaCompletoInput;
  initialMaquinariaId?: string;
  disableMaquinariaSelect?: boolean;
  isCreateOnly?: boolean;
}

type IdValue = string | { id?: string; _id?: string };

interface Actividad {
  id?: string;
  descripcion: string;
}

interface Archivo {
  id?: string;
  url?: string;
  tipo?: string;
}

export const InformeMaquinariaForm = ({ onClose, reporte, initialMaquinariaId, disableMaquinariaSelect = false, isCreateOnly = false }: InformeMaquinariaFormProps) => {
  const { user } = useAuth();
  const { maquinarias, isLoadingMaquinarias } = useMaquinaria();
  const { data: reporteTipos, isLoading: isLoadingReporteTipos } = useReporteTipos();
  const { data: sistemaMaquinarias, isLoading: isLoadingSistemaMaquinarias } = useSistemaMaquinarias();
  const { createInformeCompleto, updateInformeCompleto, isCreatingCompleto, isUpdatingCompleto } = useInformeMaquinaria();
  const queryClient = useQueryClient();

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [existingArchivos, setExistingArchivos] = useState<{id: string, url: string, tipo: string}[]>([]);
  const [error, setError] = useState<string>("");
  const [isLoadingMaquinariaEmpleado, setIsLoadingMaquinariaEmpleado] = useState(false);
  const [actividades, setActividades] = useState<Actividad[]>([]);
  const [selectedSistemas, setSelectedSistemas] = useState<{id?: string, sistema_maquinaria_id: string, descripcion: string}[]>([]);
  const [existingSistemas, setExistingSistemas] = useState<{id: string, sistema_maquinaria_id: string, descripcion: string}[]>([]);

  // Validación para el botón de actualizar
  const isFormValid = actividades.length > 0 && !actividades.some(actividad => !actividad.descripcion.trim());

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    reset,
    control
  } = useForm<InformeMaquinariaInputSchema>({
    resolver: zodResolver(informeMaquinariaInputSchema),
    defaultValues: {
      usuario_id: user?.id || "",
      estado: "pendiente",
      horometro: 0,
      fecha: new Date().toISOString().split('T')[0],
      reporte_tipo_id: ""
    },
  });

  const maquinariaId = watch("maquinaria_id");

  useEffect(() => {
    if (reporte) {
      const reporteTipoId = typeof reporte.reporte_tipo_id === 'string' 
        ? reporte.reporte_tipo_id 
        : reporte.reporte_tipo_id.id;

      setValue("reporte_tipo_id", reporteTipoId, { shouldValidate: true });

      reset({
        maquinaria_id: typeof reporte.maquinaria_id === 'string' ? reporte.maquinaria_id : reporte.maquinaria_id.id,
        empleado_id: typeof reporte.empleado_id === 'string' ? reporte.empleado_id : reporte.empleado_id.id,
        usuario_id: typeof reporte.usuario_id === 'string' ? reporte.usuario_id : reporte.usuario_id.id,
        estado: reporte.estado,
        reporte_tipo_id: reporteTipoId,
        descripcion: reporte.descripcion,
        horometro: reporte.horometro,
        fecha: new Date(reporte.fecha).toISOString().split('T')[0],
        importancia: reporte.importancia,
        codigo_ot: reporte.codigo_ot
      });

      setActividades(reporte.actividades?.map((a: Actividad) => ({
        id: a.id || '',
        descripcion: a.descripcion || ''
      })) || []);

      setSelectedSistemas(reporte.sistemas_maquinaria?.map((s) => ({
        id: s.id || '',
        sistema_maquinaria_id: s.sistema_maquinaria_id || '',
        descripcion: s.descripcion || ''
      })) || []);
      setExistingSistemas(reporte.sistemas_maquinaria?.map((s) => ({
        id: s.id || '',
        sistema_maquinaria_id: s.sistema_maquinaria_id || '',
        descripcion: s.descripcion || ''
      })) || []);

      setExistingArchivos(reporte.archivos?.map((archivo: Archivo) => ({
        id: archivo.id || '',
        url: archivo.url || '',
        tipo: archivo.tipo || ''
      })) || []);
    }
  }, [reporte, reset, setValue]);

  useEffect(() => {
    if (maquinariaId) {
      const selectedMaquinaria = maquinarias.find((m) => m.id === maquinariaId);
      if (selectedMaquinaria && selectedMaquinaria.empleado_asignado) {
        setValue("empleado_id", selectedMaquinaria.empleado_asignado.id, { shouldValidate: true });
      }
    }
  }, [maquinariaId, maquinarias, setValue]);

  useEffect(() => {
    setIsLoadingMaquinariaEmpleado(isLoadingMaquinarias);
  }, [isLoadingMaquinarias]);

  useEffect(() => {
    if (!reporte && initialMaquinariaId) {
      setValue("maquinaria_id", initialMaquinariaId, { shouldValidate: true });
    }
  }, [reporte, initialMaquinariaId, setValue]);

  const renderMaquinariaInfo = () => {
    if (isLoadingMaquinariaEmpleado) {
      return (
        <div className="p-2 rounded-lg border border-[var(--border-color)]  text-center">
          <p className="text-xs text-gray-500">
            Cargando detalles de la maquinaria...
          </p>
        </div>
      );
    }

    if (maquinariaId) {
      const selectedMaquinaria = maquinarias.find((m) => m.id === maquinariaId);
      if (selectedMaquinaria) {
        return (
          <div className="rounded-lg border border-[var(--border-color)]">
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--border-color)]">      
              {/* Información de Maquinaria */}
              <div className="flex items-center gap-3 p-2">
                <div className="flex-shrink-0">
                  <TruckIcon className="w-6 h-6 text-cyan-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold ">
                    {selectedMaquinaria.nombre || "-"}
                  </div>
                  <div className="text-xs text-gray-500 ">
                    Código: {selectedMaquinaria.codigo || "-"} | 
                    Placa: {selectedMaquinaria.placa || "-"} | 
                    Obra: {typeof selectedMaquinaria.obra_id === 'string' ? "-" : selectedMaquinaria.obra_id?.nombre || "-"}
                  </div>
                </div>
              </div>

              {/* Información del Operador */}
              <div className="flex items-center gap-3 p-2">
                <div className="flex-shrink-0">
                  <UserIcon className="w-6 h-6 text-cyan-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold ">
                    Operador
                  </div>
                  <div className="text-xs text-gray-600 ">
                    {selectedMaquinaria.empleado_asignado ? (
                      <>
                        {selectedMaquinaria.empleado_asignado.nombres} {selectedMaquinaria.empleado_asignado.apellidos} | 
                        DNI: {selectedMaquinaria.empleado_asignado.dni} | 
                        Fecha Asignación: {new Date(selectedMaquinaria.empleado_asignado.fecha_asignacion).toLocaleDateString("es-ES")} | 
                        Estado: <span className="text-green-500">Activo</span>
                      </>
                    ) : (
                      <span className="text-red-500">No asignado</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      }
    }

    return null;
  };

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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files).filter(validateFile);
      setSelectedFiles((prev) => [...prev, ...newFiles]);
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const removeExistingFile = (fileId: string) => {
    setExistingArchivos(existingArchivos.filter(f => f.id !== fileId));
  };

  const handleAddActividad = () => {
    const nuevaActividad: Actividad = {
      id: `nueva-${Date.now()}`,
      descripcion: ''
    };
    setActividades([...actividades, nuevaActividad]);
  };

  const handleUpdateActividad = (actividadId: string | undefined, field: keyof Actividad, value: string) => {
    if (!actividadId) return;
    setActividades(actividades.map(actividad => {
      if (actividad.id === actividadId) {
        return {
          ...actividad,
          [field]: value
        };
      }
      return actividad;
    }));
  };

  const handleRemoveActividad = (actividadId: string | undefined) => {
    if (!actividadId) return;
    setActividades(actividades.filter(a => a.id !== actividadId));
  };

  const handleAddSistema = (sistemaId: string) => {
    const sistema = sistemaMaquinarias.find((s: SistemaMaquinaria) => s.id === sistemaId);
    if (sistema && !selectedSistemas.some(s => s.sistema_maquinaria_id === sistemaId)) {
      setSelectedSistemas([...selectedSistemas, {
        id: '',
        sistema_maquinaria_id: sistemaId,
        descripcion: ''
      }]);
    }
  };

  const handleRemoveSistema = (sistemaId: string) => {
    setSelectedSistemas(selectedSistemas.filter(s => s.sistema_maquinaria_id !== sistemaId));
    setExistingSistemas(existingSistemas.filter(s => s.sistema_maquinaria_id !== sistemaId));
  };

  const onSubmit = async (data: InformeMaquinariaInputSchema) => {
    try {
      // Validar que haya al menos una actividad
      if (actividades.length === 0) {
        toast.error("Debe agregar al menos una actividad");
        return;
      }

      // Validar que todas las actividades tengan descripción
      const actividadesSinDescripcion = actividades.filter(actividad => !actividad.descripcion.trim());
      if (actividadesSinDescripcion.length > 0) {
        toast.error("Todas las actividades deben tener una descripción");
        return;
      }

      const extractId = (value: IdValue): string => {
        if (typeof value === 'string') return value;
        if (value?.id) return value.id;
        if (value?._id) return value._id;
        throw new Error('No se pudo extraer el ID del valor');
      };

      const informeCompleto: ReporteMaquinariaCompletoInput = {
        ...data,
        id: reporte?.id,
        maquinaria_id: extractId(data.maquinaria_id),
        empleado_id: extractId(data.empleado_id),
        usuario_id: extractId(data.usuario_id),
        reporte_tipo_id: extractId(data.reporte_tipo_id),
        fecha: new Date(data.fecha),
        codigo_ot: data.codigo_ot,
        actividades: actividades.map(actividad => ({
          id: actividad.id?.startsWith('nueva-') ? undefined : actividad.id,
          descripcion: actividad.descripcion
        })),
        sistemas_maquinaria: [
          ...existingSistemas.map(sistema => ({
            id: sistema.id,
            sistema_maquinaria_id: sistema.sistema_maquinaria_id,
            descripcion: sistema.descripcion
          })),
          ...selectedSistemas
            .filter(s => !s.id) // Solo nuevos sistemas (sin ID)
            .map(sistema => ({
              sistema_maquinaria_id: sistema.sistema_maquinaria_id,
              descripcion: sistema.descripcion
            }))
        ],
        archivos: [
          ...existingArchivos.map(archivo => ({
            id: archivo.id,
            tipo: archivo.tipo as "imagen" | "documento",
            file: null
          })),
          ...selectedFiles.map(file => ({
            tipo: file.type.startsWith("image/") ? "imagen" as const : "documento" as const,
            file: Promise.resolve({
              filename: file.name,
              mimetype: file.type,
              encoding: 'binary',
              createReadStream: () => file.stream() as unknown as NodeJS.ReadableStream
            })
          }))
        ]
      };

      if (reporte?.id) {
        // console.log(JSON.stringify(informeCompleto, null, 2));
        await updateInformeCompleto({ 
          id: reporte.id,
          data: informeCompleto
        });
        queryClient.invalidateQueries({ queryKey: ['informe-completo', reporte.id] });
        onClose();
      } else {
        await createInformeCompleto(informeCompleto);
        onClose();
      }
    } catch (error) {
      console.error("Error al guardar informe:", error);
      setError("Error al guardar el informe");
    }
  };

  useEffect(() => {
    if (isCreateOnly && reporte) {
      onClose();
    }
  }, [isCreateOnly, reporte, onClose]);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-2">
      {error && (
        <div className="p-2 bg-red-100 border border-red-400 text-red-700 rounded text-xs">
          {error}
        </div>
      )}

      {/* Datos de la maquinaria */}
      {renderMaquinariaInfo()}

      {/* Datos del Informe */}
      <div className="space-y-2">
        <h3 className="font-bold text-xs">
          Datos del Informe
        </h3>
        <div className="p-2 rounded-lg border border-[var(--border-color)]">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-bold mb-1">Maquinaria *</label>
              <Select
                {...register("maquinaria_id")}
                disabled={isLoadingMaquinarias || disableMaquinariaSelect}
                className="w-full"
              >
                <option className="bg-[var(--background)]" value="">Seleccione una maquinaria</option>
                {maquinarias.map((maq) => (
                  <option key={maq.id} value={maq.id} className="bg-[var(--background)]">
                    {maq.codigo} | {maq.nombre}
                  </option>
                ))}
              </Select>
              {errors.maquinaria_id?.message && (
                <p className="mt-1 text-xs text-red-500">{errors.maquinaria_id.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Tipo de Informe *</label>
              <Controller
                name="reporte_tipo_id"
                control={control}
                render={({ field: { onChange, value, ...field } }) => (
                  <Select
                    {...field}
                    value={typeof value === 'string' ? value : ''}
                    onChange={(e) => onChange(e.target.value)}
                    disabled={isLoadingReporteTipos}
                    className="w-full bg-[var(--background)]"
                  >
                    <option value="">Seleccione un tipo de informe</option>
                    {reporteTipos
                      .filter(
                        tipo => tipo.id !== "67edaf4d83907ed975bcea4b" && 
                        tipo.id !== "682b6df45e2787779afed99c" &&
                        tipo.id !== "6834adb6fbb6478a7dd156a1" &&
                        tipo.id !== "6834d801fbb6478a7dd156a4"
                      )
                      .map((tipo) => (
                        <option 
                          key={tipo.id} 
                          value={tipo.id} 
                          className="bg-[var(--background)]"
                        >
                          {tipo.nombre}
                        </option>
                      ))}
                  </Select>
                )}
              />
              {errors.reporte_tipo_id?.message && (
                <p className="mt-1 text-xs text-red-500">{errors.reporte_tipo_id.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Importancia *</label>
              <Select {...register("importancia")} className="w-full">
                <option className="bg-[var(--background)]" value="">Seleccione la importancia</option>
                <option className="bg-[var(--background)]" value="Alta">Alta</option>
                <option className="bg-[var(--background)]" value="Media">Media</option>
                <option className="bg-[var(--background)]" value="Baja">Baja</option>
              </Select>
              {errors.importancia?.message && (
                <p className="mt-1 text-xs text-red-500">{errors.importancia.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Ultimo Horómetro *</label>
              <Input
                type="number"
                {...register("horometro", { valueAsNumber: true })}
                className="w-full"
                onFocus={(e) => e.target.select()}
              />
              {errors.horometro?.message && (
                <p className="mt-1 text-xs text-red-500">{errors.horometro.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Fecha *</label>
              <Input
                type="date"
                {...register("fecha")}
                className="w-full"
              />
              {errors.fecha?.message && (
                <p className="mt-1 text-xs text-red-500">{errors.fecha.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Código OT <span className="text-red-500">(Enlace a la OT)</span></label>
              <Input
                type="text"
                {...register("codigo_ot")}
                className="w-full"
                placeholder="Ingrese el código OT"
              />
              {errors.codigo_ot?.message && (
                <p className="mt-1 text-xs text-red-500">{errors.codigo_ot.message}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Actividades */}
      <div className="space-y-2">
        <h3 className="font-bold text-xs">
          Actividades realizadas *
        </h3>
        <div className="p-2 rounded-lg border border-[var(--border-color)]">
          <div className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-xs min-w-[600px]">
                <thead>
                  <tr className="bg-[var(--content-bg)]">
                    <th className="p-2 border border-[var(--border-color)] whitespace-nowrap sm:whitespace-normal">Descripción</th>
                    <th className="p-2 border border-[var(--border-color)] whitespace-nowrap sm:whitespace-normal w-10">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {actividades.map((actividad) => (
                    <tr key={actividad.id} className="hover:bg-[var(--content-bg)]">
                      <td className="p-0.5 border border-[var(--border-color)] whitespace-nowrap sm:whitespace-normal">
                        <Input
                          type="text"
                          value={actividad.descripcion}
                          onChange={(e) => handleUpdateActividad(actividad.id, 'descripcion', e.target.value)}
                          className="w-full px-2 py-1 text-xs border border-[var(--border-color)] rounded"
                          placeholder="Ingrese la descripción de la actividad"
                        />
                      </td>
                      <td className="p-0.5 border border-[var(--border-color)] text-center whitespace-nowrap sm:whitespace-normal">
                        <div className="flex justify-center gap-1">
                          <button
                            onClick={() => handleRemoveActividad(actividad.id)}
                            className="text-red-500 hover:text-red-700 p-1 rounded-full hover:bg-red-50"
                            title="Eliminar actividad"
                          >
                            <XMarkIcon className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <button
                type="button"
                onClick={handleAddActividad}
                className="w-full flex items-center justify-center gap-1 p-2 text-xs text-[var(--primary)] hover:bg-[var(--content-bg)] rounded border border-dashed border-[var(--border-color)]"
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
        <h3 className="font-bold text-xs">
          Sistemas de Maquinaria
        </h3>
        <div className="p-2 rounded-lg border border-[var(--border-color)]">
          <div className="space-y-4">
            <Select
              className="w-full"
              disabled={isLoadingSistemaMaquinarias}
              onChange={(e) => {
                if (e.target.value) {
                  handleAddSistema(e.target.value);
                }
              }}
            >
              <option className="bg-[var(--background)]" value="">Seleccione un sistema</option>
              {sistemaMaquinarias
                .filter((sistema: SistemaMaquinaria) => !selectedSistemas.some(s => s.sistema_maquinaria_id === sistema.id))
                .map((sistema: SistemaMaquinaria) => (
                  <option className="bg-[var(--background)]" key={sistema.id} value={sistema.id}>
                    {sistema.nombre}
                  </option>
                ))}
            </Select>
            
            {selectedSistemas.length > 0 && (
              <div className="flex flex-wrap gap-2 p-3 border border-[var(--border-color)] rounded-md ">
                {selectedSistemas.map((sistema) => {
                  const sistemaInfo = sistemaMaquinarias.find((s: SistemaMaquinaria) => s.id === sistema.sistema_maquinaria_id);
                  return (
                    <div
                      key={`sistema-${sistema.sistema_maquinaria_id}-${sistema.id || 'new'}`}
                      className="flex items-center gap-2 px-3 py-1.5 bg-blue-100 text-blue-800 rounded-full text-xs font-medium"
                    >
                      <span>{sistemaInfo?.nombre || sistema.sistema_maquinaria_id}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSistema(sistema.sistema_maquinaria_id)}
                        className="text-blue-600 hover:text-blue-800 transition-colors"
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
        <label htmlFor="descripcion" className="block text-xs font-bold mb-2">Descripción final*</label>        
        <Textarea
          {...register("descripcion")}
          className="w-full"
          rows={3}
          placeholder="Ingrese la descripción del informe..."
        />        
      </div>

      {/* Archivos */}
      <div className="space-y-2">
        <h3 className="font-bold text-xs">
          Archivos Adjuntos *
        </h3>
        <div className="p-2 rounded-lg border border-[var(--border-color)]">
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
              className="p-2 rounded-lg transition-colors duration-200 cursor-pointer gap-1.5"
              type="button"
              onClick={() => document.getElementById('file-upload')?.click()}
            >
              <PaperClipIcon className="w-4 h-4" />
              Seleccionar archivo
            </Button>
          </div>

          {selectedFiles.length > 0 && (
            <div className="mt-4 space-y-2">
              <h4 className="text-xs font-bold">Archivos a subir</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {selectedFiles.map((file, index) => (
                  <div
                    key={`file-${index}-${file.name}`}
                    className="flex items-center justify-between p-1 border border-[var(--border-color)] rounded-md "
                  >
                    <div className="flex items-center gap-2">
                      {file.type.startsWith("image/") ? (
                        <PhotoIcon className="w-5 h-5 text-gray-500" />
                      ) : (
                        <DocumentIcon className="w-5 h-5 text-gray-500" />
                      )}
                      <span className="text-xs truncate max-w-[150px]">
                        {file.name}
                      </span>
                    </div>
                    <Button
                      variant="danger"
                      light
                      className="p-1.5 rounded-lg transition-colors duration-200"
                      onClick={() => removeFile(index)}
                    >
                      <TrashIcon className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {existingArchivos.length > 0 && (
            <div className="mt-4 space-y-2">
              <h4 className="text-xs font-bold">Archivos existentes</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {existingArchivos.map((archivo) => (
                  <div
                    key={`existing-file-${archivo.id}`}
                    className="flex items-center justify-between p-1 border border-[var(--border-color)] rounded-md "
                  >
                    <div 
                      className="flex items-center gap-2 cursor-pointer hover:text-blue-500 transition-colors"
                      onClick={() => {
                        if (archivo.tipo === "imagen") {
                          window.open(archivo.url, '_blank');
                        } else {
                          window.open(archivo.url, '_blank');
                        }
                      }}
                    >
                      {archivo.tipo === "imagen" ? (
                        <PhotoIcon className="w-5 h-5 text-gray-500" />
                      ) : (
                        <DocumentIcon className="w-5 h-5 text-gray-500" />
                      )}
                      <span className="text-xs truncate max-w-[150px]">
                        {archivo.url.split('-').pop()}
                      </span>
                    </div>
                    <Button
                      variant="danger"
                      light
                      className="p-1.5 rounded-lg transition-colors duration-200"
                      onClick={() => removeExistingFile(archivo.id)}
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

      <div className="flex justify-end gap-3 mt-6">
        <Button
          type="button"
          variant="secondary"
          onClick={onClose}
          disabled={isCreatingCompleto || isUpdatingCompleto}
          className="px-4 py-2"
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          variant="primary"
          disabled={isCreatingCompleto || isUpdatingCompleto || !isFormValid}
          className="min-w-[120px] px-4 py-2 relative"
        >
          {(isCreatingCompleto || isUpdatingCompleto) ? (
            <div className="flex items-center justify-center gap-2">
              <LoadingSpinner size="sm" />
              <span>{reporte ? "Actualizando..." : "Creando..."}</span>
            </div>
          ) : (
            reporte ? "Actualizar" : "Crear"
          )}
        </Button>
      </div>
    </form>
  );
}; 