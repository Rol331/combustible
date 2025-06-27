import { useQuery } from '@tanstack/react-query';
import { getCookie } from '@/lib/client-cookies';
import { PaginatedResponse, SearchParams } from '@/types/programacion-mantenimiento.types';

const LIST_PROGRAMACION_MANTENIMIENTOS = `
  query ListVProgramacionMantenimientos($search: ProgramacionMantenimientoSearch) {
    listVProgramacionMantenimientos(search: $search) {
      items {
        id
        mantenimiento_maquinaria_id {
          maquinaria_id {
            id
            codigo
            nombre
            tipo_id {
              id
              nombre
            }
            tipo_combustible_id {
              id
              nombre
            }
            obra_id {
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
            dni
            nombres
            apellidos
          }
          fecha
          estado
          tipo
        }
        usuario_id
        maquinaria_id
        orden
        descripcion
        descripcion_planificacion
        intervalo
        horometro_ultimo
        horometro_limite
        fecha
        fecha_planificacion
        estado
        recursos{
          id
          recurso_id
          cantidad
          tipo
          estado
        }
      }
      total
      page
      limit
      totalPages
    }
  }
`;

export const useProgramacionMantenimiento = (searchParams: SearchParams) => {
  const { data: paginatedResponse, isLoading: isLoadingProgramacionesMantenimiento, isFetching } = useQuery<PaginatedResponse>({
    queryKey: ['programaciones-mantenimiento', searchParams],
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
            query: LIST_PROGRAMACION_MANTENIMIENTOS,
            variables: {
              search: searchParams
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

        return result.data.listVProgramacionMantenimientos;
      } catch (error) {
        console.error('Error al obtener programaciones de mantenimiento:', error);
        throw error;
      }
    },
    // Configuración de caché y revalidación
    staleTime: 5 * 60 * 1000, // Los datos se consideran frescos por 5 minutos
    gcTime: 30 * 60 * 1000, // Los datos se mantienen en caché por 30 minutos
    refetchOnWindowFocus: false, // No recargar al enfocar la ventana
    refetchOnMount: false, // No recargar al montar el componente
    refetchOnReconnect: false, // No recargar al reconectar
    placeholderData: (previousData) => previousData, // Mantener datos anteriores mientras se cargan los nuevos
  });

  const items = paginatedResponse?.items || [];
  const total = paginatedResponse?.total || 0;
  const page = paginatedResponse?.page || 1;
  const limit = paginatedResponse?.limit || 10;
  const totalPages = paginatedResponse?.totalPages || 1;

  return {
    programacionesMantenimiento: items,
    pagination: {
      total,
      page,
      limit,
      totalPages
    },
    isLoadingProgramacionesMantenimiento,
    // Datos adicionales para optimizar el rendimiento
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
    isFetching,
  };
};
