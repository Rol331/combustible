'use client';

import { useState } from 'react';
import { useGrupoAcceso } from '@/hooks/useGrupoAcceso';
import { GrupoAcceso, VGrupoAccesoInput } from '@/types/grupoacceso.types';
import Modal from '@/components/ui/Modal';
import GrupoAccesoForm from './components/GrupoAccesoForm';
import Button from '@/components/ui/button';
import { TrashIcon, PencilSquareIcon, UserPlusIcon } from '@heroicons/react/24/outline';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { useModal } from '@/context/ModalContext';

export default function GrupoAccesoPage() {
  const {
    gruposAcceso,
    isLoading,
    error,
    createGrupoAcceso,
    updateGrupoAcceso,
    deleteGrupoAcceso,
    isCreating,
    isUpdating,
    isDeleting
  } = useGrupoAcceso();

  const { openModal } = useModal();
  const [selectedGrupoAcceso, setSelectedGrupoAcceso] = useState<GrupoAcceso | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center p-4">
        <p className="text-red-500">Error al cargar los grupos de acceso</p>
        <Button 
          variant="primary" 
          onClick={() => window.location.reload()}
          className="mt-4"
        >
          Reintentar
        </Button>
      </div>
    );
  }

  const handleEdit = (grupoAcceso: GrupoAcceso) => {
    setSelectedGrupoAcceso(grupoAcceso);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string, name: string) => {
    openModal({
      type: "warning",
      message: `¿Eliminar grupo de acceso ${name}?`,
      description: "Esta acción no se puede deshacer. ¿Está seguro que desea eliminar este grupo de acceso?",
      confirmText: "Eliminar",
      cancelText: "Cancelar",
      onConfirm: async () => {
        try {
          await deleteGrupoAcceso(id);
        } catch (error) {
          console.error('Error al eliminar:', error);
        }
      }
    });
  };

  const handleSubmit = async (data: VGrupoAccesoInput) => {
    try {
      if (selectedGrupoAcceso) {
        await updateGrupoAcceso({ id: selectedGrupoAcceso.id, data });
      } else {
        await createGrupoAcceso(data);
      }
      setIsModalOpen(false);
      setSelectedGrupoAcceso(null);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedGrupoAcceso(null);
  };

  return (
    <div className="mx-auto xl:px-30 lg:px-20 md:px-10 px-0">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-[var(--text-primary)]  text-lg font-bold">Grupos de Accesos</h1>
        <Button 
          variant="primary" 
          className="gap-2"
          onClick={() => {
            setSelectedGrupoAcceso(null);
            setIsModalOpen(true);
          }}
          disabled={isCreating}
        >
          <UserPlusIcon className="w-5 h-5" />
          {isCreating ? 'Creando...' : 'Nuevo Grupo'}
        </Button>
      </div>

      <div className="overflow-x-auto bg-[var(--card-bg)] shadow-xs rounded-lg">
        <table className="min-w-full divide-y divide-white/10">
          <thead>
            <tr>
              <th className="p-3 text-left text-sm font-semibold text-[var(--text-primary)]">Nombre</th>
              <th className="p-3 text-center text-sm font-semibold text-[var(--text-primary)]">Orden</th>
              <th className="p-3 text-end text-sm font-semibold text-[var(--text-primary)]">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {gruposAcceso.map((grupoAcceso: GrupoAcceso) => (
              <tr key={grupoAcceso.id} className="hover:bg-[var(--hover-bg)] transition-colors">
                <td className="p-2 border-t border-[var(--border-color)] text-xs text-[var(--text-primary)]">{grupoAcceso.nombre}</td>
                <td className="p-2 border-t border-[var(--border-color)] text-xs text-[var(--text-primary)] text-center">{grupoAcceso.orden}</td>
                <td className="p-2 border-t border-[var(--border-color)] text-xs text-center">
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="primary"
                      light
                      size="sm"
                      onClick={() => handleEdit(grupoAcceso)}
                      disabled={isUpdating}
                      className='p-1.5'
                    >
                      <PencilSquareIcon className="w-5" />
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleDelete(grupoAcceso.id, grupoAcceso.nombre)}
                      disabled={isDeleting}
                      className='hidden'
                    >
                      <TrashIcon className="w-5" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={selectedGrupoAcceso ? 'Editar Grupo de Acceso' : 'Nuevo Grupo de Acceso'}
        size="lg"
      >
        <GrupoAccesoForm
          grupoAcceso={selectedGrupoAcceso || undefined}
          onSubmit={handleSubmit}
          onCancel={handleCloseModal}
          isLoading={isCreating || isUpdating}
        />
      </Modal>
    </div>
  );
} 