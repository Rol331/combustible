import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { VRolInput, Rol } from '../types/rol.types';
import { getRoles, saveRoles } from '@/lib/db/indexedDB';
import { useState, useEffect } from 'react';
import { getCookie } from '@/lib/client-cookies';
import { useAuth } from '@/context/AuthContext';

const LIST_ROLES = `
  query listVRoles {
    listVRoles {
      id
      nombre
      descripcion
    }
  }
`;

const CREATE_ROL = `
  mutation addVRol($data: VRolInput!) {
    addVRol(data: $data) {
      id
      nombre
      descripcion
    }
  }
`;

const UPDATE_ROL = `
  mutation updateVRol($id: ID!, $data: VRolInput!) {
    updateVRol(id: $id, data: $data) {
      id
      nombre
      descripcion
    }
  }
`;

const DELETE_ROL = `
  mutation deleteVRol($id: ID!) {
    deleteVRol(id: $id) {
      success
      message
    }
  }
`;

export const useRol = () => {
  const [roles, setRoles] = useState<Rol[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    const loadRoles = async () => {
      if (!isAuthenticated) {
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        
        // Intentar obtener roles de IndexedDB
        let cachedRoles: Rol[] = [];
        try {
          cachedRoles = await getRoles();
        } catch (err) {
          console.warn('Error al obtener roles de IndexedDB:', err);
          // Continuamos con la carga desde la API
        }
        
        // Si hay datos en caché, los usamos
        if (cachedRoles && cachedRoles.length > 0) {
          console.log('Roles cargados desde IndexedDB:', cachedRoles.length);
          setRoles(cachedRoles);
          setIsLoading(false);
          return;
        }

        // Si no hay datos en caché, cargar desde la API
        console.log('Cargando roles desde la API');
        const token = getCookie('auth_token');
        if (!token) {
          setError(new Error('No hay token de autenticación'));
          setIsLoading(false);
          return;
        }
        
        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            query: LIST_ROLES
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        const apiRoles = result.data.listVRoles;
        
        // Guardar en IndexedDB
        try {
          await saveRoles(apiRoles);
          console.log('Roles guardados en IndexedDB:', apiRoles.length);
        } catch (err) {
          console.error('Error al guardar roles en IndexedDB:', err);
          // Continuamos aunque falle el guardado en IndexedDB
        }
        
        setRoles(apiRoles);
      } catch (err) {
        setError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        setIsLoading(false);
      }
    };

    loadRoles();
  }, [isAuthenticated]);

  const createRolMutation = useMutation({
    mutationFn: async (input: VRolInput) => {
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
            query: CREATE_ROL,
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

        return result.data.addVRol;
      } catch (error) {
        console.error('Error al crear rol:', error);
        throw error;
      }
    },
    onSuccess: async (newRol) => {
      try {
        // Obtener los roles actuales de IndexedDB
        let currentRoles: Rol[] = [];
        try {
          currentRoles = await getRoles();
        } catch (err) {
          console.warn('Error al obtener roles de IndexedDB:', err);
          // Usamos el estado local como respaldo
          currentRoles = roles;
        }
        
        // Agregar el nuevo rol
        const updatedRoles = [...currentRoles, newRol];
        
        // Guardar en IndexedDB
        try {
          await saveRoles(updatedRoles);
          console.log('Roles actualizados en IndexedDB después de crear');
        } catch (err) {
          console.error('Error al guardar roles en IndexedDB:', err);
          // Continuamos aunque falle el guardado en IndexedDB
        }
        
        // Actualizar el estado local
        setRoles(updatedRoles);
        
        toast.success('Rol creado exitosamente');
      } catch (error) {
        console.error('Error al actualizar IndexedDB:', error);
        toast.error('Error al actualizar la caché local');
      }
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al crear rol');
    },
  });

  const updateRolMutation = useMutation({
    mutationFn: async ({ id, input }: { id: string; input: VRolInput }) => {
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
            query: UPDATE_ROL,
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

        return result.data.updateVRol;
      } catch (error) {
        console.error('Error al actualizar rol:', error);
        throw error;
      }
    },
    onSuccess: async (updatedRol) => {
      try {
        // Obtener los roles actuales de IndexedDB
        let currentRoles: Rol[] = [];
        try {
          currentRoles = await getRoles();
        } catch (err) {
          console.warn('Error al obtener roles de IndexedDB:', err);
          // Usamos el estado local como respaldo
          currentRoles = roles;
        }
        
        // Actualizar el rol en el array
        const updatedRoles = currentRoles.map(rol => 
          rol.id === updatedRol.id ? updatedRol : rol
        );
        
        // Guardar en IndexedDB
        try {
          await saveRoles(updatedRoles);
          console.log('Roles actualizados en IndexedDB después de actualizar');
        } catch (err) {
          console.error('Error al guardar roles en IndexedDB:', err);
          // Continuamos aunque falle el guardado en IndexedDB
        }
        
        // Actualizar el estado local
        setRoles(updatedRoles);
        
        toast.success('Rol actualizado exitosamente');
      } catch (error) {
        console.error('Error al actualizar IndexedDB:', error);
        toast.error('Error al actualizar la caché local');
      }
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al actualizar rol');
    },
  });

  const deleteRolMutation = useMutation({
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
            query: DELETE_ROL,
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

        if (!result.data.deleteVRol.success) {
          throw new Error(result.data.deleteVRol.message);
        }

        return id;
      } catch (error) {
        console.error('Error al eliminar rol:', error);
        throw error;
      }
    },
    onSuccess: async (deletedId) => {
      try {
        // Obtener los roles actuales de IndexedDB
        let currentRoles: Rol[] = [];
        try {
          currentRoles = await getRoles();
        } catch (err) {
          console.warn('Error al obtener roles de IndexedDB:', err);
          // Usamos el estado local como respaldo
          currentRoles = roles;
        }
        
        // Filtrar el rol eliminado
        const updatedRoles = currentRoles.filter(rol => rol.id !== deletedId);
        
        // Guardar en IndexedDB
        try {
          await saveRoles(updatedRoles);
          console.log('Roles actualizados en IndexedDB después de eliminar');
        } catch (err) {
          console.error('Error al guardar roles en IndexedDB:', err);
          // Continuamos aunque falle el guardado en IndexedDB
        }
        
        // Actualizar el estado local
        setRoles(updatedRoles);
        
        toast.success('Rol eliminado exitosamente');
      } catch (error) {
        console.error('Error al actualizar IndexedDB:', error);
        toast.error('Error al actualizar la caché local');
      }
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al eliminar rol');
    },
  });

  return {
    roles,
    isLoading,
    error,
    createRol: createRolMutation.mutateAsync,
    updateRol: updateRolMutation.mutateAsync,
    deleteRol: deleteRolMutation.mutateAsync,
    isCreating: createRolMutation.isPending,
    isUpdating: updateRolMutation.isPending,
    isDeleting: deleteRolMutation.isPending
  };
}; 