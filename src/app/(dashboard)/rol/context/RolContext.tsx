import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { Rol, VRolInput, PermissionsMap } from '@/types/rol.types';
import { useRol } from '@/hooks/useRol';
import { useRolPermissions } from '@/hooks/useRolPermissions';
import { useAcceso } from '@/hooks/useAcceso';
import { useRolPermisoAcceso } from '@/hooks/useRolPermisoAcceso';
import { Acceso } from '@/types/acceso.types';
import { toast } from 'react-hot-toast';
import { useQueryClient } from '@tanstack/react-query';

interface RolContextType {
  roles: Rol[];
  selectedRol: Rol | null;
  selectedRolForPermissions: Rol | null;
  isLoading: boolean;
  isLoadingPermissions: boolean;
  error: Error | null;
  isModalOpen: boolean;
  permissions: PermissionsMap;
  accesosAgrupados: Record<string, Acceso[]>;
  handleRolSelect: (rol: Rol) => Promise<void>;
  handleEdit: (rol: Rol) => void;
  handleDelete: (id: string) => void;
  handleSubmit: (data: VRolInput) => Promise<void>;
  handleCloseModal: () => void;
  updatePermission: (rol: Rol, acceso: Acceso, permiso: string, value: boolean) => Promise<void>;
  openCreateModal: () => void;
  isCreating: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
}

const RolContext = createContext<RolContextType | undefined>(undefined);

export function RolProvider({ children }: { children: React.ReactNode }) {
  const {
    roles,
    isLoading: isLoadingRoles,
    error: errorRoles,
    createRol,
    updateRol,
    deleteRol,
    isCreating,
    isUpdating,
    isDeleting,
  } = useRol();

  const {
    accesos,
    isLoading: isLoadingAccesos,
    error: errorAccesos,
  } = useAcceso();

  const {
    createRolPermisoAcceso,
    deleteRolPermisoAcceso,
  } = useRolPermisoAcceso();

  const [selectedRol, setSelectedRol] = useState<Rol | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedRolForPermissions, setSelectedRolForPermissions] = useState<Rol | null>(null);
  const [permissionsMap, setPermissionsMap] = useState<PermissionsMap>({});

  const {
    permisosRol,
    getPermisoIdByName,
    isLoading: isLoadingPermissions
  } = useRolPermissions(selectedRolForPermissions?.id);

  const queryClient = useQueryClient();

  const accesosAgrupados = useCallback(() => 
    accesos.reduce(
      (acc: Record<string, Acceso[]>, acceso: Acceso) => {
        const grupoId = acceso.grupo_id?.id || 'sin-grupo';
        if (!acc[grupoId]) {
          acc[grupoId] = [];
        }
        acc[grupoId].push(acceso);
        return acc;
      },
      {} as Record<string, Acceso[]>
    ),
    [accesos]
  );

  const handleRolSelect = async (rol: Rol) => {
    setSelectedRolForPermissions(rol);
    // No inicializamos el permissionsMap aquí, ya que se actualizará automáticamente
    // cuando la consulta de permisos se complete
  };

  const handleEdit = (rol: Rol) => {
    setSelectedRol(rol);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteRol(id);
    } catch (error) {
      console.error("Error al eliminar:", error);
    }
  };

  const handleSubmit = async (data: VRolInput) => {
    try {
      if (selectedRol) {
        await updateRol({ id: selectedRol.id, input: data });
      } else {
        await createRol(data);
      }
      setIsModalOpen(false);
      setSelectedRol(null);
    } catch (error) {
      console.error("Error:", error);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedRol(null);
  };

  const openCreateModal = () => {
    setSelectedRol(null);
    setIsModalOpen(true);
  };

  const updatePermission = async (rol: Rol, acceso: Acceso, permiso: string, value: boolean) => {
    try {
      // Obtener el ID del permiso
      const permisoId = getPermisoIdByName(permiso);
      if (!permisoId) {
        toast.error('No se encontró el permiso');
        return;
      }

      // Actualizar optimistamente el estado
      const permisosRol = queryClient.getQueryData(['permisosRol', rol.id]) as Array<{
        id: string;
        acceso_id: string;
        permiso_id: {
          id: string;
          nombre: string;
        };
      }>;
      const newPermisosRol = [...permisosRol];

      // Actualizar el permissionsMap optimistamente
      const newPermissionsMap = { ...permissionsMap };
      if (!newPermissionsMap[acceso.id]) {
        newPermissionsMap[acceso.id] = {
          ver: false,
          crear: false,
          editar: false,
          eliminar: false
        };
      }

      // Actualizar el estado del permiso
      newPermissionsMap[acceso.id][permiso as keyof typeof newPermissionsMap[typeof acceso.id]] = value;

      // Actualizar la caché inmediatamente
      queryClient.setQueryData(['permisosRol', rol.id], newPermisosRol);

      // Realizar la operación en el servidor
      if (value) {
        await createRolPermisoAcceso({
          acceso_id: acceso.id,
          permiso_id: permisoId,
          rol_id: rol.id
        });
        toast.success('Permiso agregado correctamente');
      } else {
        // Buscar el ID del RolPermisoAcceso que corresponde a este acceso y permiso
        const rolPermisoAcceso = permisosRol.find(
          p => p.acceso_id === acceso.id && p.permiso_id.id === permisoId
        );
        
        if (rolPermisoAcceso) {
          await deleteRolPermisoAcceso(rolPermisoAcceso.id);
          toast.success('Permiso eliminado correctamente');
        }
      }

      // Actualizar el estado global
      setPermissionsMap(newPermissionsMap);
    } catch (error) {
      console.error('Error al actualizar permiso:', error);
      toast.error('Error al actualizar el permiso');
      // En caso de error, invalidar la caché para recargar los datos
      queryClient.invalidateQueries({ queryKey: ['permisosRol', rol.id] });
    }
  };

  useEffect(() => {
    if (permisosRol && selectedRolForPermissions) {
      const newPermissionsMap: PermissionsMap = {};
      permisosRol.forEach((permiso: { acceso_id: string; permiso_id: { nombre: string } }) => {
        if (!newPermissionsMap[permiso.acceso_id]) {
          newPermissionsMap[permiso.acceso_id] = {
            ver: false,
            crear: false,
            editar: false,
            eliminar: false
          };
        }
        const permisoName = permiso.permiso_id.nombre.toLowerCase();
        if (permisoName.includes('ver') || permisoName.includes('visualizar') || permisoName.includes('consultar')) {
          newPermissionsMap[permiso.acceso_id].ver = true;
        }
        if (permisoName.includes('crear') || permisoName.includes('insertar') || permisoName.includes('agregar')) {
          newPermissionsMap[permiso.acceso_id].crear = true;
        }
        if (permisoName.includes('editar') || permisoName.includes('modificar') || permisoName.includes('actualizar')) {
          newPermissionsMap[permiso.acceso_id].editar = true;
        }
        if (permisoName.includes('eliminar') || permisoName.includes('borrar') || permisoName.includes('quitar')) {
          newPermissionsMap[permiso.acceso_id].eliminar = true;
        }
      });
      setPermissionsMap(newPermissionsMap);
    }
  }, [permisosRol, selectedRolForPermissions]);

  const value = {
    roles,
    selectedRol,
    selectedRolForPermissions,
    isLoading: isLoadingRoles || isLoadingAccesos,
    isLoadingPermissions,
    error: errorRoles || errorAccesos,
    isModalOpen,
    permissions: permissionsMap,
    accesosAgrupados: accesosAgrupados(),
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
  };

  return (
    <RolContext.Provider value={value}>
      {children}
    </RolContext.Provider>
  );
}

export function useRolContext() {
  const context = useContext(RolContext);
  if (context === undefined) {
    throw new Error('useRolContext must be used within a RolProvider');
  }
  return context;
} 