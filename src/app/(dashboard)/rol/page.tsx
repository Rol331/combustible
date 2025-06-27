"use client";

import { PlusIcon } from "@heroicons/react/24/outline";
import { useModal } from "@/context/ModalContext";
import { RolProvider, useRolContext } from "./context/RolContext";

import Modal from "@/components/ui/Modal";
import RolForm from "./components/RolForm";
import RolList from "./components/RolList";
import PermisosTable from "./components/PermisosTable";
import Button from "@/components/ui/button";
import LoadingSpinner from "@/components/ui/LoadingSpinner";

function RolPageContent() {
  const {
    roles,
    selectedRol,
    selectedRolForPermissions,
    isLoading,
    error,
    isModalOpen,
    permissions,
    accesosAgrupados,
    handleRolSelect,
    handleEdit,
    handleDelete,
    handleSubmit,
    handleCloseModal,
    updatePermission,
    openCreateModal,
    isCreating,
    isUpdating,
    isDeleting,
    isLoadingPermissions,
  } = useRolContext();

  const { openModal } = useModal();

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
        <p className="text-red-500">Error al cargar los datos</p>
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

  const handleDeleteConfirm = (id: string, name: string) => {
    openModal({
      type: "warning",
      message: `¿Eliminar rol ${name}?`,
      description:
        "Esta acción no se puede deshacer. ¿Está seguro que desea eliminar este rol?",
      confirmText: "Eliminar",
      cancelText: "Cancelar",
      onConfirm: () => handleDelete(id),
    });
  };

  return (
    <div className="h-full overflow-hidden">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-[var(--text-primary)] text-lg font-bold">Roles del sistema</h1>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 lg:grid-cols-1 gap-6 h-[calc(90vh-120px)]">
        <div className="bg-[var(--card-bg)] shadow-xs rounded-lg overflow-hidden flex flex-col">
          <div className="flex justify-between items-center border-b border-[var(--border-color)] p-4">
            <h2 className="text-[var(--text-primary)] text-md font-semibold">Roles</h2>
            <Button
              variant="primary"
              light
              className="text-[var(--text-primary)] gap-2 p-0 bg-[var(--card-bg)]"
              onClick={openCreateModal}
              disabled={isCreating}
            >
              <PlusIcon className="w-5 h-5" />
              {isCreating ? "Creando..." : "Agregar"}
            </Button>
          </div>
          <RolList
            roles={roles}
            selectedRolId={selectedRolForPermissions?.id || null}
            onSelect={handleRolSelect}
            onEdit={handleEdit}
            onDelete={handleDeleteConfirm}
            isUpdating={isUpdating}
            isDeleting={isDeleting}
          />
        </div>

        <div className="bg-[var(--card-bg)] shadow-xs rounded-lg overflow-hidden flex flex-col">
          <div className="flex justify-between items-center p-4 border-b border-[var(--border-color)]">
            <h2 className="text-[var(--text-primary)] text-md font-semibold">
              {selectedRolForPermissions
                ? `Permisos para: ${selectedRolForPermissions.nombre}`
                : "Permisos por accesos"}
            </h2>
          </div>

          {selectedRolForPermissions ? (
            <PermisosTable
              accesosAgrupados={accesosAgrupados}
              permissions={permissions}
              onPermissionChange={(acceso, permiso, value) => 
                updatePermission(selectedRolForPermissions, acceso, permiso, value)
              }
              isLoading={isLoadingPermissions}
            />
          ) : (
            <div className="text-center py-8 text-[var(--text-primary)]">
              Selecciona un rol para asignar permisos
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={selectedRol ? "Editar Rol" : "Nuevo Rol"}
        size="md"
      >
        <RolForm
          rol={selectedRol || undefined}
          onSubmit={handleSubmit}
          onCancel={handleCloseModal}
          isLoading={isCreating || isUpdating}
        />
      </Modal>
    </div>
  );
}

export default function RolPage() {
  return (
    <RolProvider>
      <RolPageContent />
    </RolProvider>
  );
}