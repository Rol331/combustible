import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getCookie } from '@/lib/client-cookies';

interface VGrupoAccesoInput {
  nombre: string;
  orden: number;
}

const LIST_GRUPOS_ACCESO = `
  query ListVGruposAcceso {
    listVGrupoAccesos {
      id
      nombre
      orden
    }
  }
`;

const CREATE_GRUPO_ACCESO = `
  mutation AddVGrupoAcceso($data: VGrupoAccesoInput!) {
    addVGrupoAcceso(data: $data) {
      id
      nombre
      orden
    }
  }
`;

const UPDATE_GRUPO_ACCESO = `
  mutation UpdateVGrupoAcceso($id: ID!, $data: VGrupoAccesoInput!) {
    updateVGrupoAcceso(id: $id, data: $data) {
      id
      nombre
      orden
    }
  }
`;

const DELETE_GRUPO_ACCESO = `
  mutation DeleteVGrupoAcceso($id: ID!) {
    deleteVGrupoAcceso(id: $id) {
      success
      message
    }
  }
`;

export const useGrupoAcceso = () => {
  const queryClient = useQueryClient();

  const { data: gruposAcceso = [], isLoading, error } = useQuery({
    queryKey: ['gruposAcceso'],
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
            query: LIST_GRUPOS_ACCESO
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.listVGrupoAccesos;
      } catch (error) {
        console.error('Error al cargar grupos de acceso:', error);
        toast.error('Error al cargar la lista de grupos de acceso');
        throw error;
      }
    }
  });

  const createGrupoAccesoMutation = useMutation({
    mutationFn: async (data: VGrupoAccesoInput) => {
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
            query: CREATE_GRUPO_ACCESO,
            variables: { data }
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.createGrupoAcceso;
      } catch (error) {
        console.error('Error al crear grupo de acceso:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gruposAcceso'] });
      toast.success('Grupo de acceso creado exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al crear grupo de acceso');
    }
  });

  const updateGrupoAccesoMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: VGrupoAccesoInput }) => {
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
            query: UPDATE_GRUPO_ACCESO,
            variables: { id, data }
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.updateGrupoAcceso;
      } catch (error) {
        console.error('Error al actualizar grupo de acceso:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gruposAcceso'] });
      toast.success('Grupo de acceso actualizado exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al actualizar grupo de acceso');
    }
  });

  const deleteGrupoAccesoMutation = useMutation({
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
            query: DELETE_GRUPO_ACCESO,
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

        if (!result.data.deleteGrupoAcceso.success) {
          throw new Error(result.data.deleteGrupoAcceso.message);
        }

        return result.data.deleteGrupoAcceso;
      } catch (error) {
        console.error('Error al eliminar grupo de acceso:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gruposAcceso'] });
      toast.success('Grupo de acceso eliminado exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al eliminar grupo de acceso');
    }
  });

  return {
    gruposAcceso,
    isLoading,
    error,
    createGrupoAcceso: createGrupoAccesoMutation.mutate,
    updateGrupoAcceso: updateGrupoAccesoMutation.mutate,
    deleteGrupoAcceso: deleteGrupoAccesoMutation.mutate,
    isCreating: createGrupoAccesoMutation.isPending,
    isUpdating: updateGrupoAccesoMutation.isPending,
    isDeleting: deleteGrupoAccesoMutation.isPending,
  };
};