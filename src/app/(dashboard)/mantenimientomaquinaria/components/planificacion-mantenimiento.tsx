"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "react-hot-toast";

// Componentes UI
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Select from "@/components/ui/select";

// Hooks y contextos
import { useAuth } from "@/context/AuthContext";
import { useMantenimientoMaquinaria } from "@/hooks/useMantenimientoMaquinaria";
import { searchRecursos } from "@/lib/db/indexedDB";
import { useMantenimientoMaquinariaById } from "@/hooks/useMantenimientoMaquinaria";
import { useMaquinaria } from "@/hooks/useMaquinaria";

// Tipos y esquemas
import { MantenimientoMaquinaria, ProgramacionMantenimiento as ProgramacionMantenimientoType } from "@/types/mantenimiento-maquinaria.types";
import { MantenimientoMaquinariaInputSchema, mantenimientoMaquinariaInputSchema } from "../schemas/mantenimiento-maquinaria.schema";
import { MaquinariaEmpleadoData } from "@/types/reporte-maquinaria.types";
import { Recurso } from "@/types/tipos.types";
import { Maquinaria } from "@/types/maquinaria.types";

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


interface MantenimientoMaquinariaDetailsFormProps {
  mantenimiento?: MantenimientoMaquinaria | null;
  onClose: () => void;
}

interface ProgramacionMantenimientoForm extends Omit<ProgramacionMantenimientoType, 'id'> {
  id?: string;
  recursos?: {
    id?: string;
    recurso_id: string;
    cantidad: number;
    estado?: 'pendiente' | 'proceso' | 'aprobado';
  }[];
  tempId?: string;
  _delete?: boolean;
  fecha_planificacion?: Date;
  estado?: 'pendiente' | 'proceso' | 'completado' | 'ot_generada';
}

// Iconos
import { TruckIcon, UserIcon } from "@heroicons/react/24/outline";

export function PlanificacionMantenimiento({
  mantenimiento,
  onClose,
}: MantenimientoMaquinariaDetailsFormProps) {
  // Estados para la tabla PM
  const [pmRows, setPmRows] = useState<(ProgramacionMantenimientoForm & { tempId: string })[]>([]);
  const [selectedPmRows, setSelectedPmRows] = useState<string[]>([]);

  // Estados principales
  const [maquinariaEmpleadoData, setMaquinariaEmpleadoData] = useState<MaquinariaEmpleadoData | null>(null);
  const [recursos, setRecursos] = useState<Recurso[]>([]);
  const [horometro, setHorometro] = useState<number>(0);
  const [isLoadingMaquinariaEmpleado, setIsLoadingMaquinariaEmpleado] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Hooks principales
  const { user } = useAuth();
  const { maquinarias, isLoading: isLoadingMaquinarias } = useMaquinaria();
  const { updateProgramaciones, isUpdatingProgramaciones } = useMantenimientoMaquinaria();
  const { data: mantenimientoActualizado, refetch: refetchMantenimiento } = useMantenimientoMaquinariaById(mantenimiento?.id || '');

  // Formulario
  const {
    register,
    formState: { errors },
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
        }
      : {
          maquinaria_id: "",
          empleado_id: "",
          usuario_id: user?.id || "",
          fecha: new Date().toISOString().split('T')[0],
          estado: 'pendiente',
        },
  });

  // Efectos
  useEffect(() => {
    if (mantenimiento) {
      reset({
        maquinaria_id: mantenimiento.maquinaria_id.id,
        empleado_id: mantenimiento.empleado_id.id,
        usuario_id: mantenimiento.usuario_id.id,
        fecha: new Date(mantenimiento.fecha).toISOString().split('T')[0],
        estado: mantenimiento.estado,
      });

      // Obtener los datos de maquinaria y empleado
      const selectedMaquinaria = maquinarias.find((m: Maquinaria) => m.id === mantenimiento.maquinaria_id.id);
      if (selectedMaquinaria && selectedMaquinaria.empleado_asignado) {
        setMaquinariaEmpleadoData({
          id: selectedMaquinaria.id,
          fecha: selectedMaquinaria.empleado_asignado.fecha_asignacion || new Date().toISOString(),
          horometro: 0,
          empleado_id: {
            id: selectedMaquinaria.empleado_asignado.id,
            dni: selectedMaquinaria.empleado_asignado.dni,
            nombres: selectedMaquinaria.empleado_asignado.nombres,
            apellidos: selectedMaquinaria.empleado_asignado.apellidos,
            cargo: 'Operador'
          },
          maquinaria_id: {
            id: selectedMaquinaria.id,
            nombre: selectedMaquinaria.nombre,
            codigo: selectedMaquinaria.codigo,
            serie: selectedMaquinaria.serie,
            modelo: selectedMaquinaria.modelo,
            year: selectedMaquinaria.year,
            tipo_id: typeof selectedMaquinaria.tipo_id === 'string' 
              ? { id: selectedMaquinaria.tipo_id, nombre: '' }
              : selectedMaquinaria.tipo_id,
            placa: selectedMaquinaria.placa,
            obra_id: typeof selectedMaquinaria.obra_id === 'string'
              ? { id: selectedMaquinaria.obra_id, nombre: '' }
              : selectedMaquinaria.obra_id
          }
        });
      }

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
    }
  }, [mantenimiento, reset, maquinarias]);

  useEffect(() => {
    setIsLoadingMaquinariaEmpleado(isLoadingMaquinarias);
  }, [isLoadingMaquinarias]);

  useEffect(() => {
    if (maquinariaEmpleadoData) {
      setHorometro(maquinariaEmpleadoData.horometro || 0);
    }
  }, [maquinariaEmpleadoData]);

  /**
   * Obtiene los recursos acumulados de los PMs seleccionados
   */
  const getAccumulatedRecursos = () => {
    const recursosAcumulados: { [key: string]: { recurso: Recurso; cantidad: number; estado?: string } } = {};
    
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
                cantidad: recurso.cantidad,
                estado: recurso.estado
              };
            }
          }
        });
      }
    });

    return Object.values(recursosAcumulados);
  };

  // Validación para habilitar el botón de enviar
  const isSubmitEnabled = useMemo(() => {
    if (selectedPmRows.length === 0) return false;
    
    // Obtener los PMs seleccionados ordenados
    const pmsSeleccionados = selectedPmRows
      .map(tempId => pmRows.find(row => row.tempId === tempId))
      .filter((pm): pm is ProgramacionMantenimientoForm & { tempId: string } => pm !== undefined)
      .sort((a, b) => (a?.orden || 0) - (b?.orden || 0));
    
    if (pmsSeleccionados.length === 0) return false;
    
    // Verificar que todos los PMs seleccionados tengan horometro_ultimo y fecha_planificacion
    const todosTienenDatosRequeridos = pmsSeleccionados.every(pm => 
      pm.horometro_ultimo !== undefined && 
      pm.horometro_ultimo !== null && 
      pm.fecha_planificacion !== undefined && 
      pm.fecha_planificacion !== null
    );
    
    if (!todosTienenDatosRequeridos) {
      console.log('No todos tienen datos requeridos');
      return false;
    }

    // Verificar que todos los PMs seleccionados tengan recursos
    const todosTienenRecursos = pmsSeleccionados.every(pm => 
      pm.recursos && pm.recursos.length > 0
    );

    if (!todosTienenRecursos) {
      console.log('No todos tienen recursos');
      return false;
    }
    
    // Verificar que no haya huecos en la selección
    for (let i = 0; i < pmsSeleccionados.length - 1; i++) {
      if (pmsSeleccionados[i + 1].orden - pmsSeleccionados[i].orden > 1) {
        console.log('Hay huecos en la selección');
        return false;
      }
    }
    
    // Verificar que todos los PMs seleccionados estén pendientes
    const todosPendientes = pmsSeleccionados.every(pm => pm.estado === 'pendiente');
    if (!todosPendientes) {
      console.log('No todos están pendientes');
      return false;
    }

    // Obtener el primer PM seleccionado
    const primerPmSeleccionado = pmsSeleccionados[0];
    console.log('Primer PM seleccionado:', primerPmSeleccionado);
    
    // Si es PM1, permitir envío
    if (primerPmSeleccionado.orden === 1) {
      console.log('Es PM1, permitiendo envío');
      return true;
    }
    
    // Para PM2, PM3, PM4 y PM5, verificar que el PM anterior esté en proceso u ot_generada
    const pmAnterior = pmRows.find(pm => pm.orden === primerPmSeleccionado.orden - 1);
    console.log('PM Anterior:', pmAnterior);
    console.log('Estado PM Anterior:', pmAnterior?.estado);
    
    const puedeEnviar = pmAnterior?.estado === 'proceso' || pmAnterior?.estado === 'ot_generada';
    console.log('¿Puede enviar?:', puedeEnviar);
    
    return puedeEnviar;
    
  }, [selectedPmRows, pmRows]);

  /**
   * Maneja la selección de PMs
   * @param tempId - ID temporal del PM
   * @param isCheckbox - Indica si la selección viene de un checkbox
   */
  const handlePmSelection = (tempId: string, isCheckbox: boolean = false) => {
    let newSelectedPmRows: string[];

    if (isCheckbox) {
      // Si es selección por checkbox, manejar selección múltiple
      if (selectedPmRows.includes(tempId)) {
        newSelectedPmRows = selectedPmRows.filter(id => id !== tempId);
      } else {
        newSelectedPmRows = [...selectedPmRows, tempId];
      }
    } else {
      // Si es selección por fila, seleccionar solo esa fila
      newSelectedPmRows = [tempId];
    }

    setSelectedPmRows(newSelectedPmRows);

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

  const handleSubmit = useCallback(async () => {
    if (!mantenimiento || !maquinariaEmpleadoData) return;

    try {
      // Obtener las programaciones seleccionadas
      const programacionesSeleccionadas = pmRows.filter(pm => selectedPmRows.includes(pm.tempId));
      
      // Validar que todos los PMs seleccionados tengan los datos requeridos
      const pmsSinDatos = programacionesSeleccionadas.filter(pm => 
        !pm.horometro_ultimo || !pm.fecha_planificacion
      );

      if (pmsSinDatos.length > 0) {
        setErrorMessage('Todos los PMs seleccionados deben tener horómetro y fecha de planificación');
        return;
      }

      // Preparar los datos para enviar en una sola petición
      const planificacionesData = programacionesSeleccionadas
        .filter(programacion => programacion.id)
        .map(programacion => ({
          id: programacion.id!,
          maquinaria_id: mantenimiento.maquinaria_id.id,
          usuario_id: user?.id || '',
          horometro_ultimo: programacion.horometro_ultimo || horometro,
          fecha_planificacion: programacion.fecha_planificacion || new Date(),
          estado: 'proceso' as const,
          recursos: programacion.recursos?.map(recurso => ({
            id: recurso.id,
            recurso_id: recurso.recurso_id,
            cantidad: recurso.cantidad
          })) || []
        }));

      // Enviar todas las planificaciones en una sola petición
      if (planificacionesData.length > 0) {
        setErrorMessage(null);
        console.log(JSON.stringify(planificacionesData, null, 2));
        await updateProgramaciones(planificacionesData);
        
        // Consultar nuevamente el mantenimiento para obtener los estados actualizados
        await refetchMantenimiento();
        
        // Verificar si alguna programación está en proceso
        const programacionesEnProceso = mantenimientoActualizado?.programaciones?.some(
          (programacion: { id?: string; estado: string }) => {
            const programacionId = programacion.id || '';
            return programacion.estado === 'proceso' && selectedPmRows.includes(programacionId);
          }
        );

        if (programacionesEnProceso) {
          toast.error('No se pueden enviar programaciones que ya están en proceso');
          return;
        }

        // onClose();
      }
    } catch (error) {
      console.error('Error al enviar planificación:', error);
      toast.error('Error al enviar planificación');
    }
  }, [mantenimiento, maquinariaEmpleadoData, selectedPmRows, pmRows, updateProgramaciones, horometro, refetchMantenimiento, mantenimientoActualizado, user]);

  // Renderizado condicional de componentes
  const renderMaquinariaInfo = () => {
    if (isLoadingMaquinariaEmpleado) {
      return (
        <div className="mb-4 p-2 border rounded-md bg-gray-50 text-center">
          <p className="text-xs text-gray-500">Cargando detalles de la maquinaria...</p>
        </div>
      );
    }

    if (maquinariaEmpleadoData && maquinariaEmpleadoData.maquinaria_id) {
      const selectedMaquinaria = maquinarias.find((m: Maquinaria) => m.id === maquinariaEmpleadoData.id);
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
                  {maquinariaEmpleadoData.maquinaria_id?.nombre || "-"}
                </div>
                <div className="text-xs text-gray-500 truncate">
                  Código: {maquinariaEmpleadoData.maquinaria_id?.codigo || "-"} | 
                  Tipo: {maquinariaEmpleadoData.maquinaria_id?.tipo_id?.nombre || "-"} | 
                  Placa: {maquinariaEmpleadoData.maquinaria_id?.placa || "-"}
                </div>
                <div className="text-xs text-gray-500 truncate">
                  Obra: {maquinariaEmpleadoData.maquinaria_id?.obra_id?.nombre || "-"}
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
                <div className="text-xs text-gray-600 truncate">
                  {maquinariaEmpleadoData.empleado_id?.nombres || "-"} {maquinariaEmpleadoData.empleado_id?.apellidos || "-"} | 
                  DNI: {maquinariaEmpleadoData.empleado_id?.dni || "-"}
                </div>
                <div className="text-xs text-gray-500 truncate">
                  F. asignación: {selectedMaquinaria?.empleado_asignado?.fecha_asignacion 
                    ? new Date(selectedMaquinaria.empleado_asignado.fecha_asignacion).toLocaleDateString("es-ES")
                    : "N/A"} | 
                  Estado: {selectedMaquinaria?.empleado_asignado?.estado_asignacion ? "Activo" : "Inactivo"}
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }
    if (mantenimiento?.maquinaria_id.id) {
      return (
        <div className="mb-4 p-2 bg-amber-500/50 rounded-md text-center shadow-sm">
          <p className="text-xs font-semibold text-[var(--text-primary)]">! Maquinaria no asignada</p>
        </div>
      );
    }
    return null;
  };

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  return (
    <div className="space-y-3 max-w-4xl mx-auto">
      {errorMessage && (
        <div className="p-2 bg-red-100 border border-red-400 text-red-700 rounded">
          <p className="text-xs">{errorMessage}</p>
        </div>
      )}
      {renderMaquinariaInfo()}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <FormField label="Maquinaria" error={errors.maquinaria_id?.message}>
          <Select
            {...register("maquinaria_id")}
            disabled={true}
            className="font-medium text-xs h-8"
          >
            <option value={mantenimiento?.maquinaria_id.id}>
              {mantenimiento?.maquinaria_id.codigo} | {mantenimiento?.maquinaria_id.nombre} | {mantenimiento?.maquinaria_id.placa}
            </option>
          </Select>
        </FormField>
        <FormField label="Horómetro">
          <Input
            type="number"
            value={horometro}
            onChange={(e) => setHorometro(Number(e.target.value))}
            className="text-xs h-8"
            min="0"
            step="0.1"
          />
        </FormField>
        <FormField label="Fecha" error={errors.fecha?.message}>
          <Input
            type="date"
            {...register("fecha")}
            value={new Date(mantenimiento?.fecha || new Date()).toISOString().split('T')[0]}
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
                <th className="p-1 border-r border-[var(--border-color)] text-left text-xs">Fecha Planificación</th>
                <th className="p-1 border-r border-[var(--border-color)] text-center text-xs">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {[...pmRows].sort((a, b) => a.orden - b.orden).map((row) => (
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
                      className="w-full px-2 py-1 text-xs border border-[var(--border-color)] rounded"
                      value={row.horometro_ultimo}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const newValue = e.target.value;
                        setPmRows(prevRows => 
                          prevRows.map(r => 
                            r.tempId === row.tempId 
                              ? { ...r, horometro_ultimo: Number(newValue) }
                              : r
                          )
                        );
                      }}
                      onClick={(e) => e.stopPropagation()}
                      disabled={row.estado === 'proceso' || row.estado === 'ot_generada'}
                    />
                  </td>
                  <td className="px-1 py-0.5 border-r border-[var(--border-color)] text-xs">
                    <Input
                      type="date"
                      className="w-full px-2 py-1 text-xs border border-[var(--border-color)] rounded"
                      value={row.fecha_planificacion ? new Date(row.fecha_planificacion).toISOString().split('T')[0] : ''}
                      onChange={(e) => {
                        const newValue = e.target.value;
                        setPmRows(prevRows => 
                          prevRows.map(r => 
                            r.tempId === row.tempId 
                              ? { ...r, fecha_planificacion: new Date(newValue) }
                              : r
                          )
                        );
                      }}
                      onClick={(e) => e.stopPropagation()}
                      disabled={row.estado === 'proceso' || row.estado === 'ot_generada'}
                    />
                  </td>
                  <td className="px-1 py-0.5 border-r border-[var(--border-color)] text-center">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] whitespace-nowrap ${
                      row.estado === 'completado' 
                        ? 'bg-green-100 text-green-800' 
                        : row.estado === 'proceso'
                        ? 'bg-cyan-200 text-gray-800'
                        : row.estado === 'ot_generada'
                        ? 'bg-blue-200 text-gray-800'
                        : 'bg-amber-200 text-gray-800'
                    }`}>
                      {row.estado === 'ot_generada'
                        ? 'OT Generada'
                        : row.estado === 'completado' 
                        ? 'Completado' 
                        : row.estado === 'proceso'
                        ? 'Proceso'
                        : 'Pendiente'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
          </div>
          <div className="overflow-x-auto rounded-lg border border-[var(--border-color)]">
            <table className="min-w-full">
              <thead>
                <tr className="bg-[var(--content-bg)] border-b border-[var(--border-color)]">
                  <th className="px-2 py-1 text-left font-medium text-xs">Recurso</th>
                  <th className="px-2 py-1 text-center font-medium text-xs w-20 truncate">
                    {selectedPmRows.length === 1 ? 'Cantidad' : 'Cantidad T.'}
                  </th>
                  <th className="px-2 py-1 text-end font-medium text-xs w-20">Precio</th>
                  <th className="px-2 py-1 text-end font-medium text-xs w-20">Total</th>
                  <th className="px-2 py-1 text-center font-medium text-xs w-20">Estado R.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {getAccumulatedRecursos().map(({ recurso, cantidad, estado }) => (
                  <tr key={recurso.id} className="hover:bg-gray-50/50">
                    <td className="px-2 py-0.5 text-[11px]">
                      <div>
                        <span>{recurso.nombre}</span>
                        <span className="text-[10px] ml-1">({recurso.codigo})</span>
                      </div>
                    </td>
                    <td className="px-2 py-0.5 text-center">
                      <span className="text-xs">{cantidad.toFixed(2)}</span>
                    </td>
                    <td className="px-2 py-0.5 text-xs text-end">
                      {recurso.precio_actual.toFixed(2)}
                    </td>
                    <td className="px-2 py-0.5 text-xs text-end font-medium">
                      {(cantidad * recurso.precio_actual).toFixed(2)}
                    </td>
                    <td className="px-2 py-0.5 text-center">
                      {estado && ['pendiente', 'proceso', 'aprobado'].includes(estado) ? (
                        <span className={`px-2 py-0.5 rounded-full text-[10px] whitespace-nowrap ${
                          estado === 'aprobado' 
                            ? 'bg-green-100 text-green-800' 
                            : estado === 'proceso'
                            ? 'bg-cyan-200 text-gray-800'
                            : 'bg-amber-200 text-gray-800'
                        }`}>
                          {estado === 'aprobado'
                            ? 'Aprobado' 
                            : estado === 'proceso'
                            ? 'Proceso'
                            : 'Pendiente'}
                        </span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                  </tr>
                ))}
                <tr className="bg-[var(--content-bg)]">
                  <td colSpan={3} className="py-0.5 text-right font-medium text-xs">
                    Total Referencial:
                  </td>
                  <td className="px-2 py-0.5 text-right font-medium text-xs">
                    {getAccumulatedRecursos().reduce((total, { recurso, cantidad }) => 
                      total + (recurso.precio_actual * cantidad), 0
                    ).toFixed(2)}
                  </td>
                  <td></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="flex justify-end gap-2 mt-6">
        <Button
          variant="secondary"
          onClick={handleClose}
          type="button"
        >
          Cerrar
        </Button>
        <Button
          variant="primary"
          type="button"
          disabled={!isSubmitEnabled || isUpdatingProgramaciones}
          onClick={handleSubmit}
        >
          {isUpdatingProgramaciones ? 'Enviando...' : 'Enviar'}
        </Button>
      </div>
    </div>
  );
} 