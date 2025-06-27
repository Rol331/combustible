'use client';

import { useState, useMemo } from 'react';
import { useProgramacionMantenimiento } from '@/hooks/useProgramacionMantenimiento';
import { useDebounce } from '@/hooks/useDebounce';
import { 
  DocumentTextIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  MagnifyingGlassIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EyeIcon
} from '@heroicons/react/24/outline';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Input from '@/components/ui/input';
import { ProgramacionMantenimiento, ProgramacionMantenimientoFilter } from '@/types/programacion-mantenimiento.types';
import { GenerarOrdenTrabajo } from './components/generar-orden-trabajo';
import Button from '@/components/ui/button';
import Modal from '@/components/ui/Modal';
import { VisualizarDetalles } from './components/visualizar-detalles';

type TableHeaderItem = {
  key: string;
  label: string;
  className?: string;
};

const TABLE_HEADERS: TableHeaderItem[] = [
  { key: 'maquinaria', label: 'Maquinaria' },
  { key: 'fecha', label: 'Fecha' },
  { key: 'obra', label: 'Obra' },
  { key: 'descripcion', label: 'Descripción' },
  { key: 'estado', label: 'Estado', className: 'text-center' },
  { key: 'acciones', label: 'Acciones', className: 'text-center' }
];

const StatusBadge = ({ estado }: { estado: string }) => (
  <span className={`inline-flex items-center px-2 py-0 rounded-full ${
    estado === 'completado'
      ? 'bg-green-200 text-[11px] text-gray-800'
      : estado === 'proceso'
      ? 'bg-cyan-200 text-[11px] text-gray-800'
      : 'bg-amber-200 text-[11px] text-gray-800'
  }`}>
    {estado}
  </span>
);

const StatBadge = ({ 
  title, 
  value, 
  percentage, 
  icon: Icon, 
  iconColor 
}: { 
  title: string; 
  value: number; 
  percentage?: string; 
  icon: React.ElementType; 
  iconColor: string;
}) => (
  <div className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[var(--background)] shadow-sm whitespace-nowrap">
    <Icon className={`w-4 h-4 ${iconColor}`} />
    <span className="text-xs font-medium text-[var(--text-primary)]">{title}: {value}</span>
    {percentage && <span className="text-xs text-[var(--text-secondary)]">({percentage})</span>}
  </div>
);

const EmptyState = () => (
  <tr>
    <td colSpan={10} className="p-2 border-2 border-[var(--border-color)] text-center">
      <div className="flex flex-col items-center justify-center gap-2 py-4">
        <DocumentTextIcon className="w-8 h-8 text-[var(--text-secondary)] opacity-50" />
        <p className="text-xs text-[var(--text-secondary)]">No se encontraron programaciones de mantenimiento</p>
      </div>
    </td>
  </tr>
);

export default function ProgramacionMantenimientoPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<ProgramacionMantenimientoFilter>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedProgramacionId, setSelectedProgramacionId] = useState<string | null>(null);
  const [selectedDetallesId, setSelectedDetallesId] = useState<string | null>(null);
  const itemsPerPage = 10;

  // Implementar debounce para la búsqueda
  const debouncedSearchTerm = useDebounce(searchTerm, 500);

  const searchParams = useMemo(() => ({
    searchTerm: debouncedSearchTerm,
    filter: filters,
    page: currentPage,
    limit: itemsPerPage
  }), [debouncedSearchTerm, filters, currentPage, itemsPerPage]);

  const { programacionesMantenimiento, pagination, isLoadingProgramacionesMantenimiento } = useProgramacionMantenimiento(searchParams);

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const handleFilterChange = (newFilters: ProgramacionMantenimientoFilter) => {
    setFilters(newFilters);
    setCurrentPage(1);
  };

  const stats = useMemo(() => {
    const total = programacionesMantenimiento?.length || 0;
    const completados = programacionesMantenimiento?.filter((p: ProgramacionMantenimiento) => p.estado === 'completado').length || 0;
    const enProceso = programacionesMantenimiento?.filter((p: ProgramacionMantenimiento) => p.estado === 'proceso').length || 0;
    const pendientes = total - completados - enProceso;
    
    return {
      total,
      completados,
      enProceso,
      pendientes,
      porcentajeCompletados: total > 0 ? ((completados / total) * 100).toFixed(1) : '0',
      porcentajeEnProceso: total > 0 ? ((enProceso / total) * 100).toFixed(1) : '0',
      porcentajePendientes: total > 0 ? ((pendientes / total) * 100).toFixed(1) : '0'
    };
  }, [programacionesMantenimiento]);

  return (
    <div className="space-y-4">
      {/* Encabezado */}
      <div className="flex justify-between">
        <div className="flex items-center gap-1">
          <h1 className="text-md font-bold text-[var(--text-primary)]">Programaciones de Mantenimiento</h1>
        </div>
        
      </div>

      {/* Badges de Estadísticas */}
      <div className="flex flex-nowrap overflow-x-auto gap-2 pb-2">
        <StatBadge
          title="Total"
          value={stats.total}
          percentage="100%"
          icon={DocumentTextIcon}
          iconColor="text-blue-500"
        />
        <StatBadge
          title="Completados"
          value={stats.completados}
          percentage={`${stats.porcentajeCompletados}%`}
          icon={CheckCircleIcon}
          iconColor="text-green-500"
        />
        <StatBadge
          title="En Proceso"
          value={stats.enProceso}
          percentage={`${stats.porcentajeEnProceso}%`}
          icon={ClockIcon}
          iconColor="text-yellow-500"
        />
        <StatBadge
          title="Pendientes"
          value={stats.pendientes}
          percentage={`${stats.porcentajePendientes}%`}
          icon={XCircleIcon}
          iconColor="text-gray-500"
        />
      </div>

      {/* Contenido Principal */}
      <div className="bg-[var(--background)] backdrop-blur-sm rounded-lg p-4 shadow-lg shadow-black/4">
        <div className="mb-4">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Input
                type="text"
                placeholder="Buscar programación..."
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                className="w-full px-4 py-2 pl-10 rounded-lg text-[var(--text-primary)] text-xs"
              />
              <MagnifyingGlassIcon className="w-5 h-5 text-[var(--text-secondary)] absolute left-3 top-1/2 transform -translate-y-1/2" />
            </div>
            
            <select
              value={filters.estado || ''}
              onChange={(e) => handleFilterChange({ ...filters, estado: e.target.value || undefined })}
              className="px-4 py-2 border border-gray-200 rounded-lg text-[var(--text-primary)] text-xs min-w-[150px]"
            >
              <option value="">Todos los estados</option>
              <option value="proceso">En proceso</option>
              <option value="completado">Completado</option>
              <option value="ot_generada">OT Generada</option>
            </select>

            <div className="flex gap-2">
              <Input
                type="date"
                value={filters.fecha_desde?.toISOString().split('T')[0] || ''}
                onChange={(e) => handleFilterChange({ 
                  ...filters, 
                  fecha_desde: e.target.value ? new Date(e.target.value) : undefined 
                })}
                className="px-4 py-2 rounded-lg text-[var(--text-primary)] text-xs"
              />
              <Input
                type="date"
                value={filters.fecha_hasta?.toISOString().split('T')[0] || ''}
                onChange={(e) => handleFilterChange({ 
                  ...filters, 
                  fecha_hasta: e.target.value ? new Date(e.target.value) : undefined 
                })}
                className="px-4 py-2 rounded-lg text-[var(--text-primary)] text-xs"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto border border-[var(--border-color)] rounded-lg relative">
          {isLoadingProgramacionesMantenimiento && (
            <div className="absolute inset-0 bg-[var(--background)]/50 backdrop-blur-sm flex items-center justify-center z-10">
              <LoadingSpinner />
            </div>
          )}
          <table className="w-full rounded-lg overflow-hidden">
            <thead>
              <tr>
                {TABLE_HEADERS.map(({ key, label, className }) => (
                  <th 
                    key={key}
                    className={`p-2 border-b border-r border-[var(--border-color)] last:border-r-0 font-bold text-xs ${className?.includes('text-center') ? 'text-center' : 'text-left'} ${className || ''}`}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {programacionesMantenimiento.map((programacion: ProgramacionMantenimiento) => (
                <tr key={programacion.id} className="hover:bg-[var(--hover-bg)] transition-colors border-b border-[var(--border-color)] last:border-b-0">
                  <td className="px-2 py-1 border-r border-[var(--border-color)]">
                    <span className="text-xs text-[var(--text-primary)]">
                      {programacion.mantenimiento_maquinaria_id?.maquinaria_id?.codigo 
                        ? `${programacion.mantenimiento_maquinaria_id.maquinaria_id.codigo} - ${programacion.mantenimiento_maquinaria_id.maquinaria_id.nombre}`
                        : 'N/A'
                      }
                    </span>
                  </td>
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-start text-xs">
                    {programacion.fecha ? new Intl.DateTimeFormat('es-ES', { timeZone: 'UTC' }).format(new Date(programacion.fecha)) : 'N/A'}
                  </td>
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-xs">
                    {programacion.mantenimiento_maquinaria_id?.maquinaria_id?.obra_id?.nombre || 'N/A'}
                  </td>
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-xs">
                    {programacion.descripcion || 'Sin descripción'}
                  </td>
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-center">
                    <StatusBadge estado={programacion.estado || 'pendiente'} />
                  </td>
                  <td className="px-2 py-1 text-center">
                    {programacion.estado === 'ot_generada' ? (
                      <Button
                        variant="primary"
                        light
                        size="sm"
                        onClick={() => setSelectedDetallesId(programacion.id)}
                        className="text-xs"
                      >
                        <EyeIcon className="w-4" />
                      </Button>
                    ) : (
                      <Button
                        variant="secondary"
                        light
                        size="sm"
                        onClick={() => setSelectedProgramacionId(programacion.id)}
                        className="text-xs"
                      >
                        OT
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
              {programacionesMantenimiento.length === 0 && !isLoadingProgramacionesMantenimiento && <EmptyState />}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        <div className="flex items-center justify-between mt-4 px-2">
          <div className="text-xs text-[var(--text-secondary)]">
            Mostrando {((currentPage - 1) * itemsPerPage) + 1} - {Math.min(currentPage * itemsPerPage, pagination.total)} de {pagination.total} registros
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className={`p-2 rounded-lg ${
                currentPage === 1
                  ? 'text-[var(--text-secondary)] opacity-50 cursor-not-allowed'
                  : 'text-[var(--text-primary)] hover:bg-[var(--hover-bg)]'
              }`}
            >
              <ChevronLeftIcon className="w-5 h-5" />
            </button>
            <span className="text-xs text-[var(--text-primary)]">
              Página {currentPage} de {pagination.totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, pagination.totalPages))}
              disabled={currentPage === pagination.totalPages}
              className={`p-2 rounded-lg ${
                currentPage === pagination.totalPages
                  ? 'text-[var(--text-secondary)] opacity-50 cursor-not-allowed'
                  : 'text-[var(--text-primary)] hover:bg-[var(--hover-bg)]'
              }`}
            >
              <ChevronRightIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Modal para Generar OT */}
      <Modal
        isOpen={!!selectedProgramacionId}
        onClose={() => setSelectedProgramacionId(null)}
        closeOnClickOutside={false}
        closeOnEsc={false}
        size="lg"
        title="Generar Orden de Trabajo"
      >
        {selectedProgramacionId && (
          <GenerarOrdenTrabajo
            programacionId={selectedProgramacionId}
            onClose={() => setSelectedProgramacionId(null)}
          />
        )}
      </Modal>

      {/* Modal para Visualizar Detalles */}
      <Modal
        isOpen={!!selectedDetallesId}
        onClose={() => setSelectedDetallesId(null)}
        closeOnClickOutside={false}
        closeOnEsc={false}
        size="lg"
        title="Detalles de la Orden de Trabajo"
      >
        {selectedDetallesId && (
          <VisualizarDetalles
            onClose={() => setSelectedDetallesId(null)}
          />
        )}
      </Modal>
    </div>
  );
}
