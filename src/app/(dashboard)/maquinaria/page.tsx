"use client";

import { useState, useEffect, useRef } from "react";
import { useMaquinaria } from "@/hooks/useMaquinaria";
import Button from "@/components/ui/button";
import {
  PencilSquareIcon,
  PlusIcon,
  Square3Stack3DIcon,
  XCircleIcon,
  CheckCircleIcon,
  MagnifyingGlassIcon,
  DocumentTextIcon,
  DocumentChartBarIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import { Maquinaria } from "@/types/maquinaria.types";
import { MaquinariaForm } from "./components/maquinaria-form";
import { ReporteForm } from "./components/reporte-form";
import Modal from "@/components/ui/Modal";
import { useModal } from "@/context/ModalContext";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import Input from "@/components/ui/input";
import { StatBadge } from "@/components/ui/StatBadge";

export default function MaquinariaPage() {
  const {
    maquinarias,
    isLoading,
    deleteMaquinaria,
    isDeleting,
    isCreating,
    isUpdating,
  } = useMaquinaria();
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    selectedMaquinaria: Maquinaria | null;
  }>({
    isOpen: false,
    selectedMaquinaria: null,
  });
  const [reporteModalState, setReporteModalState] = useState<{
    isOpen: boolean;
    selectedMaquinaria: Maquinaria | null;
  }>({
    isOpen: false,
    selectedMaquinaria: null,
  });
  const { openModal } = useModal();
  const [searchTerm, setSearchTerm] = useState("");
  const [localMaquinarias, setLocalMaquinarias] = useState<Maquinaria[]>([]);
  const prevMaquinariasRef = useRef<Maquinaria[]>([]);

  // Actualizar el estado local cuando cambien las maquinarias
  useEffect(() => {
    // Verificar si las maquinarias han cambiado realmente
    const hasChanged =
      maquinarias.length !== prevMaquinariasRef.current.length ||
      maquinarias.some(
        (m: Maquinaria, index: number) =>
          m.id !== prevMaquinariasRef.current[index]?.id
      );

    if (hasChanged) {
      setLocalMaquinarias(maquinarias);
      prevMaquinariasRef.current = maquinarias;
    }
  }, [maquinarias]);

  const handleEdit = (maquinaria: Maquinaria) => {
    setModalState({
      isOpen: true,
      selectedMaquinaria: maquinaria,
    });
  };

  const handleDelete = async (id: string, nombre: string) => {
    openModal({
      type: "warning",
      message: `¿Eliminar maquinaria ${nombre}?`,
      description:
        "Esta acción no se puede deshacer. ¿Está seguro que desea eliminar esta maquinaria?",
      confirmText: "Eliminar",
      cancelText: "Cancelar",
      onConfirm: async () => {
        try {
          await deleteMaquinaria(id);
          setLocalMaquinarias((prev) => prev.filter((m) => m.id !== id));
        } catch (error) {
          console.error("Error al eliminar:", error);
        }
      },
    });
  };

  const handleCloseModal = () => {
    setModalState({
      isOpen: false,
      selectedMaquinaria: null,
    });
  };

  const handleCreateSuccess = (newMaquinaria: Maquinaria) => {
    setLocalMaquinarias((prev) => [...prev, newMaquinaria]);
    handleCloseModal();
  };

  const handleUpdateSuccess = (updatedMaquinaria: Maquinaria) => {
    setLocalMaquinarias((prev) =>
      prev.map((m) => (m.id === updatedMaquinaria.id ? updatedMaquinaria : m))
    );
    handleCloseModal();
  };

  const handleReporte = (maquinaria: Maquinaria) => {
    setReporteModalState({
      isOpen: true,
      selectedMaquinaria: maquinaria,
    });
  };

  const handleCloseReporteModal = () => {
    setReporteModalState({
      isOpen: false,
      selectedMaquinaria: null,
    });
  };

  const filteredMaquinarias = localMaquinarias.filter(
    (maquinaria: Maquinaria) => {
      const searchLower = searchTerm.toLowerCase();
      return (
        (maquinaria.codigo?.toLowerCase() || "").includes(searchLower) ||
        (maquinaria.serie?.toLowerCase() || "").includes(searchLower) ||
        (maquinaria.nombre?.toLowerCase() || "").includes(searchLower) ||
        (maquinaria.modelo?.toLowerCase() || "").includes(searchLower) ||
        (maquinaria.placa?.toLowerCase() || "").includes(searchLower)
      );
    }
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner />
      </div>
    );
  }

  const totalMaquinarias = localMaquinarias.length;
  const maquinariasActivas = localMaquinarias.filter((m: Maquinaria) => m.estado).length;
  const maquinariasInactivas = totalMaquinarias - maquinariasActivas;

  return (
    <div className="space-y-4">
      {/* Encabezado */}
      
      
      <div className="flex justify-between">
        <div className="flex items-center gap-1">
          {/* <span className="text-md font-bold text-[var(--text-primary)]">Maquinaria</span> */}
          {/* <span className="text-md font-bold text-[var(--text-primary)]">/</span> */}
          <h1 className="textmd- font-bold text-[var(--text-primary)]">Gestión de Maquinarias</h1>
        </div>
        <Button 
          variant="info"
          className="gap-1 w-full sm:w-auto"
          onClick={() => setModalState({ isOpen: true, selectedMaquinaria: null })}
          disabled={isDeleting}
        >
          <PlusIcon className="w-5" />
          Agregar Maquinaria
        </Button>
      </div>

      {/* Badges de Estadísticas */}
      <div className="flex flex-nowrap overflow-x-auto gap-2 pb-2">
        <StatBadge
          title="Total"
          value={totalMaquinarias}
          percentage="100%"
          icon={Square3Stack3DIcon}
          iconColor="text-blue-500"
        />
        <StatBadge
          title="Activas"
          value={maquinariasActivas}
          percentage={`${((maquinariasActivas / totalMaquinarias) * 100).toFixed(1)}%`}
          icon={CheckCircleIcon}
          iconColor="text-green-500"
        />
        <StatBadge
          title="Inactivas"
          value={maquinariasInactivas}
          percentage={`${((maquinariasInactivas / totalMaquinarias) * 100).toFixed(1)}%`}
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
                placeholder="Buscar maquinaria..."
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
            <thead>
              <tr className="bg-[var(--background-secondary)] border-b border-[var(--border-color)]">
                <th className="px-2 py-2 border-r border-[var(--border-color)] text-center font-bold text-xs">#</th>
                <th className="px-2 py-2 border-r border-[var(--border-color)] text-center font-bold text-xs">Código</th>
                <th className="px-2 py-2 border-r border-[var(--border-color)] text-left font-bold text-xs">Nombre</th>
                <th className="px-2 py-2 border-r border-[var(--border-color)] text-left font-bold text-xs">Serie</th>
                <th className="px-2 py-2 border-r border-[var(--border-color)] text-left font-bold text-xs">Modelo</th>
                <th className="px-2 py-2 border-r border-[var(--border-color)] text-left font-bold text-xs">Año</th>
                <th className="px-2 py-2 border-r border-[var(--border-color)] text-left font-bold text-xs">Año compra</th>
                <th className="px-2 py-2 border-r border-[var(--border-color)] text-left font-bold text-xs">Placa</th>
                <th className="px-2 py-2 border-r border-[var(--border-color)] text-center font-bold text-xs">Estado</th>
                <th className="px-2 py-2 border-r border-[var(--border-color)] text-center font-bold text-xs">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredMaquinarias.map((maquinaria: Maquinaria, index: number) => (
                <tr key={maquinaria.id} className="hover:bg-[var(--hover-bg)] transition-colors border-b border-[var(--border-color)] last:border-b-0">
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-[11px] text-center">{index + 1}</td>
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-[11px] text-center">{maquinaria.codigo}</td>
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-[11px]">{maquinaria.nombre}</td>
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-[11px]">{maquinaria.serie}</td>
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-[11px]">{maquinaria.modelo}</td>
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-[11px]">{maquinaria.year}</td>
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-[11px]">{maquinaria.year_compra}</td>
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-[11px]">{maquinaria.placa}</td>
                  <td className="px-2 py-1 border-r border-[var(--border-color)] text-center">
                    <div className={`inline-flex items-center px-2 py-0 rounded-md ${
                      maquinaria.estado
                        ? "text-green-500 font-semibold text-[11px] text-[var(--text-primary)]"
                        : "text-red-500 font-semibold text-[11px] text-[var(--text-primary)]"
                    }`}>
                      {maquinaria.estado ? "Activo" : "Inactivo"}
                    </div>
                  </td>
                  <td className="px-2 py-1 text-center">
                    <div className="flex justify-center gap-1">
                      <Button
                        variant="info"
                        light
                        onClick={() => handleEdit(maquinaria)}
                        disabled={isDeleting}
                        className="p-1.5 rounded-lg transition-colors duration-200"
                      >
                        <PencilSquareIcon className="w-4" />
                      </Button>
                      <Button
                        variant="secondary"
                        light
                        onClick={() => handleReporte(maquinaria)}
                        disabled={isDeleting}
                        className="p-1.5 rounded-lg transition-colors duration-200"
                      >
                        <DocumentChartBarIcon className="w-4" />
                      </Button>
                      <Button
                        variant="danger"
                        light
                        onClick={() => handleDelete(maquinaria.id, maquinaria.nombre)}
                        disabled={isDeleting}
                        className="p-1.5 rounded-lg transition-colors duration-200 hidden"
                      >
                        <TrashIcon className="w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredMaquinarias.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-4 border-b border-[var(--border-color)] text-center">
                    <div className="flex flex-col items-center justify-center gap-2 py-2">
                      <DocumentTextIcon className="w-6 h-6 text-[var(--text-secondary)] opacity-50" />
                      <p className="text-xs text-[var(--text-secondary)]">No se encontraron maquinarias</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modales */}
      <Modal
        isOpen={modalState.isOpen}
        onClose={handleCloseModal}
        title={modalState.selectedMaquinaria ? "Editar Maquinaria" : "Nueva Maquinaria"}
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
              form="maquinaria-form"
              disabled={isCreating || isUpdating}
            >
              {modalState.selectedMaquinaria ? "Actualizar" : "Crear"}
            </Button>
          </div>
        }
      >
        <MaquinariaForm
          maquinaria={modalState.selectedMaquinaria}
          onClose={handleCloseModal}
          onSuccess={
            modalState.selectedMaquinaria ? handleUpdateSuccess : handleCreateSuccess
          }
        />
      </Modal>

      <Modal
        isOpen={reporteModalState.isOpen}
        onClose={handleCloseReporteModal}
        title="Nuevo reporte de maquinaria"
        size="md"
      >
        <ReporteForm
          maquinaria={reporteModalState.selectedMaquinaria}
          onClose={handleCloseReporteModal}
        />
      </Modal>
    </div>
  );
}
