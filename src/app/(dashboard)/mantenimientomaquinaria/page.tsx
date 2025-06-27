'use client';

import { useState, useMemo, useCallback } from 'react';
import { useMantenimientoMaquinaria, useMantenimientoMaquinariaById } from '@/hooks/useMantenimientoMaquinaria';
import Button from '@/components/ui/button';
import { 
  PencilSquareIcon,
  TrashIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  PaperAirplaneIcon
} from '@heroicons/react/24/outline';
import { MantenimientoMaquinaria } from '@/types/mantenimiento-maquinaria.types';
import { MantenimientoMaquinariaForm } from './components/mantenimiento-maquinaria-form';
import { PlanificacionMantenimiento } from './components/planificacion-mantenimiento';
import Modal from '@/components/ui/Modal';
import { useModal } from '@/context/ModalContext';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Input from '@/components/ui/input';

// Tipos y constantes
type FilterStatus = 'all' | 'active' | 'inactive';

type TableHeaderItem = {
  key: string;
  label: string;
  className?: string;
};

const TABLE_HEADERS: TableHeaderItem[] = [
  { key: 'maquinaria', label: 'Maquinaria' },
  { key: 'empleado', label: 'Empleado', className: 'hidden md:table-cell' },
  { key: 'usuario', label: 'Usuario', className: 'hidden md:table-cell' },
  { key: 'fecha', label: 'Fecha', className: 'hidden md:table-cell text-center' },
  { key: 'estado', label: 'Estado', className: 'text-center' },
  { key: 'acciones', label: 'Acciones', className: 'text-center' }
];

// Componentes extraídos
const ActionButtons = ({
  mantenimiento, 
  onEdit, 
  onDelete,
  onViewDetails,
  isDeleting 
}: {
  mantenimiento: MantenimientoMaquinaria; 
  onEdit: (mantenimiento: MantenimientoMaquinaria) => void; 
  onDelete: (id: string) => void;
  onViewDetails: (mantenimiento: MantenimientoMaquinaria) => void;
  isDeleting: boolean;
}) => (
  <div className="flex justify-center gap-2">
    <Button
      variant="primary"
      light
      onClick={() => onEdit(mantenimiento)}
      disabled={isDeleting}
      className="p-1.5 rounded-lg transition-colors duration-200 cursor-pointer"
    >
      <PencilSquareIcon className="w-4" />
    </Button>
    <Button
      variant="secondary"
      light
      onClick={() => onViewDetails(mantenimiento)}
      disabled={isDeleting}
      className="p-1.5 rounded-lg transition-colors duration-200 cursor-pointer gap-1 text-[var(--text-primary)]"
    >
      <PaperAirplaneIcon className="w-4" />
    </Button>
    <Button
      variant="danger"
      light
      onClick={() => onDelete(mantenimiento.id)}
      disabled={isDeleting}
      className="p-1.5 rounded-lg transition-colors duration-200 cursor-pointer hidden"
    >
      <TrashIcon className="w-4" />
    </Button>
  </div>
);

const EmptyState = () => (
  <tr>
    <td colSpan={7} className="p-2 border-2 border-[var(--border-color)] text-center">
      <div className="flex flex-col items-center justify-center gap-2 py-4">
        <DocumentTextIcon className="w-8 h-8 text-[var(--text-secondary)] opacity-50" />
        <p className="text-xs text-[var(--text-secondary)]">No se encontraron mantenimientos</p>
      </div>
    </td>
  </tr>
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

export default function MantenimientoMaquinariaPage() {
  const { mantenimientos, isLoading, deleteMantenimientoMaquinaria, isDeleting } = useMantenimientoMaquinaria();
  const [selectedMantenimientoId, setSelectedMantenimientoId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const { openModal } = useModal();

  const { data: mantenimientoCompleto, isLoading: isLoadingMantenimiento } = useMantenimientoMaquinariaById(selectedMantenimientoId || '');

  const handleEdit = useCallback((mantenimiento: MantenimientoMaquinaria) => {
    setSelectedMantenimientoId(mantenimiento.id);
    setIsModalOpen(true);
  }, []);

  const handleViewDetails = useCallback((mantenimiento: MantenimientoMaquinaria) => {
    setSelectedMantenimientoId(mantenimiento.id);
    setIsDetailsModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setSelectedMantenimientoId(null);
    setIsModalOpen(false);
  }, []);

  const handleCloseDetailsModal = useCallback(() => {
    setIsDetailsModalOpen(false);
    setSelectedMantenimientoId(null);
  }, []);

  const handleDelete = useCallback(async (id: string) => {
    openModal({
      type: "warning",
      message: `¿Eliminar mantenimiento de maquinaria?`,
      description: `Esta acción no se puede deshacer. ¿Está seguro que desea eliminar este mantenimiento?`,
      confirmText: "Eliminar",
      cancelText: "Cancelar",
      onConfirm: async () => {
        try {
          await deleteMantenimientoMaquinaria(id);
        } catch (error) {
          console.error('Error al eliminar:', error);
        }
      }
    });
  }, [openModal, deleteMantenimientoMaquinaria]);

  const filteredMantenimientos = useMemo(() => {
    return mantenimientos.filter((mantenimiento: MantenimientoMaquinaria) => {
      const matchesSearch = mantenimiento.maquinaria_id.nombre.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = filterStatus === 'all' 
        ? true 
        : filterStatus === 'active' 
          ? true 
          : false;
      return matchesSearch && matchesStatus;
    });
  }, [mantenimientos, searchTerm, filterStatus]);

  const stats = useMemo(() => {
    const total = mantenimientos?.length || 0;
    const completados = mantenimientos?.filter((m: MantenimientoMaquinaria) => m.estado === 'completado').length || 0;
    const enProceso = mantenimientos?.filter((m: MantenimientoMaquinaria) => m.estado === 'proceso').length || 0;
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
  }, [mantenimientos]);

  if (isLoading) {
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
          <h1 className="textmd- font-bold text-[var(--text-primary)]">Mantenimiento de Maquinaria</h1>
        </div>
        <Button
          variant="primary"
          className="gap-2"
          onClick={() => setIsModalOpen(true)}
          disabled={isDeleting}
        >
          <PlusIcon className="w-5" />
          Agregar Mantenimiento
        </Button>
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
          <div className="flex gap-4">
            <div className="relative flex-1">
              <Input
                type="text"
                placeholder="Buscar mantenimiento..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-2 pl-10 rounded-lg text-[var(--text-primary)] text-xs"
              />
              <MagnifyingGlassIcon className="w-5 h-5 text-[var(--text-secondary)] absolute left-3 top-1/2 transform -translate-y-1/2" />
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as FilterStatus)}
              className="px-4 py-2 bg-[var(--content-bg)] rounded-lg text-[var(--text-primary)] text-xs"
            >
              <option value="all">Estados</option>
              <option value="active">Activos</option>
              <option value="inactive">Inactivos</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto border border-[var(--border-color)] rounded-lg">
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
              {filteredMantenimientos.map((mantenimiento: MantenimientoMaquinaria) => (
                <tr key={mantenimiento.id} className="hover:bg-[var(--hover-bg)] transition-colors border-b border-[var(--border-color)] last:border-b-0">
                  <td className="px-2 py-0.5 border-r border-[var(--border-color)] text-xs">
                    <div className="space-y-1">
                      <div>{mantenimiento.maquinaria_id.nombre} <span className="text-[var(--text-secondary)] text-[10px]">({mantenimiento.maquinaria_id.codigo} - {mantenimiento.maquinaria_id.placa})</span></div>
                    </div>
                  </td>
                  <td className="px-2 py-0.5 border-r border-[var(--border-color)] text-xs hidden md:table-cell">
                    {mantenimiento.empleado_id.nombres} {mantenimiento.empleado_id.apellidos}
                  </td>
                  <td className="px-2 py-0.5 border-r border-[var(--border-color)] text-xs hidden md:table-cell">
                    {mantenimiento.usuario_id.nombres} {mantenimiento.usuario_id.apellidos}
                  </td>
                  <td className="px-2 py-0.5 border-r border-[var(--border-color)] text-center text-xs hidden md:table-cell">
                    {new Date(mantenimiento.fecha).toLocaleDateString()}
                  </td>
                  <td className="px-2 py-0.5 border-r border-[var(--border-color)] text-center">
                    <span className={`inline-flex items-center px-2 py-0 rounded-full ${
                      mantenimiento.estado === 'completado'
                        ? 'bg-green-200 text-[11px] text-green-800'
                        : mantenimiento.estado === 'proceso'
                          ? 'bg-cyan-200 text-[11px]'
                          : 'bg-amber-200 text-[11px] text-gray-800'
                    }`}>
                      {mantenimiento.estado === 'completado' 
                        ? 'Completado' 
                        : mantenimiento.estado === 'proceso'
                          ? 'Proceso'
                          : 'Pendiente'}
                    </span>
                  </td>
                  <td className="px-2 py-1 text-center">
                    <ActionButtons 
                      mantenimiento={mantenimiento}
                      onEdit={handleEdit}
                      onDelete={handleDelete}
                      onViewDetails={handleViewDetails}
                      isDeleting={isDeleting}
                    />
                  </td>
                </tr>
              ))}
              {filteredMantenimientos.length === 0 && <EmptyState />}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        closeOnEsc={false}
        closeOnClickOutside={false}
        size="lg"
        title={selectedMantenimientoId ? 'Programación de mantenimiento de maquinaria' : 'Nueva programación de mantenimiento de maquinaria'}
      >
        {isLoadingMantenimiento ? (
          <div className="flex items-center justify-center p-4">
            <LoadingSpinner />
          </div>
        ) : (
          <MantenimientoMaquinariaForm
            mantenimiento={mantenimientoCompleto}
            onClose={handleCloseModal}
          />
        )}
      </Modal>

      <Modal
        isOpen={isDetailsModalOpen}
        onClose={handleCloseDetailsModal}
        closeOnEsc={false}
        closeOnClickOutside={false}
        size="lg"
        title="Planificación de Mantenimiento"
      >
        {isLoadingMantenimiento ? (
          <div className="flex justify-center items-center p-4">
            <LoadingSpinner />
          </div>
        ) : (
          <PlanificacionMantenimiento
            mantenimiento={mantenimientoCompleto}
            onClose={handleCloseDetailsModal}
          />
        )}
      </Modal>
    </div>
  );
} 