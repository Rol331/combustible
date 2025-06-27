import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getCookie } from '@/lib/client-cookies';
import { SearchParams, PaginatedResponse, ReporteMaquinariaCompletoInput } from '@/types/reporte-maquinaria.types';
import { useReporteTipos, useSistemaMaquinarias } from './useTipos';

const LIST_REPORTES_MAQUINARIA_COMPLETO = `
  query ListReporteMaquinariaCompleto($search: ReporteMaquinariaSearch) {
    listReporteMaquinariaCompleto(search: $search) {
      items {
        id
        codigo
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
        orden_trabajo_completo{
          ordenTrabajo {
            id
            evento_id
            numero
            tipo_mantenimiento
            usuario_id{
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
        }
      }
      total
      page
      limit
      totalPages
    }
  }
`;

const GET_REPORTE_COMPLETO_BY_ID = `
  query getReporteCompletoById($id: ID!) {
    getReporteCompletoById(id: $id) {
      id
      codigo
      maquinaria_id {
        id
      }
      empleado_id {
        id
      }
      usuario_id {
        id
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
        reporte_maquinaria_id
        sistema_maquinaria_id
        descripcion
      }
      archivos {
        id
        reporte_maquinaria_id
        url
        tipo
      }
    }
  }
`;

const CREATE_REPORTE_COMPLETO = `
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

const UPDATE_REPORTE_COMPLETO = `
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

export const useReporteMaquinaria = (searchParams?: SearchParams) => {
  const queryClient = useQueryClient();

  const { data: paginatedResponse, isLoading, error, isFetching } = useQuery<PaginatedResponse>({
    queryKey: ['reportes-maquinaria', searchParams],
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
            query: LIST_REPORTES_MAQUINARIA_COMPLETO,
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

        return result.data.listReporteMaquinariaCompleto;
      } catch (error) {
        console.error('Error al cargar reportes de maquinaria:', error);
        toast.error('Error al cargar la lista de reportes de maquinaria');
        throw error;
      }
    },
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

  const createReporteCompletoMutation = useMutation({
    mutationFn: async (data: ReporteMaquinariaCompletoInput) => {
      try {
        const token = getCookie('auth_token');
        if (!token) {
          throw new Error('No hay token de autenticación');
        }

        const formData = new FormData();
        formData.append('operations', JSON.stringify({
          query: CREATE_REPORTE_COMPLETO,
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

        return result.data.createReporteCompleto;
      } catch (error) {
        console.error('Error al crear reporte completo:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reportes-maquinaria'] });
      toast.success('Reporte creado exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al crear el reporte');
    }
  });

  const updateReporteCompletoMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: ReporteMaquinariaCompletoInput }) => {
      try {
        const token = getCookie('auth_token');
        if (!token) {
          throw new Error('No hay token de autenticación');
        }

        const formData = new FormData();
        formData.append('operations', JSON.stringify({
          query: UPDATE_REPORTE_COMPLETO,
          variables: {
            data: {
              ...data,
              id,
              maquinaria_id: typeof data.maquinaria_id === 'string' ? data.maquinaria_id : data.maquinaria_id.id,
              empleado_id: typeof data.empleado_id === 'string' ? data.empleado_id : data.empleado_id.id,
              usuario_id: typeof data.usuario_id === 'string' ? data.usuario_id : data.usuario_id.id,
              reporte_tipo_id: typeof data.reporte_tipo_id === 'string' ? data.reporte_tipo_id : data.reporte_tipo_id.id,
              fecha: new Date(data.fecha).toISOString(),
              sistemas_maquinaria: data.sistemas_maquinaria?.map(sistema => ({
                id: sistema.id || undefined,
                sistema_maquinaria_id: sistema.sistema_maquinaria_id,
                descripcion: sistema.descripcion || ''
              })) || [],
              archivos: data.archivos?.map(archivo => ({
                id: archivo.id || undefined,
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

        return result.data.updateReporteCompleto;
      } catch (error) {
        console.error('Error al actualizar reporte completo:', error);
        toast.error('Error al actualizar el reporte completo');
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reportes-maquinaria'] });
      queryClient.invalidateQueries({ queryKey: ['reporte-completo'] });
      toast.success('Reporte actualizado exitosamente');
    }
  });

  const useReporteCompletoById = (id: string) => {
    return useQuery({
      queryKey: ['reporte-completo', id],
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
              query: GET_REPORTE_COMPLETO_BY_ID,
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

          return result.data.getReporteCompletoById as ReporteMaquinariaCompletoInput;
        } catch (error) {
          console.error('Error al cargar reporte completo:', error);
          toast.error('Error al cargar el reporte completo');
          throw error;
        }
      },
      enabled: !!id
    });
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
    useReporteCompletoById,
    updateReporteCompleto: updateReporteCompletoMutation.mutateAsync,
    isUpdatingCompleto: updateReporteCompletoMutation.isPending,
  };
};

export { useReporteTipos, useSistemaMaquinarias }; 