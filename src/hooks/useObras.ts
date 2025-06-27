import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

const LIST_OBRAS_QUERY = `
  query ListObras {
    listObras {
      id
      titulo
      nombre
      descripcion
      ubicacion
      direccion
      estado
      tipo_id {
        id
        nombre
      }
      proyecto {
        _id
        id_proyecto
        nombre_proyecto
      }
    }
  }
`;

export interface TipoObra {
  id: string;
  nombre: string;
}

export interface Proyecto {
  _id: string;
  id_proyecto: string;
  nombre_proyecto: string;
}

export interface Obra {
  id: string;
  titulo: string;
  nombre: string;
  descripcion: string;
  ubicacion: string;
  direccion: string;
  estado: string;
  tipo_id: TipoObra;
  proyecto: Proyecto;
}

export const useObras = () => {
  const queryClient = useQueryClient();

  const { data: obras = [], isLoading, error } = useQuery({
    queryKey: ['Obras'],
    queryFn: async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
          },
          body: JSON.stringify({
            query: LIST_OBRAS_QUERY
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.listObras;
      } catch (error) {
        console.error('Error al cargar obras:', error);
        toast.error('Error al cargar la lista de obras');
        throw error;
      }
    },
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    refetchOnReconnect: true,
    gcTime: 0
  });

  return {
    obras,
    isLoading,
    error
  };
}; 