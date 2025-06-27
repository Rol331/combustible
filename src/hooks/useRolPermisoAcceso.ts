import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { VRolPermisoAccesoInput } from '../types/rolpermisoacceso.types';
import { getCookie } from '@/lib/client-cookies';

const LIST_ROL_PERMISO_ACCESOS = `
  query listVRolPermisoAccesos {
    listVRolPermisoAccesos {
      id
      rol_id
      permiso_id
      acceso_id
    }
  }
`;

const CREATE_ROL_PERMISO_ACCESO = `
  mutation addVRolPermisoAcceso($data: VRolPermisoAccesoInput!) {
    addVRolPermisoAcceso(data: $data) {
      id
      rol_id
      permiso_id
      acceso_id
    }
  }
`;

const UPDATE_ROL_PERMISO_ACCESO = `
  mutation updateVRolPermisoAcceso($id: ID!, $data: VRolPermisoAccesoInput!) {
    updateVRolPermisoAcceso(id: $id, data: $data) {
      id
      rol_id
      permiso_id
      acceso_id
    }
  }
`;

const DELETE_ROL_PERMISO_ACCESO = `
  mutation deleteVRolPermisoAcceso($id: ID!) {
    deleteVRolPermisoAcceso(id: $id) {
      success
      message
    }
  }
`;

export const useRolPermisoAcceso = () => {
  const queryClient = useQueryClient();

  const { data: rolPermisoAccesos = [], isLoading, error } = useQuery({
    queryKey: ['RolPermisoAccesos'],
    queryFn: async () => {
      try {
        const token = getCookie('auth_token');
        if (!token) {
          throw new Error('No hay token de autenticación');
        }

        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            query: LIST_ROL_PERMISO_ACCESOS
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.listVRolPermisoAccesos;
      } catch (error) {
        console.error('Error al cargar rol permiso accesos:', error);
        toast.error('Error al cargar la lista de rol permiso accesos');
        throw error;
      }
    }
  });

  const createRolPermisoAccesoMutation = useMutation({
    mutationFn: async (input: VRolPermisoAccesoInput) => {
      try {
        const token = getCookie('auth_token');
        if (!token) {
          throw new Error('No hay token de autenticación');
        }

        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            query: CREATE_ROL_PERMISO_ACCESO,
            variables: { data: input }
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.addVRolPermisoAcceso;
      } catch (error) {
        console.error('Error al crear rol permiso acceso:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['RolPermisoAccesos'] });
      toast.success('Rol permiso acceso creado exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al crear rol permiso acceso');
    }
  });

  const updateRolPermisoAccesoMutation = useMutation({
    mutationFn: async ({ id, input }: { id: string; input: VRolPermisoAccesoInput }) => {
      try {
        const token = getCookie('auth_token');
        if (!token) {
          throw new Error('No hay token de autenticación');
        }

        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            query: UPDATE_ROL_PERMISO_ACCESO,
            variables: { id, data: input }
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.updateVRolPermisoAcceso;
      } catch (error) {
        console.error('Error al actualizar rol permiso acceso:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['RolPermisoAccesos'] });
      toast.success('Rol permiso acceso actualizado exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al actualizar rol permiso acceso');
    }
  });

  const deleteRolPermisoAccesoMutation = useMutation({
    mutationFn: async (id: string) => {
      try {
        const token = getCookie('auth_token');
        if (!token) {
          throw new Error('No hay token de autenticación');
        }

        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            query: DELETE_ROL_PERMISO_ACCESO,
            variables: { id }
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        if (!result.data.deleteVRolPermisoAcceso.success) {
          throw new Error(result.data.deleteVRolPermisoAcceso.message);
        }

        return result.data.deleteVRolPermisoAcceso;
      } catch (error) {
        console.error('Error al eliminar rol permiso acceso:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['RolPermisoAccesos'] });
      toast.success('Rol permiso acceso eliminado exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al eliminar rol permiso acceso');
    }
  });

  return {
    rolPermisoAccesos,
    isLoading,
    error,
    createRolPermisoAcceso: createRolPermisoAccesoMutation.mutate,
    updateRolPermisoAcceso: updateRolPermisoAccesoMutation.mutate,
    deleteRolPermisoAcceso: deleteRolPermisoAccesoMutation.mutate,
    isCreating: createRolPermisoAccesoMutation.isPending,
    isUpdating: updateRolPermisoAccesoMutation.isPending,
    isDeleting: deleteRolPermisoAccesoMutation.isPending,
  };
}; 