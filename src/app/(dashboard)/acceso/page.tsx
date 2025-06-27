'use client';

import { useState } from 'react';
import { useAcceso } from '@/hooks/useAcceso';
import { Acceso, VAccesoInput } from '@/types/acceso.types';
import Modal from '@/components/ui/Modal';
import AccesoForm from './components/AccesoForm';
import Button from '@/components/ui/button';
import * as HeroIcons from "@heroicons/react/24/outline";
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { useModal } from '@/context/ModalContext';
import React from 'react';

export default function AccesoPage() {
  const {
    accesos,
    isLoading,
    error,
    createAcceso,
    updateAcceso,
    deleteAcceso,
    isCreating,
    isUpdating,
    isDeleting
  } = useAcceso();

  const { openModal } = useModal();
  const [selectedAcceso, setSelectedAcceso] = useState<Acceso | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <LoadingSpinner />
          <p className="mt-4 text-[var(--text-secondary)]">Cargando accesos...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-6 text-center">
          <svg className="w-12 h-12 text-red-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-red-600 dark:text-red-400 text-lg font-medium mb-2">Error al cargar los accesos</p>
          <p className="text-red-500/80 dark:text-red-400/80 mb-4">Ha ocurrido un error al intentar cargar los datos. Por favor, intente nuevamente.</p>
          <Button 
            variant="primary" 
            onClick={() => window.location.reload()}
            className="gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Reintentar
          </Button>
        </div>
      </div>
    );
  }

  const totalAccesos = accesos.length;
  const accesosActivos = accesos.filter((a: Acceso) => a.estado).length;
  const accesosInactivos = accesos.filter((a: Acceso) => !a.estado).length;

  const handleEdit = (acceso: Acceso) => {
    setSelectedAcceso(acceso);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string, name: string) => {
    openModal({
      type: "warning",
      message: `¿Eliminar acceso ${name}?`,
      description: "Esta acción no se puede deshacer. ¿Está seguro que desea eliminar este acceso?",
      confirmText: "Eliminar",
      cancelText: "Cancelar",
      onConfirm: async () => {
        try {
          await deleteAcceso(id);
        } catch (error) {
          console.error('Error al eliminar:', error);
        }
      }
    });
  };

  const handleSubmit = async (data: VAccesoInput) => {
    try {
      if (selectedAcceso) {
        await updateAcceso({ id: selectedAcceso.id, input: data });
      } else {
        await createAcceso(data);
      }
      setIsModalOpen(false);
      setSelectedAcceso(null);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedAcceso(null);
  };

  // Función auxiliar para organizar los accesos por grupo
  const organizarAccesos = (accesos: Acceso[]) => {
    const accesosPorGrupo: Record<string, Acceso[]> = {};
    
    // Primero, agrupamos por grupo
    accesos.forEach(acceso => {
      const grupoId = acceso.grupo_id?.id || 'sin-grupo';
      if (!accesosPorGrupo[grupoId]) {
        accesosPorGrupo[grupoId] = [];
      }
      accesosPorGrupo[grupoId].push(acceso);
    });

    // Para cada grupo, organizamos la jerarquía
    Object.keys(accesosPorGrupo).forEach(grupoId => {
      const accesosGrupo = accesosPorGrupo[grupoId];
      
      // Primero ordenamos los accesos principales (parent_id = '0')
      accesosGrupo.sort((a, b) => {
        if (a.parent_id === '0' && b.parent_id === '0') {
          return a.orden - b.orden;
        }
        if (a.parent_id === '0') return -1;
        if (b.parent_id === '0') return 1;
        return 0;
      });

      // Luego, para cada acceso principal, agrupamos sus subaccesos
      const accesosOrganizados: Acceso[] = [];
      accesosGrupo.forEach(acceso => {
        if (acceso.parent_id === '0') {
          accesosOrganizados.push(acceso);
          // Agregamos sus subaccesos inmediatamente después
          const subaccesos = accesosGrupo
            .filter(a => a.parent_id === acceso.id)
            .sort((a, b) => a.orden - b.orden);
          accesosOrganizados.push(...subaccesos);
        }
      });

      accesosPorGrupo[grupoId] = accesosOrganizados;
    });

    return accesosPorGrupo;
  };

  const accesosOrganizados = organizarAccesos(accesos);

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center">
        <div>
          <h1 className="text-lg font-bold text-[var(--text-primary)]">Gestión de Accesos</h1>
          <p className="text-[var(--text-secondary)] text-xs">Administra y controla los permisos del sistema</p>
        </div>
        <Button 
          variant="primary"
          className="gap-2"
          onClick={() => {
            setSelectedAcceso(null);
            setIsModalOpen(true);
          }}
          disabled={isCreating}
        >
          <HeroIcons.UserPlusIcon className="w-5" />
          {isCreating ? 'Creando...' : 'Nuevo Acceso'}
        </Button>
      </div>

      {/* Contenido Principal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Columna de Tarjetas */}
        <div className="lg:col-span-9">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {Object.entries(accesosOrganizados).map(([grupoId, accesosGrupo]) => {
              const grupo = accesosGrupo[0]?.grupo_id;
              
              return (
                <div key={grupoId} className="bg-[var(--background)] backdrop-blur-sm rounded-lg shadow-lg shadow-black/4">
                  <div className="flex items-center justify-between p-4 pb-3 border-b border-[var(--border-color)]">
                    <h2 className="text-xs font-semibold text-[var(--text-primary)]">
                      {grupo?.nombre || 'Sin Grupo'}
                    </h2>
                  </div>

                  <div className="p-4">
                    {accesosGrupo.map(acceso => (
                      <div 
                        key={acceso.id} 
                        className={`relative flex items-center justify-between p-1 ${
                          acceso.parent_id && acceso.parent_id !== '0'
                            ? 'ml-8 pl-4 border-l-2 border-[var(--border-color)]' 
                            : ''
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full bg-gray-500/10">
                            {acceso.icono && (
                              <span className="text-[var(--text-secondary)]">
                                {HeroIcons[acceso.icono as keyof typeof HeroIcons] ? (
                                  React.createElement(HeroIcons[acceso.icono as keyof typeof HeroIcons], { className: "w-4 h-4" })
                                ) : (
                                  <HeroIcons.QuestionMarkCircleIcon className="w-4 h-4" />
                                )}
                              </span>
                            )}
                          </div>
                          
                          <div className="flex flex-col">
                            <span className="text-xs font-medium text-[var(--text-primary)]">
                              {acceso.nombre}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                            acceso.estado 
                              ? 'bg-green-500/10 text-green-600 dark:text-green-400' 
                              : 'bg-red-500/10 text-red-600 dark:text-red-400'
                          }`}>
                            {acceso.estado ? 'Activo' : 'Inactivo'}
                          </span>

                          <div className="flex gap-2">
                            <Button
                              variant="primary"
                              light
                              onClick={() => handleEdit(acceso)}
                              disabled={isUpdating}
                              className="p-1.5 rounded-lg hover:bg-[var(--background-secondary)]"
                            >
                              <HeroIcons.PencilSquareIcon className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="danger"
                              light
                              onClick={() => handleDelete(acceso.id, acceso.nombre)}
                              disabled={isDeleting}
                              className="p-1.5 rounded-lg hover:bg-red-500/10"
                            >
                              <HeroIcons.TrashIcon className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Columna de Estadísticas */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          <div className="bg-[var(--background)] backdrop-blur-sm rounded-lg p-4 shadow-lg shadow-black/5">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <p className="text-[var(--text-secondary)] text-sm">Total Accesos</p>
                <div className="flex items-baseline gap-2">
                  <h2 className="text-2xl font-bold text-[var(--text-primary)]">{totalAccesos}</h2>
                  <span className="text-[var(--text-secondary)] text-sm">100%</span>
                </div>
              </div>
              <div className="p-3 bg-gray-500/8 rounded-lg">
                <HeroIcons.UserGroupIcon className="w-6 text-blue-500" />
              </div>
            </div>
          </div>

          <div className="bg-[var(--background)] backdrop-blur-sm rounded-lg p-4 shadow-lg shadow-black/5">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <p className="text-[var(--text-secondary)] text-sm">Accesos Activos</p>
                <div className="flex items-baseline gap-2">
                  <h2 className="text-2xl font-bold text-[var(--text-primary)]">{accesosActivos}</h2>
                  <span className="text-green-500 text-sm">{((accesosActivos / totalAccesos) * 100).toFixed(1)}%</span>
                </div>
              </div>
              <div className="p-3 bg-gray-500/8 rounded-lg">
                <HeroIcons.CheckCircleIcon className="w-6 text-green-500" />
              </div>
            </div>
          </div>

          <div className="bg-[var(--background)] backdrop-blur-sm rounded-lg p-4 shadow-lg shadow-black/5">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <p className="text-[var(--text-secondary)] text-sm">Accesos Inactivos</p>
                <div className="flex items-baseline gap-2">
                  <h2 className="text-2xl font-bold text-[var(--text-primary)]">{accesosInactivos}</h2>
                  <span className="text-red-500 text-sm">{((accesosInactivos / totalAccesos) * 100).toFixed(1)}%</span>
                </div>
              </div>
              <div className="p-3 bg-gray-500/8 rounded-lg">
                <HeroIcons.XCircleIcon className="w-6 text-red-500" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={selectedAcceso ? 'Editar Acceso' : 'Nuevo Acceso'}
        size="lg"
      >
        <AccesoForm
          acceso={selectedAcceso || undefined}
          onSubmit={handleSubmit}
          onCancel={handleCloseModal}
          isLoading={isCreating || isUpdating}
        />
      </Modal>
    </div>
  );
} 