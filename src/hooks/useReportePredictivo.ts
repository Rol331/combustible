import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getCookie } from '@/lib/client-cookies';
import { SearchParams, PaginatedResponse, ReporteMaquinariaCompletoInput } from '@/types/reporte-predictivo.types';
import { useReporteTipos, useSistemaMaquinarias } from './useTipos';

const LIST_REPORTES_PREDICTIVO_COMPLETO = `
  query listReportesPredictivoCompleto($search: ReporteMaquinariaSearch) {
    listReportesPredictivoCompleto(search: $search) {
      items {
        id
        codigo
        tipo
        maquinaria_id {
          id
          codigo
          nombre
          placa
        }
        empleado_id {
          id
          nombres
          apellidos
          dni
        }
        usuario_id {
          id
          nombres
          apellidos
          dni
        }
        estado
        reporte_tipo_id {
          id
          nombre
        }
        descripcion
        horometro
        fecha
        importancia
        sistemas_maquinaria {
          id
          sistema_maquinaria_id
        }
        archivos {
          id
          tipo
          url
        }
        checklist
      }
      total
      page
      limit
      totalPages
    }
  }
`;

const CREATE_REPORTE_PREDICTIVO_COMPLETO = `
  mutation createReporteCompleto($data: ReporteMaquinariaCompletoInput!) {
    createReporteCompleto(data: $data) {
      id
      maquinaria_id
      empleado_id
      usuario_id
      estado
      reporte_tipo_id
      descripcion
      horometro
      fecha
      importancia
    }
  }
`;

const UPDATE_REPORTE_PREDICTIVO_COMPLETO = `
  mutation updateReporteCompleto($data: ReporteMaquinariaCompletoInput!) {
    updateReporteCompleto(data: $data) {
      id
      maquinaria_id
      empleado_id
      usuario_id
      estado
      reporte_tipo_id
      descripcion
      horometro
      fecha
      importancia
    }
  }
`;

const GET_REPORTE_BY_ID = `
  query getReporteById($id: ID!) {
    getReporteById(id: $id) {
      id
      codigo
      tipo
      maquinaria_id {
        id
        codigo
        nombre
        placa
      }
      empleado_id {
        id
        nombres
        apellidos
        dni
      }
      usuario_id {
        id
        nombres
        apellidos
        dni
      }
      estado
      reporte_tipo_id {
        id
        nombre
      }
      descripcion
      horometro
      fecha
      importancia
      sistemas_maquinaria {
        id
        sistema_maquinaria_id
      }
      archivos {
        id
        tipo
        url
      }
      checklist
    }
  }
`;

export const useReportePredictivo = (searchParams?: SearchParams) => {
  const queryClient = useQueryClient();

  const { data: paginatedResponse, isLoading, error, isFetching } = useQuery<PaginatedResponse<ReporteMaquinariaCompletoInput>>({
    queryKey: ['reportes-predictivo', searchParams],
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
          reporte_tipo_id: searchParams?.reporte_tipo_id || undefined,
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
            query: LIST_REPORTES_PREDICTIVO_COMPLETO,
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

        const responseData = result.data.listReportesPredictivoCompleto;
        return {
          data: responseData.items,
          pagination: {
            total: responseData.total,
            page: responseData.page,
            limit: responseData.limit,
            totalPages: responseData.totalPages
          }
        };
      } catch (error) {
        console.error('Error al cargar reportes predictivos:', error);
        toast.error('Error al cargar la lista de reportes predictivos');
        throw error;
      }
    },
    staleTime: 30 * 1000, // 30 segundos
    gcTime: 5 * 60 * 1000, // 5 minutos
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchOnReconnect: false,
    retry: 1,
    retryDelay: 1000,
    placeholderData: (previousData) => previousData,
  });

  const items = paginatedResponse?.data || [];
  const total = paginatedResponse?.pagination?.total || 0;
  const page = paginatedResponse?.pagination?.page || 1;
  const limit = paginatedResponse?.pagination?.limit || 10;
  const totalPages = paginatedResponse?.pagination?.totalPages || 1;

  const updateReporteCompletoMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: ReporteMaquinariaCompletoInput }) => {
      try {
        const token = getCookie('auth_token');
        if (!token) {
          throw new Error('No hay token de autenticación');
        }

        const formData = new FormData();
        formData.append('operations', JSON.stringify({
          query: UPDATE_REPORTE_PREDICTIVO_COMPLETO,
          variables: {
            data: {
              ...data,
              id,
              maquinaria_id: typeof data.maquinaria_id === 'string' ? data.maquinaria_id : data.maquinaria_id?.id,
              empleado_id: typeof data.empleado_id === 'string' ? data.empleado_id : data.empleado_id?.id,
              usuario_id: typeof data.usuario_id === 'string' ? data.usuario_id : data.usuario_id?.id,
              reporte_tipo_id: typeof data.reporte_tipo_id === 'string' ? data.reporte_tipo_id : data.reporte_tipo_id?.id,
              fecha: new Date(data.fecha).toISOString(),
              sistemas_maquinaria: data.sistemas_maquinaria?.map(sistema => ({
                id: sistema.id || undefined,
                sistema_maquinaria_id: sistema.sistema_maquinaria_id,
                descripcion: sistema.descripcion || ''
              })) || [],
              archivos: data.archivos?.map(archivo => ({
                id: archivo.id || undefined,
                tipo: archivo.tipo || (archivo.file ? 'documento' : ''),
                url: archivo.url || undefined,
                file: null
              })) || []
            }
          }
        }));

        formData.append('map', JSON.stringify(
          data.archivos?.reduce((acc, archivo, index) => ({
            ...acc,
            [index]: [`variables.data.archivos.${index}.file`]
          }), {}) || {}
        ));

        const archivosPromises = data.archivos?.map(async (archivo, index) => {
          if (archivo.file) {
            const file = await archivo.file;
            const stream = file.createReadStream();
            const chunks = [];
            for await (const chunk of stream) {
              chunks.push(chunk);
            }
            const blob = new Blob(chunks, { type: file.mimetype });
            formData.append(index.toString(), blob, file.filename);
          }
        }) || [];
        await Promise.all(archivosPromises);

        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
          body: formData
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.errors?.[0]?.message || `HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.updateReporteCompleto;
      } catch (error) {
        console.error('Error al actualizar reporte predictivo completo:', error);
        toast.error('Error al actualizar el reporte predictivo completo');
        throw error;
      }
    },
    onMutate: async ({ id, data }) => {
      // Cancelar cualquier refetch pendiente
      await queryClient.cancelQueries({ queryKey: ['reportes-predictivo'] });

      // Obtener el snapshot del estado anterior
      const previousData = queryClient.getQueryData<PaginatedResponse<ReporteMaquinariaCompletoInput>>(['reportes-predictivo']);

      // Optimisticamente actualizar el caché
      if (previousData) {
        queryClient.setQueryData<PaginatedResponse<ReporteMaquinariaCompletoInput>>(['reportes-predictivo'], {
          ...previousData,
          data: previousData.data.map(item => 
            item.id === id ? { 
              ...item, 
              ...data,
              checklist: data.checklist
            } : item
          )
        });
      }

      return { previousData };
    },
    onError: (error, variables, context) => {
      // Revertir al estado anterior en caso de error
      if (context?.previousData) {
        queryClient.setQueryData(['reportes-predictivo'], context.previousData);
      }
      toast.error(error instanceof Error ? error.message : 'Error al actualizar el reporte predictivo');
    },
    onSuccess: (data, variables) => {
      // Actualizar el caché con los datos más recientes
      queryClient.setQueryData<PaginatedResponse<ReporteMaquinariaCompletoInput>>(['reportes-predictivo'], (old) => {
        if (!old) return old;
        return {
          ...old,
          data: old.data.map(item => 
            item.id === variables.id ? { 
              ...item, 
              ...variables.data,
              checklist: variables.data.checklist
            } : item
          )
        };
      });
      toast.success('Reporte predictivo actualizado exitosamente');
    }
  });

  const createReporteCompletoMutation = useMutation({
    mutationFn: async (data: ReporteMaquinariaCompletoInput) => {
      try {
        const token = getCookie('auth_token');
        if (!token) {
          throw new Error('No hay token de autenticación');
        }

        const formData = new FormData();
        formData.append('operations', JSON.stringify({
          query: CREATE_REPORTE_PREDICTIVO_COMPLETO,
          variables: {
            data: {
              ...data,
              sistemas_maquinaria: data.sistemas_maquinaria || [],
              archivos: data.archivos?.map(archivo => ({
                tipo: archivo.tipo || (archivo.file ? 'documento' : ''),
                file: null
              })) || []
            }
          }
        }));

        formData.append('map', JSON.stringify(
          data.archivos?.reduce((acc, archivo, index) => ({
            ...acc,
            [index]: [`variables.data.archivos.${index}.file`]
          }), {}) || {}
        ));

        const archivosPromises = data.archivos?.map(async (archivo, index) => {
          if (archivo.file) {
            const file = await archivo.file;
            const stream = file.createReadStream();
            const chunks = [];
            for await (const chunk of stream) {
              chunks.push(chunk);
            }
            const blob = new Blob(chunks, { type: file.mimetype });
            formData.append(index.toString(), blob, file.filename);
          }
        }) || [];
        await Promise.all(archivosPromises);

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

        return result.data.createReportePredictivoCompleto;
      } catch (error) {
        console.error('Error al crear reporte predictivo completo:', error);
        throw error;
      }
    },
    onSuccess: () => {
      toast.success('Reporte predictivo creado exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al crear el reporte predictivo');
    }
  });

  // Función para obtener un reporte específico
  const getReporteById = async (id: string) => {
    try {
      // Buscar en la lista actual
      const reporte = items.find(reporte => reporte.id === id);
      if (reporte) return reporte;

      // Si no está en la lista, buscar en el caché
      const cachedData = queryClient.getQueryData<PaginatedResponse<ReporteMaquinariaCompletoInput>>(['reportes-predictivo']);
      if (cachedData?.data) {
        const cachedReporte = cachedData.data.find(r => r.id === id);
        if (cachedReporte) return cachedReporte;
      }

      // Si no está en caché, hacer la consulta al servidor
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
          query: GET_REPORTE_BY_ID,
          variables: { id }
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

      const reporteData = result.data.getReporteById;
      if (!reporteData) {
        throw new Error('No se encontró el reporte');
      }

      return reporteData;
    } catch (error) {
      console.error('Error al obtener el reporte:', error);
      throw error;
    }
  };

  return {
    reportes: items,
    pagination: {
      total,
      page,
      limit,
      totalPages
    },
    isLoading,
    error,
    isFetching,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
    createReporteCompleto: createReporteCompletoMutation.mutateAsync,
    isCreatingCompleto: createReporteCompletoMutation.isPending,
    getReporteById,
    updateReporteCompleto: updateReporteCompletoMutation.mutateAsync,
    isUpdatingCompleto: updateReporteCompletoMutation.isPending,
  };
};

export { useReporteTipos, useSistemaMaquinarias }; 