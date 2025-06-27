import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useObra, useEmpleados, useReporteTipos } from "@/hooks/useTipos";
import { getMaquinariaById, getItemById } from "@/lib/db/indexedDB";
import { TruckIcon, UserIcon, DocumentIcon, PhotoIcon } from "@heroicons/react/24/outline";
import Button from "@/components/ui/button";
import { OrdenTrabajoCompleta } from '@/types/ordentrabajo.types';
import { DBStore } from "@/lib/db/indexedDB";
import { Usuario } from "@/types/tipos.types";
import { Maquinaria } from "@/types/maquinaria.types";

interface Recurso {
  id: string;
  nombre: string;
  codigo: string;
  descripcion?: string;
  cantidad?: number;
  unidad?: string;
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

interface OrdenTrabajoViewProps {
  orden: OrdenTrabajoCompleta;
  onClose: () => void;
}

const formatDateForInput = (timestamp: string | number) => {
  if (!timestamp) return '';
  
  if (typeof timestamp === 'string' && timestamp.match(/^\d{4}-\d{2}-\d{2}$/)) {
    return timestamp;
  }
  
  if (typeof timestamp === 'string' && timestamp.includes('T')) {
    return timestamp.split('T')[0];
  }
  
  const date = new Date(Number(timestamp));
  if (isNaN(date.getTime())) return '';
  
  return date.toISOString().split('T')[0];
};

const OrdenTrabajoView: React.FC<OrdenTrabajoViewProps> = ({ orden, onClose }) => {
  const { data: obras } = useObra();
  const { data: empleados } = useEmpleados();
  const { data: tiposReporte } = useReporteTipos();
  const [maquinaria, setMaquinaria] = useState<Maquinaria | null>(null);
  const [reporteUsuario, setReporteUsuario] = useState<Usuario | null>(null);
  const [informeUsuario, setInformeUsuario] = useState<Usuario | null>(null);
  const [recursos, setRecursos] = useState<Recurso[]>([]);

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

  const initializeInformeUsuario = useCallback(async () => {
    if (!orden?.informe) return;
    const informe = Array.isArray(orden.informe) ? orden.informe[0] : orden.informe;
    if (informe?.usuario_id) {
      const usuario = await getItemById<Usuario>(DBStore.USUARIOS, informe.usuario_id);
      setInformeUsuario(usuario || null);
    }
  }, [orden]);

  useEffect(() => {
    if (!orden) return;

    const initializeMaquinaria = async () => {
      if (!orden.evento) return;
      const maquinariaId = typeof orden.evento.maquinaria_id === "object" 
        ? (orden.evento.maquinaria_id as { id: string }).id 
        : orden.evento.maquinaria_id;
      
      if (maquinariaId) {
        const maquinariaData = await getMaquinariaById(maquinariaId);
        setMaquinaria(maquinariaData || null);
      }
    };

    const initializeReporteUsuario = async () => {
      if (!orden.evento) return;
      const usuarioId = orden.evento.usuario_id;
      if (usuarioId) {
        const usuario = await getItemById<Usuario>(DBStore.USUARIOS, usuarioId);
        setReporteUsuario(usuario || null);
      }
    };

    const initializeRecursos = async () => {
      if (!orden.recursos) return;
      try {
        const recursosData = await Promise.all(
          orden.recursos.map(async (r) => {
            const recurso = await getItemById(DBStore.RECURSOS, r.recurso_id);
            return recurso;
          })
        );
        setRecursos(recursosData.filter(Boolean) as Recurso[]);
      } catch (error) {
        console.error('Error al cargar recursos:', error);
      }
    };

    initializeMaquinaria();
    initializeReporteUsuario();
    initializeInformeUsuario();
    initializeRecursos();
  }, [orden, initializeInformeUsuario]);

  if (!orden || !orden.personal) {
    return null;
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

            {orden.personal.length > 0 ? (
              <div className="space-y-4">
                {orden.personal.map((personal) => {
                  const empleado = empleados?.find(e => e.id === personal.personal_id);
                  if (!empleado) return null;

                  const actividades = orden.actividades.filter(a => a.personal_id === personal.personal_id);

                  return (
                    <div key={personal.id} className="border border-[var(--border-color)] rounded-lg overflow-hidden">
                      <div className="bg-gray-50 px-2 flex justify-between items-center border-b border-[var(--border-color)]">
                        <span className="text-xs font-bold">{`${empleado.nombres} ${empleado.apellidos}`}</span>
                      </div>
                      <div className="p-2">
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs min-w-[600px]">
                            <thead>
                              <tr className="bg-gray-50">
                                <th className="p-2 border border-[var(--border-color)] whitespace-nowrap">Descripción</th>
                                <th className="p-2 border border-[var(--border-color)] whitespace-nowrap">Inicio</th>
                                <th className="p-2 border border-[var(--border-color)] whitespace-nowrap">Fin</th>
                                <th className="p-2 border border-[var(--border-color)] whitespace-nowrap">Estado</th>
                              </tr>
                            </thead>
                            <tbody>
                              {actividades.map((actividad) => (
                                <tr key={actividad.id} className="hover:bg-gray-50">
                                  <td className="p-2 border border-[var(--border-color)] whitespace-nowrap sm:whitespace-normal">
                                    {actividad.descripcion}
                                  </td>
                                  <td className="p-2 border border-[var(--border-color)] text-center whitespace-nowrap">
                                    {formatDateForInput(actividad.fecha_inicio || '')} {actividad.hora_inicio}
                                  </td>
                                  <td className="p-2 border border-[var(--border-color)] text-center whitespace-nowrap">
                                    {formatDateForInput(actividad.fecha_fin || '')} {actividad.hora_fin}
                                  </td>
                                  <td className="p-2 border border-[var(--border-color)] text-center whitespace-nowrap">
                                    <span className={`px-2 py-0 rounded text-xs ${
                                      actividad.estado === 'pendiente' ? 'bg-yellow-100 text-yellow-800' :
                                      actividad.estado === 'proceso' ? 'bg-blue-100 text-blue-800' :
                                      'bg-green-100 text-green-800'
                                    }`}>
                                      {actividad.estado}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  );
                })}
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
        let informe: Informe | null = null;
        if (orden?.informe) {
          if (Array.isArray(orden.informe)) {
            informe = orden.informe[0] as Informe; // Tomar el primer elemento si viene como array
          } else {
            informe = orden.informe as Informe; // Usar directamente si es un objeto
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
                {informe.fecha && (
                  <div className="text-start">
                    <div className="text-xs font-semibold mb-0.5">Fecha</div>
                    <div className="text-xs">
                      {informe.fecha ? new Date(informe.fecha).toLocaleDateString('es-ES') : '-'}
                    </div>
                  </div>
                )}
                
                <div className="text-start">
                  <div className="text-xs font-semibold mb-0.5">Horómetro</div>
                  <div className="text-xs">
                    {informe.horometro ? `${informe.horometro} hrs` : '0 hrs'}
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
                      {informe.informe_actividad.map((actividad, index) => (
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
                      {informe.informe_archivo.map((archivo) => (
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
                  <th className="p-1 text-left font-semibold text-xs">Recurso</th>
                  <th className="p-1 text-center font-semibold text-xs w-24 whitespace-nowrap">Cantidad</th>
                  <th className="p-1 text-center font-semibold text-xs w-24 whitespace-nowrap">Tipo</th>
                  <th className="p-1 text-center font-semibold text-xs w-24 whitespace-nowrap">Cant. Usada</th>
                  <th className="p-1 text-center font-semibold text-xs w-24 whitespace-nowrap">Cant. Devolución</th>
                  <th className="p-1 text-center font-semibold text-xs w-24 whitespace-nowrap">Estado RQ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {orden.recursos.map((recursoOT) => {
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
                      <td className="p-1 text-center text-xs whitespace-nowrap">
                        {recursoOT.cantidad}
                      </td>
                      <td className="p-1 text-center text-xs whitespace-nowrap">
                        {recursoOT.tipo === 'consumo' ? 'Consumo' : 'Préstamo'}
                      </td>
                      <td className="p-1 text-center text-xs whitespace-nowrap">
                        {recursoOT.cantidad_recepcion || 0}
                      </td>
                      <td className="p-1 text-center text-xs whitespace-nowrap">
                        {recursoOT.tipo === 'prestamo' ? recursoOT.cantidad : recursoOT.cantidad - (recursoOT.cantidad_recepcion || 0)}
                      </td>
                      <td className="p-1 text-xs text-center whitespace-nowrap">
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
      <div className="rounded-lg border border-[var(--border-color)]">
        <h3 className="font-bold text-xs mb-2 px-2 py-1 border-b border-[var(--border-color)] bg-gray-50">
          Observaciones finales
        </h3>
        <div className="p-2">
          <p className="text-xs whitespace-pre-wrap">{orden.ordenTrabajo.observacion_final || 'Sin observaciones'}</p>
        </div>
      </div>

      {/* Sección de Archivos */}
      {orden.archivos && orden.archivos.length > 0 && (
        <div className="rounded-lg border border-[var(--border-color)]">
          <h3 className="font-bold text-xs mb-2 px-2 py-1 border-b border-[var(--border-color)] bg-gray-50">
            Archivos Adjuntos
          </h3>
          <div className="p-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {orden.archivos.map((archivo) => (
                <div
                  key={archivo.id}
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
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-end gap-2 mt-5">
        <Button variant="secondary" type="button" onClick={onClose}>
          Cerrar
        </Button>
      </div>
    </div>
  );
};

export default OrdenTrabajoView; 