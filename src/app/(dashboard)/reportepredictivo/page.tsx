'use client';

import { useState, useMemo, useCallback } from 'react';
import { useReportePredictivo } from '@/hooks/useReportePredictivo';
import { useDebounce } from '@/hooks/useDebounce';
import { useQueryClient } from '@tanstack/react-query';
import Button from '@/components/ui/button';
import { 
  PencilSquareIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ArrowsPointingInIcon,
  ArrowsPointingOutIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import { ReporteMaquinariaCompletoInput } from '@/types/reporte-predictivo.types';
import Modal from '@/components/ui/Modal';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Input from '@/components/ui/input';
import { ReportePredictivoCompletoForm } from './components/ReportePredictivoForm';
import { ProgramarOrdenTrabajoForm } from './components/programar-orden-trabajo-form';
import { ReportePDF } from './components/reporte-pdf';
import Image from 'next/image';

type TableHeaderItem = {
  key: string;
  label: string;
  className?: string;
};

const TABLE_HEADERS: TableHeaderItem[] = [
  { key: 'codigo', label: 'Código', className: 'hidden md:table-cell' },
  { key: 'maquinaria', label: 'Maquinaria' },
  { key: 'usuario', label: 'Reportó', className: 'hidden md:table-cell' },
  { key: 'tipo', label: 'Tipo de Reporte' },
  { key: 'descripcion', label: 'Descripción', className: 'hidden md:table-cell' },
  { key: 'fecha', label: 'Fecha', className: 'hidden md:table-cell' },
  { key: 'importancia', label: 'Importancia', className: 'text-center' },
  { key: 'estado', label: 'Estado', className: 'text-center' },
  { key: 'acciones', label: 'Acciones', className: 'text-center hidden md:table-cell' }
];

const StatusBadge = ({ estado }: { estado: string }) => (
  <span className={`inline-flex items-center px-2 py-0 rounded-full ${
    estado === 'completado'
      ? 'bg-green-200 text-[11px] text-green-800'
      : estado === 'proceso'
      ? 'bg-cyan-200 text-[11px]'
      : 'bg-amber-200 text-[11px] text-gray-800'
  }`}>
    {estado}
  </span>
);

// Nuevo componente para los badges de estadísticas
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
        <p className="text-xs text-[var(--text-secondary)]">No se encontraron reportes</p>
      </div>
    </td>
  </tr>
);

interface ImageViewerProps {
  url: string;
  onClose: () => void;
}

const ImageViewer = ({ url, onClose }: ImageViewerProps) => {
  const [isFullscreen, setIsFullscreen] = useState(false);

  return (
    <div 
      className="fixed inset-0 bg-black z-[100] flex flex-col"
      onClick={onClose}
    >
      <div 
        className="flex justify-between items-center p-4 bg-black bg-opacity-50"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-lg font-bold text-white">
          Vista de Imagen
        </h3>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-2 hover:bg-gray-100 rounded-full text-white"
          >
            {isFullscreen ? (
              <ArrowsPointingInIcon className="w-6 h-6" />
            ) : (
              <ArrowsPointingOutIcon className="w-6 h-6" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full text-white"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>
      </div>
      <div 
        className="flex-1 flex items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        <Image
          src={url}
          alt="Imagen del reporte"
          width={800}
          height={600}
          className={`max-w-full max-h-full object-contain ${isFullscreen ? 'w-screen h-screen' : ''}`}
        />
      </div>
    </div>
  );
};

export default function ReportePredictivoPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    estado: '',
    fecha_inicio: undefined as Date | undefined,
    fecha_fin: undefined as Date | undefined,
    reporte_tipo_id: ''
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [isCompletoModalOpen, setIsCompletoModalOpen] = useState(false);
  const [isEditCompletoModalOpen, setIsEditCompletoModalOpen] = useState(false);
  const [selectedReporteCompleto, setSelectedReporteCompleto] = useState<ReporteMaquinariaCompletoInput | null>(null);
  const [isProgramarOTModalOpen, setIsProgramarOTModalOpen] = useState(false);
  const [selectedReporteId, setSelectedReporteId] = useState<string | null>(null);
  const [isPDFModalOpen, setIsPDFModalOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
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
    reportes, 
    pagination, 
    isLoading
  } = useReportePredictivo(searchParams);

  // Memoizar los reportes para evitar re-renders innecesarios
  const memoizedReportes = useMemo(() => reportes, [reportes]);

  // Memoizar las estadísticas
  const stats = useMemo(() => {
    const total = memoizedReportes?.length || 0;
    const completados = memoizedReportes?.filter((r: ReporteMaquinariaCompletoInput) => r.estado === 'completado').length || 0;
    const enProceso = memoizedReportes?.filter((r: ReporteMaquinariaCompletoInput) => r.estado === 'proceso').length || 0;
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
  }, [memoizedReportes]);

  // Memoizar las funciones de manejo de eventos
  const handleSearch = useCallback((value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  }, []);

  const handleFilterChange = useCallback((newFilters: typeof filters) => {
    setFilters(newFilters);
    setCurrentPage(1);
  }, []);

  const handleEdit = useCallback((reporte: ReporteMaquinariaCompletoInput) => {
    setSelectedReporteCompleto(reporte);
    setIsEditCompletoModalOpen(true);
  }, []);

  const handleProgramarOT = useCallback((reporteId: string) => {
    setSelectedReporteId(reporteId);
    setIsProgramarOTModalOpen(true);
  }, []);

  const handleViewPDF = useCallback((reporte: ReporteMaquinariaCompletoInput) => {
    setSelectedReporteCompleto(reporte);
    setIsPDFModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setSelectedReporteCompleto(null);
    setIsEditCompletoModalOpen(false);
    setIsPDFModalOpen(false);
  }, []);

  const handleFormClose = useCallback(() => {
    setSelectedReporteCompleto(null);
    setIsEditCompletoModalOpen(false);
    setIsCompletoModalOpen(false);
    // Forzar la actualización de los datos
    queryClient.invalidateQueries({ queryKey: ['reportes-predictivo'] });
  }, [queryClient]);

  return (
    <div className="space-y-4">
      {/* Encabezado */}
      <div className="flex justify-between">
        <div className="flex items-center gap-1">
          <h1 className="text-md font-bold text-[var(--text-primary)]">Reportes Predictivos</h1>
        </div>
        <div className="flex gap-2">
          <Button
            variant="info"
            className="gap-1 w-full sm:w-auto"
            onClick={() => setIsCompletoModalOpen(true)}
          >
            <PlusIcon className="w-5" />
            Nuevo Reporte
          </Button>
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
                placeholder="Buscar reporte..."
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
          {isLoading && (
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
                    className={`truncate p-2 border-b border-r border-[var(--border-color)] last:border-r-0 font-bold text-xs ${className?.includes('text-center') ? 'text-center' : 'text-left'} ${className || ''}`}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {reportes.map((reporte: ReporteMaquinariaCompletoInput) => (
                <tr key={reporte.id} className="hover:bg-[var(--hover-bg)] transition-colors border-b border-[var(--border-color)] last:border-b-0">
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-xs text-center">
                    {reporte.codigo}
                  </td>
                  <td className="px-2 py-1 border-r border-[var(--border-color)]">
                    <span className="text-xs text-[var(--text-primary)]">
                      {typeof reporte.maquinaria_id === 'string' ? reporte.maquinaria_id : reporte.maquinaria_id.nombre}
                    </span>
                  </td>
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-xs hidden md:table-cell">
                    {typeof reporte.usuario_id === 'string' ? reporte.usuario_id : `${reporte.usuario_id.nombres.split(' ')[0]} ${reporte.usuario_id.apellidos.split(' ')[0]}`}
                  </td>
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-xs">
                    {typeof reporte.reporte_tipo_id === 'string' ? reporte.reporte_tipo_id : reporte.reporte_tipo_id.nombre}
                  </td>
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-xs hidden md:table-cell">{reporte.descripcion.slice(0, 20)}</td>
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-center text-xs hidden md:table-cell">
                    {new Intl.DateTimeFormat('es-ES', { 
                      timeZone: 'UTC',
                      year: 'numeric',
                      month: '2-digit',
                      day: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: true
                    }).format(new Date(reporte.fecha))}
                  </td>
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-center text-xs hidden md:table-cell">{reporte.importancia}</td>
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-center">
                    <StatusBadge estado={reporte.estado} />
                  </td>
                  <td className="px-2 py-1 text-center">
                    <div className="flex justify-center gap-2">
                      {reporte.estado === 'proceso' ? (
                        <Button
                          variant="danger"
                          light
                          onClick={() => handleViewPDF(reporte)}
                          className="p-1.5 rounded-lg transition-colors duration-200"
                        >
                          <DocumentTextIcon className="w-4" />
                        </Button>
                      ) : (
                        <>
                          <Button
                            variant="primary"
                            light
                            onClick={() => handleEdit(reporte)}
                            disabled={false}
                            className="p-1.5 rounded-lg transition-colors duration-200"
                          >
                            <PencilSquareIcon className="w-4" />
                          </Button>
                          <Button
                            variant="secondary"
                            light
                            onClick={() => handleProgramarOT(reporte.id || '')}
                            className="p-1.5 rounded-lg transition-colors duration-200"
                          >
                            OT
                          </Button>
                          <Button
                            variant="danger"
                            light
                            onClick={() => handleViewPDF(reporte)}
                            className="p-1.5 rounded-lg transition-colors duration-200"
                          >
                            <DocumentTextIcon className="w-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {reportes.length === 0 && !isLoading && <EmptyState />}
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

      {/* Image Viewer */}
      {selectedImage && (
        <ImageViewer
          url={selectedImage}
          onClose={() => setSelectedImage(null)}
        />
      )}

      {/* Modales */}
      <Modal
        isOpen={isCompletoModalOpen}
        onClose={() => setIsCompletoModalOpen(false)}
        closeOnEsc={false}
        closeOnClickOutside={false}
        title="Nuevo Reporte Predictivo"
        size="lg"
      >
        <ReportePredictivoCompletoForm
          onClose={handleFormClose}
          onViewImage={setSelectedImage}
        />
      </Modal>

      <Modal
        isOpen={isEditCompletoModalOpen}
        onClose={handleCloseModal}
        closeOnEsc={false}
        closeOnClickOutside={false}
        title={`Editar Reporte - ${selectedReporteCompleto?.codigo || ''}`}
        size="lg"
      >
        {selectedReporteCompleto && (
          <ReportePredictivoCompletoForm
            reporte={selectedReporteCompleto}
            onClose={handleFormClose}
            onViewImage={setSelectedImage}
          />
        )}
      </Modal>

      <Modal
        isOpen={isProgramarOTModalOpen}
        onClose={() => {
          setSelectedReporteId(null);
          setIsProgramarOTModalOpen(false);
        }}
        closeOnEsc={false}
        closeOnClickOutside={false}
        title={`Programar Orden de Trabajo - ${reportes.find(r => r.id === selectedReporteId)?.codigo || ''}`}
        size="lg"
      >
        {selectedReporteId && (
          <ProgramarOrdenTrabajoForm
            reporteId={selectedReporteId}
            onClose={() => {
              setSelectedReporteId(null);
              setIsProgramarOTModalOpen(false);
            }}
          />
        )}
      </Modal>

      <Modal
        isOpen={isPDFModalOpen}
        onClose={handleCloseModal}
        closeOnEsc={false}
        closeOnClickOutside={false}
        title={`Reporte PDF - ${selectedReporteCompleto?.codigo || ''}`}
        size="full"
      >
        {selectedReporteCompleto && (
          <ReportePDF
            reporte={selectedReporteCompleto}
          />
        )}
      </Modal>
    </div>
  );
} 