"use client";

import { useState } from "react";
import { useRolPermisoAcceso } from "@/hooks/useRolPermisoAcceso";
import {
  RolPermisoAcceso,
  VRolPermisoAccesoInput,
} from "@/types/rolpermisoacceso.types";
import Modal from "@/components/ui/Modal";
import RolPermisoAccesoForm from "./components/RolPermisoAccesoForm";
import Button from "@/components/ui/button";
import {
  TrashIcon,
  PencilSquareIcon,
  UserPlusIcon,
} from "@heroicons/react/24/outline";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { useModal } from "@/context/ModalContext";

export default function RolPermisoAccesoPage() {
  const {
    rolPermisoAccesos,
    isLoading,
    error,
    createRolPermisoAcceso,
    updateRolPermisoAcceso,
    deleteRolPermisoAcceso,
    isCreating,
    isUpdating,
    isDeleting,
  } = useRolPermisoAcceso();

  const { openModal } = useModal();
  const [selectedRolPermisoAcceso, setSelectedRolPermisoAcceso] =
    useState<RolPermisoAcceso | null>(null);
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
        <p className="text-red-500">
          Error al cargar los roles y permisos de acceso
        </p>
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

  const handleEdit = (rolPermisoAcceso: RolPermisoAcceso) => {
    setSelectedRolPermisoAcceso(rolPermisoAcceso);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    openModal({
      type: "warning",
      message: "¿Eliminar rol y permiso de acceso?",
      description:
        "Esta acción no se puede deshacer. ¿Está seguro que desea eliminar este rol y permiso de acceso?",
      confirmText: "Eliminar",
      cancelText: "Cancelar",
      onConfirm: async () => {
        try {
          await deleteRolPermisoAcceso(id);
        } catch (error) {
          console.error("Error al eliminar:", error);
        }
      },
    });
  };

  const handleSubmit = async (data: VRolPermisoAccesoInput) => {
    try {
      if (selectedRolPermisoAcceso) {
        await updateRolPermisoAcceso({
          id: selectedRolPermisoAcceso.id,
          input: data,
        });
      } else {
        await createRolPermisoAcceso(data);
      }
      setIsModalOpen(false);
      setSelectedRolPermisoAcceso(null);
    } catch (error) {
      console.error("Error:", error);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedRolPermisoAcceso(null);
  };

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-white/70 text-lg font-bold">
          Asignacion de roles y permisos de acceso
        </h1>
        <Button
          variant="primary"
          light
          className="text-white/90 gap-2"
          onClick={() => {
            setSelectedRolPermisoAcceso(null);
            setIsModalOpen(true);
          }}
          disabled={isCreating}
        >
          <UserPlusIcon className="w-5 h-5" />
          {isCreating ? "Creando..." : "Nuevo Rol y Permiso de Acceso"}
        </Button>
      </div>

      <div className="overflow-x-auto bg-[var(--content-bg)] p-6 rounded-lg shadow-lg">
         <table className="min-w-full divide-y divide-white/10">
          <thead>
            <tr>
              <th className="px-4 py-3 text-left text-sm font-semibold text-white/80">
                Acceso ID
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-white/80">
                Permiso ID
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-white/80">
                Rol
              </th>
              <th className="px-4 py-3 text-center text-sm font-semibold text-white/80">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {rolPermisoAccesos.map((rolPermisoAcceso: RolPermisoAcceso) => (
              <tr
                key={rolPermisoAcceso.id}
                className="hover:bg-[var(--hover-bg)] transition-colors"
              >
                <td className="px-4 py-3 text-sm text-white/70">
                  {rolPermisoAcceso.acceso_id}
                </td>
                <td className="px-4 py-3 text-sm text-white/70">
                  {rolPermisoAcceso.permiso_id.nombre}
                </td>
                <td className="px-4 py-3 text-sm text-white/70">
                  {rolPermisoAcceso.rol_nombre}
                </td>
                <td className="px-4 py-3 text-sm text-center">
                  <div className="flex justify-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleEdit(rolPermisoAcceso)}
                      disabled={isUpdating}
                      className="p-1"
                    >
                      <PencilSquareIcon className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleDelete(rolPermisoAcceso.id)}
                      disabled={isDeleting}
                      className="p-1"
                    >
                      <TrashIcon className="w-4 h-4" />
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
        title={
          selectedRolPermisoAcceso
            ? "Editar Rol y Permiso de Acceso"
            : "Nuevo Rol y Permiso de Acceso"
        }
        size="lg"
      >
        <RolPermisoAccesoForm
          rolPermisoAcceso={selectedRolPermisoAcceso || undefined}
          onSubmit={handleSubmit}
          onCancel={handleCloseModal}
          isLoading={isCreating || isUpdating}
        />
      </Modal>
    </div>
  );
}
