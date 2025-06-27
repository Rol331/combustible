"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState, useCallback, useRef } from "react";
import { toast } from "react-hot-toast";

// Componentes UI
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Select from "@/components/ui/select";
import { SearchInput, SearchItem } from "@/components/ui/search-input";
import { TrashIcon } from "@heroicons/react/24/outline";
import { TruckIcon, UserIcon } from "@heroicons/react/24/outline";
import { PlusIcon } from "@heroicons/react/24/outline";

// Hooks y contextos
import { useAuth } from "@/context/AuthContext";
import { useMaquinaria } from "@/hooks/useMaquinaria";
import { useMantenimientoMaquinaria } from "@/hooks/useMantenimientoMaquinaria";
import { searchRecursos } from "@/lib/db/indexedDB";

// Tipos y esquemas
import { Maquinaria } from "@/types/maquinaria.types";
import { MantenimientoMaquinaria, ProgramacionMantenimiento as ProgramacionMantenimientoType } from "@/types/mantenimiento-maquinaria.types";
import { MantenimientoMaquinariaInputSchema, mantenimientoMaquinariaInputSchema } from "../schemas/mantenimiento-maquinaria.schema";
import { Recurso } from "@/types/tipos.types";

// Componentes auxiliares
const FormField = ({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) => {
  const hasError = Boolean(error);
  const errorMessage = error || '';
  
  return (
    <div className="space-y-1">
      <label className="block text-xs font-semibold">
        {label}
      </label>
      {children}
      {hasError && <p className="text-xs text-red-500">{errorMessage}</p>}
    </div>
  );
};

interface MantenimientoMaquinariaFormProps {
  mantenimiento?: MantenimientoMaquinaria | null;
  onClose: () => void;
  initialMaquinariaId?: string;
  disableMaquinariaSelect?: boolean;
  isCreateOnly?: boolean;
  isReadOnly?: boolean;
}

interface ProgramacionMantenimientoForm extends Omit<ProgramacionMantenimientoType, 'id'> {
  id?: string;
  recursos?: {
    id?: string;
    recurso_id: string;
    cantidad: number;
  }[];
  tempId?: string;
  _delete?: boolean;
}

export function MantenimientoMaquinariaForm({
  mantenimiento,
  onClose,
  initialMaquinariaId,
  disableMaquinariaSelect = false,
  isCreateOnly = false,
  isReadOnly = false,
}: MantenimientoMaquinariaFormProps) {
  // Estados para la tabla PM
  const [pmRows, setPmRows] = useState<(ProgramacionMantenimientoForm & { tempId: string })[]>([
    {
      orden: 1,
      descripcion: 'PM1',
      intervalo: 0,
      horometro_ultimo: 0,
      horometro_limite: 0,
      fecha: new Date(),
      estado: 'pendiente',
      tempId: `row-${Date.now()}-1`,
      recursos: []
    }
  ]);

  // Estados principales
  const [selectedMaquinariaId, setSelectedMaquinariaId] = useState<string>(initialMaquinariaId || "");
  const [selectedPmRows, setSelectedPmRows] = useState<string[]>([]);
  const [isLoadingMaquinariaEmpleado, setIsLoadingMaquinariaEmpleado] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [recursos, setRecursos] = useState<Recurso[]>([]);
  const searchTimeout = useRef<NodeJS.Timeout | undefined>(undefined);

  // Hooks principales
  const { user } = useAuth();
  const { maquinarias, isLoading: isLoadingMaquinarias } = useMaquinaria();
  const {
    createMantenimientoMaquinaria,
    updateMantenimientoMaquinaria,
  } = useMantenimientoMaquinaria();

  // Formulario
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    reset,
  } = useForm<MantenimientoMaquinariaInputSchema>({
    resolver: zodResolver(mantenimientoMaquinariaInputSchema),
    defaultValues: mantenimiento
      ? {
          maquinaria_id: mantenimiento.maquinaria_id.id,
          empleado_id: mantenimiento.empleado_id.id,
          usuario_id: mantenimiento.usuario_id.id,
          fecha: new Date(mantenimiento.fecha).toISOString().split('T')[0],
          estado: mantenimiento.estado,
          tipo: 'preventivo'
        }
      : {
          maquinaria_id: "",
          empleado_id: "",
          usuario_id: user?.id || "",
          fecha: new Date().toISOString().split('T')[0],
          estado: 'pendiente',
          tipo: 'preventivo'
        },
  });

  // Observar cambios en campos del formulario
  const maquinariaId = watch("maquinaria_id");
  const fechaValue = watch("fecha");
  const fechaInputValue = fechaValue ? new Date(fechaValue).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];

  /**
   * Maneja la selección de PMs
   * @param tempId - ID temporal del PM
   * @param isCheckbox - Indica si la selección viene de un checkbox
   */
  const handlePmSelection = (tempId: string, isCheckbox: boolean = false) => {
    if (isCheckbox) {
      // Si es selección por checkbox, manejar selección múltiple
      if (selectedPmRows.includes(tempId)) {
        setSelectedPmRows(selectedPmRows.filter(id => id !== tempId));
      } else {
        setSelectedPmRows([...selectedPmRows, tempId]);
      }
    } else {
      // Si es selección por fila, seleccionar solo esa fila
      setSelectedPmRows([tempId]);
    }

    // Cargar los recursos de la programación seleccionada
    const selectedPm = pmRows.find(row => row.tempId === tempId);
    if (selectedPm?.recursos) {
      // Actualizar los recursos en el estado
      selectedPm.recursos.forEach(recurso => {
        if (!recursos.find(r => r.id === recurso.recurso_id)) {
          // Buscar el recurso en la base de datos
          searchRecursos('').then(resultados => {
            const recursoEncontrado = resultados.find(r => r.id === recurso.recurso_id);
            if (recursoEncontrado) {
              setRecursos(prev => [...prev, recursoEncontrado as Recurso]);
            }
          });
        }
      });
    }
  };

  /**
   * Añade una nueva fila PM
   */
  const addPmRow = () => {
    const newOrder = pmRows.length + 1;
    setPmRows([...pmRows, {
      orden: newOrder,
      descripcion: `PM${newOrder}`,
      intervalo: 0,
      horometro_ultimo: 0,
      horometro_limite: 0,
      fecha: new Date(),
      estado: 'pendiente',
      tempId: `row-${Date.now()}-${newOrder}`,
      recursos: []
    }]);
  };

  /**
   * Actualiza un campo específico de una fila PM
   */
  const updatePmRow = (tempId: string, field: keyof ProgramacionMantenimientoForm, value: string | number | Date) => {
    setPmRows(pmRows.map(row => {
      if (row.tempId === tempId) {
        const updatedRow = { ...row, [field]: value };
        if (field === 'orden') {
          updatedRow.descripcion = `PM${value}`;
        }
        return updatedRow;
      }
      return row;
    }));
  };

  /**
   * Actualiza los recursos de una fila PM
   */
  const updatePmRowRecursos = (tempId: string, recurso: Recurso, cantidad: number = 1) => {
    setPmRows(pmRows.map(row => {
      if (row.tempId === tempId) {
        const recursosActualizados = row.recursos || [];
        const recursoExistente = recursosActualizados.find(r => r.recurso_id === recurso.id);
        
        if (recursoExistente) {
          recursoExistente.cantidad = cantidad;
        } else {
          recursosActualizados.push({ recurso_id: recurso.id, cantidad });
        }
        
        return { ...row, recursos: recursosActualizados };
      }
      return row;
    }));
  };

  /**
   * Elimina una fila PM
   */
  const deletePmRow = (tempId: string) => {
    const newRows = pmRows
      .filter(row => row.tempId !== tempId)
      .map((row, index) => ({
        ...row,
        orden: index + 1,
        descripcion: `PM${index + 1}`
      }));
    setPmRows(newRows);
  };

  /**
   * Elimina un recurso de una fila PM
   */
  const removePmRowRecurso = (tempId: string, recursoId: string) => {
    setPmRows(pmRows.map(row => {
      if (row.tempId === tempId) {
        const recursosActualizados = (row.recursos || []).filter(r => r.recurso_id !== recursoId);
        return { ...row, recursos: recursosActualizados };
      }
      return row;
    }));
  };

  /**
   * Obtiene los recursos acumulados de los PMs seleccionados
   */
  const getAccumulatedRecursos = () => {
    const recursosAcumulados: { [key: string]: { recurso: Recurso; cantidad: number } } = {};
    
    selectedPmRows.forEach(tempId => {
      const row = pmRows.find(r => r.tempId === tempId);
      if (row?.recursos) {
        row.recursos.forEach(recurso => {
          if (recursosAcumulados[recurso.recurso_id]) {
            recursosAcumulados[recurso.recurso_id].cantidad += recurso.cantidad;
          } else {
            const recursoInfo = recursos.find(r => r.id === recurso.recurso_id);
            if (recursoInfo) {
              recursosAcumulados[recurso.recurso_id] = {
                recurso: recursoInfo,
                cantidad: recurso.cantidad
              };
            }
          }
        });
      }
    });

    return Object.values(recursosAcumulados);
  };

  /**
   * Maneja la búsqueda de recursos
   */
  const handleSearchRecursos = useCallback(async (query: string) => {
    if (query.length < 3) return [];

    if (searchTimeout.current) {
      clearTimeout(searchTimeout.current);
    }

    return new Promise<SearchItem[]>((resolve) => {
      searchTimeout.current = setTimeout(async () => {
        try {
          const resultados = await searchRecursos(query);
          resultados.forEach(recurso => {
            if (!recursos.find(r => r.id === recurso.id)) {
              setRecursos(prev => [...prev, recurso as Recurso]);
            }
          });
          resolve(resultados);
        } catch (error) {
          console.error('Error al buscar recursos:', error);
          resolve([]);
        }
      }, 500);
    });
  }, [recursos]);

  /**
   * Maneja el envío del formulario
   */
  const onSubmit = async (data: MantenimientoMaquinariaInputSchema) => {
    setIsSubmitting(true);
    try {
      // Preparar los datos con la estructura anidada
      const formData = {
        ...data,
        programaciones: pmRows.map(row => {
          // Buscar la programación original para obtener el ID si existe
          const programacionOriginal = mantenimiento?.programaciones?.find(
            p => p.orden === row.orden
          );

          return {
            id: programacionOriginal?.id, // ID de la programación si existe
            orden: row.orden,
            descripcion: row.descripcion,
            intervalo: row.intervalo,
            horometro_ultimo: row.horometro_ultimo,
            horometro_limite: row.horometro_limite,
            fecha: row.fecha,
            estado: row.estado as 'pendiente' | 'proceso' | 'completado',
            recursos: row.recursos?.map(recurso => {
              // Buscar el recurso original para obtener el ID si existe
              const recursoOriginal = programacionOriginal?.recursos?.find(
                r => r.recurso_id === recurso.recurso_id
              );

              return {
                id: recursoOriginal?.id, // ID del recurso si existe
                recurso_id: recurso.recurso_id,
                cantidad: recurso.cantidad
              };
            })
          };
        })
      };

      if (mantenimiento) {
        await updateMantenimientoMaquinaria({ 
          id: mantenimiento.id, 
          data: formData 
        });
      } else {
        await createMantenimientoMaquinaria({
          data: formData
        });
        onClose();
      }
    } catch (err) {
      console.error('Error al guardar el mantenimiento:', err);
      toast.error('Error al guardar el mantenimiento');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Efectos
  useEffect(() => {
    if (mantenimiento) {
      reset({
        maquinaria_id: mantenimiento.maquinaria_id.id,
        empleado_id: mantenimiento.empleado_id.id,
        usuario_id: mantenimiento.usuario_id.id,
        fecha: new Date(mantenimiento.fecha).toISOString().split('T')[0],
        estado: mantenimiento.estado,
        tipo: 'preventivo'
      });

      // Establecer las programaciones si existen
      if (mantenimiento.programaciones && mantenimiento.programaciones.length > 0) {
        const nuevasPmRows = mantenimiento.programaciones.map((pm, index) => ({
          ...pm,
          tempId: `row-${Date.now()}-${index + 1}`,
          recursos: pm.recursos || []
        }));
        setPmRows(nuevasPmRows);
        
        // Seleccionar todos los PMs al editar
        setSelectedPmRows(nuevasPmRows.map(row => row.tempId));

        // Cargar los recursos de todas las programaciones
        const recursosUnicos = new Set<string>();
        mantenimiento.programaciones.forEach(pm => {
          pm.recursos?.forEach(recurso => {
            recursosUnicos.add(recurso.recurso_id);
          });
        });

        // Buscar los recursos en la base de datos
        searchRecursos('').then(resultados => {
          const recursosEncontrados = resultados.filter(r => recursosUnicos.has(r.id));
          setRecursos(recursosEncontrados as Recurso[]);
        });
      }
    } else if (initialMaquinariaId) {
      reset({
        maquinaria_id: initialMaquinariaId,
        empleado_id: "",
        usuario_id: user?.id || "",
        fecha: new Date().toISOString().split('T')[0],
        estado: 'pendiente',
        tipo: 'preventivo'
      });
      setSelectedMaquinariaId(initialMaquinariaId);
    } else {
      reset({
        maquinaria_id: "",
        empleado_id: "",
        usuario_id: user?.id || "",
        fecha: new Date().toISOString().split('T')[0],
        estado: 'pendiente',
        tipo: 'preventivo'
      });
    }
  }, [mantenimiento, reset, initialMaquinariaId, user?.id]);

  useEffect(() => {
    if (maquinariaId) {
      const selectedMaquinaria = maquinarias.find((m: Maquinaria) => m.id === maquinariaId);
      if (selectedMaquinaria && selectedMaquinaria.empleado_asignado) {
        setValue("empleado_id", selectedMaquinaria.empleado_asignado.id, { shouldValidate: true });
      }
    }
  }, [maquinariaId, maquinarias, setValue]);

  useEffect(() => {
    setIsLoadingMaquinariaEmpleado(isLoadingMaquinarias);
  }, [isLoadingMaquinarias]);

  useEffect(() => {
    if (isCreateOnly && mantenimiento) {
      onClose();
    }
  }, [isCreateOnly, mantenimiento, onClose]);

  // Renderizado condicional de componentes
  const renderMaquinariaInfo = () => {
    if (isLoadingMaquinariaEmpleado) {
      return (
        <div className="mb-4 p-2 border rounded-md bg-gray-50 text-center">
          <p className="text-xs text-gray-500">Cargando detalles de la maquinaria...</p>
        </div>
      );
    }

    if (maquinariaId) {
      const selectedMaquinaria = maquinarias.find((m: Maquinaria) => m.id === maquinariaId);
      
      return (
        <div className="rounded-lg border border-[var(--border-color)]">
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--border-color)]">      
            {/* Información de Maquinaria */}
            <div className="flex items-center gap-2 p-2">
              <div className="flex-shrink-0">
                <TruckIcon className="w-6 text-cyan-500" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold truncate">
                  {selectedMaquinaria?.nombre || "-"}
                </div>
                <div className="text-xs text-gray-500 truncate">
                  Código: {selectedMaquinaria?.codigo || "-"} | 
                  Tipo: {typeof selectedMaquinaria?.tipo_id === 'object' ? selectedMaquinaria?.tipo_id?.nombre : "-"} | 
                  Placa: {selectedMaquinaria?.placa || "-"}
                </div>
                <div className="text-xs text-gray-500 truncate">
                  Obra: {typeof selectedMaquinaria?.obra_id === 'object' ? selectedMaquinaria?.obra_id?.nombre : "-"}
                </div>
              </div>
            </div>

            {/* Información del Operador */}
            <div className="flex items-center gap-2 p-2">
              <div className="flex-shrink-0">
                <UserIcon className="w-6 text-cyan-500" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold truncate">
                  Operador
                </div>
                {selectedMaquinaria?.empleado_asignado ? (
                  <>
                    <div className="text-xs text-gray-600 truncate">
                      {selectedMaquinaria.empleado_asignado.nombres || "-"} {selectedMaquinaria.empleado_asignado.apellidos || "-"} | 
                      DNI: {selectedMaquinaria.empleado_asignado.dni || "-"}
                    </div>
                    <div className="text-xs text-gray-500 truncate">
                      F. asignación: {selectedMaquinaria.empleado_asignado.fecha_asignacion 
                        ? new Date(selectedMaquinaria.empleado_asignado.fecha_asignacion).toLocaleDateString("es-ES")
                        : "N/A"} | 
                      Estado: {selectedMaquinaria.empleado_asignado.estado_asignacion ? "Activo" : "Inactivo"}
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-gray-500 truncate">
                    Operador no asignado
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 max-w-4xl mx-auto">
      {renderMaquinariaInfo()}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {!mantenimiento && !disableMaquinariaSelect && (
          <FormField 
            label="Maquinaria" 
            error={errors.maquinaria_id?.message || undefined}
          >
            <Select
              {...register("maquinaria_id")}
              disabled={isLoadingMaquinarias}
              className="font-medium text-xs h-8"
              onChange={(e) => {
                const value = e.target.value;
                register("maquinaria_id").onChange(e);
                if (value !== selectedMaquinariaId) {
                  setSelectedMaquinariaId(value);
                }
              }}
            >
              <option value="" className="text-xs py-2 bg-[var(--background)]">
                Seleccione una maquinaria
              </option>
              {maquinarias.map((maq: Maquinaria) => (
                <option
                  key={maq.id}
                  value={maq.id}
                  className="text-xs py-2 bg-[var(--background)]"
                >
                  {maq.codigo} | {maq.nombre} | {maq.placa}
                </option>
              ))}
            </Select>
          </FormField>
        )}

        <FormField 
          label="Tipo de Mantenimiento" 
          error={errors.tipo?.message || undefined}
        >
          <Select
            {...register("tipo")}
            className="font-medium text-xs h-8"
            disabled
            value="preventivo"
          >
            <option value="preventivo">Preventivo</option>
          </Select>
        </FormField>

        <FormField 
          label="Fecha" 
          error={errors.fecha?.message || undefined}
        >
          <Input
            type="date"
            {...register("fecha")}
            value={fechaInputValue}
            className="text-xs h-8"
            disabled
          />
        </FormField>
      </div>

      {/* Tabla PM */}
      <div className="mt-2">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-bold">Programación de Mantenimiento</h3>
        </div>
        <div className="overflow-x-auto rounded-lg border border-[var(--border-color)]">
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-[var(--border-color)]">
                <th className="p-1 border-r border-[var(--border-color)] text-center text-xs w-10">
                  <input 
                    type="checkbox" 
                    className="w-4 h-4 cursor-pointer mt-1"
                    checked={selectedPmRows.length === pmRows.length}
                    onChange={() => {
                      if (selectedPmRows.length === pmRows.length) {
                        setSelectedPmRows([]);
                      } else {
                        setSelectedPmRows(pmRows.map(row => row.tempId));
                      }
                    }}
                  />
                </th>
                <th className="p-1 border-r border-[var(--border-color)] text-left text-xs w-10">Orden</th>
                <th className="p-1 border-r border-[var(--border-color)] text-left text-xs">Descripción</th>
                <th className="p-1 border-r border-[var(--border-color)] text-left text-xs">Último Hrm</th>
                <th className="p-1 border-r border-[var(--border-color)] text-left text-xs">Intervalo</th>
                <th className="p-1 border-r border-[var(--border-color)] text-left text-xs">Hrm Límite</th>
                <th className="p-1 border-r border-[var(--border-color)] text-center text-xs">Estado</th>
                <th className="p-1 text-center text-xs w-10">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {pmRows
                .sort((a, b) => a.orden - b.orden)
                .map((row) => (
                <tr 
                  key={row.tempId} 
                  className={`hover:bg-blue-50/50 transition-colors cursor-pointer ${selectedPmRows.includes(row.tempId) ? 'text-blue-500' : ''}`}
                  onClick={() => handlePmSelection(row.tempId)}
                >
                  <td className="px-1 py-0.5 border-r border-[var(--border-color)] text-xs text-center">
                    <input 
                      type="checkbox" 
                      className="w-4 h-4 cursor-pointer mt-1"
                      checked={selectedPmRows.includes(row.tempId)}
                      onChange={(e) => {
                        e.stopPropagation();
                        handlePmSelection(row.tempId, true);
                      }}
                    />
                  </td>
                  <td className="px-1 py-0.5 border-r border-[var(--border-color)] text-xs text-center">{row.orden}</td>
                  <td className="px-1 py-0.5 border-r border-[var(--border-color)] text-xs text-center">{row.descripcion}</td>
                  <td className="px-1 py-0.5 border-r border-[var(--border-color)] text-xs">
                    <Input
                      type="number"
                      value={row.horometro_ultimo}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => updatePmRow(row.tempId, 'horometro_ultimo', parseInt(e.target.value))}
                      className="w-full px-2 py-1 text-xs border border-[var(--border-color)] rounded"
                    />
                  </td>
                  <td className="px-1 py-0.5 border-r border-[var(--border-color)] text-xs">
                    <Input
                      type="number"
                      value={row.intervalo}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => updatePmRow(row.tempId, 'intervalo', parseInt(e.target.value))}
                      className="w-full px-2 py-1 text-xs border border-[var(--border-color)] rounded"
                    />
                  </td>
                  <td className="px-1 py-0.5 border-r border-[var(--border-color)] text-xs">
                    <Input
                      type="number"
                      value={row.horometro_limite}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => updatePmRow(row.tempId, 'horometro_limite', parseInt(e.target.value))}
                      className="w-full px-2 py-1 text-xs border border-[var(--border-color)] rounded"
                    />
                  </td>
                  <td className="px-1 py-0.5 border-r border-[var(--border-color)] text-center">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] whitespace-nowrap ${
                      row.estado === 'completado' 
                        ? 'bg-green-100 text-green-800' 
                        : row.estado === 'proceso'
                        ? 'bg-cyan-200 text-gray-800'
                        : 'bg-amber-200 text-gray-800'
                    }`}>
                      {row.estado === 'completado' 
                        ? 'Completado' 
                        : row.estado === 'proceso'
                        ? 'Proceso'
                        : 'Pendiente'}
                    </span>
                  </td>
                  <td className="px-1 py-0.5 text-center">
                    <Button
                      variant="secondary"
                      light
                      size="sm"
                      onClick={() => deletePmRow(row.tempId)}
                      className="h-6 w-6 p-0"
                      disabled={pmRows.length === 1 || row.estado === 'proceso'}
                    >
                      <TrashIcon className="w-4 h-4 text-[var(--text-primary)]" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            addPmRow();
          }}
          className="w-full flex items-center justify-center gap-1 p-2 text-xs text-[var(--primary)] hover:bg-gray-50 rounded border border-dashed border-[var(--border-color)] mt-2"
        >
          <PlusIcon className="w-4 h-4" />
          <span>Añadir programación</span>
        </button>
      </div>

      {/* Sección de Recursos para los PMs seleccionados */}
      {selectedPmRows.length > 0 && (
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-bold">
              {selectedPmRows.length === 1 
                ? `Recursos para ${pmRows.find(r => r.tempId === selectedPmRows[0])?.descripcion}`
                : `Recursos acumulados para ${selectedPmRows.length} PM(s) seleccionado(s)`}
            </h3>
            {selectedPmRows.length === 1 && pmRows.find(r => r.tempId === selectedPmRows[0])?.estado !== 'proceso' && (
              <SearchInput
                placeholder="Buscar recurso"
                onSearch={handleSearchRecursos}
                onSelect={(recurso) => {
                  selectedPmRows.forEach(tempId => {
                    updatePmRowRecursos(tempId, recurso as Recurso);
                  });
                }}
                className="w-80"
              />
            )}
          </div>
          
          <div className="overflow-x-auto rounded-lg border border-[var(--border-color)]">
            <table className="min-w-full">
              <thead>
                <tr className="bg-gray-500/10">
                  <th className="px-2 py-1 text-left font-medium text-xs">Recurso</th>
                  <th className="px-2 py-1 text-center font-medium text-xs w-20 truncate">
                    {selectedPmRows.length === 1 ? 'Cantidad' : 'Cantidad T.'}
                  </th>
                  <th className="px-2 py-1 text-end font-medium text-xs w-20">Precio</th>
                  <th className="px-2 py-1 text-end font-medium text-xs w-20">Total</th>
                  {selectedPmRows.length === 1 && pmRows.find(r => r.tempId === selectedPmRows[0])?.estado !== 'proceso' && (
                    <th className="px-2 py-1 text-center font-medium text-xs w-10">Acción</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {getAccumulatedRecursos().map(({ recurso, cantidad }) => (
                  <tr key={recurso.id} className="hover:bg-gray-50/50">
                    <td className="px-2 text-[11px]">
                      <div>
                        <span>{recurso.nombre}</span>
                        <span className="text-[10px] ml-1">({recurso.codigo})</span>
                      </div>
                    </td>
                    <td className="px-2 text-center">
                      {selectedPmRows.length === 1 ? (
                        pmRows.find(r => r.tempId === selectedPmRows[0])?.estado === 'proceso' ? (
                          <span className="text-xs">{cantidad}</span>
                        ) : (
                          <Input 
                            type="number" 
                            min="0" 
                            step="0.01"
                            value={cantidad}
                            onFocus={(e) => e.target.select()}
                            onChange={(e) => {
                              const newCantidad = parseFloat(e.target.value);
                              if (!isNaN(newCantidad) && newCantidad >= 0) {
                                selectedPmRows.forEach(tempId => {
                                  updatePmRowRecursos(tempId, recurso, newCantidad);
                                });
                              }
                            }}
                            className="w-16 h-6 text-xs text-center mx-auto"
                          />
                        )
                      ) : (
                        <span className="text-xs">{cantidad}</span>
                      )}
                    </td>
                    <td className="px-2 text-xs text-end">
                      {recurso.precio_actual.toFixed(2)}
                    </td>
                    <td className="px-2 text-xs text-end font-medium">
                      {(cantidad * recurso.precio_actual).toFixed(2)}
                    </td>
                    {selectedPmRows.length === 1 && pmRows.find(r => r.tempId === selectedPmRows[0])?.estado !== 'proceso' && (
                      <td className="px-2 py-0.5 text-center">
                        <Button
                          variant="secondary"
                          light
                          size="sm"
                          onClick={() => {
                            selectedPmRows.forEach(tempId => {
                              removePmRowRecurso(tempId, recurso.id);
                            });
                          }}
                          className="h-6 w-6 p-0"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="flex justify-end gap-2 mt-6">
        <Button
          variant="secondary"
          onClick={onClose}
          type="button"
        >
          Cancelar
        </Button>
        {!isReadOnly && (
          <Button
            variant="primary"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Guardando...' : 'Guardar'}
          </Button>
        )}
      </div>
    </form>
  );
}