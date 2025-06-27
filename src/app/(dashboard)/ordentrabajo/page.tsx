'use client';

import { useState, useMemo, useCallback } from 'react';
import { useOrdenTrabajo } from '@/hooks/useOrdenTrabajo';
import { useMaquinarias } from '@/hooks/useTipos';
import { useDebounce } from '@/hooks/useDebounce';
import Button from '@/components/ui/button';
import { 
  WrenchIcon,
  MagnifyingGlassIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  EyeIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DocumentArrowDownIcon
} from '@heroicons/react/24/outline';
import { OrdenTrabajoCompleta } from '@/types/ordentrabajo.types';
import Modal from '@/components/ui/Modal';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Input from '@/components/ui/input';
import OrdenTrabajoForm from './components/orden-trabajo-form';
import OrdenTrabajoView from './components/orden-trabajo-view';
import OrdenTrabajoPDF from './components/orden-trabajo-pdf';

type TableHeaderItem = {
  key: string;
  label: string;
  className?: string;
};

const TABLE_HEADERS: TableHeaderItem[] = [
  { key: 'numero', label: 'Número' },
  { key: 'descripcion', label: 'Descripción' },
  { key: 'fecha_programacion', label: 'Fecha Programación' },
  { key: 'maquinaria', label: 'Maquinaria' },
  { key: 'tipo', label: 'Tipo' },
  { key: 'estado', label: 'Estado', className: 'text-center' },
  { key: 'acciones', label: 'Acciones', className: 'text-center hidden md:table-cell' }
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
        <p className="text-xs text-[var(--text-secondary)]">No se encontraron órdenes de trabajo</p>
      </div>
    </td>
  </tr>
);

export default function OrdenTrabajoPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    estado: '',
    fecha_inicio: undefined as Date | undefined,
    fecha_fin: undefined as Date | undefined,
    tipo_mantenimiento: ''
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isPDFModalOpen, setIsPDFModalOpen] = useState(false);
  const [selectedOrden, setSelectedOrden] = useState<OrdenTrabajoCompleta | undefined>(undefined);
  const itemsPerPage = 10;

  // Implementar debounce para la búsqueda
  const debouncedSearchTerm = useDebounce(searchTerm, 500);

  const searchParams = useMemo(() => ({
    search: debouncedSearchTerm,
    ...filters,
    page: currentPage,
    limit: itemsPerPage
  }), [debouncedSearchTerm, filters, currentPage, itemsPerPage]);

  const { 
    ordenesTrabajo, 
    pagination, 
    isLoadingOrdenesTrabajo, 
    isFetching 
  } = useOrdenTrabajo(searchParams);

  const { data: maquinarias, isLoading: isLoadingMaquinarias } = useMaquinarias();

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const handleFilterChange = (newFilters: typeof filters) => {
    setFilters(newFilters);
    setCurrentPage(1);
  };

  const handleEdit = useCallback((orden: OrdenTrabajoCompleta) => {
    setSelectedOrden(orden);
    setIsEditModalOpen(true);
  }, []);

  const handleView = useCallback((orden: OrdenTrabajoCompleta) => {
    setSelectedOrden(orden);
    setIsViewModalOpen(true);
  }, []);

  const handlePDFView = useCallback((orden: OrdenTrabajoCompleta) => {
    setSelectedOrden(orden);
    setIsPDFModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  const handleCloseEditModal = useCallback(() => {
    setSelectedOrden(undefined);
    setIsEditModalOpen(false);
  }, []);

  const handleCloseViewModal = useCallback(() => {
    setSelectedOrden(undefined);
    setIsViewModalOpen(false);
  }, []);

  const handleClosePDFModal = useCallback(() => {
    setSelectedOrden(undefined);
    setIsPDFModalOpen(false);
  }, []);

  const stats = useMemo(() => {
    const total = pagination.total;
    const completados = ordenesTrabajo?.filter((o: OrdenTrabajoCompleta) => o.ordenTrabajo.estado === 'completado').length || 0;
    const enProceso = ordenesTrabajo?.filter((o: OrdenTrabajoCompleta) => o.ordenTrabajo.estado === 'proceso').length || 0;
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
  }, [ordenesTrabajo, pagination.total]);

  if (isLoadingOrdenesTrabajo || isLoadingMaquinarias) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Encabezado */}
      <div className="flex justify-between">
        <div className="flex items-center gap-1">
          <h1 className="textmd- font-bold text-[var(--text-primary)]">Órdenes de Trabajo</h1>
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
                placeholder="Buscar orden de trabajo..."
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                className="w-full px-4 py-2 pl-10 rounded-lg text-[var(--text-primary)] text-xs"
              />
              <MagnifyingGlassIcon className="w-5 h-5 text-[var(--text-secondary)] absolute left-3 top-1/2 transform -translate-y-1/2" />
            </div>
            
            <select
              value={filters.estado}
              onChange={(e) => handleFilterChange({ ...filters, estado: e.target.value })}
              className="px-4 py-2 border border-gray-200 rounded-lg text-[var(--text-primary)] text-xs min-w-[150px]"
            >
              <option value="">Todos los estados</option>
              <option value="pendiente">Pendiente</option>
              <option value="proceso">En proceso</option>
              <option value="completado">Completado</option>
            </select>

            <select
              value={filters.tipo_mantenimiento}
              onChange={(e) => handleFilterChange({ ...filters, tipo_mantenimiento: e.target.value })}
              className="px-4 py-2 border border-gray-200 rounded-lg text-[var(--text-primary)] text-xs min-w-[150px]"
            >
              <option value="">Todos los tipos</option>
              <option value="preventivo">Preventivo</option>
              <option value="correctivo">Correctivo</option>
            </select>

            <div className="flex gap-2">
              <Input
                type="date"
                value={filters.fecha_inicio?.toISOString().split('T')[0] || ''}
                onChange={(e) => handleFilterChange({ 
                  ...filters, 
                  fecha_inicio: e.target.value ? new Date(e.target.value) : undefined 
                })}
                className="px-4 py-2 rounded-lg text-[var(--text-primary)] text-xs"
              />
              <Input
                type="date"
                value={filters.fecha_fin?.toISOString().split('T')[0] || ''}
                onChange={(e) => handleFilterChange({ 
                  ...filters, 
                  fecha_fin: e.target.value ? new Date(e.target.value) : undefined 
                })}
                className="px-4 py-2 rounded-lg text-[var(--text-primary)] text-xs"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto border border-[var(--border-color)] rounded-lg relative">
          {isFetching && (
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
              {ordenesTrabajo?.map((orden: OrdenTrabajoCompleta) => (
                <tr key={orden.ordenTrabajo.id} className="hover:bg-[var(--hover-bg)] transition-colors border-b border-[var(--border-color)] last:border-b-0">
                  <td className="px-2 py-1 border-r border-[var(--border-color)]">
                    <span className="text-xs text-[var(--text-primary)]">
                      {orden.ordenTrabajo.numero}
                    </span>
                  </td>
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-xs">
                    {orden.ordenTrabajo.descripcion || 'Sin descripción'}
                  </td>
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-start text-xs">
                    {new Intl.DateTimeFormat('es-ES', { 
                      timeZone: 'UTC',
                      year: 'numeric',
                      month: '2-digit',
                      day: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: false
                    }).format(new Date(orden.ordenTrabajo.fecha_programacion))}
                  </td>
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-xs">
                    {orden.evento?.maquinaria_id ? 
                      maquinarias?.find(m => m.id === orden.evento.maquinaria_id)?.nombre || 'N/A'
                      : 'N/A'
                    }
                  </td>
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-xs">
                    {orden.ordenTrabajo.tipo_mantenimiento}
                  </td>
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-center">
                    <StatusBadge estado={orden.ordenTrabajo.estado} />
                  </td>
                  <td className="px-2 py-1 text-center">
                    <div className="flex justify-center gap-2">
                      {orden.ordenTrabajo.estado === 'completado' ? (
                        <>
                          <Button
                            variant="primary"
                            light
                            onClick={() => handleView(orden)}
                            disabled={false}
                            className="p-1.5 rounded-lg transition-colors duration-200"
                          >
                            <EyeIcon className="w-4" />
                          </Button>
                          <Button
                            variant="primary"
                            light
                            onClick={() => handlePDFView(orden)}
                            disabled={false}
                            className="p-1.5 rounded-lg transition-colors duration-200"
                          >
                            <DocumentArrowDownIcon className="w-4" />
                          </Button>
                        </>
                      ) : (
                        <Button
                          variant="primary"
                          light
                          onClick={() => handleEdit(orden)}
                          disabled={false}
                          className="p-1.5 rounded-lg transition-colors duration-200"
                        >
                          <WrenchIcon className="w-4" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {ordenesTrabajo?.length === 0 && <EmptyState />}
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

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        closeOnEsc={false}
        closeOnClickOutside={false}
        title="Nueva Orden de Trabajo"
        size="lg"
      >
        <OrdenTrabajoForm onClose={handleCloseModal} />
      </Modal>

      <Modal
        isOpen={isEditModalOpen}
        onClose={handleCloseEditModal}
        closeOnEsc={false}
        closeOnClickOutside={false}
        title={`Orden de Trabajo ${selectedOrden?.ordenTrabajo.numero || ''}`}
        size="lg"
      >
        <OrdenTrabajoForm orden={selectedOrden} onClose={handleCloseEditModal} />
      </Modal>

      <Modal
        isOpen={isViewModalOpen}
        onClose={handleCloseViewModal}
        closeOnEsc={false}
        closeOnClickOutside={false}
        title={`Orden de Trabajo ${selectedOrden?.ordenTrabajo.numero || ''}`}
        size="lg"
      >
        <OrdenTrabajoView orden={selectedOrden!} onClose={handleCloseViewModal} />
      </Modal>

      <Modal
        isOpen={isPDFModalOpen}
        onClose={handleClosePDFModal}
        closeOnEsc={false}
        closeOnClickOutside={false}
        title={`PDF - Orden de Trabajo ${selectedOrden?.ordenTrabajo.numero || ''}`}
        size="lg"
      >
        {selectedOrden && <OrdenTrabajoPDF orden={selectedOrden} />}
      </Modal>
    </div>
  );
} 