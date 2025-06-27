import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getCookie } from '@/lib/client-cookies';
import {
  DocumentoInputSchema
} from '../app/(dashboard)/documento/schemas/documento.schema';

const LIST_DOCUMENTOS = `
  query listVDocumentos {
    listVDocumentos {
      id
      nombre
      estado
    }
  }
`;

const CREATE_DOCUMENTO = `
  mutation addVDocumento($data: VDocumentoInput!) {
    addVDocumento(data: $data) {
      id
      nombre
      estado
    }
  }
`;

const UPDATE_DOCUMENTO = `
  mutation updateVDocumento($id: ID!, $data: VDocumentoInput!) {
    updateVDocumento(id: $id, data: $data) {
      id
      nombre
      estado
    }
  }
`;

const DELETE_DOCUMENTO = `
  mutation deleteVDocumento($id: ID!) {
    deleteVDocumento(id: $id) {
      success
      message
    }
  }
`;

export const useDocumento = () => {
  const queryClient = useQueryClient();

  const { data: documentos = [], isLoading, error } = useQuery({
    queryKey: ['documentos'],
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
            query: LIST_DOCUMENTOS
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.listVDocumentos;
      } catch (error) {
        console.error('Error al cargar documentos:', error);
        toast.error('Error al cargar la lista de documentos');
        throw error;
      }
    }
  });

  const createDocumentoMutation = useMutation({
    mutationFn: async (data: DocumentoInputSchema) => {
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
            query: CREATE_DOCUMENTO,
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

        return result.data.createDocumento;
      } catch (error) {
        console.error('Error al crear documento:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documentos'] });
      toast.success('Documento creado exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al crear documento');
    }
  });

  const updateDocumentoMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: DocumentoInputSchema }) => {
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
            query: UPDATE_DOCUMENTO,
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

        return result.data.updateDocumento;
      } catch (error) {
        console.error('Error al actualizar documento:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documentos'] });
      toast.success('Documento actualizado exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al actualizar documento');
    }
  });

  const deleteDocumentoMutation = useMutation({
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
            query: DELETE_DOCUMENTO,
            variables: { id }
          })
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error('Error response:', errorText);
          throw new Error(`Error HTTP: ${response.status}`);
        }

        const result = await response.json();
        console.log('Delete response:', result);
        
        if (result.errors) {
          console.error('GraphQL errors:', result.errors);
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        if (!result.data) {
          console.error('No data in response:', result);
          throw new Error('La respuesta del servidor no contiene datos');
        }

        if (!result.data.deleteVDocumento) {
          console.error('Invalid response structure:', result.data);
          throw new Error('La estructura de la respuesta del servidor es inválida');
        }

        const deleteResult = result.data.deleteVDocumento;
        
        if (deleteResult.success === false) {
          throw new Error(deleteResult.message || 'No se pudo eliminar el documento');
        }

        return deleteResult;
      } catch (error) {
        console.error('Error completo al eliminar documento:', error);
        if (error instanceof Error) {
          throw new Error(`Error al eliminar documento: ${error.message}`);
        }
        throw new Error('Error desconocido al eliminar el documento');
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documentos'] });
      toast.success('Documento eliminado exitosamente');
    },
    onError: (error) => {
      const errorMessage = error instanceof Error ? error.message : 'Error al eliminar documento';
      console.error('Error en onError:', error);
      toast.error(errorMessage);
    }
  });

  return {
    documentos,
    isLoading,
    error,
    createDocumento: createDocumentoMutation.mutate,
    updateDocumento: updateDocumentoMutation.mutate,
    deleteDocumento: deleteDocumentoMutation.mutate,
    isCreating: createDocumentoMutation.isPending,
    isUpdating: updateDocumentoMutation.isPending,
    isDeleting: deleteDocumentoMutation.isPending,
  };
}; 