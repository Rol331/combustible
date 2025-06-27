import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getCookie } from '@/lib/client-cookies';
import { MantenimientoMaquinariaInputSchema } from '../app/(dashboard)/mantenimientomaquinaria/schemas/mantenimiento-maquinaria.schema';
import { ProgramacionMantenimiento } from '@/types/mantenimiento-maquinaria.types';

const LIST_MANTENIMIENTOS_MAQUINARIA = `
  query listVMantenimientoMaquinarias {
    listVMantenimientoMaquinarias {
      id
      maquinaria_id {
        id
        codigo
        serie
        nombre
        descripcion
        tipo_id {
          id
          nombre
        }
        tipo_combustible_id {
          id
          nombre
        }
        modelo
        year
        year_compra
        obra_id {
          id
          nombre
        }
        placa
        estado
      }
      empleado_id {
        id
        nombres
        apellidos
      }
      usuario_id {
        id
        nombres
        apellidos
      }
      fecha
      estado
      tipo
    }
  }
`;

const GET_MANTENIMIENTO_COMPLETO = `
  query getMantenimientoCompleto($id: ID!) {
    getMantenimientoCompleto(id: $id) {
      id
      maquinaria_id {
        id
        codigo
        serie
        nombre
        tipo_id {
          id
          nombre
        }
      }
      empleado_id {
        id
        dni
        nombres
        apellidos
      }
      usuario_id {
        id
        nombres
        apellidos
        dni
      }
      programaciones {
        id
        orden
        intervalo
        horometro_ultimo
        descripcion
        horometro_limite
        fecha
        fecha_planificacion
        estado
        recursos {
          id
          recurso_id
          cantidad
          requerimiento_recurso_id
          estado
        }
      }
      fecha
      estado
      tipo
    }
  }
`;

const CREATE_MANTENIMIENTO_MAQUINARIA = `
  mutation addVMantenimientoMaquinaria($data: VMantenimientoMaquinariaInput!) {
    addVMantenimientoMaquinaria(data: $data) {
      id
      maquinaria_id
      empleado_id
      usuario_id
      fecha
      estado
    }
  }
`;

const UPDATE_MANTENIMIENTO_MAQUINARIA = `
  mutation updateVMantenimientoMaquinaria($id: ID!, $data: VMantenimientoMaquinariaInput!) {
    updateVMantenimientoMaquinaria(id: $id, data: $data) {
      id
      maquinaria_id
      empleado_id
      usuario_id
      fecha
    }
  }
`;

const DELETE_MANTENIMIENTO_MAQUINARIA = `
  mutation deleteVMantenimientoMaquinaria($id: ID!) {
    deleteVMantenimientoMaquinaria(id: $id) {
      success
      message
    }
  }
`;

const ADD_PLANIFICACION_MANTENIMIENTO = `
  mutation addVPlanificacionMantenimiento($data: [VPlanificacionMantenimientoInput!]!) {
    addVPlanificacionMantenimiento(data: $data) {
      id
      programacion_id
      maquinaria_id
      empleado_id
      usuario_id
      descripcion
      horometro
      fecha
      estado
    }
  }
`;

const UPDATE_PROGRAMACIONES = `
  mutation updateProgramaciones($data: [VProgramacionMantenimientoInput!]!) {
    updateProgramaciones(data: $data) {
      id
      mantenimiento_maquinaria_id
      usuario_id
      maquinaria_id
      orden
      descripcion
      intervalo
      horometro_ultimo
      horometro_limite
      fecha
      fecha_planificacion
      estado
    }
  }
`;



export const useMantenimientoMaquinaria = () => {
  const queryClient = useQueryClient();

  const { data: mantenimientos = [], isLoading, error } = useQuery({
    queryKey: ['mantenimientos-maquinaria'],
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
            query: LIST_MANTENIMIENTOS_MAQUINARIA
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.listVMantenimientoMaquinarias;
      } catch (error) {
        console.error('Error al cargar mantenimientos de maquinaria:', error);
        toast.error('Error al cargar la lista de mantenimientos de maquinaria');
        throw error;
      }
    }
  });

  const createMantenimientoMaquinariaMutation = useMutation({
    mutationFn: async (formData: { 
      data: MantenimientoMaquinariaInputSchema & {
        programaciones: ProgramacionMantenimiento[];
      };
    }) => {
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
            query: CREATE_MANTENIMIENTO_MAQUINARIA,
            variables: {
              data: {
                maquinaria_id: formData.data.maquinaria_id,
                empleado_id: formData.data.empleado_id,
                usuario_id: formData.data.usuario_id,
                fecha: formData.data.fecha,
                estado: formData.data.estado,
                programaciones: formData.data.programaciones?.map(pm => ({
                  orden: pm.orden,
                  descripcion: pm.descripcion,
                  intervalo: pm.intervalo,
                  horometro_ultimo: pm.horometro_ultimo,
                  horometro_limite: pm.horometro_limite,
                  fecha: pm.fecha,
                  estado: pm.estado,
                  recursos: pm.recursos?.map(recurso => ({
                    recurso_id: recurso.recurso_id,
                    cantidad: recurso.cantidad
                  })) || []
                })) || []
              }
            }
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.addVMantenimientoMaquinaria;
      } catch (error) {
        console.error('Error al crear mantenimiento de maquinaria:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mantenimientos-maquinaria'] });
      toast.success('Mantenimiento de maquinaria creado exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al crear mantenimiento de maquinaria');
    }
  });

  const updateMantenimientoMaquinariaMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: MantenimientoMaquinariaInputSchema & {
      programaciones: ProgramacionMantenimiento[];
    }}) => {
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
            query: UPDATE_MANTENIMIENTO_MAQUINARIA,
            variables: { 
              id, 
              data: {
                ...data,
                programaciones: data.programaciones.map(pm => ({
                  id: pm.id,
                  orden: pm.orden,
                  descripcion: pm.descripcion,
                  intervalo: pm.intervalo,
                  horometro_ultimo: pm.horometro_ultimo,
                  horometro_limite: pm.horometro_limite,
                  fecha: pm.fecha,
                  estado: pm.estado,
                  recursos: pm.recursos?.map(recurso => ({
                    id: recurso.id,
                    recurso_id: recurso.recurso_id,
                    cantidad: recurso.cantidad
                  })) || []
                }))
              }
            }
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.updateVMantenimientoMaquinaria;
      } catch (error) {
        console.error('Error al actualizar mantenimiento de maquinaria:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mantenimientos-maquinaria'] });
      queryClient.invalidateQueries({ queryKey: ['mantenimiento-maquinaria'] });
      toast.success('Mantenimiento de maquinaria actualizado exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al actualizar mantenimiento de maquinaria');
    }
  });

  const deleteMantenimientoMaquinariaMutation = useMutation({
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
            query: DELETE_MANTENIMIENTO_MAQUINARIA,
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

        return result.data.deleteVMantenimientoMaquinaria;
      } catch (error) {
        console.error('Error al eliminar mantenimiento de maquinaria:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mantenimientos-maquinaria'] });
      toast.success('Mantenimiento de maquinaria eliminado exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al eliminar mantenimiento de maquinaria');
    }
  });

  const addPlanificacionMantenimientoMutation = useMutation({
    mutationFn: async (data: {
      programacion_id: string;
      maquinaria_id: string;
      empleado_id: string;
      usuario_id: string;
      descripcion: string;
      horometro: number;
      fecha: Date;
      estado: 'pendiente' | 'proceso' | 'completado';
      recursos: {
        recurso_id: string;
        cantidad: number;
      }[];
    }[]) => {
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
            query: ADD_PLANIFICACION_MANTENIMIENTO,
            variables: {
              data: data.map(item => ({
                ...item,
                recursos: item.recursos.map(recurso => ({
                  recurso_id: recurso.recurso_id,
                  cantidad: recurso.cantidad
                }))
              }))
            }
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.addVPlanificacionMantenimiento;
      } catch (error) {
        console.error('Error al crear planificación de mantenimiento:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mantenimientos-maquinaria'] });
      toast.success('Planificaciones de mantenimiento creadas exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al crear planificaciones de mantenimiento');
    }
  });

  const updateProgramacionesMutation = useMutation({
    mutationFn: async (data: {
      id: string;
      maquinaria_id: string;
      usuario_id: string;
      horometro_ultimo: number;
      fecha_planificacion: Date;
      estado: 'pendiente' | 'proceso' | 'completado';
      recursos: {
        id?: string;
        recurso_id: string;
        cantidad: number;
      }[];
    }[]) => {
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
            query: UPDATE_PROGRAMACIONES,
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

        return result.data.updateProgramaciones;
      } catch (error) {
        console.error('Error al actualizar programaciones de mantenimiento:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mantenimientos-maquinaria'] });
      toast.success('Programaciones de mantenimiento actualizadas exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al actualizar programaciones de mantenimiento');
    }
  });

  return {
    mantenimientos,
    isLoading,
    error,
    createMantenimientoMaquinaria: createMantenimientoMaquinariaMutation.mutateAsync,
    updateMantenimientoMaquinaria: updateMantenimientoMaquinariaMutation.mutateAsync,
    deleteMantenimientoMaquinaria: deleteMantenimientoMaquinariaMutation.mutate,
    addPlanificacionMantenimiento: addPlanificacionMantenimientoMutation.mutateAsync,
    updateProgramaciones: updateProgramacionesMutation.mutateAsync,
    isCreating: createMantenimientoMaquinariaMutation.isPending,
    isUpdating: updateMantenimientoMaquinariaMutation.isPending,
    isDeleting: deleteMantenimientoMaquinariaMutation.isPending,
    isAddingPlanificacion: addPlanificacionMantenimientoMutation.isPending,
    isUpdatingProgramaciones: updateProgramacionesMutation.isPending,
  };
};

export const useMantenimientoMaquinariaById = (id: string) => {
  return useQuery({
    queryKey: ['mantenimiento-maquinaria', id],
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
            query: GET_MANTENIMIENTO_COMPLETO,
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

        return result.data.getMantenimientoCompleto;
      } catch (error) {
        console.error('Error al cargar mantenimiento de maquinaria:', error);
        toast.error('Error al cargar el mantenimiento de maquinaria');
        throw error;
      }
    },
    enabled: !!id
  });
}; 