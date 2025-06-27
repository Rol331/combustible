import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useObra, useEmpleados, useReporteTipos } from "@/hooks/useTipos";
import { useOrdenTrabajo } from "@/hooks/useOrdenTrabajo";
import { getMaquinariaById, getItemById } from "@/lib/db/indexedDB";
import { TruckIcon, UserIcon, PlusIcon, XMarkIcon, PaperClipIcon, DocumentIcon, PhotoIcon, TrashIcon, PlayIcon, StopIcon, CheckIcon } from "@heroicons/react/24/outline";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Textarea from "@/components/ui/textarea";
import { Recurso } from "@/types/tipos.types";
import { OrdenTrabajoCompleta, VOrdenTrabajoActividadInput } from '@/types/ordentrabajo.types';
import { DBStore } from "@/lib/db/indexedDB";
import { Usuario } from "@/types/tipos.types";
import { toast } from "react-hot-toast";
import { Maquinaria } from "@/types/maquinaria.types";
import { OrdenTrabajoArchivo } from "@/types/ordentrabajo.types";

interface OrdenTrabajoFormProps {
  orden?: OrdenTrabajoCompleta;
  onClose: () => void;
  isViewOnly?: boolean;
}


interface UsuarioConActividades {
  id: string;
  nombre: string;
  actividades: VOrdenTrabajoActividadInput[];
}

interface RecursoOT {
  id?: string;
  recurso_id: string;
  cantidad: number;
  tipo: 'consumo' | 'prestamo';
  cantidad_recepcion?: number;
  cantidad_devolucion?: number;
  estado: 'pendiente' | 'proceso' | 'aprobado';
}

interface Informe {
  id: string;
  codigo: string;
  maquinaria_id: string;
  usuario_id: string;
  descripcion: string;
  estado: string;
  horometro?: number;
  fecha?: string;
  importancia?: string;
  informe_actividad: {
    id: string;
    descripcion: string;
  }[];
  informe_archivo: {
    id: string;
    url: string;
    tipo: string;
  }[];
}

const formatDateForInput = (timestamp: string | number) => {
  if (!timestamp) return '';
  
  // Si ya es una fecha en formato YYYY-MM-DD, la devolvemos tal cual
  if (typeof timestamp === 'string' && timestamp.match(/^\d{4}-\d{2}-\d{2}$/)) {
    return timestamp;
  }
  
  // Si es un timestamp ISO (2025-05-03T00:00:00.000Z)
  if (typeof timestamp === 'string' && timestamp.includes('T')) {
    return timestamp.split('T')[0];
  }
  
  // Convertir timestamp a fecha
  const date = new Date(Number(timestamp));
  if (isNaN(date.getTime())) return '';
  
  return date.toISOString().split('T')[0];
};

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
const ALLOWED_FILE_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png",
];

const OrdenTrabajoForm: React.FC<OrdenTrabajoFormProps> = ({ orden, onClose, isViewOnly = false }) => {
  const { data: obras } = useObra();
  const { data: empleados } = useEmpleados();
  const { data: tiposReporte } = useReporteTipos();
  const { updateOrdenTrabajoActividades, isUpdatingActividades, finalizarOrdenTrabajo } = useOrdenTrabajo();
  const [showFinalSections, setShowFinalSections] = useState(false);
  const [isFinalizando, setIsFinalizando] = useState(false);

  const [maquinaria, setMaquinaria] = useState<Maquinaria | null>(null);
  const [reporteUsuario, setReporteUsuario] = useState<Usuario | null>(null);
  const [informeUsuario, setInformeUsuario] = useState<Usuario | null>(null);
  const [selectedUsers, setSelectedUsers] = useState<UsuarioConActividades[]>([]);
  const [recursos, setRecursos] = useState<Recurso[]>([]);
  const [recursosOT, setRecursosOT] = useState<RecursoOT[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [existingArchivos, setExistingArchivos] = useState<OrdenTrabajoArchivo[]>([]);
  const [observacionFinal, setObservacionFinal] = useState(orden?.ordenTrabajo.observacion_final || '');

  const obra = useMemo(() => {
    if (!maquinaria) return null;
    const id = typeof maquinaria.obra_id === "object" ? maquinaria.obra_id.id : maquinaria.obra_id;
    return obras?.find((o) => o.id === id) || null;
  }, [maquinaria, obras]);

  const empleado = useMemo(() => {
    if (!maquinaria) return null;
    return maquinaria.empleado_asignado || null;
  }, [maquinaria]);

  const tipoReporte = useMemo(() => {
    if (!orden?.evento?.reporte_tipo_id) return null;
    
    const id = typeof orden.evento.reporte_tipo_id === "object"
      ? (orden.evento.reporte_tipo_id as { id: string }).id
      : orden.evento.reporte_tipo_id;
    return tiposReporte?.find((t) => t.id === id) || null;
  }, [orden, tiposReporte]);

  const initializeEmpleados = useCallback(() => {
    if (!orden) return;
    const empleadosConActividades = orden.personal.map(personal => {
      const empleado = empleados?.find(e => e.id === personal.personal_id);
      if (!empleado) return null;

      const actividades = orden.actividades
        .filter(a => a.personal_id === personal.personal_id)
        .map(a => ({
          id: a.id,
          descripcion: a.descripcion,
          fecha_plan: a.fecha_plan || '',
          fecha_inicio: a.fecha_inicio || '',
          hora_inicio: a.hora_inicio || '',
          fecha_fin: a.fecha_fin || '',
          hora_fin: a.hora_fin || '',
          estado: a.estado
        }));

      return {
        id: empleado.id,
        nombre: `${empleado.nombres} ${empleado.apellidos}`,
        actividades
      };
    }).filter(Boolean) as UsuarioConActividades[];

    setSelectedUsers(empleadosConActividades);
  }, [orden, empleados]);

  const initializeRecursos = useCallback(() => {
    if (!orden) return;
    const recursosIniciales = orden.recursos.map(r => ({
      id: r.id,
      recurso_id: r.recurso_id,
      cantidad: r.cantidad,
      cantidad_devolucion: r.cantidad_devolucion,
      cantidad_recepcion: r.cantidad_recepcion,
      tipo: r.tipo,
      estado: r.estado || 'pendiente'
    }));

    setRecursosOT(recursosIniciales);

    const fetchRecursos = async () => {
      try {
        const recursosData = await Promise.all(
          orden.recursos.map(async (r) => {
            const recurso = await getItemById<Recurso>(DBStore.RECURSOS, r.recurso_id);
            return recurso;
          })
        );
        setRecursos(recursosData.filter(Boolean) as Recurso[]);
      } catch (error) {
        console.error('Error al cargar recursos:', error);
      }
    };

    fetchRecursos();
  }, [orden]);

  const initializeMaquinaria = useCallback(async () => {
    if (!orden?.evento) return;
    const maquinariaId = typeof orden.evento.maquinaria_id === "object" 
      ? (orden.evento.maquinaria_id as { id: string }).id 
      : orden.evento.maquinaria_id;
    
    if (maquinariaId) {
      const maquinariaData = await getMaquinariaById(maquinariaId);
      setMaquinaria(maquinariaData || null);
    }
  }, [orden]);

  const initializeReporteUsuario = useCallback(async () => {
    if (!orden?.evento) return;
    const usuarioId = orden.evento.usuario_id;
    if (usuarioId) {
      const usuario = await getItemById<Usuario>(DBStore.USUARIOS, usuarioId);
      setReporteUsuario(usuario || null);
    }
  }, [orden]);

  const initializeInformeUsuario = useCallback(async () => {
    if (!orden?.informe) return;
    const informe = Array.isArray(orden.informe) ? orden.informe[0] : orden.informe;
    if (informe?.usuario_id) {
      const usuario = await getItemById<Usuario>(DBStore.USUARIOS, informe.usuario_id);
      setInformeUsuario(usuario || null);
    }
  }, [orden]);

  useEffect(() => {
    if (orden) {
      initializeEmpleados();
      initializeRecursos();
      initializeMaquinaria();
      initializeReporteUsuario();
      initializeInformeUsuario();
      // Inicializar archivos existentes
      if (orden.archivos) {
        setExistingArchivos(orden.archivos.map(archivo => ({
          id: archivo.id,
          orden_trabajo_id: orden.ordenTrabajo.id,
          url: archivo.url,
          tipo: archivo.tipo
        })));
      }
    }
  }, [orden, initializeEmpleados, initializeRecursos, initializeMaquinaria, initializeReporteUsuario, initializeInformeUsuario]);

  const handleGuardarActividades = async () => {
    if (!orden) return;

    const actividadesActualizadas = selectedUsers.flatMap(user => 
      user.actividades.map(actividad => ({
        id: actividad.id?.startsWith('nueva-') ? undefined : actividad.id,
        orden_trabajo_id: orden.ordenTrabajo.id,
        personal_id: user.id,
        descripcion: actividad.descripcion || '',
        fecha_plan: formatDateForInput(actividad.fecha_plan || ''),
        fecha_inicio: actividad.fecha_inicio,
        hora_inicio: actividad.hora_inicio,
        fecha_fin: actividad.fecha_fin,
        hora_fin: actividad.hora_fin,
        estado: actividad.estado
      }))
    );
    try {
      await updateOrdenTrabajoActividades(actividadesActualizadas);
    } catch (error) {
      console.error('Error al guardar actividades:', error);
    }
  };

  const handleTerminarOT = async () => {
    if (!showFinalSections) {
      setShowFinalSections(true);
    } else {
      if (!orden) return;

      try {
        setIsFinalizando(true);
        // Primero guardamos el avance de las actividades
        const actividadesActualizadas = selectedUsers.flatMap(user => 
          user.actividades.map(actividad => ({
            id: actividad.id?.startsWith('nueva-') ? undefined : actividad.id,
            orden_trabajo_id: orden.ordenTrabajo.id,
            personal_id: user.id,
            descripcion: actividad.descripcion || '',
            fecha_plan: formatDateForInput(actividad.fecha_plan || ''),
            fecha_inicio: actividad.fecha_inicio,
            hora_inicio: actividad.hora_inicio,
            fecha_fin: actividad.fecha_fin,
            hora_fin: actividad.hora_fin,
            estado: actividad.estado
          }))
        );
        await updateOrdenTrabajoActividades(actividadesActualizadas);

        // Luego procedemos con la finalización
        const recursosFinales = recursosOT.map(recurso => ({
          id: recurso.id!,
          cantidad_recepcion: recurso.cantidad_recepcion || 0,
          cantidad_devolucion: recurso.tipo === 'prestamo' ? recurso.cantidad : recurso.cantidad - (recurso.cantidad_recepcion || 0)
        }));

        const archivosParaSubir = selectedFiles.map(file => ({
          id: `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          orden_trabajo_id: orden.ordenTrabajo.id,
          tipo: file.type.startsWith('image/') ? 'imagen' as const : 'documento' as const,
          file: Promise.resolve({
            filename: file.name,
            mimetype: file.type,
            encoding: 'binary',
            createReadStream: () => file.stream() as unknown as NodeJS.ReadableStream
          })
        }));

        await finalizarOrdenTrabajo({
          id: orden.ordenTrabajo.id,
          observacion_final: observacionFinal,
          estado: 'completado',
          recursos: recursosFinales,
          archivos: archivosParaSubir
        });

        onClose();
      } catch (error) {
        console.error('Error al finalizar la orden de trabajo:', error);
      } finally {
        setIsFinalizando(false);
      }
    }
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

  const handleAddActividad = (userId: string) => {
    setSelectedUsers(selectedUsers.map(user => {
      if (user.id === userId) {
        const nuevaActividad: VOrdenTrabajoActividadInput = {
          id: `nueva-${Date.now()}`,
          descripcion: '',
          fecha_plan: '',
          estado: 'pendiente'
        };
        return {
          ...user,
          actividades: [...user.actividades, nuevaActividad]
        };
      }
      return user;
    }));
  };

  const handleUpdateActividad = (userId: string, actividadId: string | undefined, field: 'descripcion' | 'fecha_plan', value: string) => {
    if (!actividadId) return;
    setSelectedUsers(selectedUsers.map(user => {
      if (user.id === userId) {
        return {
          ...user,
          actividades: user.actividades.map(actividad => {
            if (actividad.id === actividadId) {
              return {
                ...actividad,
                [field]: value
              };
            }
            return actividad;
          })
        };
      }
      return user;
    }));
  };

  const handleRemoveActividad = (userId: string, actividadId: string | undefined) => {
    if (!actividadId) return;
    setSelectedUsers(selectedUsers.map(user => {
      if (user.id === userId) {
        return {
          ...user,
          actividades: user.actividades.filter(a => a.id !== actividadId)
        };
      }
      return user;
    }));
  };

  const handleUpdateRecurso = (recursoId: string, field: 'cantidad_recepcion' | 'cantidad_devolucion' | 'estado', value: string | number) => {
    setRecursosOT(recursosOT.map(recurso => {
      if (recurso.recurso_id === recursoId) {
        return {
          ...recurso,
          [field]: value
        };
      }
      return recurso;
    }));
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

      {/* Datos de la planificación */}
      <div>
        <h3 className="font-bold text-xs mb-2">
          Datos de la Planificación
        </h3>
        <div className="text-xs grid grid-cols-2 md:grid-cols-4 border border-[var(--border-color)] rounded-lg p-2 gap-2">
          <div>
            <span className="font-semibold">Código:</span>
            <p className="font-bold text-cyan-500 rounded-md">{orden?.evento?.codigo || "-"}</p>
          </div>
          <div>
            <span className="font-semibold">Tipo de Reporte:</span>
            <p className="font-bold text-cyan-500 rounded-md">{tipoReporte?.nombre || "-"}</p>
          </div>
          <div>
            <span className="font-semibold">Reportado por:</span>
            <p>{reporteUsuario ? `${reporteUsuario.nombres} ${reporteUsuario.apellidos}` : "-"}</p>
          </div>
          <div>
            <span className="font-semibold">Fecha:</span>
            <p>
              {orden?.evento?.fecha
                ? new Date(orden.evento.fecha).toLocaleDateString("es-ES")
                : "-"}
            </p>
          </div>
          <div>
            <span className="font-semibold">Horómetro:</span>
            <p>{orden?.evento?.horometro || "-"}</p>
          </div>
          <div>
            <span className="font-semibold">Importancia:</span>
            <p>{orden?.evento?.importancia || "-"}</p>
          </div>
          <div>
            <span className="font-semibold">Estado:</span>
            <p className={`text-xs ${orden?.evento?.estado === 'pendiente' ? 'text-yellow-500' : orden?.evento?.estado === 'proceso' ? 'text-cyan-500' : 'text-red-500'}`}>
              {orden?.evento?.estado || "-"}
            </p>
          </div>
          <div className="col-span-4">
            <span className="font-semibold">Descripción:</span>
            <p>{orden?.evento?.descripcion || "-"}</p>
          </div>
        </div>
      </div>

      {/* Programación de OT */}
      <div>
        <h3 className="font-bold text-xs mb-2">
          Programación de OT
        </h3>
        <div className="p-2 rounded-lg border border-[var(--border-color)]">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-semibold mb-1">Fecha Inicio</label>
              <p className="text-xs">{formatDateForInput(orden?.ordenTrabajo.fecha_inicio || '')}</p>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Fecha Compra recursos</label>
              <p className="text-xs">{orden?.ordenTrabajo.fecha_compra ? formatDateForInput(orden.ordenTrabajo.fecha_compra) : ''}</p>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Fecha Fin</label>
              <p className="text-xs">{orden?.ordenTrabajo.fecha_fin ? formatDateForInput(orden.ordenTrabajo.fecha_fin) : ''}</p>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Ubicación</label>
              <p className="text-xs">{orden?.ordenTrabajo.ubicacion || ''}</p>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Horómetro</label>
              <p className="text-xs">{orden?.ordenTrabajo.horometro || ''}</p>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Descripción</label>
              <p className="text-xs">{orden?.ordenTrabajo.descripcion}</p>
            </div>
          </div>
          
          <div className="mt-4">
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-bold">Actividades por personal</label>
            </div>

            {selectedUsers.length > 0 ? (
              <div className="space-y-4">
                {selectedUsers.map((user) => (
                  <div key={user.id} className="border border-[var(--border-color)] rounded-lg overflow-hidden">
                    <div className="bg-[var(--content-bg)] px-2 flex justify-between items-center border-b border-[var(--border-color)]">
                      <span className="text-xs font-bold">{user.nombre}</span>
                    </div>
                    <div className="p-2">
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs min-w-[600px]">
                          <thead>
                            <tr className="bg-[var(--content-bg)]">
                              <th className="p-2 border border-[var(--border-color)] whitespace-nowrap sm:whitespace-normal">Descripción</th>
                              <th className="p-2 border border-[var(--border-color)] whitespace-nowrap sm:whitespace-normal">Inicio</th>
                              <th className="p-2 border border-[var(--border-color)] whitespace-nowrap sm:whitespace-normal">Fin</th>
                              <th className="p-2 border border-[var(--border-color)] whitespace-nowrap sm:whitespace-normal">Estado</th>
                              <th className="p-2 border border-[var(--border-color)] whitespace-nowrap sm:whitespace-normal w-10">Acciones</th>
                            </tr>
                          </thead>
                          <tbody>
                            {user.actividades.map((actividad) => (
                              <tr key={actividad.id} className="hover:bg-[var(--content-bg)]">
                                <td className="p-0.5 border border-[var(--border-color)] whitespace-nowrap sm:whitespace-normal">
                                  <Input
                                    type="text"
                                    value={actividad.descripcion}
                                    onChange={(e) => handleUpdateActividad(user.id, actividad.id, 'descripcion', e.target.value)}
                                    className="w-full px-2 py-1 text-xs border border-[var(--border-color)] rounded"
                                    placeholder="Ingrese la descripción de la actividad"
                                    disabled={isViewOnly}
                                  />
                                </td>
                                <td className="p-0.5 border border-[var(--border-color)] text-center whitespace-nowrap sm:whitespace-normal">
                                  {formatDateForInput(actividad.fecha_inicio || '')} {actividad.hora_inicio}
                                </td>
                                <td className="p-0.5 border border-[var(--border-color)] text-center whitespace-nowrap sm:whitespace-normal">
                                  {formatDateForInput(actividad.fecha_fin || '')} {actividad.hora_fin}
                                </td>
                                <td className="p-0.5 border border-[var(--border-color)] text-center whitespace-nowrap sm:whitespace-normal">
                                  <span className={`px-2 py-0 rounded text-xs ${
                                    actividad.estado === 'pendiente' ? 'bg-yellow-100 text-yellow-800' :
                                    actividad.estado === 'proceso' ? 'bg-blue-100 text-blue-800' :
                                    'bg-green-100 text-green-800'
                                  }`}>
                                    {actividad.estado}
                                  </span>
                                </td>
                                <td className="p-0.5 border border-[var(--border-color)] text-center whitespace-nowrap sm:whitespace-normal">
                                  <div className="flex justify-center gap-1">
                                    {!isViewOnly && actividad.estado === 'pendiente' && (
                                      <Button
                                        variant="secondary"
                                        onClick={() => {
                                          const now = new Date();
                                          const updatedActividades = user.actividades.map(a => {
                                            if (a.id === actividad.id) {
                                              return {
                                                ...a,
                                                fecha_inicio: now.toISOString().split('T')[0],
                                                hora_inicio: now.toTimeString().split(' ')[0].substring(0, 5),
                                                estado: 'proceso' as const
                                              };
                                            }
                                            return a;
                                          });
                                          setSelectedUsers(selectedUsers.map(u => {
                                            if (u.id === user.id) {
                                              return { ...u, actividades: updatedActividades };
                                            }
                                            return u;
                                          }));
                                        }}
                                        className="p-1"
                                      >
                                        <PlayIcon className="w-4" strokeWidth={2}/>
                                      </Button>
                                    )}
                                    {!isViewOnly && actividad.estado === 'proceso' && (
                                      <Button
                                        variant="info"
                                        onClick={() => {
                                          const now = new Date();
                                          const updatedActividades = user.actividades.map(a => {
                                            if (a.id === actividad.id) {
                                              return {
                                                ...a,
                                                fecha_fin: now.toISOString().split('T')[0],
                                                hora_fin: now.toTimeString().split(' ')[0].substring(0, 5),
                                                estado: 'completado' as const
                                              };
                                            }
                                            return a;
                                          });
                                          setSelectedUsers(selectedUsers.map(u => {
                                            if (u.id === user.id) {
                                              return { ...u, actividades: updatedActividades };
                                            }
                                            return u;
                                          }));
                                        }}
                                        className="p-1"
                                      >
                                        <StopIcon className="w-4" strokeWidth={2}/>
                                      </Button>
                                    )}
                                    {actividad.estado === 'completado' && (
                                      <div className="p-1">
                                        <CheckIcon className="w-4" strokeWidth={2}/>
                                      </div>
                                    )}
                                    {!isViewOnly && actividad.id?.startsWith('nueva-') && (
                                      <button
                                        onClick={() => handleRemoveActividad(user.id, actividad.id)}
                                        className="text-red-500 hover:text-red-700 p-1 rounded-full hover:bg-red-50"
                                        title="Eliminar actividad"
                                      >
                                        <XMarkIcon className="w-4 h-4" />
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      {!isViewOnly && (
                        <div className="mt-2">
                          <button
                            onClick={() => handleAddActividad(user.id)}
                            className="w-full flex items-center justify-center gap-1 p-2 text-xs text-[var(--primary)] hover:bg-gray-500/20 rounded border border-dashed border-[var(--border-color)]"
                          >
                            <PlusIcon className="w-4 h-4" />
                            <span>Añadir actividad</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center p-8 border border-dashed border-[var(--border-color)] rounded-lg">
                <p className="text-sm text-gray-500">No hay personal asignado.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sección de Informe */}
      {(() => {
        // Normalizar los datos: el informe viene como objeto individual, no como array
        let informe = null;
        if (orden?.informe) {
          if (Array.isArray(orden.informe)) {
            informe = orden.informe[0]; // Tomar el primer elemento si viene como array
          } else {
            informe = orden.informe; // Usar directamente si es un objeto
          }
        }
        
        return informe ? (
          <div className="bg-blue-100 rounded-lg shadow-sm">
            {/* Header compacto */}
            <div className="px-3 py-2 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-5 h-5 bg-gray-100 rounded flex items-center justify-center">
                  <DocumentIcon className="w-3 h-3 text-gray-600" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-gray-900">Informe</h3>
                  <p className="text-xs text-gray-500">Reporte técnico</p>
                </div>
              </div>
              <div className="px-2 py-1 bg-gray-100 rounded">
                <span className="text-xs font-medium text-gray-700">{informe.codigo}</span>
              </div>
            </div>
            
            <div className="p-3 space-y-3">
              {/* Información principal compacta */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                {(informe as Informe).fecha && (
                  <div className="text-start">
                    <div className="text-xs font-semibold mb-0.5">Fecha</div>
                    <div className="text-xs">
                      {(informe as Informe).fecha ? new Date((informe as Informe).fecha!).toLocaleDateString('es-ES') : '-'}
                    </div>
                  </div>
                )}
                
                <div className="text-start">
                  <div className="text-xs font-semibold mb-0.5">Horómetro</div>
                  <div className="text-xs">
                    {(informe as Informe).horometro ? `${(informe as Informe).horometro} hrs` : '0 hrs'}
                  </div>
                </div>

                {informe.usuario_id && (
                  <div className="text-start">
                    <div className="text-xs font-semibold mb-0.5">Reportado por</div>
                    <div className="text-xs truncate">
                      {informeUsuario ? `${informeUsuario.nombres} ${informeUsuario.apellidos}` : informe.usuario_id}
                    </div>
                  </div>
                )}

                {/* {informe.estado && (
                  <div className="text-center">
                    <div className="text-xs text-gray-500 mb-0.5">Estado</div>
                    <div className={`text-xs font-semibold ${
                      informe.estado === 'pendiente' ? 'text-yellow-500' :
                      informe.estado === 'proceso' ? 'text-blue-500' : 'text-green-500'
                    }`}>
                      {informe.estado}
                    </div>
                  </div>
                )} */}
              </div>

              {/* Descripción compacta */}
              {informe.descripcion && (
                <div>
                  <h4 className="text-xs font-semibold text-gray-900 mb-1">Descripción</h4>
                  <div className="bg-[var(--content-bg)] rounded p-1">
                    <p className="text-xs text-gray-700">{informe.descripcion}</p>
                  </div>
                </div>
              )}

              {/* Grid compacto para actividades y archivos */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Actividades */}
                {informe.informe_actividad && informe.informe_actividad.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="text-xs font-semibold text-gray-900">Actividades realizadas</h4>
                      <span className="text-xs text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
                        {informe.informe_actividad.length}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {informe.informe_actividad.map((actividad: Informe['informe_actividad'][0], index: number) => (
                        <div key={actividad.id} className="">
                          <p className="bg-[var(--content-bg)] w-full rounded p-1 text-xs text-gray-700 flex items-center">
                            <span className="text-xs text-blue-500 font-semibold mr-2">{index + 1}.</span>
                            {actividad.descripcion}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Archivos */}
                {informe.informe_archivo && informe.informe_archivo.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="text-xs font-semibold text-gray-900">Archivos</h4>
                      <span className="text-xs text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
                        {informe.informe_archivo.length}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {informe.informe_archivo.map((archivo: Informe['informe_archivo'][0]) => (
                        <div
                          key={archivo.id}
                          className="flex items-center space-x-2 p-1.5 bg-[var(--content-bg)] rounded hover:bg-[var(--content-bg)] cursor-pointer transition-colors"
                          onClick={() => {
                            if (archivo.url) {
                              window.open(archivo.url, '_blank');
                            }
                          }}
                        >
                          <div className={`w-5 h-5 rounded flex items-center justify-center ${
                            archivo.tipo === "imagen" 
                              ? 'bg-blue-100 text-blue-600' 
                              : 'bg-gray-200 text-gray-600'
                          }`}>
                            {archivo.tipo === "imagen" ? (
                              <PhotoIcon className="w-3 h-3" />
                            ) : (
                              <DocumentIcon className="w-3 h-3" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-gray-900 truncate">
                              {archivo.url ? archivo.url.split('/').pop()?.split('-').pop() || 'Archivo' : 'Sin URL'}
                            </p>
                            <p className="text-xs text-gray-500">
                              {archivo.tipo === "imagen" ? 'Imagen' : 'Documento'}
                            </p>
                          </div>
                          <div className="text-gray-400">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                            </svg>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : null;
      })()}

      {/* Sección de Recursos */}
      <div>
        <h3 className="font-bold text-xs mb-2">
          Recursos para la OT
        </h3>
        <div className="space-y-2">
          <div className="overflow-x-auto border border-[var(--border-color)] rounded-lg">
            <table className="min-w-full min-w-[600px]">
              <thead>
                <tr className="bg-[var(--content-bg)] border-b border-[var(--border-color)]">
                  <th className="p-1 text-left font-semibold text-xs whitespace-nowrap sm:whitespace-normal">Recurso</th>
                  <th className="p-1 text-center font-semibold text-xs w-24 whitespace-nowrap sm:whitespace-normal">Cantidad</th>
                  <th className="p-1 text-center font-semibold text-xs w-24 whitespace-nowrap sm:whitespace-normal">Tipo</th>
                  {showFinalSections && (
                    <>
                      <th className="p-1 text-center font-semibold text-xs w-24 whitespace-nowrap sm:whitespace-normal">Cant. Usada</th>
                      <th className="p-1 text-center font-semibold text-xs w-24 whitespace-nowrap sm:whitespace-normal">Cant. Devolución</th>
                    </>
                  )}
                  <th className="p-1 text-center font-semibold text-xs w-24 whitespace-nowrap sm:whitespace-normal">Estado RQ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {recursosOT.map((recursoOT) => {
                  const recursoInfo = recursos.find(r => r.id === recursoOT.recurso_id);
                  if (!recursoInfo) return null;
                  
                  return (
                    <tr key={recursoOT.recurso_id} className="hover:bg-gray-50/50">
                      <td className="p-1 text-xs whitespace-nowrap sm:whitespace-normal">
                        <div>
                          <span>{recursoInfo.nombre}</span>
                          <span className="text-[10px] text-[var(--text-secondary)] ml-1">
                            ({recursoInfo.codigo})
                          </span>
                        </div>
                      </td>
                      <td className="p-1 text-center text-xs whitespace-nowrap sm:whitespace-normal">
                        {recursoOT.cantidad}
                      </td>
                      <td className="p-1 text-center text-xs whitespace-nowrap sm:whitespace-normal">
                        {recursoOT.tipo === 'consumo' ? 'Consumo' : 'Préstamo'}
                      </td>
                      {showFinalSections && (
                        <>
                          <td className="p-1 text-center whitespace-nowrap sm:whitespace-normal">
                            <Input 
                              type="number" 
                              min="0" 
                              step="0.01"
                              value={recursoOT.cantidad_recepcion || 0}
                              onChange={(e) => handleUpdateRecurso(recursoOT.recurso_id, 'cantidad_recepcion', parseFloat(e.target.value) || 0)}
                              onFocus={(e) => e.target.select()}
                              className="w-16 h-6 text-xs text-center mx-auto"
                              disabled={recursoOT.tipo === 'prestamo' || isViewOnly}
                            />
                          </td>
                          <td className="p-1 text-center whitespace-nowrap sm:whitespace-normal">
                            <Input 
                              type="number" 
                              min="0" 
                              step="0.01"
                              value={recursoOT.tipo === 'prestamo' ? recursoOT.cantidad : recursoOT.cantidad - (recursoOT.cantidad_recepcion || 0)}
                              readOnly
                              className="w-16 h-6 text-xs text-center mx-auto"
                            />
                          </td>
                        </>
                      )}
                      <td className="p-1 text-xs text-center whitespace-nowrap sm:whitespace-normal">
                        <span className={`px-2 py-0 rounded text-xs ${
                          recursoOT.estado === 'pendiente' ? 'bg-yellow-100 text-yellow-800' :
                          recursoOT.estado === 'proceso' ? 'bg-blue-100 text-blue-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          {recursoOT.estado}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Sección de Observaciones */}
      {showFinalSections && (
        <div className="rounded-lg border border-[var(--border-color)]">
          <h3 className="font-bold text-xs mb-2 px-2 py-1 border-b border-[var(--border-color)] bg-gray-50">
            Observaciones finales *
          </h3>
          <div className="p-2">
            <Textarea
              className="w-full px-2 py-1 text-xs border border-[var(--border-color)] rounded"
              rows={2}
              placeholder="Ingrese sus observaciones finales"
              value={observacionFinal}
              onChange={(e) => setObservacionFinal(e.target.value)}
              disabled={isViewOnly}
            />
          </div>
        </div>
      )}

      {/* Sección de Archivos - deshabilitado */}
      {showFinalSections && (
        <div className="rounded-lg border border-[var(--border-color)] hidden">
          <h3 className="font-bold text-xs mb-2 px-2 py-1 border-b border-[var(--border-color)] bg-gray-50">
            Archivos Adjuntos
          </h3>
          <div className="p-2">
            {!isViewOnly && (
              <div className="text-end">
                <input
                  type="file"
                  className="hidden"
                  id="file-upload"
                  onChange={handleFileChange}
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  multiple
                />
                <Button
                  variant="secondary"
                  light
                  className="p-2 rounded-lg transition-colors duration-200 cursor-pointer gap-1"
                  type="button"
                  onClick={() => document.getElementById('file-upload')?.click()}
                >
                  <PaperClipIcon className="w-4" />
                  Seleccionar archivos
                </Button>
              </div>
            )}

            {selectedFiles.length > 0 && (
              <div className="mt-4">
                <h4 className="text-xs font-bold mb-2">Archivos a subir</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {selectedFiles.map((file, index) => (
                    <div
                      key={`file-${index}-${file.name}`}
                      className="flex items-center justify-between p-1 border border-[var(--border-color)] rounded-md bg-gray-50"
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
                        className="p-1 rounded-lg transition-colors duration-200"
                        onClick={() => removeFile(index)}
                      >
                        <TrashIcon className="w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {existingArchivos.length > 0 && (
              <div className="mt-4">
                <h4 className="text-xs font-bold mb-2">Archivos existentes</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {existingArchivos.map((archivo) => (
                    <div
                      key={`existing-file-${archivo.id}`}
                      className="flex items-center justify-between p-2 border border-[var(--border-color)] rounded-md bg-gray-50"
                    >
                      <div 
                        className="flex items-center gap-2 cursor-pointer hover:text-blue-500"
                        onClick={() => {
                          if (archivo.url) {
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
                          {archivo.url ? archivo.url.split('-').pop() : 'Sin URL'}
                        </span>
                      </div>
                      <Button
                        variant="danger"
                        light
                        className="p-1 rounded-lg transition-colors duration-200"
                        onClick={() => removeExistingFile(archivo.id)}
                      >
                        <TrashIcon className="w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex justify-end gap-2 mt-5">
        <Button variant="secondary" type="button" onClick={onClose}>
          Cerrar
        </Button>
        {!isViewOnly && (
          <>
            <Button 
              variant="primary" 
              type="button" 
              onClick={handleGuardarActividades}
              disabled={isUpdatingActividades || isFinalizando}
            >
              {isUpdatingActividades ? 'Guardando...' : 'Guardar Avance'}
            </Button>
            <Button 
              variant={showFinalSections ? "danger" : "info"} 
              type="button" 
              onClick={handleTerminarOT}
              disabled={isFinalizando || (showFinalSections && !observacionFinal.trim())}
            >
              {showFinalSections ? (isFinalizando ? 'Finalizando...' : 'Confirmar finalización') : 'Terminar OT'}
            </Button>
          </>
        )}
      </div>
    </div>
  );
};

export default OrdenTrabajoForm;
