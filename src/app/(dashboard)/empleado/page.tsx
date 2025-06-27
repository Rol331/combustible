'use client';

import { useState } from 'react';
import { useEmpleado } from '@/hooks/useEmpleado';
import Button from '@/components/ui/button';
import { PencilSquareIcon, PlusIcon, UserGroupIcon, XCircleIcon, CheckCircleIcon } from '@heroicons/react/24/outline';
import { Empleado } from '@/types/empleado.types';
import { EmpleadoForm } from './components/empleado-form';
import Modal from '@/components/ui/Modal';
// import { useModal } from '@/context/ModalContext';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Input from '@/components/ui/input';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { DocumentTextIcon } from '@heroicons/react/24/outline';
import { StatBadge } from '@/components/ui/StatBadge';

export default function EmpleadoPage() {
  const { 
    empleados, 
    isLoading, 
    // deleteEmpleado,
    isDeleting,
    isCreating,
    isUpdating
  } = useEmpleado();
  const [selectedEmpleado, setSelectedEmpleado] = useState<Empleado | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  // const { openModal } = useModal();

  const handleEdit = (empleado: Empleado) => {
    setSelectedEmpleado(empleado);
    setIsModalOpen(true);
  };

  // const handleDelete = async (id: string, nombres: string) => {
  //   openModal({
  //     type: "warning",
  //     message: `¿Eliminar empleado ${nombres}?`,
  //     description: "Esta acción no se puede deshacer. ¿Está seguro que desea eliminar este empleado?",
  //     confirmText: "Eliminar",
  //     cancelText: "Cancelar",
  //     onConfirm: async () => {
  //       try {
  //         await deleteEmpleado(id);
  //       } catch (error) {
  //         console.error('Error al eliminar:', error);
  //       }
  //     }
  //   });
  // };

  const handleCloseModal = () => {
    setSelectedEmpleado(null);
    setIsModalOpen(false);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center min-h-100">
        <div className="flex flex-col items-center justify-center">
          <LoadingSpinner />
          <p className="mt-4 text-[var(--text-secondary)]">Cargando empleados...</p>
        </div>
      </div>
    );
  }

  const totalEmpleados = empleados.length;
  const empleadosActivos = empleados.filter((e: Empleado) => e.estado).length;
  const empleadosInactivos = empleados.filter((e: Empleado) => !e.estado).length;

  return (
    <div className="space-y-4">
      {/* Encabezado */}
      <div className="flex justify-between">
        <div className="flex items-center gap-1">
          <h1 className="textmd- font-bold text-[var(--text-primary)]">Gestión de Empleados</h1>
        </div>
        <Button 
          variant="primary"
          className="gap-2"
          onClick={() => setIsModalOpen(true)}
          disabled={isDeleting}
        >
          <PlusIcon className="w-5" />
          Agregar Empleado
        </Button>
      </div>

      {/* Badges de Estadísticas */}
      <div className="flex flex-nowrap overflow-x-auto gap-2 pb-2">
        <StatBadge
          title="Total"
          value={totalEmpleados}
          percentage="100%"
          icon={UserGroupIcon}
          iconColor="text-blue-500"
        />
        <StatBadge
          title="Activos"
          value={empleadosActivos}
          percentage={`${((empleadosActivos / totalEmpleados) * 100).toFixed(1)}%`}
          icon={CheckCircleIcon}
          iconColor="text-green-500"
        />
        <StatBadge
          title="Inactivos"
          value={empleadosInactivos}
          percentage={`${((empleadosInactivos / totalEmpleados) * 100).toFixed(1)}%`}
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
                placeholder="Buscar empleado..."
                className="w-full px-4 py-2 pl-10 rounded-lg text-[var(--text-primary)] text-xs"
              />
              <MagnifyingGlassIcon className="w-5 h-5 text-[var(--text-secondary)] absolute left-3 top-1/2 transform -translate-y-1/2" />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto border border-[var(--border-color)] rounded-lg">
          <table className="w-full rounded-lg overflow-hidden">
            <thead>
              <tr>
                <th className="p-2 border-b border-r border-[var(--border-color)] last:border-r-0 font-bold text-xs text-left">DNI</th>
                <th className="p-2 border-b border-r border-[var(--border-color)] last:border-r-0 font-bold text-xs text-left">Nombres</th>
                <th className="p-2 border-b border-r border-[var(--border-color)] last:border-r-0 font-bold text-xs text-left">Apellidos</th>
                <th className="p-2 border-b border-r border-[var(--border-color)] last:border-r-0 font-bold text-xs text-left">Teléfono</th>
                <th className="p-2 border-b border-r border-[var(--border-color)] last:border-r-0 font-bold text-xs text-left">Cargo</th>
                <th className="p-2 border-b border-r border-[var(--border-color)] last:border-r-0 font-bold text-xs text-center">Estado</th>
                <th className="p-2 border-b border-r border-[var(--border-color)] last:border-r-0 font-bold text-xs text-center">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {empleados.map((empleado: Empleado) => (
                <tr key={empleado.id} className="hover:bg-[var(--hover-bg)] transition-colors border-b border-[var(--border-color)] last:border-b-0">
                  <td className="px-2 py-0.5 border-r border-[var(--border-color)] text-xs">{empleado.dni}</td>
                  <td className="px-2 py-0.5 border-r border-[var(--border-color)] text-xs">{empleado.nombres}</td>
                  <td className="px-2 py-0.5 border-r border-[var(--border-color)] text-xs">{empleado.apellidos}</td>
                  <td className="px-2 py-0.5 border-r border-[var(--border-color)] text-xs">{empleado.telefono}</td>
                  <td className="px-2 py-0.5 border-r border-[var(--border-color)] text-xs">
                    {typeof empleado.cargo_id === 'object' ? empleado.cargo_id.nombre : empleado.cargo_id}
                  </td>
                  <td className="px-2 py-0.5 border-r border-[var(--border-color)] text-center">
                    <span className={`inline-flex items-center px-2 py-0 rounded-full ${
                      empleado.estado 
                        ? 'bg-green-200 text-[11px] text-green-800' 
                        : 'bg-red-200 text-[11px] text-red-800'
                    }`}>
                      {empleado.estado ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td className="px-2 py-0.5 text-center">
                    <div className="flex justify-center gap-2">
                      <Button
                        variant="primary"
                        light
                        onClick={() => handleEdit(empleado)}
                        disabled={isDeleting}
                        className="p-1.5 rounded-lg transition-colors duration-200"
                      >
                        <PencilSquareIcon className="w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {empleados.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-2 border-2 border-[var(--border-color)] text-center">
                    <div className="flex flex-col items-center justify-center gap-2 py-4">
                      <DocumentTextIcon className="w-8 h-8 text-[var(--text-secondary)] opacity-50" />
                      <p className="text-xs text-[var(--text-secondary)]">No se encontraron empleados</p>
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
        title={selectedEmpleado ? 'Editar Empleado' : 'Nuevo Empleado'}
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
              form="empleado-form"
              disabled={isCreating || isUpdating}
            >
              {selectedEmpleado ? 'Actualizar' : 'Crear'}
            </Button>
          </div>
        }
      >
        <EmpleadoForm
          empleado={selectedEmpleado}
          onClose={handleCloseModal}
        />
      </Modal>
    </div>
  );
} 