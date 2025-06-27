'use client';

import React, { useEffect, useMemo, useState } from "react";
import { useReportePredictivo } from "@/hooks/useReportePredictivo";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { useObra, useUsuarios, useReporteTipos } from "@/hooks/useTipos";
import { getMaquinariaById, searchEmpleados } from "@/lib/db/indexedDB";
import { TruckIcon, UserIcon, XMarkIcon, PlusIcon, MagnifyingGlassIcon, ChevronDownIcon, ChevronUpIcon  } from "@heroicons/react/24/outline";
import { SearchItem } from "@/components/ui/search-input";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Textarea from "@/components/ui/textarea";
import { useOrdenTrabajo } from '@/hooks/useOrdenTrabajo';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { Maquinaria } from "@/types/maquinaria.types";
import { useQueryClient } from '@tanstack/react-query';
import Image from 'next/image';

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

// Definición del checklist estructurado
const checklistEstructura = [
  {
    seccion: 'A. DOCUMENTOS DEL VEHÍCULO',
    items: [
      { nombre: 'CERTIFICADO DE OPERATIVIDAD', observacion: true },
      { nombre: 'SEGURO TREC', observacion: true },
    ],
  },
  {
    seccion: 'B. NIVELES',
    items: [
      { nombre: 'ACEITE MOTOR', observacion: true },
      { nombre: 'ACEITE HIDRÁULICO', observacion: true },
      { nombre: 'ACEITE DE TRANSMISIÓN', observacion: true },
      { nombre: 'ACEITE DE CORONA DELANTERO', observacion: true },
      { nombre: 'ACEITE DE CORONA POSTERIOR', observacion: true },
      { nombre: 'REFRIGERANTE', observacion: true },
      { nombre: 'AGUA LIMPIA PARABRISAS', observacion: true },
    ],
  },
  {
    seccion: 'C. GENERAL',
    items: [
      { nombre: 'LLAVE DE CONTACTO', observacion: true },
      { nombre: 'INDICADORES DE TABLERO', observacion: true },
      { nombre: 'CLAXON', observacion: true },
      { nombre: 'RADIO / MASCARILLAS / PARLANTES', observacion: true },
      { nombre: 'AIRE ACONDICIONADO', observacion: true },
      { nombre: 'PALANCA DE CAMBIOS', observacion: true },
      { nombre: 'JOYSTIC CONTROL DE IMPLEMENTOS', observacion: true },
      { nombre: 'CINTURÓN DE SEGURIDAD', observacion: true },
      { nombre: 'PEDALES DE OPERACIÓN', observacion: true },
      { nombre: 'ASIENTO', observacion: true },
      { nombre: 'FORRO DE ASIENTOS', observacion: true },
      { nombre: 'APOYA BRAZOS', observacion: true },
      { nombre: 'PISO DE JEBE', observacion: true },
      { nombre: 'ESPEJO INTERIOR DE CABINA', observacion: true },
      { nombre: 'LUZ INTERIOR', observacion: true },
      { nombre: 'PUERTAS', observacion: true },
      { nombre: 'CHAPA DE PUERTAS', observacion: true },
      { nombre: 'PLUMILLA', observacion: true },
      { nombre: 'ANTENA DE RADIO', observacion: true },
      { nombre: 'PARABRISAS', observacion: true },
      { nombre: 'VIDRIOS LATERALES', observacion: true },
      { nombre: 'VIDRIOS POSTERIORES', observacion: true },
      { nombre: 'ESPEJOS RETROVISORES', observacion: true },
      { nombre: 'CIRCULINA', observacion: true },
      { nombre: 'ALARMA DE RETROCESO', observacion: true },
      { nombre: 'FAROS DELANTEROS', observacion: true },
      { nombre: 'FAROS POSTERIORES', observacion: true },
      { nombre: 'FAROS DIRECCIONALES', observacion: true },
      { nombre: 'FAROS LATERALES', observacion: true },
      { nombre: 'SILENCIADOR', observacion: true },
      { nombre: 'PERNOS DE RUEDA', observacion: true },
      { nombre: 'TUERCAS DE RUEDA', observacion: true },
      { nombre: 'CONTRAPESAS', observacion: true },
      { nombre: 'TAPA TANQUE HIDRÁULICO', observacion: true },
      { nombre: 'TAPA TANQUE DE COMBUSTIBLE', observacion: true },
      { nombre: 'TAPA LLENADO DE ACEITE DE MOTOR', observacion: true },
      { nombre: 'VARILLA DE MEDICIÓN DE ACEITE', observacion: true },
      { nombre: 'TAPA DEP. REFRIGERANTE', observacion: true },
      { nombre: 'TAPA DEP. LIMPIAPARABRISAS', observacion: true },
      { nombre: 'TAPA DE RADIADOR', observacion: true },
      { nombre: 'RADIADOR', observacion: true },
      { nombre: 'VENTILADOR', observacion: true },
      { nombre: 'BATERÍA', observacion: true },
      { nombre: 'INTERRUPTOR DE CORTE DE ENERGÍA', observacion: true },
      { nombre: 'SEGURO DE CAPOT', observacion: true },
      { nombre: 'MANGUERAS HIDRÁULICAS', observacion: true },
      { nombre: 'ESTRIBO DERECHO', observacion: true },
      { nombre: 'ESTRIBO IZQUIERDO', observacion: true },
      { nombre: 'LLANTAS DELANTEROS', observacion: true },
      { nombre: 'LLANTAS POSTERIORES', observacion: true },
    ],
  },
  {
    seccion: 'D. ACCESORIOS',
    items: [
      { nombre: 'EXTINTOR', observacion: true },
      { nombre: 'PORTA EXTINTOR', observacion: true },
      { nombre: 'BOTIQUÍN', observacion: true },
      { nombre: 'CONOS DE SEGURIDAD', observacion: true },
      { nombre: 'KIT ANTIDERRAME', observacion: true },
      { nombre: 'TACOS', observacion: true },
      { nombre: 'ENGRASADORA MANUAL', observacion: true },
      { nombre: 'REJILLA PROTECTORA', observacion: true },
      { nombre: 'SLINGA / SOGA / CADENA', observacion: true },
      { nombre: 'SILICONA', observacion: true },
      { nombre: 'TRAPOS INDUSTRIALES', observacion: true },
      { nombre: 'ESCOBILLA', observacion: true },
      { nombre: 'PARTES DIARIOS', observacion: true },
    ],
  },
  {
    seccion: 'E. CARGADOR FRONTAL',
    items: [
      { nombre: 'CUCHARA', observacion: true },
      { nombre: 'PUNTAS DE CUCHARÓN', observacion: true },
      { nombre: 'ADAPTADORES', observacion: true },
      { nombre: 'CANTONERAS', observacion: true },
      { nombre: 'PERNERA DEL CUCHARÓN', observacion: true },
      { nombre: 'CILINDRO DE LEVANTE', observacion: true },
      { nombre: 'CILINDRO DE VOLTEO', observacion: true },
      { nombre: 'CILINDRO DE DIRECCIÓN', observacion: true },
      { nombre: 'VARILLAJE', observacion: true },
      { nombre: 'PELDAÑOS', observacion: true },
      { nombre: 'GRASERAS', observacion: true },
    ],
  },
];

export const ProgramarOrdenTrabajoForm: React.FC<ProgramarOrdenTrabajoFormProps> = ({ reporteId, onClose }) => {
  const { reportes, isLoading } = useReportePredictivo();
  const reporte = reportes.find(r => r.id === reporteId);
  const [maquinaria, setMaquinaria] = useState<Maquinaria | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const queryClient = useQueryClient();
  const [showChecklist, setShowChecklist] = useState(false);

  // Estados para los campos del formulario
  const [fechaInicio, setFechaInicio] = useState(new Date().toISOString().split('T')[0]);
  const [fechaCompra, setFechaCompra] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [horometro, setHorometro] = useState('');
  const [descripcion, setDescripcion] = useState('');

  // Catálogos
  const { data: obras } = useObra();
  const { data: usuarios } = useUsuarios();
  const { data: tiposReporte } = useReporteTipos();

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchItem[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<UsuarioConActividades[]>([]);

  const { addOrdenTrabajoCompleto } = useOrdenTrabajo();
  const { user } = useAuth();

  // Estado del checklist
  const [checklist, setChecklist] = useState(() => {
    const initial: Record<string, Record<string, { valor: boolean; observacion: string }>> = {};
    checklistEstructura.forEach(seccion => {
      initial[seccion.seccion] = {};
      seccion.items.forEach(item => {
        initial[seccion.seccion][item.nombre] = { valor: false, observacion: '' };
      });
    });
    return initial;
  });

  // Estado para el nivel de combustible
  const [nivelCombustible, setNivelCombustible] = useState(0);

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
    return obras?.find((o) => o.id === id) || null;
  }, [maquinaria, obras]);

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

  // Función para validar si se pueden enviar los datos
  const isValidForm = useMemo(() => {
    // Validar que haya al menos un personal asignado
    const hasPersonal = selectedUsers.length > 0;

    // Validar que cada personal tenga al menos una actividad
    const hasActividades = selectedUsers.every(user => user.actividades.length > 0);

    return fechaInicio && fechaCompra && fechaFin &&
           ubicacion && horometro && descripcion &&
           hasPersonal && hasActividades;
  }, [selectedUsers, fechaInicio, fechaCompra, fechaFin, ubicacion, horometro, descripcion]);

  // Función para convertir el nivel a grados
  function mapNivelToGrados(nivel: number) {
    return (nivel / 75) * 90 - 60;
  }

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

      // Preparar datos de la orden de trabajo
      const ordenTrabajoData = {
        evento_id: reporteId,
        numero: `OT-${Date.now()}`, // Generar un número único
        tipo_mantenimiento: 'predictivo' as const,
        usuario_id: user.id,
        fecha_programacion: new Date().toISOString(),
        fecha_inicio: fechaInicio,
        fecha_compra: fechaCompra,
        fecha_fin: fechaFin,
        estado: 'pendiente' as const,
        requerimiento_id: '0',
        horometro: parseInt(horometro),
        ubicacion: ubicacion,
        descripcion: descripcion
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

      // Enviar datos a la API
      await addOrdenTrabajoCompleto({
        ordenTrabajo: ordenTrabajoData,
        personal: personalData,
        actividades: actividadesData,
        recursos: [] // Array vacío ya que no se usan recursos
      });

      // Invalidar la caché de reportes para forzar una nueva carga
      await queryClient.invalidateQueries({ queryKey: ['reportes-predictivo'] });
      
      onClose();
    } catch (error) {
      console.error('Error al crear orden de trabajo:', error);
      toast.error('Error al crear la orden de trabajo');
    } finally {
      setIsCreating(false);
    }
  };

  useEffect(() => {
    if (reporte) {
      try {
        // Actualizar los campos del formulario
        setFechaInicio(reporte.fecha ? new Date(reporte.fecha).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]);
        setHorometro(reporte.horometro?.toString() || '');
        setDescripcion(reporte.descripcion || '');

        // Actualizar el checklist con los datos del reporte
        if (reporte.checklist) {
          const newChecklist = { ...checklist };
          let hasChanges = false;

          // Establecer el nivel de combustible si existe
          if ('nivel_combustible' in reporte.checklist) {
            setNivelCombustible(reporte.checklist.nivel_combustible as number);
          }

          Object.entries(reporte.checklist).forEach(([seccion, items]) => {
            if (seccion === 'nivel_combustible') return;
            if (newChecklist[seccion]) {
              Object.entries(items as Record<string, { valor: boolean; observacion: string }>).forEach(([item, data]) => {
                if (newChecklist[seccion][item]) {
                  const currentValor = newChecklist[seccion][item].valor;
                  const currentObservacion = newChecklist[seccion][item].observacion;
                  const newValor = data.valor || false;
                  const newObservacion = data.observacion || '';

                  if (currentValor !== newValor || currentObservacion !== newObservacion) {
                    hasChanges = true;
                    newChecklist[seccion][item] = {
                      valor: newValor,
                      observacion: newObservacion
                    };
                  }
                }
              });
            }
          });

          if (hasChanges) {
            setChecklist(newChecklist);
          }
        }
      } catch (error) {
        console.error('Error al procesar los datos del reporte:', error);
      }
    }
  }, [reporte, checklist]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <LoadingSpinner />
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
              <TruckIcon className="w-6 text-indigo-500" />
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
              <UserIcon className="w-6 text-indigo-500" />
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
            <p className="text-indigo-500 font-bold">{tipoReporte?.nombre || "-"}</p>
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

      {/* Control para mostrar/ocultar checklist */}
      <div className="flex justify-end">
        <Button
          variant="secondary"
          light
          onClick={() => setShowChecklist(!showChecklist)}
          className="flex items-center gap-2"
        >
          {showChecklist ? (
            <>
              <ChevronUpIcon className="w-3"></ChevronUpIcon>
              Ocultar Checklist
            </>
          ) : (
            <>
              <ChevronDownIcon className="w-3"></ChevronDownIcon>
              Mostrar Checklist
            </>
          )}
        </Button>
      </div>

      {/* Checklist de Partes */}
      {showChecklist && (
        <div>
          <h3 className="font-bold text-xs mb-2">
            Formato de inspección
          </h3>
          <div className="p-2 md:p-4 border border-indigo-500/30 rounded-lg">
            {checklistEstructura.map(seccion => (
              <div key={seccion.seccion} className="mb-6">
                <h4 className="font-bold text-xs mb-2 text-cyan-700">{seccion.seccion}</h4>
                <div className={seccion.seccion.startsWith('B.') || seccion.seccion.startsWith('C.') || seccion.seccion.startsWith('D.') || seccion.seccion.startsWith('E.') ? 'grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-1' : 'space-y-2'}>
                  {seccion.items.map(item => (
                    <div key={item.nombre} className="flex flex-col sm:flex-row items-start sm:items-center gap-2 rounded-md hover:bg-gray-50 transition-colors">
                      <span className="text-xs min-w-[140px] flex-1">{item.nombre}</span>
                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <input
                          type="checkbox"
                          checked={checklist[seccion.seccion][item.nombre].valor}
                          onChange={e => {
                            setChecklist(prev => ({
                              ...prev,
                              [seccion.seccion]: {
                                ...prev[seccion.seccion],
                                [item.nombre]: {
                                  ...prev[seccion.seccion][item.nombre],
                                  valor: e.target.checked
                                }
                              }
                            }));
                          }}
                          className="w-6 h-6 cursor-pointer accent-blue-300"
                          disabled
                        />
                        {'observacion' in item && item.observacion && (
                          <input
                            type="text"
                            className="border border-[var(--border-color)] rounded px-2 py-1 text-xs w-full"
                            placeholder="Observación"
                            value={checklist[seccion.seccion][item.nombre].observacion}
                            onChange={e => {
                              setChecklist(prev => ({
                                ...prev,
                                [seccion.seccion]: {
                                  ...prev[seccion.seccion],
                                  [item.nombre]: {
                                    ...prev[seccion.seccion][item.nombre],
                                    observacion: e.target.value
                                  }
                                }
                              }));
                            }}
                            disabled
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {/* Selector visual de nivel de combustible */}
            <div className="my-6">
              <h3 className="font-bold text-xs mb-2">Nivel de Combustible</h3>
              <div className="flex flex-col items-center">
                <div style={{ position: 'relative', width: 260, height: 160 }}>
                  <Image
                    src="/assets/images/media/medidor.jpg"
                    alt="Nivel de combustible"
                    width={260}
                    height={120}
                    style={{ width: 260, height: 120, display: 'block' }}
                  />
                  {/* Aguja */}
                  <div
                    style={{
                      position: 'absolute',
                      left: 130,
                      bottom: 20,
                      width: 0,
                      height: 100,
                      borderLeft: '5px solid #db0202',
                      borderRadius: '2px',
                      transform: `rotate(${mapNivelToGrados(nivelCombustible)}deg)`,
                      transformOrigin: 'bottom center',
                      zIndex: 2,
                    }}
                  />
                  {/* Círculo central */}
                  <div
                    style={{
                      position: 'absolute',
                      left: 122,
                      bottom: 10,
                      width: 20,
                      height: 20,
                      background: '#222',
                      borderRadius: '50%',
                      zIndex: 3,
                      border: '2px solid #fff',
                    }}
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={nivelCombustible}
                  onChange={e => setNivelCombustible(Number(e.target.value))}
                  className="w-56 mt-4 accent-blue-300"
                  disabled
                />
                <div className="text-xs mt-2">
                  {nivelCombustible}% ({nivelCombustible < 20 ? 'E' : nivelCombustible > 80 ? 'F' : 'Medio'})
                </div>
              </div>
            </div>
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