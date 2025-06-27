'use client';

import { useState } from 'react';
import { useTipoDocumentoEmpleado } from '@/hooks/useTipoDocumentoEmpleado';
import Button from '@/components/ui/button';
import { 
  PencilSquareIcon,
  PlusIcon, 
  MagnifyingGlassIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline';
import { TipoDocumentoEmpleado } from '@/types/tipo-documento-empleado.types';
import { TipoDocumentoEmpleadoForm } from './components/tipo-documento-empleado-form';
import Modal from '@/components/ui/Modal';
// import { useModal } from '@/context/ModalContext';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { StatBadge } from '@/components/ui/StatBadge';

export default function TipoDocumentoEmpleadoPage() {
  const { 
    tiposDocumentoEmpleado,
    isLoading,
    // deleteTipoDocumentoEmpleado,
    isDeleting
  } = useTipoDocumentoEmpleado();
  const [selectedTipoDocumentoEmpleado, setSelectedTipoDocumentoEmpleado] = useState<TipoDocumentoEmpleado | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  // const { openModal } = useModal();

  const handleEdit = (tipoDocumentoEmpleado: TipoDocumentoEmpleado) => {
    setSelectedTipoDocumentoEmpleado(tipoDocumentoEmpleado);
    setIsModalOpen(true);
  };

  // const handleDelete = async (id: string, nombre: string) => {
  //   openModal({
  //     type: "warning",
  //     message: `¿Eliminar tipo de documento de empleado ${nombre}?`,
  //     description: "Esta acción no se puede deshacer. ¿Está seguro que desea eliminar este tipo de documento de empleado?",
  //     confirmText: "Eliminar",
  //     cancelText: "Cancelar",
  //     onConfirm: async () => {
  //       try {
  //         await deleteTipoDocumentoEmpleado(id);
  //       } catch (error) {
  //         console.error('Error al eliminar:', error);
  //       }
  //     }
  //   });
  // };

  const handleCloseModal = () => {
    setSelectedTipoDocumentoEmpleado(null);
    setIsModalOpen(false);
  };

  const filteredDocumentos = tiposDocumentoEmpleado.filter((doc: TipoDocumentoEmpleado) => {
    const matchesSearch = doc.nombre.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' 
      ? true 
      : filterStatus === 'active' 
        ? doc.estado 
        : !doc.estado;
    return matchesSearch && matchesStatus;
  });

  const stats = {
    total: tiposDocumentoEmpleado.length,
    activos: tiposDocumentoEmpleado.filter((doc: TipoDocumentoEmpleado) => doc.estado).length,
    inactivos: tiposDocumentoEmpleado.filter((doc: TipoDocumentoEmpleado) => !doc.estado).length,
    porcentajeActivos: tiposDocumentoEmpleado.length > 0 
      ? ((tiposDocumentoEmpleado.filter((doc: TipoDocumentoEmpleado) => doc.estado).length / tiposDocumentoEmpleado.length) * 100).toFixed(1) 
      : '0',
    porcentajeInactivos: tiposDocumentoEmpleado.length > 0 
      ? ((tiposDocumentoEmpleado.filter((doc: TipoDocumentoEmpleado) => !doc.estado).length / tiposDocumentoEmpleado.length) * 100).toFixed(1) 
      : '0'
  };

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
          <h1 className="textmd- font-bold text-[var(--text-primary)]">Gestión de Tipos de Documento</h1>
        </div>
        <Button 
          variant="primary"
          className="gap-2"
          onClick={() => setIsModalOpen(true)}
          disabled={isDeleting}
        >
          <PlusIcon className="w-5" />
          Agregar Tipo de Documento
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
          title="Activos"
          value={stats.activos}
          percentage={`${stats.porcentajeActivos}%`}
          icon={CheckCircleIcon}
          iconColor="text-green-500"
        />
        <StatBadge
          title="Inactivos"
          value={stats.inactivos}
          percentage={`${stats.porcentajeInactivos}%`}
          icon={XCircleIcon}
          iconColor="text-red-500"
        />
      </div>

      {/* Contenido Principal */}
      <div className="bg-[var(--background)] backdrop-blur-sm rounded-lg p-4 shadow-lg shadow-black/4">
        <div className="mb-4">
          <div className="flex gap-4">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="Buscar tipo de documento..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-2 pl-10 bg-[var(--background)] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-[var(--text-primary)] text-xs"
              />
              <MagnifyingGlassIcon className="w-5 h-5 text-[var(--text-secondary)] absolute left-3 top-1/2 transform -translate-y-1/2" />
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as 'all' | 'active' | 'inactive')}
              className="px-4 py-2 bg-[var(--background)] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-[var(--text-primary)] text-xs"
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
                <th className="p-2 border-b border-r border-[var(--border-color)] last:border-r-0 font-bold text-xs text-left">Nombre</th>
                <th className="p-2 border-b border-r border-[var(--border-color)] last:border-r-0 font-bold text-xs text-center">Estado</th>
                <th className="p-2 border-b border-r border-[var(--border-color)] last:border-r-0 font-bold text-xs text-center">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredDocumentos.map((tipoDocumentoEmpleado: TipoDocumentoEmpleado) => (
                <tr key={tipoDocumentoEmpleado.id} className="hover:bg-[var(--hover-bg)] transition-colors border-b border-[var(--border-color)] last:border-b-0">
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-xs">{tipoDocumentoEmpleado.nombre}</td>
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-center">
                    <span className={`inline-flex items-center px-2 py-0 rounded-full ${
                      tipoDocumentoEmpleado.estado 
                        ? 'bg-green-200 text-[11px] text-green-800' 
                        : 'bg-red-200 text-[11px] text-red-800'
                    }`}>
                      {tipoDocumentoEmpleado.estado ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td className="px-2 py-1 text-center">
                    <div className="flex justify-center gap-2">
                      <Button
                        variant="primary"
                        light
                        onClick={() => handleEdit(tipoDocumentoEmpleado)}
                        disabled={isDeleting}
                        className="p-1.5 rounded-lg transition-colors duration-200"
                      >
                        <PencilSquareIcon className="w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredDocumentos.length === 0 && (
                <tr>
                  <td colSpan={3} className="p-2 border-2 border-[var(--border-color)] text-center">
                    <div className="flex flex-col items-center justify-center gap-2 py-4">
                      <DocumentTextIcon className="w-8 h-8 text-[var(--text-secondary)] opacity-50" />
                      <p className="text-xs text-[var(--text-secondary)]">No se encontraron documentos</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={selectedTipoDocumentoEmpleado ? 'Editar Tipo de Documento' : 'Nuevo Tipo de Documento'}
        size="md"
      >
        <TipoDocumentoEmpleadoForm
          tipoDocumentoEmpleado={selectedTipoDocumentoEmpleado}
          onClose={handleCloseModal}
        />
      </Modal>
    </div>
  );
} 