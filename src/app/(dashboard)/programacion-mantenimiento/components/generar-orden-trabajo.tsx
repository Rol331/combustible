import React, { useEffect, useMemo, useState, useCallback, useRef } from "react";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { TruckIcon, UserIcon, XMarkIcon, PlusIcon, MagnifyingGlassIcon, BuildingStorefrontIcon } from "@heroicons/react/24/outline";
import { SearchItem } from "@/components/ui/search-input";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Textarea from "@/components/ui/textarea";
import Select from "@/components/ui/select";
import { Recurso } from "@/types/tipos.types";
import { toast } from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { searchEmpleados, getRecursos } from "@/lib/db/indexedDB";
import { useQueryClient } from '@tanstack/react-query';
import { useOrdenTrabajo } from '@/hooks/useOrdenTrabajo';
import { useEmpresas, Empresa } from '@/hooks/useEmpresas';
import { useObras, Obra } from '@/hooks/useObras';
import { usePartidas } from '@/hooks/usePartidas';

interface GenerarOrdenTrabajoProps {
  programacionId: string;
  onClose: () => void;
}

interface Actividad {
  id: string;
  descripcion: string;
  fecha_plan: string;
  estado: 'pendiente' | 'proceso' | 'aprobado';
}

interface UsuarioConActividades extends SearchItem {
  actividades: Actividad[];
}

interface RecursoOT {
  id?: string;
  recurso_id: string;
  cantidad: number;
  tipo: 'consumo' | 'prestamo';
  estado: 'pendiente' | 'proceso' | 'aprobado';
  empresa_id?: string;
  obra_id?: string;
  partida_id?: string;
}

interface ProgramacionData {
  id: string;
  horometro_ultimo?: number;
  descripcion_planificacion?: string;
  recursos?: Array<{
    id: string;
    recurso_id: string;
    cantidad?: number;
    tipo?: 'consumo' | 'prestamo';
    estado?: 'pendiente' | 'proceso' | 'aprobado';
  }>;
  mantenimiento_maquinaria_id?: {
    maquinaria_id?: {
      nombre?: string;
      codigo?: string;
      obra_id?: {
        nombre?: string;
      };
    };
    empleado_id?: {
      nombres?: string;
      apellidos?: string;
      dni?: string;
    };
  };
  descripcion?: string;
  fecha?: string;
  estado?: string;
}

export const GenerarOrdenTrabajo: React.FC<GenerarOrdenTrabajoProps> = ({ programacionId, onClose }) => {
  const queryClient = useQueryClient();
  const { addOrdenTrabajoCompleto, isAddingOrdenTrabajo } = useOrdenTrabajo();
  
  // Estados para empresas, obras y partidas
  const { empresas, isLoading: isLoadingEmpresas } = useEmpresas();
  const { obras: obrasData, isLoading: isLoadingObras } = useObras();
  const [selectedEmpresa, setSelectedEmpresa] = useState<Empresa | null>(null);
  const [selectedObra, setSelectedObra] = useState<Obra | null>(null);
  const [obraSearchQuery, setObraSearchQuery] = useState("");
  const obraSearchTimeout = useRef<NodeJS.Timeout | undefined>(undefined);
  const { data: partidas, isLoading: isLoadingPartidas } = usePartidas(selectedObra?.proyecto?.id_proyecto || null);
  
  // Obtener datos de la programación desde el caché
  const programacion = useMemo(() => {
    // Buscar en todas las queries de programaciones-mantenimiento
    const queries = queryClient.getQueryCache().findAll({
      queryKey: ['programaciones-mantenimiento']
    });

    // Buscar en cada query hasta encontrar la programación
    for (const query of queries) {
      const data = query.state.data as { items?: ProgramacionData[] };
      if (data?.items) {
        const found = data.items.find((item: ProgramacionData) => item.id === programacionId);
        if (found) return found;
      }
    }

    return null;
  }, [programacionId, queryClient]);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchItem[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<UsuarioConActividades[]>([]);
  const [recursos, setRecursos] = useState<Recurso[]>([]);
  const [recursosOT, setRecursosOT] = useState<RecursoOT[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [fechaInicio, setFechaInicio] = useState(new Date().toISOString().split('T')[0]);
  const [fechaCompra, setFechaCompra] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [ubicacion, setUbicacion] = useState("");
  const [horometro, setHorometro] = useState(programacion?.horometro_ultimo || 0);
  const [descripcion, setDescripcion] = useState(programacion?.descripcion_planificacion || "");
  const { user } = useAuth();

  // Función para validar si se pueden enviar los datos
  const isValidForm = useMemo(() => {
    if (!programacion) return false;
    
    // Validar que haya al menos un personal asignado
    const hasPersonal = selectedUsers.length > 0;

    // Validar que cada personal tenga al menos una actividad
    const hasActividades = selectedUsers.every(user => user.actividades.length > 0);

    // Validar que cada actividad tenga todos los campos requeridos
    const actividadesValidas = selectedUsers.every(user => 
      user.actividades.every(actividad => 
        actividad.descripcion.trim() !== '' && 
        actividad.fecha_plan !== ''
      )
    );

    // Validar que haya al menos un recurso
    const hasRecursos = recursosOT.length > 0;

    // Validar que se haya seleccionado empresa y obra
    const hasEmpresa = !!selectedEmpresa;
    const hasObra = !!selectedObra;

    return fechaInicio && fechaCompra && fechaFin && 
           ubicacion && horometro && descripcion && 
           hasPersonal && hasActividades && hasRecursos && 
           actividadesValidas && hasEmpresa && hasObra;
  }, [programacion, selectedUsers, recursosOT, fechaInicio, fechaCompra, fechaFin, ubicacion, horometro, descripcion, selectedEmpresa, selectedObra]);

  // Función para obtener un recurso por ID
  const getRecursoById = async (recursoId: string): Promise<Recurso | undefined> => {
    try {
      const recursos = await getRecursos();
      return recursos.find((r: Recurso) => r.id === recursoId);
    } catch (error) {
      console.error('Error al obtener recurso:', error);
      return undefined;
    }
  };

  // Cargar recursos iniciales de la programación
  useEffect(() => {
    const cargarRecursosIniciales = async () => {
      if (!programacion?.recursos) return;

      const recursosIniciales: RecursoOT[] = [];
      const recursosInfo: Recurso[] = [];

      for (const recurso of programacion.recursos) {
        const recursoInfo = await getRecursoById(recurso.recurso_id);
        if (recursoInfo) {
          recursosIniciales.push({
            id: recurso.id,
            recurso_id: recurso.recurso_id,
            cantidad: recurso.cantidad || 1,
            tipo: recurso.tipo || 'prestamo',
            estado: 'pendiente'
          });
          recursosInfo.push(recursoInfo);
        }
      }

      setRecursosOT(recursosIniciales);
      setRecursos(recursosInfo);
    };

    cargarRecursosIniciales();
  }, [programacion]);

  if (!programacion) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <LoadingSpinner />
      </div>
    );
  }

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

  const handleRemoveRecurso = (recursoId: string) => {
    setRecursosOT(recursosOT.filter(r => r.recurso_id !== recursoId));
  };

  // Función para actualizar la cantidad de un recurso
  const handleUpdateRecursoCantidad = (recursoId: string, cantidad: number) => {
    if (cantidad < 0) return;
    setRecursosOT(recursosOT.map(r => 
      r.recurso_id === recursoId 
        ? { ...r, cantidad } 
        : r
    ));
  };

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

      // Validar que cada actividad tenga todos los campos requeridos
      const actividadesIncompletas = selectedUsers.flatMap(user => 
        user.actividades
          .filter(actividad => !actividad.descripcion.trim() || !actividad.fecha_plan)
          .map(actividad => ({
            personal: user.nombre,
            actividad: actividad.descripcion || 'Sin descripción'
          }))
      );

      if (actividadesIncompletas.length > 0) {
        toast.error(`Las siguientes actividades están incompletas:\n${actividadesIncompletas.map(a => `- ${a.personal}: ${a.actividad}`).join('\n')}`);
        return;
      }

      // Preparar datos de la orden de trabajo
      const ordenTrabajoData = {
        ordenTrabajo: {
          evento_id: programacionId,
          numero: `OT-${Date.now()}`, // Generar un número único
          tipo_mantenimiento: 'preventivo' as const,
          usuario_id: user.id,
          fecha_programacion: new Date().toISOString(),
          fecha_inicio: fechaInicio,
          fecha_compra: fechaCompra,
          fecha_fin: fechaFin,
          estado: 'pendiente' as const,
          requerimiento_id: programacionId,
          horometro: horometro,
          ubicacion: ubicacion,
          descripcion: descripcion,
          empresa_id: selectedEmpresa?.id,
          obra_id: selectedObra?.id
        },
        personal: selectedUsers.map(user => ({
          personal_id: user.id,
          orden_trabajo_id: '' // Se asignará después de crear la orden
        })),
        actividades: selectedUsers.flatMap(user => 
          user.actividades.map(actividad => ({
            orden_trabajo_id: '', // Se asignará después de crear la orden
            personal_id: user.id,
            descripcion: actividad.descripcion,
            fecha_plan: actividad.fecha_plan,
            estado: 'pendiente' as const
          }))
        ),
        recursos: recursosOT.map(recurso => ({
          id: recurso.id,
          recurso_id: recurso.recurso_id,
          cantidad: recurso.cantidad,
          estado: 'pendiente' as const,
          partida_id: recurso.partida_id
        }))
      };

      // console.log(JSON.stringify(ordenTrabajoData, null, 2));

      await addOrdenTrabajoCompleto(ordenTrabajoData);
      onClose();
    } catch (error) {
      console.error('Error al crear orden de trabajo:', error);
      toast.error('Error al crear la orden de trabajo');
    } finally {
      setIsCreating(false);
    }
  };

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
                {programacion?.mantenimiento_maquinaria_id?.maquinaria_id?.nombre || "-"}
              </div>
              <div className="text-xs text-gray-500 truncate">
                Código: {programacion?.mantenimiento_maquinaria_id?.maquinaria_id?.codigo || "-"} | 
                Obra: {programacion?.mantenimiento_maquinaria_id?.maquinaria_id?.obra_id?.nombre || "-"}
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
                {programacion?.mantenimiento_maquinaria_id?.empleado_id?.nombres || "-"} {programacion?.mantenimiento_maquinaria_id?.empleado_id?.apellidos || "-"} | 
                DNI: {programacion?.mantenimiento_maquinaria_id?.empleado_id?.dni || "-"}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Datos de la planificación */}
      <div>
        <h3 className="font-bold text-xs mb-2">
          Datos de la Planificación
        </h3>
        <div className="text-xs grid grid-cols-2 md:grid-cols-4 border border-[var(--border-color)] rounded-lg p-2">
          
          <div className="flex gap-1">
            <span className="font-semibold">Descripción:</span>
            <p className="font-bold text-cyan-500 rounded-md">{programacion?.descripcion || "-"}</p>
          </div>
          
          <div className="flex gap-1">
            <span className="font-semibold">Fecha:</span>
            <p>
              {programacion?.fecha
                ? new Date(programacion.fecha).toLocaleDateString("es-ES")
                : "-"}
            </p>
          </div>
          <div className="flex gap-1">
            <span className="font-semibold">Horómetro:</span>
            <p>{programacion?.horometro_ultimo || "-"}</p>
          </div>
          <div className="flex gap-1">
            <span className="font-semibold">Estado:</span>
            <p className={`text-xs ${programacion?.estado === 'pendiente' ? 'text-yellow-500' : programacion?.estado === 'proceso' ? 'text-cyan-500' : 'text-red-500'}`}>{programacion?.estado || "-"}</p>
          </div>
        </div>
      </div>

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
                type="date"
                value={fechaInicio}
                onChange={(e) => setFechaInicio(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Fecha recursos *</label>
              <Input
                type="date"
                value={fechaCompra}
                onChange={(e) => setFechaCompra(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Fecha Fin *</label>
              <Input
                type="date"
                value={fechaFin}
                onChange={(e) => setFechaFin(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Ubicación *</label>
              <Input
                type="text"
                id="ubicacion-ot"
                value={ubicacion}
                onChange={(e) => setUbicacion(e.target.value)}
                placeholder="Escribe la ubicación de la obra"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Horómetro *</label>
              <Input
                type="number"
                value={horometro}
                onChange={(e) => setHorometro(parseInt(e.target.value) || 0)}
                onFocus={(e) => e.target.select()}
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
              placeholder="Escribe la descripción para la orden de trabajo"
            />
          </div>
          <div className="mt-1">
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-bold">Actividades por personal</label>
              <div className="relative w-64">
                <MagnifyingGlassIcon className="w-4 h-4 absolute top-2 left-2" />
                <Input
                  type="text"
                  placeholder="Buscar empleado..."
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
                <p className="text-sm text-gray-500">Seleccione su personal para asignar actividades.</p>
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
                  handleObraSearch(value);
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
          disabled={isCreating || isAddingOrdenTrabajo}
        >
          Cerrar
        </Button>
        <Button
          variant="primary"
          type="button"
          onClick={handleSubmit}
          disabled={isCreating || isAddingOrdenTrabajo || !isValidForm}
        >
          {isCreating || isAddingOrdenTrabajo ? 'Creando...' : 'Generar OT'}
        </Button>
      </div>
    </div>
  );
};
