import { useQuery } from '@tanstack/react-query';
import { getCookie } from '@/lib/client-cookies';
import { PermissionsMap } from '../types/rol.types';
import { toast } from 'react-hot-toast';

interface Permiso {
  id: string;
  nombre: string;
}

const LIST_PERMISOS = `
  query ListVPermisos {
    listVPermisos {
      id
      nombre
    }
  }
`;

const LIST_ACCESOS = `
  query ListVAccesos {
    listVAccesos {
      id
      nombre
      descripcion
    }
  }
`;

const GET_PERMISOS_BY_ROL = `
  query GetPermisosByRol($rolId: ID!) {
    getPermisosByRol(rolId: $rolId) {
      id
      acceso_id
      permiso_id {
        id
        nombre
      }
      rol_id
    }
  }
`;

export const useRolPermissions = (rolId?: string) => {
  const { data: permisos = [], isLoading: isLoadingPermisos } = useQuery({
    queryKey: ['Permisos'],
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
            query: LIST_PERMISOS
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.listVPermisos;
      } catch (error) {
        console.error('Error al cargar permisos:', error);
        toast.error('Error al cargar la lista de permisos');
        return [];
      }
    }
  });

  const { data: accesos = [], isLoading: isLoadingAccesos } = useQuery({
    queryKey: ['Accesos'],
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
            query: LIST_ACCESOS
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.listVAccesos;
      } catch (error) {
        console.error('Error al cargar accesos:', error);
        toast.error('Error al cargar la lista de accesos');
        return [];
      }
    }
  });

  const { data: permisosRol = [], isLoading: isLoadingPermisosRol } = useQuery({
    queryKey: ['permisosRol', rolId],
    queryFn: async () => {
      if (!rolId) return [];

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
            query: GET_PERMISOS_BY_ROL,
            variables: { rolId }
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
        }

        return result.data.getPermisosByRol;
      } catch (error) {
        console.error('Error al cargar permisos del rol:', error);
        toast.error('Error al cargar los permisos del rol');
        return [];
      }
    },
    enabled: !!rolId,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    staleTime: 0,
    gcTime: 0,
    refetchInterval: 0,
    refetchOnReconnect: true,
    retry: 1,
    retryDelay: 0
  });

  const permissionsMap: PermissionsMap = permisosRol.reduce((acc: PermissionsMap, permiso: { acceso_id: string, permiso_id: { nombre: string } }) => {
    if (!acc[permiso.acceso_id]) {
      acc[permiso.acceso_id] = {
        ver: false,
        crear: false,
        editar: false,
        eliminar: false
      };
    }
    
    const permisoNombre = permiso.permiso_id.nombre.toLowerCase().trim();
    
    if (permisoNombre.includes('ver') || permisoNombre.includes('visualizar') || permisoNombre.includes('consultar')) {
      acc[permiso.acceso_id].ver = true;
    }
    if (permisoNombre.includes('crear') || permisoNombre.includes('insertar') || permisoNombre.includes('agregar')) {
      acc[permiso.acceso_id].crear = true;
    }
    if (permisoNombre.includes('editar') || permisoNombre.includes('modificar') || permisoNombre.includes('actualizar')) {
      acc[permiso.acceso_id].editar = true;
    }
    if (permisoNombre.includes('eliminar') || permisoNombre.includes('borrar') || permisoNombre.includes('quitar')) {
      acc[permiso.acceso_id].eliminar = true;
    }
    
    return acc;
  }, {} as PermissionsMap);

  const getPermisoIdByName = (nombre: string): string | undefined => {
    return permisos.find((p: Permiso) => p.nombre.toLowerCase().includes(nombre.toLowerCase()))?.id;
  };

  return {
    permisos,
    accesos,
    permisosRol,
    permissionsMap,
    getPermisoIdByName,
    isLoading: isLoadingPermisos || isLoadingAccesos || isLoadingPermisosRol
  };
}; 