import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getCookie } from '@/lib/client-cookies';
import { VRolUsuarioInput } from '@/types/rol-usuario.types';

const LIST_ROLES_USUARIO = `
  query listVRolUsuarios {
    listVRolUsuarios {
      id
      usuario_id {
        id
        nombres
        apellidos
        dni
      }
      rol_id {
        id
        nombre
        descripcion
      }
    }
  }
`;

const GET_ROL_USUARIO_BY_ID = `
  query getVRolUsuarioById($id: ID!) {
    getVRolUsuarioById(id: $id) {
      id
      usuario_id {
        id
        nombres
        apellidos
        dni
      }
      rol_id {
        id
        nombre
        descripcion
      }
    }
  }
`;

const ADD_ROL_USUARIO = `
  mutation addVRolUsuario($data: VRolUsuarioInput!) {
    addVRolUsuario(data: $data) {
      id
      usuario_id{
        id
        nombres
        apellidos
        dni
      }
      rol_id{
        id
        nombre
        descripcion
      }
    }
  }
`;

const UPDATE_ROL_USUARIO = `
  mutation updateVRolUsuario($id: ID!, $data: VRolUsuarioInput!) {
    updateVRolUsuario(id: $id, data: $data) {
      id
      usuario_id {
        id
        nombres
        apellidos
        dni
      }
      rol_id {
        id
        nombre
        descripcion
      }
    }
  }
`;

const DELETE_ROL_USUARIO = `
  mutation deleteVRolUsuario($id: ID!) {
    deleteVRolUsuario(id: $id) {
      success
      message
    }
  }
`;

export const useRolUsuario = () => {
  const queryClient = useQueryClient();

  const { data: rolesUsuario = [], isLoading, error } = useQuery({
    queryKey: ['roles-usuario'],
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
            query: LIST_ROLES_USUARIO
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.listVRolUsuarios;
      } catch (error) {
        console.error('Error al cargar roles de usuario:', error);
        toast.error('Error al cargar la lista de roles de usuario');
        throw error;
      }
    }
  });

  const createRolUsuarioMutation = useMutation({
    mutationFn: async (data: VRolUsuarioInput) => {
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
            query: ADD_ROL_USUARIO,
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

        return result.data.addVRolUsuario;
      } catch (error) {
        console.error('Error al crear rol de usuario:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles-usuario'] });
      toast.success('Rol de usuario creado exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al crear rol de usuario');
    }
  });

  const updateRolUsuarioMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: VRolUsuarioInput }) => {
      try {
        const token = getCookie('auth_token');
        if (!token) {
          throw new Error('No hay token de autenticación');
        }

        console.log('Enviando actualización:', {
          query: UPDATE_ROL_USUARIO,
          variables: { id, data }
        });

        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            query: UPDATE_ROL_USUARIO,
            variables: { id, data }
          })
        });

        const result = await response.json();
        
        if (!response.ok) {
          console.error('Error en la respuesta:', result);
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        if (result.errors) {
          console.error('Errores GraphQL:', result.errors);
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.updateVRolUsuario;
      } catch (error) {
        console.error('Error al actualizar rol de usuario:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles-usuario'] });
      queryClient.invalidateQueries({ queryKey: ['rol-usuario'] });
      toast.success('Rol de usuario actualizado exitosamente');
    },
    onError: (error) => {
      console.error('Error en la mutación:', error);
      toast.error(error instanceof Error ? error.message : 'Error al actualizar rol de usuario');
    }
  });

  const deleteRolUsuarioMutation = useMutation({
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
            query: DELETE_ROL_USUARIO,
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

        return result.data.deleteVRolUsuario;
      } catch (error) {
        console.error('Error al eliminar rol de usuario:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles-usuario'] });
      toast.success('Rol de usuario eliminado exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al eliminar rol de usuario');
    }
  });

  return {
    rolesUsuario,
    isLoading,
    error,
    createRolUsuario: createRolUsuarioMutation.mutateAsync,
    updateRolUsuario: updateRolUsuarioMutation.mutateAsync,
    deleteRolUsuario: deleteRolUsuarioMutation.mutate,
    isCreating: createRolUsuarioMutation.isPending,
    isUpdating: updateRolUsuarioMutation.isPending,
    isDeleting: deleteRolUsuarioMutation.isPending,
  };
};

export const useRolUsuarioById = (id: string) => {
  return useQuery({
    queryKey: ['rol-usuario', id],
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
            query: GET_ROL_USUARIO_BY_ID,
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

        return result.data.getVRolUsuarioById;
      } catch (error) {
        console.error('Error al cargar rol de usuario:', error);
        toast.error('Error al cargar el rol de usuario');
        throw error;
      }
    },
    enabled: !!id
  });
};