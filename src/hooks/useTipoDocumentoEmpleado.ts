import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  tipoDocumentoEmpleadoInputSchema,
  TipoDocumentoEmpleadoInputSchema,
  tipoDocumentoEmpleadoErrorMessages
} from '../app/(dashboard)/tipo-documento-empleado/schemas/tipo-documento-empleado.schema';

const LIST_TIPOS_DOCUMENTO_EMPLEADO = `
  query listVTipoDocumentoEmpleados {
    listVTipoDocumentoEmpleados {
      id
      nombre
      estado
    }
  }
`;

const CREATE_TIPO_DOCUMENTO_EMPLEADO = `
  mutation addVTipoDocumentoEmpleado($data: VTipoDocumentoEmpleadoInput!) {
    addVTipoDocumentoEmpleado(data: $data) {
      id
      nombre
      estado
    }
  }
`;

const UPDATE_TIPO_DOCUMENTO_EMPLEADO = `
  mutation updateVTipoDocumentoEmpleado($id: ID!, $data: VTipoDocumentoEmpleadoInput!) {
    updateVTipoDocumentoEmpleado(id: $id, data: $data) {
      id
      nombre
      estado
    }
  }
`;

const DELETE_TIPO_DOCUMENTO_EMPLEADO = `
  mutation deleteVTipoDocumentoEmpleado($id: ID!) {
    deleteVTipoDocumentoEmpleado(id: $id) {
      success
      message
    }
  }
`;

export const useTipoDocumentoEmpleado = () => {
  const queryClient = useQueryClient();

  const validateInput = (input: unknown): input is TipoDocumentoEmpleadoInputSchema => {
    try {
      tipoDocumentoEmpleadoInputSchema.parse(input);
      return true;
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error(tipoDocumentoEmpleadoErrorMessages.invalidInput);
      }
      return false;
    }
  };

  const { data: tiposDocumentoEmpleado = [], isLoading, error } = useQuery({
    queryKey: ['TiposDocumentoEmpleado'],
    queryFn: async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
          },
          body: JSON.stringify({
            query: LIST_TIPOS_DOCUMENTO_EMPLEADO
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.listVTipoDocumentoEmpleados;
      } catch (error) {
        console.error('Error al cargar tipos de documento de empleado:', error);
        toast.error('Error al cargar la lista de tipos de documento de empleado');
        throw error;
      }
    },
  });

  const createTipoDocumentoEmpleadoMutation = useMutation({
    mutationFn: async (input: TipoDocumentoEmpleadoInputSchema) => {
      if (!validateInput(input)) {
        throw new Error(tipoDocumentoEmpleadoErrorMessages.invalidInput);
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: JSON.stringify({
          query: CREATE_TIPO_DOCUMENTO_EMPLEADO,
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

      return result.data.addVTipoDocumentoEmpleado;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['TiposDocumentoEmpleado'] });
      toast.success('Tipo de documento de empleado creado exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : tipoDocumentoEmpleadoErrorMessages.unknownError);
    },
  });

  const updateTipoDocumentoEmpleadoMutation = useMutation({
    mutationFn: async ({ id, input }: { id: string; input: TipoDocumentoEmpleadoInputSchema }) => {
      if (!validateInput(input)) {
        throw new Error(tipoDocumentoEmpleadoErrorMessages.invalidInput);
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: JSON.stringify({
          query: UPDATE_TIPO_DOCUMENTO_EMPLEADO,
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

      return result.data.updateVTipoDocumentoEmpleado;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['TiposDocumentoEmpleado'] });
      toast.success('Tipo de documento de empleado actualizado exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : tipoDocumentoEmpleadoErrorMessages.unknownError);
    },
  });

  const deleteTipoDocumentoEmpleadoMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: JSON.stringify({
          query: DELETE_TIPO_DOCUMENTO_EMPLEADO,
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

      if (!result.data.deleteVTipoDocumentoEmpleado.success) {
        throw new Error(result.data.deleteVTipoDocumentoEmpleado.message);
      }

      return result.data.deleteVTipoDocumentoEmpleado;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['TiposDocumentoEmpleado'] });
      toast.success('Tipo de documento de empleado eliminado exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : tipoDocumentoEmpleadoErrorMessages.unknownError);
    },
  });

  return {
    tiposDocumentoEmpleado,
    isLoading,
    error,
    createTipoDocumentoEmpleado: createTipoDocumentoEmpleadoMutation.mutate,
    updateTipoDocumentoEmpleado: updateTipoDocumentoEmpleadoMutation.mutate,
    deleteTipoDocumentoEmpleado: deleteTipoDocumentoEmpleadoMutation.mutate,
    isCreating: createTipoDocumentoEmpleadoMutation.isPending,
    isUpdating: updateTipoDocumentoEmpleadoMutation.isPending,
    isDeleting: deleteTipoDocumentoEmpleadoMutation.isPending,
  };
}; 