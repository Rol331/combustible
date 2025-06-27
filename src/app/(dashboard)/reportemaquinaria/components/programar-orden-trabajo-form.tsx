import React, { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { useReporteMaquinaria } from "@/hooks/useReporteMaquinaria";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { useUsuarios, useReporteTipos } from "@/hooks/useTipos";
import { getMaquinariaById, searchEmpleados, searchRecursos } from "@/lib/db/indexedDB";
import { TruckIcon, UserIcon, XMarkIcon, PlusIcon, MagnifyingGlassIcon, BuildingStorefrontIcon } from "@heroicons/react/24/outline";
import { SearchItem, SearchInput } from "@/components/ui/search-input";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Textarea from "@/components/ui/textarea";
import Select from "@/components/ui/select";
import { Recurso } from "@/types/tipos.types";
import { useOrdenTrabajo } from '@/hooks/useOrdenTrabajo';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { Maquinaria } from "@/types/maquinaria.types";
import { useQueryClient } from '@tanstack/react-query';
import { useEmpresas, Empresa } from '@/hooks/useEmpresas';
import { useObras, Obra } from '@/hooks/useObras';
import { usePartidas } from '@/hooks/usePartidas';

interface ProgramarOrdenTrabajoFormProps {
  reporteId: string;
  onClose: () => void;
}

interface Actividad {
  id: string;
  descripcion: string;
  fecha_plan: string;
  estado: 'pendiente' | 'en_proceso' | 'completado';
}

interface UsuarioConActividades extends SearchItem {
  actividades: Actividad[];
}

interface RecursoOT {
  id?: string;
  recurso_id: string;
  cantidad: number;
  tipo: 'consumo' | 'prestamo';
  partida_id?: string;
}

export const ProgramarOrdenTrabajoForm: React.FC<
  ProgramarOrdenTrabajoFormProps
> = ({ reporteId, onClose }) => {
  const { useReporteCompletoById } = useReporteMaquinaria();
  const { data: reporte, isLoading, error } = useReporteCompletoById(reporteId);
  const [maquinaria, setMaquinaria] = useState<Maquinaria | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const queryClient = useQueryClient();

  // Estados para los campos del formulario
  const [fechaInicio, setFechaInicio] = useState(new Date().toISOString().split('T')[0]);
  const [fechaCompra, setFechaCompra] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [horometro, setHorometro] = useState('');
  const [descripcion, setDescripcion] = useState('');

  // Catálogos
  const { obras: obrasData, isLoading: isLoadingObras } = useObras();
  const { data: usuarios } = useUsuarios();
  const { data: tiposReporte } = useReporteTipos();

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchItem[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<UsuarioConActividades[]>([]);
  const [recursos, setRecursos] = useState<Recurso[]>([]);
  const [recursosOT, setRecursosOT] = useState<RecursoOT[]>([]);
  const searchTimeout = useRef<NodeJS.Timeout | undefined>(undefined);

  const { addOrdenTrabajoCompleto } = useOrdenTrabajo();
  const { user } = useAuth();

  const { empresas, isLoading: isLoadingEmpresas } = useEmpresas();
  const [selectedEmpresa, setSelectedEmpresa] = useState<Empresa | null>(null);
  const [selectedObra, setSelectedObra] = useState<Obra | null>(null);
  const [obraSearchQuery, setObraSearchQuery] = useState("");
  const obraSearchTimeout = useRef<NodeJS.Timeout | undefined>(undefined);

  const { data: partidas, isLoading: isLoadingPartidas } = usePartidas(selectedObra?.proyecto?.id_proyecto || null);

  // Obtener datos de la maquinaria desde IndexedDB
  useEffect(() => {
    const fetchMaquinaria = async () => {
      if (!reporte) return;

      const maquinariaId =
        typeof reporte.maquinaria_id === "object"
          ? reporte.maquinaria_id.id
          : reporte.maquinaria_id;

      if (maquinariaId) {
        const maquinariaData = await getMaquinariaById(maquinariaId);
        setMaquinaria(maquinariaData || null);
      }
    };

    fetchMaquinaria();
  }, [reporte]);

  const obra = useMemo(() => {
    if (!maquinaria) return null;
    const id =
      typeof maquinaria.obra_id === "object"
        ? maquinaria.obra_id.id
        : maquinaria.obra_id;
    return obrasData?.find((o: Obra) => o.id === id) || null;
  }, [maquinaria, obrasData]);

  const empleado = useMemo(() => {
    if (!maquinaria) return null;
    return maquinaria.empleado_asignado || null;
  }, [maquinaria]);

  const usuario = useMemo(() => {
    if (!reporte) return null;
    const id =
      typeof reporte.usuario_id === "object"
        ? reporte.usuario_id.id
        : reporte.usuario_id;
    return usuarios?.find((u) => u.id === id) || null;
  }, [reporte, usuarios]);

  const tipoReporte = useMemo(() => {
    if (!reporte) return null;
    const id =
      typeof reporte.reporte_tipo_id === "object"
        ? reporte.reporte_tipo_id.id
        : reporte.reporte_tipo_id;
    return tiposReporte?.find((t) => t.id === id) || null;
  }, [reporte, tiposReporte]);

  // Función para buscar usuarios
  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }
    try {
      const results = await searchEmpleados(query);
      setSearchResults(results);
    } catch (error) {
      console.error("Error al buscar empleados:", error);
    }
  };

  // Función para añadir usuario
  const handleAddUser = (user: SearchItem) => {
    if (!selectedUsers.some(u => u.id === user.id)) {
      const newUser: UsuarioConActividades = {
        ...user,
        actividades: []
      };
      setSelectedUsers([...selectedUsers, newUser]);
    }
    setSearchQuery("");
    setSearchResults([]);
  };

  // Función para añadir actividad a un usuario
  const handleAddActividad = (userId: string) => {
    setSelectedUsers(selectedUsers.map(user => {
      if (user.id === userId) {
        return {
          ...user,
          actividades: [
            ...user.actividades,
            {
              id: Date.now().toString(),
              descripcion: '',
              fecha_plan: new Date().toISOString().split('T')[0],
              estado: 'pendiente'
            }
          ]
        };
      }
      return user;
    }));
  };

  // Función para actualizar una actividad
  const handleUpdateActividad = (userId: string, actividadId: string, field: keyof Actividad, value: string) => {
    setSelectedUsers(selectedUsers.map(user => {
      if (user.id === userId) {
        return {
          ...user,
          actividades: user.actividades.map(actividad => {
            if (actividad.id === actividadId) {
              return { ...actividad, [field]: value };
            }
            return actividad;
          })
        };
      }
      return user;
    }));
  };

  // Función para eliminar una actividad
  const handleRemoveActividad = (userId: string, actividadId: string) => {
    setSelectedUsers(selectedUsers.map(user => {
      if (user.id === userId) {
        return {
          ...user,
          actividades: user.actividades.filter(actividad => actividad.id !== actividadId)
        };
      }
      return user;
    }));
  };

  // Función para eliminar usuario
  const handleRemoveUser = (userId: string) => {
    setSelectedUsers(selectedUsers.filter(user => user.id !== userId));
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
          // Solo agregar recursos que no existan en la lista
          const nuevosRecursos = resultados.filter(recurso => 
            !recursos.some(r => r.id === recurso.id)
          );
          if (nuevosRecursos.length > 0) {
            setRecursos(prev => [...prev, ...nuevosRecursos as Recurso[]]);
          }
          resolve(resultados);
        } catch (error) {
          console.error('Error al buscar recursos:', error);
          resolve([]);
        }
      }, 500);
    });
  }, [recursos]);

  /**
   * Añade un recurso a la OT
   */
  const handleAddRecurso = (recurso: Recurso) => {
    const recursoExistente = recursosOT.find(r => r.recurso_id === recurso.id);
    if (recursoExistente) {
      setRecursosOT(recursosOT.map(r => 
        r.recurso_id === recurso.id 
          ? { ...r, cantidad: r.cantidad + 1 } 
          : r
      ));
    } else {
      setRecursosOT([...recursosOT, { 
        recurso_id: recurso.id, 
        cantidad: 1,
        tipo: 'consumo' // Valor por defecto
      }]);
    }
  };

  /**
   * Actualiza la cantidad de un recurso
   */
  const handleUpdateRecursoCantidad = (recursoId: string, cantidad: number) => {
    if (cantidad < 0) return;
    setRecursosOT(recursosOT.map(r => 
      r.recurso_id === recursoId 
        ? { ...r, cantidad } 
        : r
    ));
  };

  /**
   * Elimina un recurso de la OT
   */
  const handleRemoveRecurso = (recursoId: string) => {
    setRecursosOT(recursosOT.filter(r => r.recurso_id !== recursoId));
  };

  // Función para validar si se pueden enviar los datos
  const isValidForm = useMemo(() => {
    // Validar que haya al menos un personal asignado
    const hasPersonal = selectedUsers.length > 0;

    // Validar que cada personal tenga al menos una actividad
    const hasActividades = selectedUsers.every(user => user.actividades.length > 0);

    // Validar que haya al menos un recurso
    const hasRecursos = recursosOT.length > 0;

    // Validar que se haya seleccionado empresa y obra
    const hasEmpresa = !!selectedEmpresa;
    const hasObra = !!selectedObra;

    return fechaInicio && fechaCompra && fechaFin && 
           ubicacion && horometro && descripcion && 
           hasPersonal && hasActividades && hasRecursos &&
           hasEmpresa && hasObra;
  }, [selectedUsers, recursosOT, fechaInicio, fechaCompra, fechaFin, ubicacion, horometro, descripcion, selectedEmpresa, selectedObra]);

  // Función para manejar la búsqueda de obras con debounce
  const handleObraSearch = useCallback((value: string) => {
    if (obraSearchTimeout.current) {
      clearTimeout(obraSearchTimeout.current);
    }

    if (value.length >= 2) {
      obraSearchTimeout.current = setTimeout(() => {
        setObraSearchQuery(value);
      }, 500);
    } else {
      setObraSearchQuery(value);
    }
  }, []);

  const handleSubmit = async () => {
    try {
      setIsCreating(true);
      if (!user) {
        toast.error('No hay usuario autenticado');
        return;
      }

      // Validar que haya al menos un personal asignado
      if (selectedUsers.length === 0) {
        toast.error('Debe asignar al menos un personal');
        return;
      }

      // Validar que cada personal tenga al menos una actividad
      const personalSinActividades = selectedUsers.filter(user => user.actividades.length === 0);
      if (personalSinActividades.length > 0) {
        toast.error(`Los siguientes personal no tienen actividades asignadas: ${personalSinActividades.map(u => u.nombre).join(', ')}`);
        return;
      }

      // Validar que se haya seleccionado empresa y obra
      if (!selectedEmpresa) {
        toast.error('Debe seleccionar una empresa');
        return;
      }

      if (!selectedObra) {
        toast.error('Debe seleccionar una obra');
        return;
      }

      // Preparar datos de la orden de trabajo
      const ordenTrabajoData = {
        evento_id: reporteId,
        numero: `OT-${Date.now()}`, // Generar un número único
        tipo_mantenimiento: 'correctivo' as const,
        usuario_id: user.id,
        fecha_programacion: new Date().toISOString(),
        fecha_inicio: fechaInicio,
        fecha_compra: fechaCompra,
        fecha_fin: fechaFin,
        estado: 'pendiente' as const,
        requerimiento_id: '0',
        horometro: parseInt(horometro),
        ubicacion: ubicacion,
        descripcion: descripcion,
        empresa_id: selectedEmpresa.id,
        obra_id: selectedObra.id
      };

      // Preparar datos del personal
      const personalData = selectedUsers.map(user => ({
        personal_id: user.id,
        orden_trabajo_id: '' // Se asignará después de crear la orden
      }));

      // Preparar datos de actividades
      const actividadesData = selectedUsers.flatMap(user => 
        user.actividades.map(actividad => ({
          orden_trabajo_id: '', // Se asignará después de crear la orden
          personal_id: user.id,
          descripcion: actividad.descripcion,
          fecha_plan: actividad.fecha_plan,
          estado: 'pendiente' as const
        }))
      );

      // Preparar datos de recursos
      const recursosData = recursosOT.map(recurso => ({
        reporte_id: reporteId,
        orden_trabajo_id: '', // Se asignará después de crear la orden
        recurso_id: recurso.recurso_id,
        cantidad: recurso.cantidad,
        tipo: recurso.tipo,
        estado: 'pendiente' as const,
        partida_id: recurso.partida_id || null
      }));

      console.log(JSON.stringify(ordenTrabajoData, null, 2), JSON.stringify(personalData, null, 2), JSON.stringify(actividadesData, null, 2), JSON.stringify(recursosData, null, 2));

      // Enviar datos a la API
      await addOrdenTrabajoCompleto({
        ordenTrabajo: ordenTrabajoData,
        personal: personalData,
        actividades: actividadesData,
        recursos: recursosData
      });

      // Invalidar la caché de reportes para forzar una nueva carga
      await queryClient.invalidateQueries({ queryKey: ['reportes-maquinaria'] });
      
      toast.success('Orden de trabajo generada exitosamente');
      onClose();
    } catch (error) {
      console.error('Error al crear orden de trabajo:', error);
      toast.error('Error al crear la orden de trabajo');
    } finally {
      setIsCreating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-red-500 text-center">
        Error al cargar el detalle del reporte
      </div>
    );
  }

  if (!reporte) {
    return <div className="text-center">No se encontró el reporte</div>;
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      
      {/* Datos de la maquinaria */}
      <div className="rounded-lg border border-[var(--border-color)]">
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--border-color)]">      
          {/* Información de Maquinaria */}
          <div className="flex items-center gap-2 p-2">
            <div className="flex-shrink-0">
              <TruckIcon className="w-6 text-cyan-500" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold truncate">
                {maquinaria?.nombre || "-"}
              </div>
              <div className="text-xs text-gray-500 truncate">
                Código: {maquinaria?.codigo || "-"} | 
                Placa: {maquinaria?.placa || "-"} | 
                Obra: {obra?.nombre || "-"}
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
                {empleado?.nombres || "-"} {empleado?.apellidos || "-"} | 
                DNI: {empleado?.dni || "-"} | 
                Fecha Asignación: {empleado?.fecha_asignacion
                  ? new Date(empleado.fecha_asignacion).toLocaleDateString("es-ES")
                  : "-"} | 
                Estado: <span className={`${empleado?.estado_asignacion ? "text-green-500" : "text-red-500"}`}>
                  {empleado?.estado_asignacion ? "Activo" : "Inactivo"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Datos del Reporte */}
      <div>
        <h3 className="font-bold text-xs mb-2">
          Datos del Reporte
        </h3>
        <div className="text-xs grid grid-cols-2 md:grid-cols-3 border border-[var(--border-color)] rounded-lg p-2">
          <div className="flex gap-1">
            <span className="font-semibold">Tipo de Reporte:</span>
            <p>{tipoReporte?.nombre || "-"}</p>
          </div>
          <div className="flex gap-1">
            <span className="font-semibold">Usuario:</span>
            <p>{usuario ? `${usuario.nombres} ${usuario.apellidos}` : "-"}</p>
          </div>
          <div className="flex gap-1">
            <span className="font-semibold">Fecha:</span>
            <p>
              {reporte.fecha
                ? new Date(reporte.fecha).toLocaleDateString("es-ES")
                : "-"}
            </p>
          </div>
          <div className="flex gap-1">
            <span className="font-semibold">Horómetro:</span>
            <p>{reporte.horometro || "-"}</p>
          </div>
          <div className="flex gap-1">
            <span className="font-semibold">Importancia:</span>
            <p>{reporte.importancia || "-"}</p>
          </div>
          <div className="flex gap-1">
            <span className="font-semibold">Estado:</span>
            <p>{reporte.estado || "-"}</p>
          </div>
          <div className="col-span-2 md:col-span-3">
            <div className="flex gap-1">
              <span className="font-semibold">Descripción:</span>
              <p>{reporte.descripcion || "-"}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Archivos Adjuntos */}
      {reporte.archivos && reporte.archivos.length > 0 && (
        <div>
          <h3 className="font-bold text-xs mb-2">
            Archivos Adjuntos
          </h3>
          <div className="text-xs flex flex-wrap gap-1 border border-[var(--border-color)] rounded-lg p-2">
            {reporte.archivos.map((archivo: { id?: string; url?: string; tipo?: 'imagen' | 'documento' }) => (
              <div
                key={archivo.id || archivo.url}
                className="flex items-center gap-0.5"
              >
                {archivo.url ? (
                  <a
                    href={archivo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline border border-[var(--border-color)] rounded-md px-1 bg-gray-300/20"
                  >
                    {archivo.url.split("-").pop() || "Archivo"}
                  </a>
                ) : (
                  <span>{archivo.tipo || "Archivo"}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Programación de OT */}
      <div>
        <h3 className="font-bold text-xs mb-2">
          Programación de OT
        </h3>
        <div className="p-2 rounded-lg border border-[var(--border-color)]">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-semibold mb-1">Fecha Inicio *</label>
              <Input
                value={fechaInicio}
                onChange={(e) => setFechaInicio(e.target.value)}
                type="date"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Fecha recursos *</label>
              <Input
                value={fechaCompra}
                onChange={(e) => setFechaCompra(e.target.value)}
                type="date"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Fecha Fin *</label>
              <Input
                value={fechaFin}
                onChange={(e) => setFechaFin(e.target.value)}
                type="date"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Ubicación *</label>
              <Input
                type="text"
                id="ubicacion-ot"
                value={ubicacion}
                onChange={(e) => setUbicacion(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Horómetro *</label>
              <Input
                type="number"
                value={horometro}
                onChange={(e) => setHorometro(e.target.value)}
              />
            </div>
          </div>
          <div className="mt-2">
            <label className="block text-xs font-semibold mb-1">Descripción planer *</label>
            <Textarea
              className="w-full px-2 py-1 text-xs border border-[var(--border-color)] rounded"
              rows={2}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
            />
          </div>
          <div className="mt-1">
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-bold">Actividades por personal</label>
              <div className="relative w-64">
                <MagnifyingGlassIcon className="w-4 h-4 absolute top-2 left-2" />
                <Input
                  type="text"
                  placeholder="Buscar personal..."
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="pl-8"
                />
                {searchResults.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 border border-[var(--border-color)] rounded bg-white shadow-lg max-h-40 overflow-y-auto">
                    {searchResults.map((user) => (
                      <div
                        key={user.id}
                        className="p-2 hover:bg-gray-100 cursor-pointer text-xs"
                        onClick={() => handleAddUser(user)}
                      >
                        {user.nombre}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {selectedUsers.length > 0 ? (
              <div className="space-y-4">
                {selectedUsers.map((user) => (
                  <div key={user.id} className="border border-[var(--border-color)] rounded-lg overflow-hidden">
                    <div className="bg-gray-50 px-2 flex justify-between items-center border-b border-[var(--border-color)]">
                      <span className="text-xs font-bold">{user.nombre}</span>
                      <button 
                        onClick={() => handleRemoveUser(user.id)}
                        className="text-red-500 hover:text-red-700 p-1 rounded-full hover:bg-red-50"
                        title="Eliminar personal"
                      >
                        <XMarkIcon className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="p-2">
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="bg-gray-50">
                              <th className="p-2 border border-[var(--border-color)]">Descripción</th>
                              <th className="p-2 border border-[var(--border-color)]">Fecha plan</th>
                              <th className="p-2 border border-[var(--border-color)]">Estado</th>
                              <th className="p-2 border border-[var(--border-color)] w-10">Acciones</th>
                            </tr>
                          </thead>
                          <tbody>
                            {user.actividades.map((actividad) => (
                              <tr key={actividad.id} className="hover:bg-gray-50">
                                <td className="p-0.5 border border-[var(--border-color)]">
                                  <Input
                                    type="text"
                                    value={actividad.descripcion}
                                    onChange={(e) => handleUpdateActividad(user.id, actividad.id, 'descripcion', e.target.value)}
                                    className="w-full px-2 py-1 text-xs border border-[var(--border-color)] rounded"
                                    placeholder="Ingrese la descripción de la actividad"
                                  />
                                </td>
                                <td className="p-0.5 border border-[var(--border-color)]">
                                  <Input
                                    type="date"
                                    value={actividad.fecha_plan}
                                    onChange={(e) => handleUpdateActividad(user.id, actividad.id, 'fecha_plan', e.target.value)}
                                    className="w-full px-2 py-1 text-xs border border-[var(--border-color)] rounded"
                                  />
                                </td>
                                <td className="p-0.5 border border-[var(--border-color)] text-center">
                                  {actividad.estado}
                                </td>
                                <td className="p-0.5 border border-[var(--border-color)] text-center">
                                  <button
                                    onClick={() => handleRemoveActividad(user.id, actividad.id)}
                                    className="text-red-500 hover:text-red-700 p-1 rounded-full hover:bg-red-50"
                                    title="Eliminar actividad"
                                  >
                                    <XMarkIcon className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="mt-2">
                        <button
                          onClick={() => handleAddActividad(user.id)}
                          className="w-full flex items-center justify-center gap-1 p-2 text-xs text-[var(--primary)] hover:bg-gray-50 rounded border border-dashed border-[var(--border-color)]"
                        >
                          <PlusIcon className="w-4 h-4" />
                          <span>Añadir actividad</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center p-8 border border-dashed border-[var(--border-color)] rounded-lg">
                <p className="text-sm text-gray-500">Selecciona tu personal para asignar actividades.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sección de Recursos */}
      <div>
        <h3 className="font-bold text-xs mb-2">
          Recursos para la OT
        </h3>
        <div className="space-y-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <div className="relative w-full">
              <Select
                value={selectedEmpresa?.id || ''}
                onChange={(e) => {
                  const empresa = empresas.find((emp: Empresa) => emp.id === e.target.value);
                  setSelectedEmpresa(empresa || null);
                }}
              >
                <option value="">Seleccione una empresa</option>
                {empresas.map((empresa: Empresa) => (
                  <option key={empresa.id} value={empresa.id}>
                    {empresa.nombre_comercial} - {empresa.ruc}
                  </option>
                ))}
              </Select>
            </div>
            <div className="relative w-full">
              <BuildingStorefrontIcon className="w-4 h-4 absolute top-2 left-2 text-gray-500" />
              <Input
                type="text"
                placeholder="Buscar obra (mínimo 2 letras)..."
                value={obraSearchQuery}
                onChange={(e) => {
                  const value = e.target.value;
                  setObraSearchQuery(value);
                  
                  if (obraSearchTimeout.current) {
                    clearTimeout(obraSearchTimeout.current);
                  }

                  if (value.length >= 2) {
                    obraSearchTimeout.current = setTimeout(() => {
                      // La búsqueda se realizará automáticamente cuando el valor cambie
                    }, 500);
                  }
                }}
                className="pl-8"
              />
              {obraSearchQuery.length >= 2 && (
                <div className="absolute z-10 w-full mt-1 border border-[var(--border-color)] rounded bg-white shadow-lg max-h-40 overflow-y-auto">
                  {obrasData
                    .filter((obra: Obra) => 
                      obra.nombre.toLowerCase().includes(obraSearchQuery.toLowerCase()) ||
                      obra.titulo.toLowerCase().includes(obraSearchQuery.toLowerCase()) ||
                      obra.ubicacion.toLowerCase().includes(obraSearchQuery.toLowerCase())
                    )
                    .map((obra: Obra) => (
                      <div
                        key={obra.id}
                        className="p-2 hover:bg-gray-100 cursor-pointer text-xs"
                        onClick={() => {
                          setSelectedObra(obra);
                          setObraSearchQuery("");
                        }}
                      >
                        <div className="font-semibold">{obra.nombre}</div>
                        <div className="text-gray-500 text-[10px]">
                          {obra.titulo} - {obra.ubicacion}
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            {selectedObra && (
              <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg border border-[var(--border-color)]">
                <div className="flex-1">
                  <div className="text-xs font-semibold">{selectedObra.nombre}</div>
                  <div className="text-[10px] text-gray-500">
                    {selectedObra.titulo} - {selectedObra.ubicacion}
                  </div>
                </div>
                <button
                  onClick={() => setSelectedObra(null)}
                  className="text-red-500 hover:text-red-700 p-1 rounded-full hover:bg-red-50"
                  title="Eliminar obra"
                >
                  <XMarkIcon className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
          <div className="flex justify-end">
            <SearchInput
              placeholder="Buscar recurso"
              onSearch={handleSearchRecursos}
              onSelect={(recurso) => handleAddRecurso(recurso as Recurso)}
              className="w-80"
            />
          </div>
          <div className="overflow-x-auto border border-[var(--border-color)] rounded-lg">
            <table className="min-w-full">
              <thead>
                <tr className="bg-[var(--content-bg)] border-b border-[var(--border-color)]">
                  <th className="p-1 text-left font-semibold text-xs">Recurso</th>
                  <th className="p-1 text-center font-semibold text-xs w-24">Cantidad</th>
                  <th className="p-1 text-center font-semibold text-xs w-24">Tipo</th>
                  <th className="p-1 text-center font-semibold text-xs w-24">Precio</th>
                  <th className="p-1 text-center font-semibold text-xs w-48">Partida</th>
                  <th className="p-1 text-center font-semibold text-xs w-10">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {recursosOT.map((recursoOT) => {
                  const recursoInfo = recursos.find(r => r.id === recursoOT.recurso_id);
                  if (!recursoInfo) return null;
                  
                  return (
                    <tr key={recursoOT.recurso_id} className="hover:bg-gray-50/50">
                      <td className="p-1 text-xs">
                        <div>
                          <span>{recursoInfo.nombre}</span>
                          <span className="text-[10px] text-[var(--text-secondary)] ml-1">
                            ({recursoInfo.codigo})
                          </span>
                        </div>
                      </td>
                      <td className="p-1 text-center">
                        <Input 
                          type="number" 
                          min="0"
                          step="0.01"
                          value={recursoOT.cantidad}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => {
                            const newCantidad = parseFloat(e.target.value);
                            if (!isNaN(newCantidad) && newCantidad >= 0) {
                              handleUpdateRecursoCantidad(recursoOT.recurso_id, newCantidad);
                            }
                          }}
                          className="w-16 h-6 text-xs text-center mx-auto"
                        />
                      </td>
                      <td className="p-1 text-center">
                        <select
                          value={recursoOT.tipo}
                          onChange={(e) => {
                            setRecursosOT(recursosOT.map(r => 
                              r.recurso_id === recursoOT.recurso_id 
                                ? { ...r, tipo: e.target.value as 'consumo' | 'prestamo' } 
                                : r
                            ));
                          }}
                          className="w-24 h-6 text-xs text-center mx-auto border border-[var(--border-color)] rounded"
                        >
                          <option value="consumo">Consumo</option>
                          <option value="prestamo">Préstamo</option>
                        </select>
                      </td>
                      <td className="p-1 text-xs text-center">
                        S/ {recursoInfo.precio_actual.toFixed(2)}
                      </td>
                      <td className="p-1 text-center">
                        <select
                          value={recursoOT.partida_id || ''}
                          onChange={(e) => {
                            setRecursosOT(recursosOT.map(r => 
                              r.recurso_id === recursoOT.recurso_id 
                                ? { ...r, partida_id: e.target.value } 
                                : r
                            ));
                          }}
                          className="w-full h-6 text-xs text-start mx-auto border border-[var(--border-color)] rounded"
                          disabled={!selectedObra || isLoadingPartidas}
                        >
                          <option value="">Seleccione una partida</option>
                          {partidas?.map((partida) => (
                            <option key={partida.id_titulo} value={partida.id_titulo}>
                              {partida.item} - {partida.descripcion}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="p-1 text-center">
                        <button
                          onClick={() => handleRemoveRecurso(recursoOT.recurso_id)}
                          className="text-red-500 hover:text-red-700 p-1 rounded-full hover:bg-red-50"
                          title="Eliminar recurso"
                        >
                          <XMarkIcon className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-2 mt-5">
        <Button
          variant="secondary"
          type="button"
          onClick={onClose}
          disabled={isCreating}
        >
          Cerrar
        </Button>
        <Button
          variant="primary"
          type="button"
          onClick={handleSubmit}
          disabled={isCreating || !isValidForm}
        >
          {isCreating ? 'Creando...' : 'Generar OT'}
        </Button>
      </div>
    </div>
  );
};
