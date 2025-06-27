import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getCookie } from '@/lib/client-cookies';
import { OrdenTrabajoCompletoInput, VOrdenTrabajoActividadInput, OrdenTrabajoFinalizacionInput, OrdenTrabajoSearchParams, OrdenTrabajoPaginatedResponse } from '@/types/ordentrabajo.types';

const ADD_ORDEN_TRABAJO_COMPLETO = `
  mutation AddOrdenTrabajoCompleto($data: OrdenTrabajoCompletoInput!) {
    addOrdenTrabajoCompleto(data: $data) {
      id
      evento_id
      numero
      tipo_mantenimiento
      usuario_id
      fecha_programacion
      fecha_inicio
      fecha_compra
      fecha_fin
      estado
      requerimiento_id
      horometro
      ubicacion
      descripcion
    }
  }
`;

const LIST_ORDENES_TRABAJO_COMPLETO = `
  query ListOrdenTrabajoCompleto($search: OrdenTrabajoSearch) {
    listOrdenTrabajoCompleto(search: $search) {
      items {
        ordenTrabajo {
          id
          evento_id
          numero
          tipo_mantenimiento
          usuario_id {
            id
            nombres
            apellidos
            dni
          }
          fecha_programacion
          fecha_inicio
          fecha_compra
          fecha_fin
          estado
          requerimiento_id
          horometro
          ubicacion
          descripcion
          observacion_final
          createdAt
          updatedAt
        }
        personal {
          id
          personal_id
          orden_trabajo_id
        }
        actividades {
          id
          orden_trabajo_id
          personal_id
          descripcion
          fecha_plan
          fecha_inicio
          hora_inicio
          fecha_fin
          hora_fin
          estado
        }
        recursos {
          id
          reporte_id
          orden_trabajo_id
          recurso_id
          cantidad
          tipo
          cantidad_recepcion
          cantidad_devolucion
          estado
        }
        evento {
          id
          codigo
          maquinaria_id
          usuario_id
          empleado_id
          estado
          reporte_tipo_id
          descripcion
          horometro
          fecha
          importancia
        }
        archivos {
          id
          orden_trabajo_id
          tipo
          url
        }
        informe{
          id
          codigo
          maquinaria_id
          usuario_id
          descripcion
          estado
          horometro
          fecha
          informe_actividad {
            id
            descripcion
          }
          informe_archivo {
            id
            url
            tipo
          }
        }
      }
      total
      page
      limit
      totalPages
    }
  }
`;

const UPDATE_ORDEN_TRABAJO_ACTIVIDADES = `
  mutation UpsertActividades($data: [VOrdenTrabajoActividadInput!]!) {
    upsertVOrdenTrabajoActividades(data: $data) {
      id
      orden_trabajo_id
      personal_id
      descripcion
      fecha_plan
      fecha_inicio
      hora_inicio
      fecha_fin
      hora_fin
      estado
    }
  }
`;

const FINALIZAR_ORDEN_TRABAJO = `
  mutation FinalizarOrdenTrabajo($data: OrdenTrabajoFinalizacionInput!) {
    finalizarOrdenTrabajo(data: $data) {
      fecha_fin
      estado
      observacion_final
    }
  }
`;

export const useOrdenTrabajo = (searchParams?: OrdenTrabajoSearchParams) => {
  const queryClient = useQueryClient();

  const { data: paginatedResponse, isLoading: isLoadingOrdenesTrabajo, error, isFetching } = useQuery<OrdenTrabajoPaginatedResponse>({
    queryKey: ['ordenes-trabajo', searchParams],
    queryFn: async () => {
      try {
        const token = getCookie('auth_token');
        if (!token) {
          throw new Error('No hay token de autenticación');
        }

        const search = {
          searchTerm: searchParams?.search || '',
          estado: searchParams?.estado || undefined,
          fecha_inicio: searchParams?.fecha_inicio?.toISOString() || undefined,
          fecha_fin: searchParams?.fecha_fin?.toISOString() || undefined,
          tipo_mantenimiento: searchParams?.tipo_mantenimiento || undefined,
          page: searchParams?.page || 1,
          limit: searchParams?.limit || 10
        };

        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            query: LIST_ORDENES_TRABAJO_COMPLETO,
            variables: {
              search
            }
          })
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.errors?.[0]?.message || `HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.listOrdenTrabajoCompleto;
      } catch (error) {
        console.error('Error al cargar órdenes de trabajo:', error);
        toast.error('Error al cargar la lista de órdenes de trabajo');
        throw error;
      }
    },
    enabled: !!searchParams,
    staleTime: 5 * 60 * 1000, // Los datos se consideran frescos por 5 minutos
    gcTime: 30 * 60 * 1000, // Los datos se mantienen en caché por 30 minutos
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchOnReconnect: false,
    placeholderData: (previousData) => previousData,
  });

  const items = paginatedResponse?.items || [];
  const total = paginatedResponse?.total || 0;
  const page = paginatedResponse?.page || 1;
  const limit = paginatedResponse?.limit || 10;
  const totalPages = paginatedResponse?.totalPages || 1;

  const addOrdenTrabajoCompletoMutation = useMutation({
    mutationFn: async (data: OrdenTrabajoCompletoInput) => {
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
            query: ADD_ORDEN_TRABAJO_COMPLETO,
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

        return result.data.addOrdenTrabajoCompleto;
      } catch (error) {
        console.error('Error al crear orden de trabajo:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['programaciones-mantenimiento'] });
      toast.success('Orden de trabajo creada exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al crear la orden de trabajo');
    }
  });

  const updateOrdenTrabajoActividadesMutation = useMutation({
    mutationFn: async (actividades: VOrdenTrabajoActividadInput[]) => {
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
            query: UPDATE_ORDEN_TRABAJO_ACTIVIDADES,
            variables: { data: actividades }
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.upsertVOrdenTrabajoActividades;
      } catch (error) {
        console.error('Error al actualizar actividades:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ordenes-trabajo'] });
      toast.success('Actividades actualizadas exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al actualizar las actividades');
    }
  });

  const finalizarOrdenTrabajoMutation = useMutation({
    mutationFn: async (data: OrdenTrabajoFinalizacionInput) => {
      try {
        const token = getCookie('auth_token');
        if (!token) {
          throw new Error('No hay token de autenticación');
        }

        // Crear FormData para manejar archivos
        const formData = new FormData();
        
        // Primero agregamos la operación
        formData.append('operations', JSON.stringify({
          query: FINALIZAR_ORDEN_TRABAJO,
          variables: {
            data: {
              id: data.id,
              observacion_final: data.observacion_final,
              estado: 'completado',
              recursos: data.recursos,
              archivos: data.archivos.map((archivo) => ({
                orden_trabajo_id: data.id,
                tipo: archivo.tipo
              }))
            }
          }
        }));

        // Luego agregamos el map
        const fileMap: Record<string, string[]> = {};
        data.archivos.forEach((_, i) => {
          fileMap[i] = [`variables.data.archivos.${i}.file`];
        });
        formData.append('map', JSON.stringify(fileMap));

        // Finalmente agregamos los archivos
        for (let i = 0; i < data.archivos.length; i++) {
          const archivo = data.archivos[i];
          if (archivo.file) {
            const fileData = await archivo.file;
            const stream = fileData.createReadStream();
            const chunks = [];
            for await (const chunk of stream) {
              chunks.push(chunk);
            }
            const blob = new Blob(chunks, { type: fileData.mimetype });
            formData.append(i.toString(), blob, fileData.filename);
          }
        }

        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
          body: formData
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.finalizarOrdenTrabajo;
      } catch (error) {
        console.error('Error al finalizar orden de trabajo:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ordenes-trabajo'] });
      toast.success('Orden de trabajo finalizada exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al finalizar la orden de trabajo');
    }
  });

  return {
    ordenesTrabajo: items,
    pagination: {
      total,
      page,
      limit,
      totalPages
    },
    isLoadingOrdenesTrabajo,
    error,
    isFetching,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
    addOrdenTrabajoCompleto: addOrdenTrabajoCompletoMutation.mutateAsync,
    isAddingOrdenTrabajo: addOrdenTrabajoCompletoMutation.isPending,
    updateOrdenTrabajoActividades: updateOrdenTrabajoActividadesMutation.mutateAsync,
    isUpdatingActividades: updateOrdenTrabajoActividadesMutation.isPending,
    finalizarOrdenTrabajo: finalizarOrdenTrabajoMutation.mutateAsync,
    isFinalizandoOrdenTrabajo: finalizarOrdenTrabajoMutation.isPending,
  };
}; 