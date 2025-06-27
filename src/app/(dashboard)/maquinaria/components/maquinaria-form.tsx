"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Input from "@/components/ui/input";
import Select from "@/components/ui/select";
import Textarea from "@/components/ui/textarea";
import { useMaquinaria } from "@/hooks/useMaquinaria";
import { useDocumento } from "@/hooks/useDocumento";
import {
  MaquinariaInputSchema,
  maquinariaInputSchema,
} from "../schemas/maquinaria.schema";
import { Maquinaria, TipoMaquinaria, Obra, TipoCombustible } from "@/types/maquinaria.types";
import { Documento } from "@/types/documento.types";
import { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import { CloudArrowUpIcon, EyeIcon } from "@heroicons/react/24/outline";

// Constantes
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
const ALLOWED_FILE_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png'
];

// Interfaces y tipos
interface MaquinariaFormProps {
  maquinaria?: Maquinaria | null;
  onClose: () => void;
  onSuccess: (maquinaria: Maquinaria) => void;
}

interface PendingChanges {
  fechas: { [key: string]: { inicio?: string; vencimiento?: string } };
  archivos: { [key: string]: File | null };
}

// Componente principal
export function MaquinariaForm({ maquinaria, onClose, onSuccess }: MaquinariaFormProps) {
  // Hooks y estados
  const {
    createMaquinaria,
    updateMaquinaria,
    addDocumentoMaquinaria,
    updateDocumentoMaquinaria,
    tipoMaquinarias,
    tipoCombustibles,
    isLoading: isLoadingTipos,
    obras,
    isLoading: isLoadingObras,
    documentosMaquinaria,
  } = useMaquinaria(maquinaria);

  const { documentos } = useDocumento();

  const [fileName, setFileName] = useState<{ [key: string]: string }>({});
  const [fechaInicio, setFechaInicio] = useState<{ [key: string]: string }>({});
  const [fechaVencimiento, setFechaVencimiento] = useState<{ [key: string]: string }>({});
  const [pendingChanges, setPendingChanges] = useState<PendingChanges>({
    fechas: {},
    archivos: {}
  });

  // Formulario
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm<MaquinariaInputSchema>({
    resolver: zodResolver(maquinariaInputSchema),
    defaultValues: maquinaria
      ? {
          ...maquinaria,
          tipo_id:
            typeof maquinaria.tipo_id === "object"
              ? maquinaria.tipo_id.id
              : maquinaria.tipo_id,
          tipo_combustible_id:
            maquinaria.tipo_combustible_id && typeof maquinaria.tipo_combustible_id === "object"
              ? maquinaria.tipo_combustible_id.id
              : maquinaria.tipo_combustible_id || "",
          obra_id:
            typeof maquinaria.obra_id === "object"
              ? maquinaria.obra_id.id
              : maquinaria.obra_id,
          year: maquinaria.year || new Date().getFullYear(),
          year_compra: maquinaria.year_compra || new Date().getFullYear(),
        }
      : {
          codigo: "",
          serie: "",
          nombre: "",
          descripcion: "",
          tipo_id: "",
          tipo_combustible_id: "",
          modelo: "",
          year: new Date().getFullYear(),
          year_compra: new Date().getFullYear(),
          obra_id: "",
          placa: "",
          estado: true,
        },
  });

  // Asegurarse de que los campos numéricos siempre tengan un valor válido
  useEffect(() => {
    if (!maquinaria) {
      setValue('year', new Date().getFullYear());
      setValue('year_compra', new Date().getFullYear());
    }
  }, [maquinaria, setValue]);

  // Asegurarse de que los select tengan los valores correctos cuando los datos estén cargados
  useEffect(() => {
    if (maquinaria && !isLoadingTipos && !isLoadingObras) {
      const tipoId = typeof maquinaria.tipo_id === "object" ? maquinaria.tipo_id.id : maquinaria.tipo_id;
      const tipoCombustibleId = typeof maquinaria.tipo_combustible_id === "object" ? maquinaria.tipo_combustible_id.id : maquinaria.tipo_combustible_id;
      const obraId = typeof maquinaria.obra_id === "object" ? maquinaria.obra_id.id : maquinaria.obra_id;

      // Verificar que los valores existan en las opciones disponibles
      const tipoExists = tipoMaquinarias.some(tipo => tipo.id === tipoId);
      const tipoCombustibleExists = tipoCombustibles.some(tipo => tipo.id === tipoCombustibleId);
      const obraExists = obras.some(obra => obra.id === obraId);

      if (tipoExists) {
        setValue('tipo_id', tipoId);
      }
      if (tipoCombustibleExists) {
        setValue('tipo_combustible_id', tipoCombustibleId);
      }
      if (obraExists) {
        setValue('obra_id', obraId);
      }
    }
  }, [maquinaria, tipoMaquinarias, tipoCombustibles, obras, isLoadingTipos, isLoadingObras, setValue]);

  // Verificar los valores actuales de los select
  // useEffect(() => {
  //   console.log('Valores actuales:', {
  //     tipo_id: watch('tipo_id'),
  //     tipo_combustible_id: watch('tipo_combustible_id'),
  //     obra_id: watch('obra_id'),
  //     maquinaria,
  //     tipoMaquinarias,
  //     tipoCombustibles,
  //     obras
  //   });
  // }, [watch('tipo_id'), watch('tipo_combustible_id'), watch('obra_id'), maquinaria, tipoMaquinarias, tipoCombustibles, obras]);

  // Agregar efecto para mostrar errores de validación
  useEffect(() => {
    if (Object.keys(errors).length > 0) {
      const firstError = Object.values(errors)[0];
      if (firstError?.message) {
        toast.error(firstError.message);
      }
    }
  }, [errors]);

  // Inicializar las fechas cuando se cargan los documentos
  useEffect(() => {
    if (documentosMaquinaria.length > 0) {
      const initialFechas: { [key: string]: string } = {};
      documentosMaquinaria.forEach((doc: { documento_id: string; fecha_inicio?: string; fecha_vencimiento?: string }) => {
        if (doc.fecha_inicio) {
          initialFechas[doc.documento_id] = doc.fecha_inicio.split('T')[0];
        }
        if (doc.fecha_vencimiento) {
          initialFechas[doc.documento_id] = doc.fecha_vencimiento.split('T')[0];
        }
      });
      setFechaInicio(initialFechas);
      setFechaVencimiento(initialFechas);
    }
  }, [documentosMaquinaria]);

  // Funciones auxiliares
  const validateFile = (file: File | null): boolean => {
    if (!file) return true;

    if (file.size > MAX_FILE_SIZE) {
      toast.error('El archivo no debe superar los 50MB');
      return false;
    }

    if (!ALLOWED_FILE_TYPES.includes(file.type)) {
      toast.error('Tipo de archivo no permitido');
      return false;
    }

    return true;
  };

  const handleDateChange = (documentoId: string, tipo: 'inicio' | 'vencimiento', value: string) => {
    setPendingChanges(prev => ({
      ...prev,
      fechas: {
        ...prev.fechas,
        [documentoId]: {
          ...prev.fechas[documentoId],
          [tipo]: value
        }
      }
    }));

    if (tipo === 'inicio') {
      setFechaInicio(prev => ({ ...prev, [documentoId]: value }));
    } else {
      setFechaVencimiento(prev => ({ ...prev, [documentoId]: value }));
    }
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
  
  // Manejador principal del formulario
  const onSubmit = async (data: MaquinariaInputSchema) => {
    try {
      let maquinariaId;
      
      const documentosPromises = Object.keys(pendingChanges.archivos).map(async (documentoId) => {
        if (!validateFile(pendingChanges.archivos[documentoId])) {
          throw new Error(`Error en validación del documento ${documentoId}`);
        }
      });

      await Promise.all(documentosPromises);

      if (maquinaria) {
        const hasChanges = Object.keys(data).some(key => {
          const currentValue = data[key as keyof MaquinariaInputSchema];
          const existingValue = maquinaria[key as keyof Maquinaria];
          
          if (key === 'tipo_id' || key === 'obra_id') {
            interface WithId {
              id: string;
            }
            const currentId = typeof currentValue === 'object' && (currentValue as WithId)?.id ? (currentValue as WithId).id : currentValue;
            const existingId = typeof existingValue === 'object' && (existingValue as WithId)?.id ? (existingValue as WithId).id : existingValue;
            return currentId !== existingId;
          }
          
          return currentValue !== existingValue;
        });

        if (hasChanges) {
          const updatedMaquinaria = await updateMaquinaria({ id: maquinaria.id, input: data });
          maquinariaId = updatedMaquinaria.id;
          onSuccess(updatedMaquinaria);
        } else {
          maquinariaId = maquinaria.id;
        }
      } else {
        const newMaquinaria = await createMaquinaria(data);
        if (!newMaquinaria) {
          throw new Error('No se pudo crear la maquinaria');
        }
        maquinariaId = newMaquinaria.id;
        onSuccess(newMaquinaria);
      }

      const updatePromises = [];

      if (!documentos || documentos.length === 0) {
        console.warn('No hay documentos disponibles para procesar');
        return;
      }

      for (const documento of documentos) {
        const documentoId = documento.id;
        const documentoExistente = documentosMaquinaria.find(
          (doc: { maquinaria_id: string; documento_id: string }) => 
            doc.maquinaria_id === maquinariaId && doc.documento_id === documentoId
        );

        const fechaInicioValue = fechaInicio[documentoId];
        const fechaVencimientoValue = fechaVencimiento[documentoId];
        const file = pendingChanges.archivos[documentoId];

        if (documentoExistente) {
          const fechaInicioActual = documentoExistente.fecha_inicio ? new Date(documentoExistente.fecha_inicio).toISOString().split('T')[0] : null;
          const fechaVencimientoActual = documentoExistente.fecha_vencimiento ? new Date(documentoExistente.fecha_vencimiento).toISOString().split('T')[0] : null;
          
          if ((fechaInicioValue === fechaInicioActual) &&
              (fechaVencimientoValue === fechaVencimientoActual) &&
              !file) {
            continue;
          }
        } else {
          if (!fechaInicioValue && !fechaVencimientoValue && !file) {
            continue;
          }
        }

        const formData = new FormData();
        const operations = {
          query: documentoExistente 
            ? 'mutation UpdateVDocumentoMaquinaria($id: ID!, $data: VDocumentoMaquinariaInput!) { updateVDocumentoMaquinaria(id: $id, data: $data) { id maquinaria_id documento_id fecha_inicio fecha_vencimiento estado url } }'
            : 'mutation AddVDocumentoMaquinaria($data: VDocumentoMaquinariaInput!) { addVDocumentoMaquinaria(data: $data) { id maquinaria_id documento_id fecha_inicio fecha_vencimiento estado url } }',
          variables: {
            ...(documentoExistente ? { id: documentoExistente.id } : {}),
            data: {
              maquinaria_id: maquinariaId,
              documento_id: documentoId,
              fecha_inicio: fechaInicioValue ? new Date(fechaInicioValue).toISOString() : documentoExistente?.fecha_inicio || null,
              fecha_vencimiento: fechaVencimientoValue ? new Date(fechaVencimientoValue).toISOString() : documentoExistente?.fecha_vencimiento || null,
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
              ? updateDocumentoMaquinaria({
                  id: documentoExistente.id,
                  data: formData
                })
              : addDocumentoMaquinaria(formData)
          );
        } catch (error) {
          console.error(`Error al procesar documento ${documentoId}:`, error);
          toast.error(`Error al procesar el documento ${documento.nombre}`);
        }
      }

      if (updatePromises.length > 0) {
        await Promise.all(updatePromises);
      }

      setPendingChanges({ fechas: {}, archivos: {} });
      toast.success('Maquinaria y documentos actualizados correctamente');
      onClose();
    } catch (error) {
      console.error('Error al guardar maquinaria y documentos:', error);
      toast.error('Error al guardar la maquinaria y documentos');
    }
  };

  // Renderizado
  return (
    <div>
      <form
        id="maquinaria-form"
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit(onSubmit)(e);
        }}
        className="space-y-4"
      >
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block font-medium text-xs mb-1"> Código </label>
            <Input {...register("codigo")} placeholder="Ingrese el código" className="text-xs" />
            {errors.codigo && (
              <p className="mt-1 text-red-500 text-xs">{errors.codigo.message}</p>
            )}
          </div>

          <div>
            <label className="block font-medium text-[var(--text-primary)] text-xs mb-1">
              {" "}
              Serie{" "}
            </label>
            <Input
              {...register("serie")}
              placeholder="Ingrese el número de serie"
              className="text-xs"
            />
            {errors.serie && (
              <p className="mt-1 text-red-500 text-xs">{errors.serie.message}</p>
            )}
          </div>

          <div>
            <label className="block font-medium text-[var(--text-primary)] text-xs mb-1">
              {" "}
              Nombre{" "}
            </label>
            <Input {...register("nombre")} placeholder="Ingrese el nombre" className="text-xs" />
            {errors.nombre && (
              <p className="mt-1 text-red-500 text-xs">{errors.nombre.message}</p>
            )}
          </div>

          <div>
            <label className="block font-medium text-[var(--text-primary)] text-xs mb-1">
              {" "}
              Tipo{" "}
            </label>
            <Select {...register("tipo_id")} disabled={isLoadingTipos} className="text-xs">
              <option value="">Seleccione un tipo</option>
              {tipoMaquinarias.map((tipo: TipoMaquinaria) => (
                <option key={tipo.id} value={tipo.id} className="text-xs">
                  {" "}
                  {tipo.nombre}{" "}
                </option>
              ))}
            </Select>
            {errors.tipo_id && (
              <p className="mt-1 text-red-500 text-xs"> {errors.tipo_id.message} </p>
            )}
          </div>

          <div>
            <label className="block font-medium text-[var(--text-primary)] text-xs mb-1">
              {" "}
              Modelo{" "}
            </label>
            <Input {...register("modelo")} placeholder="Ingrese el modelo" className="text-xs" />
            {errors.modelo && (
              <p className="mt-1 text-red-500 text-xs"> {errors.modelo.message} </p>
            )}
          </div>

          <div>
            <label className="block font-medium text-[var(--text-primary)] text-xs mb-1">
              Año
            </label>
            <Input
              type="number"
              {...register("year", { valueAsNumber: true })}
              placeholder="Ingrese el año"
              className="text-xs"
            />
            {errors.year && (
              <p className="mt-1 text-red-500 text-xs"> {errors.year.message} </p>
            )}
          </div>

          <div>
            <label className="block font-medium text-[var(--text-primary)] text-xs mb-1">
              Año de Compra
            </label>
            <Input
              type="number"
              {...register("year_compra", { valueAsNumber: true })}
              placeholder="Ingrese el año de compra"
              className="text-xs"
            />
            {errors.year_compra && (
              <p className="mt-1 text-red-500 text-xs"> {errors.year_compra.message} </p>
            )}
          </div>

          <div>
            <label className="block font-medium text-[var(--text-primary)] text-xs mb-1">
              {" "}
              Obra{" "}
            </label>
            <Select {...register("obra_id")} disabled={isLoadingObras} className="text-xs">
              <option value="">Seleccione una obra</option>
              {obras.map((obra: Obra) => (
                <option key={obra.id} value={obra.id} className="text-xs">
                  {" "}
                  {obra.nombre}{" "}
                </option>
              ))}
            </Select>
            {errors.obra_id && (
              <p className="mt-1 text-red-500 text-xs">{errors.obra_id.message}</p>
            )}
          </div>

          <div>
            <label className="block font-medium text-[var(--text-primary)] text-xs mb-1">
              Placa
            </label>
            <Input {...register("placa")} placeholder="Ingrese la placa" className="text-xs" />
            {errors.placa && (
              <p className="mt-1 text-red-500 text-xs">{errors.placa.message}</p>
            )}
          </div>
          
          <div>
            <label className="block font-medium text-[var(--text-primary)] text-xs mb-1">
              Tipo de Combustible
            </label>
            <Select {...register("tipo_combustible_id")} disabled={isLoadingTipos} className="text-xs">
              <option value="">Seleccione un tipo de combustible</option>
              {tipoCombustibles.map((tipo: TipoCombustible) => (
                <option key={tipo.id} value={tipo.id} className="text-xs">
                  {tipo.nombre}
                </option>
              ))}
            </Select>
            {errors.tipo_combustible_id && (
              <p className="mt-1 text-red-500 text-xs">{errors.tipo_combustible_id.message}</p>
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

        <div className="col-span-2">
          <label className="block font-medium text-[var(--text-secondary)]/70 text-xs mb-1">
            Descripción
          </label>
          <Textarea
            {...register("descripcion")}
            placeholder="Ingrese la descripción"
            className="text-xs"
          />
          {errors.descripcion && (
            <p className="mt-1 text-red-500 text-xs">{errors.descripcion.message}</p>
          )}
        </div>

        {/* Sección de empleado asignado */}
        <div className="p-1 bg-[var(--content-bg)] border border-[var(--border-color)] rounded-lg">
          {maquinaria?.empleado_asignado ? (
          <div className="flex items-center justify-center">
            <span className="text-xs text-[var(--text-secondary)] me-1">Maquinaria asignada a:</span>
            <span className="text-xs text-blue-500 me-1">{maquinaria.empleado_asignado.nombres} {maquinaria.empleado_asignado.apellidos}</span>
            <span className="text-xs">({maquinaria.empleado_asignado.dni})</span>
          </div>
          ) : (
            <div className="text-xs text-[var(--text-secondary)] italic text-center">
              Ningún personal asignado a esta maquinaria
            </div>
          )}
        </div>
      </form>

      <div className="mt-8">
        <h2 className="text-xs font-semibold mb-4">Documentos Asociados</h2>
        <div className="overflow-x-auto rounded-lg">
          <table className="min-w-full">
            <thead className="bg-blue-500/30">
              <tr>
                <th className="p-2 text-left font-semibold text-xs">Nombre</th>
                <th className="p-2 border-s-1 border-[var(--border-color)] text-left font-semibold text-xs">
                  Fecha inicio
                </th>
                <th className="p-2 border-s-1 border-[var(--border-color)] text-left font-semibold text-xs">
                  Fecha vencimiento
                </th>
                <th className="p-2 border-s-1 border-[var(--border-color)] text-left font-semibold text-xs">
                  Url
                </th>
                <th className="p-2 border-s-1 border-[var(--border-color)] text-left font-semibold text-xs">
                </th>
              </tr>
            </thead>
            <tbody className="bg-blue-500/15">
              {documentos.map((documento: Documento) => {
                const documentoExistente = documentosMaquinaria.find(
                  (doc: { documento_id: string }) => doc.documento_id === documento.id
                );
                
                return (
                  <tr
                    key={documento.id}
                    className="hover:bg-white/50 transition-colors"
                  >
                    <td className="px-2 py-1 border-t-2 border-[var(--border-color)] text-xs">
                      {documento.nombre}
                    </td>
                    <td className="px-2 py-1 border-t-2 border-s border-[var(--border-color)]">
                      <Input 
                        type="date"
                        value={fechaInicio[documento.id] || documentoExistente?.fecha_inicio?.split('T')[0] || ''}
                        onChange={(e) => {
                          e.preventDefault();
                          handleDateChange(documento.id, 'inicio', e.target.value);
                        }}
                        className="text-xs"
                      />
                    </td>
                    <td className="px-2 py-1 border-t-2 border-s border-[var(--border-color)]">
                      <Input 
                        type="date"
                        value={fechaVencimiento[documento.id] || documentoExistente?.fecha_vencimiento?.split('T')[0] || ''}
                        onChange={(e) => {
                          e.preventDefault();
                          handleDateChange(documento.id, 'vencimiento', e.target.value);
                        }}
                        className="text-xs"
                      />
                    </td>
                    <td className="px-2 py-1 border-t-2 border-s border-[var(--border-color)]">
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
                    <td className="px-2 py-1 border-t-2 border-s border-[var(--border-color)]">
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
    </div>
  );
}