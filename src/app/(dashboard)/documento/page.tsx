'use client';

import { useState } from 'react';
import { useDocumento } from '@/hooks/useDocumento';
import Button from '@/components/ui/button';
import { 
  PencilSquareIcon,
  PlusIcon, 
  MagnifyingGlassIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline';
import { Documento } from '@/types/documento.types';
import { DocumentoForm } from './components/documento-form';
import Modal from '@/components/ui/Modal';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Input from '@/components/ui/input';
import { StatBadge } from '@/components/ui/StatBadge';

export default function DocumentoPage() {
  const { 
    documentos, 
    isLoading, 
    isDeleting,
    isCreating,
    isUpdating
  } = useDocumento();
  const [selectedDocumento, setSelectedDocumento] = useState<Documento | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');

  const handleEdit = (documento: Documento) => {
    setSelectedDocumento(documento);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setSelectedDocumento(null);
    setIsModalOpen(false);
  };

  const filteredDocumentos = documentos.filter((doc: Documento) => {
    const matchesSearch = doc.nombre.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' 
      ? true 
      : filterStatus === 'active' 
        ? doc.estado 
        : !doc.estado;
    return matchesSearch && matchesStatus;
  });

  if (isLoading) {
    return (
      <div className="flex justify-center min-h-100">
        <div className="flex flex-col items-center justify-center">
          <LoadingSpinner />
          <p className="mt-4 text-[var(--text-secondary)]">Cargando documentos...</p>
        </div>
      </div>
    );
  }

  const totalDocumentos = documentos.length;
  const documentosActivos = documentos.filter((d: Documento) => d.estado).length;
  const documentosInactivos = documentos.filter((d: Documento) => !d.estado).length;

  return (
    <div className="space-y-4">
      {/* Encabezado */}
      <div className="flex justify-between">
        <div className="flex items-center gap-1">
          <h1 className="textmd- font-bold text-[var(--text-primary)]">Gestión de Documentos</h1>
        </div>
        <Button 
          variant="primary"
          className="gap-2"
          onClick={() => setIsModalOpen(true)}
          disabled={isDeleting}
        >
          <PlusIcon className="w-5" />
          Agregar Documento
        </Button>
      </div>

      {/* Badges de Estadísticas */}
      <div className="flex flex-nowrap overflow-x-auto gap-2 pb-2">
        <StatBadge
          title="Total"
          value={totalDocumentos}
          percentage="100%"
          icon={DocumentTextIcon}
          iconColor="text-blue-500"
        />
        <StatBadge
          title="Activos"
          value={documentosActivos}
          percentage={`${((documentosActivos / totalDocumentos) * 100).toFixed(1)}%`}
          icon={CheckCircleIcon}
          iconColor="text-green-500"
        />
        <StatBadge
          title="Inactivos"
          value={documentosInactivos}
          percentage={`${((documentosInactivos / totalDocumentos) * 100).toFixed(1)}%`}
          icon={XCircleIcon}
          iconColor="text-red-500"
        />
      </div>

      {/* Contenido Principal */}
      <div className="bg-[var(--background)] backdrop-blur-sm rounded-lg p-4 shadow-lg shadow-black/4">
        <div className="mb-4">
          <div className="flex gap-4">
            <div className="relative flex-1">
              <Input
                type="text"
                placeholder="Buscar documento..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-2 pl-10 rounded-lg text-[var(--text-primary)] text-xs"
              />
              <MagnifyingGlassIcon className="w-5 h-5 text-[var(--text-secondary)] absolute left-3 top-1/2 transform -translate-y-1/2" />
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as 'all' | 'active' | 'inactive')}
              className="px-4 py-2 bg-[var(--background)] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-[var(--text-primary)] text-xs"
            >
              <option value="all">Todos los estados</option>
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
              {filteredDocumentos.map((documento: Documento) => (
                <tr key={documento.id} className="hover:bg-[var(--hover-bg)] transition-colors border-b border-[var(--border-color)] last:border-b-0">
                  <td className="px-2 py-0.5 border-r border-[var(--border-color)] text-xs">{documento.nombre}</td>
                  <td className="px-2 py-0.5 border-r border-[var(--border-color)] text-center">
                    <span className={`inline-flex items-center px-2 py-0 rounded-full ${
                      documento.estado 
                        ? 'bg-green-200 text-[11px] text-green-800' 
                        : 'bg-red-200 text-[11px] text-red-800'
                    }`}>
                      {documento.estado ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td className="px-2 py-0.5 text-center">
                    <div className="flex justify-center gap-2">
                      <Button
                        variant="primary"
                        light
                        onClick={() => handleEdit(documento)}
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
        title={selectedDocumento ? 'Editar Documento' : 'Nuevo Documento'}
        size="md"
        footer={
          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={handleCloseModal}
              disabled={isCreating || isUpdating}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              form="documento-form"
              disabled={isCreating || isUpdating}
            >
              {selectedDocumento ? 'Actualizar' : 'Crear'}
            </Button>
          </div>
        }
      >
        <DocumentoForm
          documento={selectedDocumento}
          onClose={handleCloseModal}
        />
      </Modal>
    </div>
  );
} 