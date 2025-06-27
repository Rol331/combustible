import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  maquinariaInputSchema,
  MaquinariaInputSchema,
  maquinariaErrorMessages
} from '../app/(dashboard)/maquinaria/schemas/maquinaria.schema';
import { VDocumentoMaquinariaInput, Maquinaria, TipoMaquinaria, TipoCombustible } from '@/types/maquinaria.types';
import { getCookie } from '@/lib/client-cookies';
import { useCallback, useEffect, useState } from 'react';
import { getMaquinarias, saveMaquinarias, getItems, saveItems, DBStore } from '@/lib/db/indexedDB';
import { useAuth } from '@/context/AuthContext';
import { Obra } from '@/types/tipos.types';
import { loadDataFromAPI } from '@/hooks/useTipos';

const LIST_MAQUINARIAS = `
  query listVMaquinarias {
    listVMaquinarias {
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
        descripcion
      }
      modelo
      year
      year_compra
      obra_id {
        id
        titulo
        nombre
      }
      placa
      estado
      created_at
      updated_at
    }
  }
`;

const CREATE_MAQUINARIA = `
  mutation addVMaquinaria($data: VMaquinariaInput!) {
    addVMaquinaria(data: $data) {
      id
      codigo
      serie
      nombre
      descripcion
      tipo_id
      modelo
      year
      obra_id
      placa
      estado
      created_at
      updated_at
    }
  }
`;

const UPDATE_MAQUINARIA = `
  mutation updateVMaquinaria($id: ID!, $data: VMaquinariaInput!) {
    updateVMaquinaria(id: $id, data: $data) {
      id
      codigo
      serie
      nombre
      descripcion
      tipo_id
      tipo_combustible_id
      modelo
      year
      year_compra
      obra_id
      placa
      estado
      created_at
      updated_at
    }
  }
`;

const DELETE_MAQUINARIA = `
  mutation deleteVMaquinaria($id: ID!) {
    deleteVMaquinaria(id: $id) {
      success
      message
    }
  }
`;

const LIST_TIPO_MAQUINARIAS = `
  query ListTipoMaquinarias {
    listVTipoMaquinarias {
      id
      nombre
      descripcion
    }
  }
`;

const LIST_OBRAS = `
  query ListObras {
    listObras {
      id
      nombre
      descripcion
      estado
    }
  }
`;

const LIST_TIPO_COMBUSTIBLES = `
  query ListTipoCombustibles {
    listVTipoCombustibles {
      id
      nombre
      descripcion
    }
  }
`;

const GET_DOCUMENTO_MAQUINARIA_BY_MAQUINARIA_ID = `
  query GetVDocumentoMaquinariaByMaquinariaId($maquinaria_id: String!) {
    getVDocumentoMaquinariaByMaquinariaId(maquinaria_id: $maquinaria_id) {
      id
      maquinaria_id
      documento_id
      fecha_inicio
      fecha_vencimiento
      estado
      url
    }
  }
`;

const ADD_DOCUMENTO_MAQUINARIA = `
  mutation AddVDocumentoMaquinaria($data: VDocumentoMaquinariaInput!) {
    addVDocumentoMaquinaria(data: $data) {
      id
      maquinaria_id
      documento_id
      fecha_inicio
      fecha_vencimiento
      estado
      url
    }
  }
`;

const UPDATE_DOCUMENTO_MAQUINARIA = `
  mutation UpdateVDocumentoMaquinaria($id: ID!, $data: VDocumentoMaquinariaInput!) {
    updateVDocumentoMaquinaria(id: $id, data: $data) {
      id
      maquinaria_id
      documento_id
      fecha_inicio
      fecha_vencimiento
      estado
      url
    }
  }
`;

/**
 * Hook para cargar y cachear datos en IndexedDB
 * @param storeName Nombre del store en IndexedDB
 * @param queryKey Clave para identificar la consulta
 * @param graphqlQuery Consulta GraphQL para obtener los datos
 * @returns Datos, estado de carga y error
 */
function useTiposData<T>(
  storeName: DBStore,
  queryKey: string,
  graphqlQuery: string
) {
  const [data, setData] = useState<T[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const { isAuthenticated } = useAuth();
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      if (!isAuthenticated) {
        setIsLoading(false);
        return;
      }

      // Evitar cargas redundantes si ya se ha inicializado
      if (isInitialized) {
        return;
      }

      try {
        setIsLoading(true);
        
        // Intentar obtener datos de IndexedDB
        try {
          const cachedData = await getItems<T>(storeName);
          
          if (cachedData.length > 0) {
            console.log(`Datos de ${storeName} cargados desde IndexedDB`);
            setData(cachedData);
            setIsLoading(false);
            setIsInitialized(true);
            return;
          }
        } catch (dbError) {
          console.error(`Error al acceder a IndexedDB para ${storeName}:`, dbError);
          // Continuamos con la carga desde la API
        }

        // Si no hay datos en caché o hubo error, obtener de la API
        const token = getCookie('auth_token');
        if (!token) {
          setError(new Error('No hay token de autenticación'));
          setIsLoading(false);
          return;
        }
        
        console.log(`Cargando datos de ${storeName} desde la API`);
        const apiData = await loadDataFromAPI(token, graphqlQuery);
        
        // Guardar en IndexedDB
        try {
          await saveItems<T>(storeName, apiData);
          console.log(`Datos de ${storeName} guardados en IndexedDB`);
        } catch (saveError) {
          console.error(`Error al guardar datos en IndexedDB para ${storeName}:`, saveError);
          // Continuamos aunque falle el guardado
        }
        
        setData(apiData);
        setIsInitialized(true);
      } catch (err) {
        setError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [storeName, queryKey, graphqlQuery, isAuthenticated, isInitialized]);

  return { data, isLoading, error };
}

export const useMaquinaria = (maquinaria?: Maquinaria | null) => {
  const queryClient = useQueryClient();

  const validateInput = (input: unknown): input is MaquinariaInputSchema => {
    try {
      maquinariaInputSchema.parse(input);
      return true;
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error(maquinariaErrorMessages.invalidInput);
      }
      return false;
    }
  };

  // Usar el hook genérico para obtener y cachear las maquinarias
  const { data: maquinarias = [], isLoading: isLoadingMaquinarias, error: errorMaquinarias } = useTiposData<Maquinaria>(
    DBStore.MAQUINARIAS,
    'maquinarias',
    LIST_MAQUINARIAS
  );

  const { data: tipoMaquinarias = [], isLoading: isLoadingTipoMaquinarias } = useTiposData<TipoMaquinaria>(
    DBStore.TIPO_MAQUINARIAS,
    'tipoMaquinarias',
    LIST_TIPO_MAQUINARIAS
  );

  const { data: obras = [], isLoading: isLoadingObras } = useTiposData<Obra>(
    DBStore.OBRAS,
    'obras',
    LIST_OBRAS
  );

  const { data: tipoCombustibles = [], isLoading: isLoadingTipoCombustibles } = useTiposData<TipoCombustible>(
    DBStore.TIPO_COMBUSTIBLES,
    'tipoCombustibles',
    LIST_TIPO_COMBUSTIBLES
  );

  const getDocumentosMaquinaria = useCallback(async (maquinariaId: string) => {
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
          query: GET_DOCUMENTO_MAQUINARIA_BY_MAQUINARIA_ID,
          variables: { maquinaria_id: maquinariaId }
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.errors) {
        throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
      }

      return result.data.getVDocumentoMaquinariaByMaquinariaId;
    } catch (error) {
      console.error('Error al cargar documentos de maquinaria:', error);
      toast.error('Error al cargar los documentos de la maquinaria');
      throw error;
    }
  }, []);

  // Agregar la query para documentos de maquinaria
  const documentosMaquinariaQuery = useQuery({
    queryKey: ['documentos-maquinaria', maquinaria?.id],
    queryFn: () => maquinaria?.id ? getDocumentosMaquinaria(maquinaria.id) : Promise.resolve([]),
    enabled: !!maquinaria?.id,
    staleTime: 5 * 60 * 1000, // 5 minutos
  });

  const createMaquinariaMutation = useMutation({
    mutationFn: async (input: MaquinariaInputSchema) => {
      if (!validateInput(input)) {
        throw new Error(maquinariaErrorMessages.invalidInput);
      }

      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${getCookie('auth_token')}`,
          },
          body: JSON.stringify({
            query: CREATE_MAQUINARIA,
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

        return result.data.addVMaquinaria as Maquinaria;
      } catch (error) {
        console.error('Error en la mutación createMaquinaria:', error);
        throw error;
      }
    },
    onSuccess: async (newMaquinaria) => {
      try {
        // Obtener las maquinarias actuales de IndexedDB
        const currentMaquinarias = await getMaquinarias();
        
        // Agregar la nueva maquinaria
        const updatedMaquinarias = [...currentMaquinarias, newMaquinaria];
        
        // Guardar en IndexedDB
        await saveMaquinarias(updatedMaquinarias);
        console.log('Maquinaria guardada en IndexedDB');
      } catch (dbError) {
        console.error('Error al actualizar IndexedDB:', dbError);
        // Continuamos aunque falle la actualización de IndexedDB
      }
      
      // Invalidar la query de React Query
      queryClient.invalidateQueries({ queryKey: ['maquinarias'] });
      
      toast.success('Maquinaria creada exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al crear maquinaria');
    },
  });

  const updateMaquinariaMutation = useMutation({
    mutationFn: async ({ id, input }: { id: string; input: MaquinariaInputSchema }) => {
      if (!validateInput(input)) {
        throw new Error(maquinariaErrorMessages.invalidInput);
      }

      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${getCookie('auth_token')}`,
          },
          body: JSON.stringify({
            query: UPDATE_MAQUINARIA,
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

        return result.data.updateVMaquinaria as Maquinaria;
      } catch (error) {
        console.error('Error en la mutación updateMaquinaria:', error);
        throw error;
      }
    },
    onSuccess: async (updatedMaquinaria) => {
      try {
        // Obtener las maquinarias actuales de IndexedDB
        const currentMaquinarias = await getMaquinarias();
        
        // Actualizar la maquinaria en el array
        const updatedMaquinarias = currentMaquinarias.map(maq => 
          maq.id === updatedMaquinaria.id ? updatedMaquinaria : maq
        );
        
        // Guardar en IndexedDB
        await saveMaquinarias(updatedMaquinarias);
        console.log('Maquinaria actualizada en IndexedDB');
      } catch (dbError) {
        console.error('Error al actualizar IndexedDB:', dbError);
        // Continuamos aunque falle la actualización de IndexedDB
      }
      
      // Invalidar la query de React Query
      queryClient.invalidateQueries({ queryKey: ['maquinarias'] });
      
      toast.success('Maquinaria actualizada exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al actualizar maquinaria');
    },
  });

  const deleteMaquinariaMutation = useMutation({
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
            query: DELETE_MAQUINARIA,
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

        if (!result.data.deleteVMaquinaria.success) {
          throw new Error(result.data.deleteVMaquinaria.message);
        }

        return id;
      } catch (error) {
        console.error('Error al eliminar maquinaria:', error);
        throw error;
      }
    },
    onSuccess: async (deletedId) => {
      try {
        // Obtener las maquinarias actuales de IndexedDB
        const currentMaquinarias = await getMaquinarias();
        
        // Filtrar la maquinaria eliminada
        const updatedMaquinarias = currentMaquinarias.filter(maq => maq.id !== deletedId);
        
        // Guardar en IndexedDB
        await saveMaquinarias(updatedMaquinarias);
        console.log('Maquinaria eliminada de IndexedDB');
      } catch (dbError) {
        console.error('Error al actualizar IndexedDB:', dbError);
        // Continuamos aunque falle la actualización de IndexedDB
      }
      
      // Invalidar la query de React Query
      queryClient.invalidateQueries({ queryKey: ['maquinarias'] });
      
      toast.success('Maquinaria eliminada exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al eliminar maquinaria');
    }
  });

  const addDocumentoMaquinariaMutation = useMutation({
    mutationFn: async (data: FormData | VDocumentoMaquinariaInput) => {
      try {
        const token = getCookie('auth_token');
        if (!token) {
          throw new Error('No hay token de autenticación');
        }

        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
          body: data instanceof FormData ? data : JSON.stringify({
            query: ADD_DOCUMENTO_MAQUINARIA,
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

        return result.data.addVDocumentoMaquinaria as VDocumentoMaquinariaInput;
      } catch (error) {
        console.error('Error al agregar documento de maquinaria:', error);
        toast.error('Error al agregar el documento de la maquinaria');
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maquinarias'] });
      toast.success('Documento de maquinaria agregado exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al agregar documento de maquinaria');
    },
  });

  const updateDocumentoMaquinariaMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: FormData | VDocumentoMaquinariaInput }) => {
      try {
        const token = getCookie('auth_token');
        if (!token) {
          throw new Error('No hay token de autenticación');
        }

        const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
          body: data instanceof FormData ? data : JSON.stringify({
            query: UPDATE_DOCUMENTO_MAQUINARIA,
            variables: { id, data }
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.updateVDocumentoMaquinaria as VDocumentoMaquinariaInput;
      } catch (error) {
        console.error('Error al actualizar documento de maquinaria:', error);
        toast.error('Error al actualizar el documento de la maquinaria');
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maquinarias'] });
      toast.success('Documento de maquinaria actualizado exitosamente');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Error al actualizar documento de maquinaria');
    },
  });

  return {
    maquinarias,
    isLoadingMaquinarias,
    errorMaquinarias,
    tipoMaquinarias,
    isLoadingTipoMaquinarias,
    obras,
    isLoadingObras,
    tipoCombustibles,
    isLoadingTipoCombustibles,
    getDocumentosMaquinaria,
    documentosMaquinaria: documentosMaquinariaQuery.data || [],
    isLoadingDocumentosMaquinaria: documentosMaquinariaQuery.isLoading,
    createMaquinaria: createMaquinariaMutation.mutateAsync,
    updateMaquinaria: updateMaquinariaMutation.mutateAsync,
    addDocumentoMaquinaria: addDocumentoMaquinariaMutation.mutateAsync,
    updateDocumentoMaquinaria: updateDocumentoMaquinariaMutation.mutateAsync,
    deleteMaquinaria: deleteMaquinariaMutation.mutateAsync,
    isDeleting: deleteMaquinariaMutation.isPending,
    isCreating: createMaquinariaMutation.isPending,
    isUpdating: updateMaquinariaMutation.isPending,
    isLoading: isLoadingMaquinarias || isLoadingTipoMaquinarias || isLoadingObras || isLoadingTipoCombustibles
  };
};