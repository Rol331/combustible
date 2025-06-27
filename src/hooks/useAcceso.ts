import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  accesoInputSchema,
  AccesoInputSchema,
  accesoErrorMessages
} from '../app/(dashboard)/acceso/schemas/acceso.schema';

const LIST_ACCESOS = `
  query listVAccesos {
    listVAccesos {
      id
      ruta
      grupo_id {
        id
        nombre
        orden
      }
      nombre
      tipo
      parent_id
      orden
      icono
      estado
    }
  }
`;

const CREATE_ACCESO = `
  mutation addVAcceso($data: VAccesoInput!) {
    addVAcceso(data: $data) {
      id
      ruta
      grupo_id
      nombre
      tipo
      parent_id
      orden
      icono
      estado
    }
  }
`;

const UPDATE_ACCESO = `
  mutation updateVAcceso($id: ID!, $data: VAccesoInput!) {
    updateVAcceso(id: $id, data: $data) {
      id
      ruta
      grupo_id
      nombre
      tipo
      parent_id
      orden
      icono
      estado
    }
  }
`;

const DELETE_ACCESO = `
  mutation deleteVAcceso($id: ID!) {
    deleteVAcceso(id: $id) {
      success
      message
    }
  }
`;

export const useAcceso = () => {
  const queryClient = useQueryClient();

  const validateInput = (input: unknown): input is AccesoInputSchema => {
    try {
      accesoInputSchema.parse(input);
      return true;
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error(accesoErrorMessages.invalidInput);
      }
      return false;
    }
  };

  const { data: accesos = [], isLoading: isLoadingAccesos, error: errorAccesos } = useQuery({
    queryKey: ['Accesos'],
    queryFn: async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
          },
          body: JSON.stringify({
            query: LIST_ACCESOS
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.listVAccesos;
      } catch (error) {
        console.error('Error al cargar grupos de accesos:', error);
        toast.error('Error al cargar la lista de accesos');
        throw error;
      }
    },
  });

  const createAccesoMutation = useMutation({
    mutationFn: async (input: AccesoInputSchema) => {
      if (!validateInput(input)) {
        throw new Error(accesoErrorMessages.invalidInput);
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: JSON.stringify({
          query: CREATE_ACCESO,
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

      return result.data.addVAcceso;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['Accesos'] });
      toast.success('Acceso creado exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : accesoErrorMessages.unknownError);
    },
  });

  const updateAccesoMutation = useMutation({
    mutationFn: async ({ id, input }: { id: string; input: AccesoInputSchema }) => {
      if (!validateInput(input)) {
        throw new Error(accesoErrorMessages.invalidInput);
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: JSON.stringify({
          query: UPDATE_ACCESO,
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

      return result.data.updateVAcceso;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['Accesos'] });
      toast.success('Acceso actualizado exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : accesoErrorMessages.unknownError);
    },
  });

  const deleteAccesoMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: JSON.stringify({
          query: DELETE_ACCESO,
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

      if (!result.data.deleteVAcceso.success) {
        throw new Error(result.data.deleteVAcceso.message);
      }

      return result.data.deleteVAcceso;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['Accesos'] });
      toast.success('Acceso eliminado exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : accesoErrorMessages.unknownError);
    },
  });

  return {
    accesos,
    isLoading: isLoadingAccesos,
    error: errorAccesos,
    createAcceso: createAccesoMutation.mutate,
    updateAcceso: updateAccesoMutation.mutate,
    deleteAcceso: deleteAccesoMutation.mutate,
    isCreating: createAccesoMutation.isPending,
    isUpdating: updateAccesoMutation.isPending,
    isDeleting: deleteAccesoMutation.isPending,
  };
}; 