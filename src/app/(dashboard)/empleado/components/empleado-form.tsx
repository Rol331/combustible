"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Input from "@/components/ui/input";
import Select from "@/components/ui/select";
import { useEmpleado } from "@/hooks/useEmpleado";
import { useTipoDocumentoEmpleado } from "@/hooks/useTipoDocumentoEmpleado";
import { useMaquinaria } from "@/hooks/useMaquinaria";
import {
  EmpleadoInputSchema,
  empleadoInputSchema,
} from "../schemas/empleado.schema";
import { Empleado, Cargo, VMaquinariaEmpleadoInput, VMaquinariaEmpleado } from "@/types/empleado.types";
import { Documento } from "@/types/documento.types";
import { Maquinaria } from "@/types/maquinaria.types";
import { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import { CloudArrowUpIcon, EyeIcon, TrashIcon } from "@heroicons/react/24/outline";
import Button from "@/components/ui/button";
// Constantes
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_FILE_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png'
];

// Interfaces y tipos
interface EmpleadoFormProps {
  empleado?: Empleado | null;
  onClose: () => void;
}

interface PendingChanges {
  fechas: { [key: string]: string };
  archivos: { [key: string]: File | null };
  maquinaria?: { [key: string]: { maquinaria_id: string; fecha_asignacion: string; estado_asignacion: boolean } };
}

// Componente principal
export function EmpleadoForm({ empleado, onClose }: EmpleadoFormProps) {
  // Hooks y estados
  const {
    createEmpleado,
    updateEmpleado,
    addDocumentoEmpleado,
    updateDocumentoEmpleado,
    cargos,
    isLoadingCargos,
    documentosEmpleado,
    addMaquinariaEmpleado,
    deleteMaquinariaEmpleado,
    maquinariasEmpleado,
    isAddingMaquinaria,
    isDeletingMaquinaria,
  } = useEmpleado(empleado?.id);

  const { tiposDocumentoEmpleado } = useTipoDocumentoEmpleado();
  const { maquinarias, isLoading: isLoadingMaquinarias } = useMaquinaria();

  const [fileName, setFileName] = useState<{ [key: string]: string }>({});
  const [fechas, setFechas] = useState<{ [key: string]: string }>({});
  const [pendingChanges, setPendingChanges] = useState<PendingChanges>({
    fechas: {},
    archivos: {}
  });
  const [selectedMaquinaria, setSelectedMaquinaria] = useState<string>('');
  const [fechaAsignacion, setFechaAsignacion] = useState<string>(new Date().toISOString().split('T')[0]);
  const [estadoAsignacion, setEstadoAsignacion] = useState<boolean>(true);

  // Formulario
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EmpleadoInputSchema>({
    resolver: zodResolver(empleadoInputSchema),
    defaultValues: empleado
      ? {
          ...empleado,
          cargo_id:
            typeof empleado.cargo_id === "object"
              ? empleado.cargo_id.id
              : empleado.cargo_id,
        }
      : {
          dni: "",
          nombres: "",
          apellidos: "",
          telefono: "",
          contacto: "",
          telefono_secundario: "",
          cargo_id: "",
          estado: true,
        },
  });

  // Efectos
  useEffect(() => {
    if (empleado && documentosEmpleado) {
      const initialDates = documentosEmpleado.reduce((acc: { [key: string]: string }, doc: { documento_id: string; fecha?: string }) => {
        if (doc.fecha) {
          acc[doc.documento_id] = new Date(doc.fecha).toISOString().split('T')[0];
        }
        return acc;
      }, {} as { [key: string]: string });

      setFechas(initialDates);
    }
  }, [empleado, documentosEmpleado]);

  // Funciones auxiliares
  const validateFile = (file: File | null): boolean => {
    if (!file) return true;

    if (file.size > MAX_FILE_SIZE) {
      toast.error('El archivo no debe superar los 5MB');
      return false;
    }

    if (!ALLOWED_FILE_TYPES.includes(file.type)) {
      toast.error('Tipo de archivo no permitido');
      return false;
    }

    return true;
  };

  const handleDateChange = (documentoId: string, value: string) => {
    setPendingChanges(prev => ({
      ...prev,
      fechas: {
        ...prev.fechas,
        [documentoId]: value
      }
    }));

    setFechas(prev => ({ ...prev, [documentoId]: value }));
  };

  const handleFileChange = (documentoId: string, file: File | null) => {
    if (file) {
      if (validateFile(file)) {
        setPendingChanges(prev => ({
          ...prev,
          archivos: {
            ...prev.archivos,
            [documentoId]: file
          }
        }));
        setFileName(prev => ({ ...prev, [documentoId]: file.name }));
      }
    } else {
      setPendingChanges(prev => ({
        ...prev,
        archivos: {
          ...prev.archivos,
          [documentoId]: null
        }
      }));
      setFileName(prev => ({ ...prev, [documentoId]: '' }));
    }
  };

  const handleAsignarMaquinaria = async () => {
    if (!selectedMaquinaria || !fechaAsignacion) return;

    try {
      await addMaquinariaEmpleado({
        empleado_id: empleado?.id || '',
        maquinaria_id: selectedMaquinaria,
        fecha: fechaAsignacion,
        estado: estadoAsignacion
      });
      setSelectedMaquinaria('');
      setFechaAsignacion(new Date().toISOString().split('T')[0]);
      setEstadoAsignacion(true);
    } catch (error) {
      console.error('Error al asignar maquinaria:', error);
    }
  };

  const handleEliminarMaquinaria = async (id: string) => {
    try {
      await deleteMaquinariaEmpleado(id);
      toast.success('Maquinaria eliminada exitosamente');
    } catch (error) {
      console.error('Error al eliminar maquinaria:', error);
      toast.error('Error al eliminar la maquinaria');
    }
  };

  // Manejador principal del formulario
  const onSubmit = async (data: EmpleadoInputSchema) => {
    try {
      let empleadoId;
      
      // Primero crear o actualizar el empleado
      if (empleado) {
        await updateEmpleado({ id: empleado.id, input: data });
        empleadoId = empleado.id;
      } else {
        const newEmpleado = await createEmpleado({ id: '', input: data });
        if (!newEmpleado) {
          throw new Error('No se pudo crear el empleado');
        }
        empleadoId = newEmpleado.id;
      }

      // Procesar asignaciones de maquinaria pendientes
      if (pendingChanges.maquinaria) {
        const maquinariaPromises = Object.values(pendingChanges.maquinaria).map(async (maq) => {
          const input: VMaquinariaEmpleadoInput = {
            empleado_id: empleadoId,
            maquinaria_id: maq.maquinaria_id,
            fecha: maq.fecha_asignacion,
            estado: maq.estado_asignacion
          };
          await addMaquinariaEmpleado(input);
        });
        await Promise.all(maquinariaPromises);
      }

      // Luego procesar los documentos
      if (!tiposDocumentoEmpleado || tiposDocumentoEmpleado.length === 0) {
        console.warn('No hay documentos disponibles para procesar');
        return;
      }

      const updatePromises = [];

      for (const documento of tiposDocumentoEmpleado) {
        const documentoId = documento.id;
        const documentoExistente = documentosEmpleado?.find(
          (doc: { empleado_id: string; documento_id: string }) => 
            doc.empleado_id === empleadoId && doc.documento_id === documentoId
        );

        const fechaValue = fechas[documentoId];
        const file = pendingChanges.archivos[documentoId];

        if (documentoExistente) {
          const fechaActual = new Date(documentoExistente.fecha).toISOString().split('T')[0];
          
          if ((!fechaValue || fechaValue === fechaActual) && !file) {
            continue;
          }
        } else {
          if (!fechaValue && !file) {
            continue;
          }
        }

        const formData = new FormData();
        const operations = {
          query: documentoExistente 
            ? 'mutation UpdateVDocumentoEmpleado($id: ID!, $data: VDocumentoEmpleadoInput!) { updateVDocumentoEmpleado(id: $id, data: $data) { id empleado_id documento_id fecha estado url } }'
            : 'mutation AddVDocumentoEmpleado($data: VDocumentoEmpleadoInput!) { addVDocumentoEmpleado(data: $data) { id empleado_id documento_id fecha estado url } }',
          variables: {
            ...(documentoExistente ? { id: documentoExistente.id } : {}),
            data: {
              empleado_id: empleadoId,
              documento_id: documentoId,
              fecha: fechaValue ? new Date(fechaValue).toISOString() : documentoExistente?.fecha,
              estado: true
            }
          }
        };

        formData.append('operations', JSON.stringify(operations));

        if (file) {
          formData.append('map', JSON.stringify({
            "0": ["variables.data.file"]
          }));
          formData.append('0', file);
        } else {
          formData.append('map', JSON.stringify({}));
        }

        try {
          updatePromises.push(
            documentoExistente
              ? updateDocumentoEmpleado({
                  id: documentoExistente.id,
                  input: formData
                })
              : addDocumentoEmpleado(formData)
          );
        } catch (error) {
          console.error(`Error al procesar documento ${documentoId}:`, error);
          toast.error(`Error al procesar el documento ${documento.nombre}`);
        }
      }

      if (updatePromises.length > 0) {
        await Promise.all(updatePromises);
      }

      setPendingChanges({ fechas: {}, archivos: {}, maquinaria: {} });
      toast.success('Empleado y documentos actualizados correctamente');
      onClose();
    } catch (error) {
      console.error('Error al guardar empleado y documentos:', error);
      toast.error('Error al guardar el empleado y documentos');
    }
  };

  return (
    <div>
      <form
        id="empleado-form"
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4 text-xs"
      >
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block font-medium mb-1 text-xs">DNI</label>
            <Input {...register("dni")} placeholder="Ingrese el DNI" className="text-xs" />
            {errors.dni && (
              <p className="mt-1 text-red-500 text-xs">{errors.dni.message}</p>
            )}
          </div>

          <div>
            <label className="block font-medium text-[var(--text-primary)] mb-1 text-xs">
              Nombres
            </label>
            <Input {...register("nombres")} placeholder="Ingrese los nombres" className="text-xs" />
            {errors.nombres && (
              <p className="mt-1 text-red-500 text-xs">{errors.nombres.message}</p>
            )}
          </div>

          <div>
            <label className="block font-medium text-[var(--text-primary)] mb-1 text-xs">
              Apellidos
            </label>
            <Input {...register("apellidos")} placeholder="Ingrese los apellidos" className="text-xs" />
            {errors.apellidos && (
              <p className="mt-1 text-red-500 text-xs">{errors.apellidos.message}</p>
            )}
          </div>

          <div>
            <label className="block font-medium text-[var(--text-primary)] mb-1 text-xs">
              Teléfono
            </label>
            <Input {...register("telefono")} placeholder="Ingrese el teléfono" className="text-xs" />
            {errors.telefono && (
              <p className="mt-1 text-red-500 text-xs">{errors.telefono.message}</p>
            )}
          </div>

          <div>
            <label className="block font-medium text-[var(--text-primary)] mb-1 text-xs">
              Contacto
            </label>
            <Input {...register("contacto")} placeholder="Ingrese el contacto" className="text-xs" />
            {errors.contacto && (
              <p className="mt-1 text-red-500 text-xs">{errors.contacto.message}</p>
            )}
          </div>

          <div>
            <label className="block font-medium text-[var(--text-primary)] mb-1 text-xs">
              Teléfono Secundario
            </label>
            <Input {...register("telefono_secundario")} placeholder="Ingrese el teléfono secundario" className="text-xs" />
            {errors.telefono_secundario && (
              <p className="mt-1 text-red-500 text-xs">{errors.telefono_secundario.message}</p>
            )}
          </div>

          <div>
            <label className="block font-medium text-[var(--text-primary)] mb-1 text-xs">
              Cargo
            </label>
            <Select {...register("cargo_id")} disabled={isLoadingCargos} className="text-xs">
              <option value="">Seleccione un cargo</option>
              {cargos.map((cargo: Cargo) => (
                <option key={cargo.id} value={cargo.id} className="text-xs">
                  {cargo.nombre}
                </option>
              ))}
            </Select>
            {errors.cargo_id && (
              <p className="mt-1 text-red-500 text-xs">{errors.cargo_id.message}</p>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <Input
              type="checkbox"
              {...register("estado")}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <label className="font-medium text-[var(--text-secondary)] text-xs">
              Activo
            </label>
          </div>
        </div>
      </form>

      <div className="mt-8">
        <h2 className="text-xs font-semibold mb-4">Documentos Asociados</h2>
        <div className="overflow-x-auto rounded-lg">
          <table className="min-w-full">
            <thead className="bg-blue-500/30">
              <tr>
                <th className="p-2 text-left font-semibold text-xs">Nombre</th>
                <th className="p-2 border-s-1 border-white/30 text-left font-semibold text-xs">
                  Fecha
                </th>
                <th className="p-2 border-s-1 border-white/30 text-left font-semibold w-10 text-xs">
                  Url
                </th>
                <th className="p-2 border-s-1 border-white/30 text-left font-semibold w-10 min-w-10 text-xs">
                </th>
              </tr>
            </thead>
            <tbody className="bg-blue-500/15">
              {tiposDocumentoEmpleado.map((documento: Documento) => {
                const documentoExistente = documentosEmpleado?.find(
                  (doc: { documento_id: string }) => doc.documento_id === documento.id
                );
                
                return (
                  <tr
                    key={documento.id}
                    className="hover:bg-white/50 transition-colors"
                  >
                    <td className="px-2 py-1 border-t-2 border-white/30 text-xs">
                      {documento.nombre}
                    </td>
                    <td className="px-2 py-1 border-t-2 border-s border-white/30">
                      <Input 
                        type="date"
                        value={fechas[documento.id] || ''}
                        onChange={(e) => {
                          handleDateChange(documento.id, e.target.value);
                        }}
                        className="text-xs"
                      />
                    </td>
                    <td className="px-2 py-1 border-t-2 border-s border-white/30">
                      {(fileName[documento.id] || documentoExistente?.url) && (
                        <a
                          href={documentoExistente?.url || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-green-500 hover:text-green-700 underline"
                        >
                          <EyeIcon className="w-6" />
                        </a>
                      )}
                    </td>
                    <td className="px-2 py-1 border-t-2 border-s border-white/30 text-center">
                      <div className="relative">
                        <input
                          type="file"
                          className="hidden"
                          id={`file-${documento.id}`}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            handleFileChange(documento.id, file || null);
                          }}
                          accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                        />
                        <label
                          htmlFor={`file-${documento.id}`}
                          className="inline-flex items-center justify-center p-1 bg-blue-500 text-white rounded-full hover:bg-blue-600 cursor-pointer"
                        >
                          <CloudArrowUpIcon className="w-5" />
                        </label>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-8">
        <h2 className="text-xs font-semibold mb-4">Maquinarias Asignadas</h2>
        <div className="grid grid-cols-3 gap-4 mb-4">
          <div className="col-span-2">
            <Select
              value={selectedMaquinaria}
              onChange={(e) => setSelectedMaquinaria(e.target.value)}
              disabled={isLoadingMaquinarias}
              className="text-xs"
            >
              <option value="" className="text-gray-400">Seleccione una maquinaria</option>
              {maquinarias.map((maq: Maquinaria) => (
                <option 
                  key={maq.id} 
                  value={maq.id}
                  className="text-xs py-2"
                >
                  {maq.codigo} | {maq.nombre} | Placa: {maq.placa}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Input
              type="date"
              value={fechaAsignacion}
              onChange={(e) => setFechaAsignacion(e.target.value)}
              className="text-xs"
            />
          </div>
          <div>
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={estadoAsignacion}
                onChange={(e) => setEstadoAsignacion(e.target.checked)}
                className="text-xs"
              />
              <span className="text-xs">Activo</span>
            </label>
          </div>
        </div>
        <button
          type="button"
          onClick={handleAsignarMaquinaria}
          disabled={!selectedMaquinaria || !fechaAsignacion || isAddingMaquinaria}
          className="bg-blue-500 text-white px-4 py-2 rounded text-xs hover:bg-blue-600 disabled:opacity-50"
        >
          {isAddingMaquinaria ? 'Asignando...' : 'Asignar Maquinaria'}
        </button>

        <div className="mt-4">
          <table className="min-w-full">
            <thead className="bg-blue-500/30">
              <tr>
                <th className="p-2 text-left font-semibold text-xs">Código</th>
                <th className="p-2 text-left font-semibold text-xs">Nombre</th>
                <th className="p-2 text-left font-semibold text-xs">Fecha Asignación</th>
                <th className="p-2 text-left font-semibold text-xs">Estado</th>
                <th className="p-2 text-left font-semibold text-xs"></th>
              </tr>
            </thead>
            <tbody className="bg-blue-500/15">
              {maquinariasEmpleado && maquinariasEmpleado.length > 0 ? (
                maquinariasEmpleado.map((maq: VMaquinariaEmpleado) => (
                  <tr key={maq.id} className="hover:bg-white/50 transition-colors">
                    <td className="px-2 py-1 border-t-2 border-white/30 text-xs">
                      {maq.maquinaria_id?.codigo || '-'}
                    </td>
                    <td className="px-2 py-1 border-t-2 border-white/30 text-xs">
                      {maq.maquinaria_id?.nombre || '-'}
                    </td>
                    <td className="px-2 py-1 border-t-2 border-white/30 text-xs">
                      {maq.fecha ? new Date(maq.fecha).toLocaleDateString() : '-'}
                    </td>
                    <td className="px-2 py-1 border-t-2 border-white/30 text-[10px]">
                      <span className={`${maq.estado ? 'bg-green-500/50 px-2 py-1 rounded-full' : 'bg-red-500/50 px-2 py-1 rounded-full'}`}>
                        {maq.estado ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-2 py-1 border-t-2 border-white/30 text-center">
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => handleEliminarMaquinaria(maq.id)}
                        disabled={isDeletingMaquinaria}
                      >
                        <TrashIcon className="w-4 h-4" />
                        {isDeletingMaquinaria ? 'Eliminando...' : ''}
                      </Button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-2 py-4 text-center text-xs text-gray-500">
                    No hay maquinarias asignadas
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
} 