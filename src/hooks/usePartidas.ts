import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

const GET_PARTIDAS_BY_PROYECTO_QUERY = `
  query GetPartidasByProyecto($id_proyecto: String!) {
    getPartidasByProyecto(id_proyecto: $id_proyecto) {
      id_titulo
      id_presupuesto
      id_titulo_padre
      id_titulo_plantilla
      detallePartida {
        id_detalle_partida
        unidad_id
        id_titulo
        metrado
        precio
        jornada
        rendimiento
      }
      item
      descripcion
      parcial
      fecha_creacion
      id_especialidad
      nivel
      orden
      tipo
    }
  }
`;

interface DetallePartida {
  id_detalle_partida: string;
  unidad_id: string;
  id_titulo: string;
  metrado: number;
  precio: number;
  jornada: number;
  rendimiento: number;
}

export interface Partida {
  id_titulo: string;
  id_presupuesto: string;
  id_titulo_padre: string;
  id_titulo_plantilla: string;
  detallePartida: DetallePartida[];
  item: string;
  descripcion: string;
  parcial: string;
  fecha_creacion: string;
  id_especialidad: string;
  nivel: number;
  orden: number;
  tipo: string;
}

export const usePartidas = (id_proyecto: string | null) => {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: ['partidas', id_proyecto],
    queryFn: async () => {
      if (!id_proyecto) return [];

      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
          },
          body: JSON.stringify({
            query: GET_PARTIDAS_BY_PROYECTO_QUERY,
            variables: { id_proyecto }
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.getPartidasByProyecto as Partida[];
      } catch (error) {
        console.error('Error al cargar partidas:', error);
        toast.error('Error al cargar las partidas del proyecto');
        throw error;
      }
    },
    enabled: !!id_proyecto,
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    refetchOnReconnect: true,
    gcTime: 0
  });
}; 