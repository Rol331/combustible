import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  empleadoInputSchema,
  EmpleadoInputSchema,
  empleadoErrorMessages
} from '../app/(dashboard)/empleado/schemas/empleado.schema';
import { VDocumentoEmpleadoInput, VMaquinariaEmpleadoInput } from '@/types/empleado.types';

const LIST_EMPLEADOS = `
  query listVEmpleados {
    listVEmpleados {
      id
      dni
      nombres
      apellidos
      telefono
      contacto
      telefono_secundario
      cargo_id {
        id
        nombre
      }
      estado
    }
  }
`;

const GET_EMPLEADO_BY_ID = `
  query getVEmpleadoById($id: ID!) {
    getVEmpleadoById(id: $id) {
      id
      dni
      nombres
      apellidos
      telefono
      contacto
      telefono_secundario
      cargo_id {
        id
        nombre
      }
      estado
    }
  }
`;

const CREATE_EMPLEADO = `
  mutation addVEmpleado($data: VEmpleadoInput!) {
    addVEmpleado(data: $data) {
      id
      dni
      nombres
      apellidos
      telefono
      contacto
      telefono_secundario
      cargo_id
      estado
    }
  }
`;

const UPDATE_EMPLEADO = `
  mutation updateVEmpleado($id: ID!, $data: VEmpleadoInput!) {
    updateVEmpleado(id: $id, data: $data) {
      id
      dni
      nombres
      apellidos
      telefono
      contacto
      telefono_secundario
      cargo_id
      estado
    }
  }
`;

const DELETE_EMPLEADO = `
  mutation deleteVEmpleado($id: ID!) {
    deleteVEmpleado(id: $id) {
      success
      message
    }
  }
`;

const LIST_CARGOS = `
  query listVCargos {
    listVCargos {
      id
      nombre
    }
  }
`;

const GET_DOCUMENTO_EMPLEADO_BY_EMPLEADO_ID = `
  query getVDocumentoEmpleadoByEmpleadoId($empleado_id: String!) {
    getVDocumentoEmpleadoByEmpleadoId(empleado_id: $empleado_id) {
      id
      empleado_id
      documento_id
      fecha
      estado
      url
    }
  }
`;

const ADD_DOCUMENTO_EMPLEADO = `
  mutation AddDocumentoEmpleado($data: VDocumentoEmpleadoInput!) {
    addVDocumentoEmpleado(data: $data) {
      id
      empleado_id
      documento_id
      fecha
      estado
      url
    }
  }
`;

const UPDATE_DOCUMENTO_EMPLEADO = `
  mutation updateVDocumentoEmpleado($id: ID!, $data: VDocumentoEmpleadoInput!) {
    updateVDocumentoEmpleado(id: $id, data: $data) {
      id
      empleado_id
      documento_id
      fecha
      estado
      url
    }
  }
`;

const GET_MAQUINARIA_EMPLEADO_BY_EMPLEADO_ID = `
  query getVMaquinariaEmpleadoByEmpleadoId($empleado_id: ID!) {
    getVMaquinariaEmpleadoByEmpleadoId(empleado_id: $empleado_id) {
      id
      empleado_id{
        id
        dni
        nombres
        apellidos
      }
      maquinaria_id {
        id
        codigo
        serie
        nombre
        placa
      }
      fecha
      estado
    }
  }
`;

const ADD_MAQUINARIA_EMPLEADO = `
  mutation addVMaquinariaEmpleado($data: VMaquinariaEmpleadoInput!) {
    addVMaquinariaEmpleado(data: $data) {
      id
      empleado_id
      maquinaria_id
      fecha
    }
  }
`;

const DELETE_MAQUINARIA_EMPLEADO = `
  mutation deleteVMaquinariaEmpleado($id: ID!) {
    deleteVMaquinariaEmpleado(id: $id) {
      success
      message
    }
  }
`;

export function useEmpleado(empleadoId?: string) {
  const queryClient = useQueryClient();

  const validateInput = (input: unknown): input is EmpleadoInputSchema => {
    try {
      empleadoInputSchema.parse(input);
      return true;
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error(empleadoErrorMessages.invalidInput);
      }
      return false;
    }
  };

  const { data: empleados = [], isLoading: isLoadingEmpleados, error: errorEmpleados } = useQuery({
    queryKey: ['Empleados'],
    queryFn: async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
          },
          body: JSON.stringify({
            query: LIST_EMPLEADOS
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.listVEmpleados;
      } catch (error) {
        console.error('Error al cargar empleados:', error);
        toast.error('Error al cargar la lista de empleados');
        throw error;
      }
    },
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    refetchOnReconnect: true,
    gcTime: 0
  });

  const { data: empleado, isLoading: isLoadingEmpleado } = useQuery({
    queryKey: ['Empleado', empleadoId],
    queryFn: async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
          },
          body: JSON.stringify({
            query: GET_EMPLEADO_BY_ID,
            variables: { id: empleadoId }
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.getVEmpleadoById;
      } catch (error) {
        console.error('Error al cargar empleado:', error);
        toast.error('Error al cargar el empleado');
        throw error;
      }
    },
    enabled: !!empleadoId
  });

  const { data: cargos = [], isLoading: isLoadingCargos } = useQuery({
    queryKey: ['Cargos'],
    queryFn: async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
          },
          body: JSON.stringify({
            query: LIST_CARGOS
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.listVCargos || [];
      } catch (error) {
        console.error('Error al cargar cargos:', error);
        toast.error('Error al cargar la lista de cargos');
        return [];
      }
    },
  });

  const { data: documentosEmpleado = [], isLoading: isLoadingDocumentos } = useQuery({
    queryKey: ['DocumentosEmpleado', empleadoId],
    queryFn: async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
          },
          body: JSON.stringify({
            query: GET_DOCUMENTO_EMPLEADO_BY_EMPLEADO_ID,
            variables: { empleado_id: empleadoId || "" }
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.getVDocumentoEmpleadoByEmpleadoId;
      } catch (error) {
        console.error('Error al cargar documentos de empleado:', error);
        toast.error('Error al cargar la lista de documentos de empleado');
        throw error;
      }
    },
    enabled: !!empleadoId,
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    refetchOnReconnect: true,
    gcTime: 0
  });

  const { data: maquinariasEmpleado = [], isLoading: isLoadingMaquinarias } = useQuery({
    queryKey: ['MaquinariasEmpleado', empleadoId],
    queryFn: async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
          },
          body: JSON.stringify({
            query: GET_MAQUINARIA_EMPLEADO_BY_EMPLEADO_ID,
            variables: { empleado_id: empleadoId }
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.getVMaquinariaEmpleadoByEmpleadoId;
      } catch (error) {
        console.error('Error al cargar maquinarias del empleado:', error);
        toast.error('Error al cargar las maquinarias del empleado');
        return [];
      }
    },
    enabled: !!empleadoId,
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    refetchOnReconnect: true,
    gcTime: 0
  });

  const createEmpleadoMutation = useMutation({
    mutationFn: async ({ id, input }: { id: string; input: EmpleadoInputSchema }) => {
      if (!validateInput(input)) {
        console.error('Error de validación en los datos de entrada');
        throw new Error(empleadoErrorMessages.invalidInput);
      }

      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
          },
          body: JSON.stringify({
            query: CREATE_EMPLEADO,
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

        return result.data.addVEmpleado;
      } catch (error) {
        console.error('Error en la mutación createEmpleado:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['Empleados'] });
      toast.success('Empleado creado exitosamente');
    },
    onError: (error) => {
      console.error('Error en la creación:', error);
      toast.error(error instanceof Error ? error.message : empleadoErrorMessages.unknownError);
    },
  });

  const updateEmpleadoMutation = useMutation({
    mutationFn: async ({ id, input }: { id: string; input: EmpleadoInputSchema }) => {
      if (!validateInput(input)) {
        console.error('Error de validación en los datos de entrada');
        throw new Error(empleadoErrorMessages.invalidInput);
      }

      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
          },
          body: JSON.stringify({
            query: UPDATE_EMPLEADO,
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

        return result.data.updateVEmpleado;
      } catch (error) {
        console.error('Error en la mutación updateEmpleado:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['Empleados'] });
      queryClient.invalidateQueries({ queryKey: ['Empleado'] });
      toast.success('Empleado actualizado exitosamente');
    },
    onError: (error) => {
      console.error('Error en la actualización:', error);
      toast.error(error instanceof Error ? error.message : empleadoErrorMessages.unknownError);
    },
  });

  const deleteEmpleadoMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: JSON.stringify({
          query: DELETE_EMPLEADO,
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

      if (!result.data.deleteVEmpleado.success) {
        throw new Error(result.data.deleteVEmpleado.message);
      }

      return result.data.deleteVEmpleado;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['Empleados'] });
      toast.success('Empleado eliminado exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : empleadoErrorMessages.unknownError);
    },
  });

  const addDocumentoEmpleadoMutation = useMutation({
    mutationFn: async (input: VDocumentoEmpleadoInput | FormData) => {
      try {
        if (input instanceof FormData) {
          const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
            },
            body: input
          });

          if (!response.ok) {
            const errorText = await response.text();
            console.error('Error response:', errorText);
            throw new Error(`HTTP error! status: ${response.status}`);
          }

          const result = await response.json();

          if (result.errors) {
            console.error('GraphQL errors:', result.errors);
            throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
          }

          if (!result?.data?.addVDocumentoEmpleado) {
            console.error('Error result:', result);
            throw new Error('Error al crear el documento');
          }

          return result.data.addVDocumentoEmpleado;
        }

        const { file, ...data } = input;
        const variables = { 
          data: {
            ...data,
            fecha: data.fecha ? new Date(data.fecha).toISOString() : undefined,
            file: file || undefined
          }
        };

        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
          },
          body: JSON.stringify({
            query: ADD_DOCUMENTO_EMPLEADO,
            variables
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();

        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        if (!result?.data?.addVDocumentoEmpleado) {
          throw new Error('Error al crear el documento');
        }

        return result.data.addVDocumentoEmpleado;
      } catch (error) {
        console.error('Error en addDocumentoEmpleado:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['DocumentosEmpleado'] });
      toast.success('Documento de empleado agregado exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al agregar documento de empleado');
    },
  });

  const updateDocumentoEmpleadoMutation = useMutation({
    mutationFn: async ({ id, input }: { id: string; input: VDocumentoEmpleadoInput | FormData }) => {
      try {
        if (input instanceof FormData) {
          const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
            },
            body: input
          });

          if (!response.ok) {
            const errorText = await response.text();
            console.error('Error response:', errorText);
            throw new Error(`HTTP error! status: ${response.status}`);
          }

          const result = await response.json();

          if (result.errors) {
            console.error('GraphQL errors:', result.errors);
            throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
          }

          if (!result?.data?.updateVDocumentoEmpleado) {
            console.error('Error result:', result);
            throw new Error('Error al actualizar el documento');
          }

          return result.data.updateVDocumentoEmpleado;
        }

        const { file, ...data } = input;
        const variables = { 
          id,
          data: {
            ...data,
            fecha: data.fecha ? new Date(data.fecha).toISOString() : undefined,
            file: file || undefined
          }
        };

        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
          },
          body: JSON.stringify({
            query: UPDATE_DOCUMENTO_EMPLEADO,
            variables
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();

        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        if (!result?.data?.updateVDocumentoEmpleado) {
          throw new Error('Error al actualizar el documento');
        }

        return result.data.updateVDocumentoEmpleado;
      } catch (error) {
        console.error('Error en updateDocumentoEmpleado:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['DocumentosEmpleado'] });
      toast.success('Documento de empleado actualizado exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al actualizar documento de empleado');
    },
  });

  const addMaquinariaEmpleadoMutation = useMutation({
    mutationFn: async (input: VMaquinariaEmpleadoInput) => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
          },
          body: JSON.stringify({
            query: ADD_MAQUINARIA_EMPLEADO,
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

        return result.data.addVMaquinariaEmpleado;
      } catch (error) {
        console.error('Error al asignar maquinaria:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['MaquinariasEmpleado'] });
      toast.success('Maquinaria asignada exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al asignar maquinaria');
    }
  });

  const deleteMaquinariaEmpleadoMutation = useMutation({
    mutationFn: async (id: string) => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
          },
          body: JSON.stringify({
            query: DELETE_MAQUINARIA_EMPLEADO,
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

        if (!result.data.deleteVMaquinariaEmpleado.success) {
          throw new Error(result.data.deleteVMaquinariaEmpleado.message);
        }

        return result.data.deleteVMaquinariaEmpleado;
      } catch (error) {
        console.error('Error al eliminar asignación de maquinaria:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['MaquinariasEmpleado'] });
      toast.success('Asignación de maquinaria eliminada exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al eliminar asignación de maquinaria');
    }
  });

  return {
    empleados,
    empleado,
    cargos,
    documentosEmpleado,
    maquinariasEmpleado,
    isLoading: isLoadingEmpleados,
    isLoadingEmpleado,
    isLoadingCargos,
    isLoadingDocumentos,
    isLoadingMaquinarias,
    error: errorEmpleados,
    createEmpleado: createEmpleadoMutation.mutateAsync,
    updateEmpleado: updateEmpleadoMutation.mutateAsync,
    deleteEmpleado: deleteEmpleadoMutation.mutateAsync,
    isCreating: createEmpleadoMutation.isPending,
    isUpdating: updateEmpleadoMutation.isPending,
    isDeleting: deleteEmpleadoMutation.isPending,
    addDocumentoEmpleado: addDocumentoEmpleadoMutation.mutateAsync,
    isAddingDocumento: addDocumentoEmpleadoMutation.isPending,
    updateDocumentoEmpleado: updateDocumentoEmpleadoMutation.mutateAsync,
    isUpdatingDocumento: updateDocumentoEmpleadoMutation.isPending,
    addMaquinariaEmpleado: addMaquinariaEmpleadoMutation.mutateAsync,
    isAddingMaquinaria: addMaquinariaEmpleadoMutation.isPending,
    deleteMaquinariaEmpleado: deleteMaquinariaEmpleadoMutation.mutateAsync,
    isDeletingMaquinaria: deleteMaquinariaEmpleadoMutation.isPending,
  };
}