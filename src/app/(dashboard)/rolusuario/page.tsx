"use client";

import { useState, useMemo, useCallback } from "react";
import { useRolUsuario, useRolUsuarioById } from "@/hooks/useRolUsuario";
import Button from "@/components/ui/button";
import {
  PencilSquareIcon,
  TrashIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  ClockIcon,
  XCircleIcon,
} from "@heroicons/react/24/outline";
import { RolUsuario } from "@/types/rol-usuario.types";
import { RolUsuarioForm } from "./components/rol-usuario-form";
import Modal from "@/components/ui/Modal";
import { useModal } from "@/context/ModalContext";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import Input from "@/components/ui/input";

// Tipos y constantes
type TableHeaderItem = {
  key: string;
  label: string;
  className?: string;
};

const TABLE_HEADERS: TableHeaderItem[] = [
  { key: "usuario", label: "Usuario" },
  { key: "rol", label: "Rol" },
  { key: "acciones", label: "Acciones", className: "text-center" },
];

// Componentes extraídos
const TableHeader = () => (
  <thead>
    <tr className="bg-[var(--card-bg)]">
      {TABLE_HEADERS.map(({ key, label, className }) => (
        <th
          key={key}
          className={`p-2 border-b border-r border-[var(--border-color)] last:border-r-0 font-bold text-xs ${
            key === "acciones" ? "text-center" : "text-left"
          } ${className || ""}`}
        >
          {label}
        </th>
      ))}
    </tr>
  </thead>
);

const ActionButtons = ({
  rolUsuario,
  onEdit,
  onDelete,
  isDeleting,
}: {
  rolUsuario: RolUsuario;
  onEdit: (rolUsuario: RolUsuario) => void;
  onDelete: (id: string) => void;
  isDeleting: boolean;
}) => (
  <div className="flex justify-center gap-2">
    <Button
      variant="primary"
      light
      onClick={() => onEdit(rolUsuario)}
      disabled={isDeleting}
      className="p-1.5 rounded-lg transition-colors duration-200"
    >
      <PencilSquareIcon className="w-4" />
    </Button>
    <Button
      variant="danger"
      light
      onClick={() => onDelete(rolUsuario.id)}
      disabled={isDeleting}
      className="p-1.5 rounded-lg transition-colors duration-200 hidden"
    >
      <TrashIcon className="w-4" />
    </Button>
  </div>
);

const EmptyState = () => (
  <tr>
    <td
      colSpan={3}
      className="p-2 border-2 border-[var(--border-color)] text-center"
    >
      <div className="flex flex-col items-center justify-center gap-2 py-4">
        <MagnifyingGlassIcon className="w-8 h-8 text-[var(--text-secondary)] opacity-50" />
        <p className="text-xs text-[var(--text-secondary)]">
          No se encontraron roles de usuario
        </p>
      </div>
    </td>
  </tr>
);

const StatBadge = ({
  title,
  value,
  percentage,
  icon: Icon,
  iconColor,
}: {
  title: string;
  value: number;
  percentage?: string;
  icon: React.ElementType;
  iconColor: string;
}) => (
  <div className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[var(--background)] shadow-sm whitespace-nowrap">
    <Icon className={`w-4 h-4 ${iconColor}`} />
    <span className="text-xs font-medium text-[var(--text-primary)]">
      {title}: {value}
    </span>
    {percentage && (
      <span className="text-xs text-[var(--text-secondary)]">
        ({percentage})
      </span>
    )}
  </div>
);

export default function RolUsuarioPage() {
  const { rolesUsuario, isLoading, deleteRolUsuario, isDeleting } =
    useRolUsuario();
  const [selectedRolUsuarioId, setSelectedRolUsuarioId] = useState<
    string | null
  >(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const { openModal } = useModal();

  const { data: rolUsuarioCompleto, isLoading: isLoadingRolUsuario } =
    useRolUsuarioById(selectedRolUsuarioId || "");

  const handleEdit = useCallback((rolUsuario: RolUsuario) => {
    setSelectedRolUsuarioId(rolUsuario.id);
    setIsModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setSelectedRolUsuarioId(null);
    setIsModalOpen(false);
  }, []);

  const handleDelete = useCallback(
    async (id: string) => {
      openModal({
        type: "warning",
        message: `¿Eliminar rol de usuario?`,
        description: `Esta acción no se puede deshacer. ¿Está seguro que desea eliminar este rol de usuario?`,
        confirmText: "Eliminar",
        cancelText: "Cancelar",
        onConfirm: async () => {
          try {
            await deleteRolUsuario(id);
          } catch (error) {
            console.error("Error al eliminar:", error);
          }
        },
      });
    },
    [openModal, deleteRolUsuario]
  );

  const filteredRolesUsuario = useMemo(() => {
    return rolesUsuario.filter((rolUsuario: RolUsuario) => {
      const matchesSearch =
        rolUsuario.usuario_id.nombres
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        rolUsuario.usuario_id.apellidos
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        rolUsuario.rol_id.nombre
          .toLowerCase()
          .includes(searchTerm.toLowerCase());

      // Ocultar el rol superadministrador
      const isSuperAdmin = rolUsuario.rol_id.nombre
        .toLowerCase()
        .includes("superadministrador");

      return matchesSearch && !isSuperAdmin;
    });
  }, [rolesUsuario, searchTerm]);

  const stats = useMemo(() => {
    const total = rolesUsuario.length;
    const adminCount = rolesUsuario.filter((r: RolUsuario) =>
      r.rol_id.nombre.toLowerCase().includes("admin")
    ).length;
    const userCount = rolesUsuario.filter((r: RolUsuario) =>
      r.rol_id.nombre.toLowerCase().includes("user")
    ).length;
    const otherCount = total - adminCount - userCount;

    return {
      total,
      adminCount,
      userCount,
      otherCount,
      porcentajeAdmin:
        total > 0 ? ((adminCount / total) * 100).toFixed(1) : "0",
      porcentajeUser: total > 0 ? ((userCount / total) * 100).toFixed(1) : "0",
      porcentajeOther:
        total > 0 ? ((otherCount / total) * 100).toFixed(1) : "0",
    };
  }, [rolesUsuario]);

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
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-1">
          <h1 className="text-md font-bold text-[var(--text-primary)]">
            Asignación de Roles
          </h1>
        </div>
        <Button
          variant="primary"
          className="gap-2 px-4 py-2 text-xs"
          onClick={() => setIsModalOpen(true)}
          disabled={isDeleting}
        >
          <PlusIcon className="w-5" />
          Asignar Rol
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
          title="Administradores"
          value={stats.adminCount}
          percentage={`${stats.porcentajeAdmin}%`}
          icon={CheckCircleIcon}
          iconColor="text-green-500"
        />
        <StatBadge
          title="Usuarios"
          value={stats.userCount}
          percentage={`${stats.porcentajeUser}%`}
          icon={ClockIcon}
          iconColor="text-yellow-500"
        />
        <StatBadge
          title="Otros"
          value={stats.otherCount}
          percentage={`${stats.porcentajeOther}%`}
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
                placeholder="Buscar rol de usuario..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-2 pl-10 rounded-lg text-[var(--text-primary)] text-xs"
              />
              <MagnifyingGlassIcon className="w-5 h-5 text-[var(--text-secondary)] absolute left-3 top-1/2 transform -translate-y-1/2" />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto border border-[var(--border-color)] rounded-lg">
          <table className="w-full rounded-lg overflow-hidden">
            <TableHeader />
            <tbody>
              {filteredRolesUsuario.map((rolUsuario: RolUsuario) => (
                <tr
                  key={rolUsuario.id}
                  className="hover:bg-[var(--hover-bg)] transition-colors border-b border-[var(--border-color)] last:border-b-0"
                >
                  <td className="px-2 py-0.5 border-r border-[var(--border-color)]">
                    <div className="text-xs">
                      {rolUsuario.usuario_id.nombres}{" "}
                      {rolUsuario.usuario_id.apellidos}{" "}
                      <span className="text-[10px] text-[var(--text-secondary)]">
                        ({rolUsuario.usuario_id.dni})
                      </span>
                    </div>
                  </td>
                  <td className="px-2 py-0.5 border-r border-[var(--border-color)] text-xs font-semibold">
                    {rolUsuario.rol_id.nombre}
                  </td>
                  <td className="px-2 py-0.5 text-center">
                    <ActionButtons
                      rolUsuario={rolUsuario}
                      onEdit={handleEdit}
                      onDelete={handleDelete}
                      isDeleting={isDeleting}
                    />
                  </td>
                </tr>
              ))}
              {filteredRolesUsuario.length === 0 && <EmptyState />}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        closeOnEsc={false}
        closeOnClickOutside={false}
        size="sm"
        title={
          selectedRolUsuarioId
            ? "Editar rol de usuario"
            : "Nuevo rol de usuario"
        }
      >
        {isLoadingRolUsuario ? (
          <div className="flex items-center justify-center p-4">
            <LoadingSpinner />
          </div>
        ) : (
          <RolUsuarioForm
            rolUsuario={rolUsuarioCompleto}
            onClose={handleCloseModal}
          />
        )}
      </Modal>
    </div>
  );
}
