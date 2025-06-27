import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

const LIST_EMPRESAS_QUERY = `
  query ListEmpresas {
    listEmpresas {
      id
      nombre_comercial
      razon_social
      descripcion
      estado
      regimen_fiscal
      ruc
      imagenes
      color
    }
  }
`;

export interface Empresa {
  id: string;
  nombre_comercial: string;
  razon_social: string;
  descripcion: string;
  estado: string;
  regimen_fiscal: string;
  ruc: string;
  imagenes: string[];
  color: string;
}

export const useEmpresas = () => {
  const queryClient = useQueryClient();

  const { data: empresas = [], isLoading, error } = useQuery({
    queryKey: ['Empresas'],
    queryFn: async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
          },
          body: JSON.stringify({
            query: LIST_EMPRESAS_QUERY
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.listEmpresas;
      } catch (error) {
        console.error('Error al cargar empresas:', error);
        toast.error('Error al cargar la lista de empresas');
        throw error;
      }
    },
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    refetchOnReconnect: true,
    gcTime: 0
  });

  return {
    empresas,
    isLoading,
    error
  };
}; 