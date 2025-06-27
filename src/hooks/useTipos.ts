import { useState, useEffect } from "react";
import {
  DBStore,
  getItems,
  saveItems,
  initDB,
  closeDB,
  saveAccesosByRol,
} from "@/lib/db/indexedDB";
import { getCookie } from "@/lib/client-cookies";
import { useAuth } from "@/context/AuthContext";
import {
  TipoMaquinaria,
  TipoCombustible,
  Maquinaria,
} from "@/types/maquinaria.types";
import { Cargo, Empleado } from "@/types/empleado.types";
import { SistemaMaquinaria } from "@/types/reporte-maquinaria.types";
import { Recurso, Obra, TipoReporte, Usuario } from "@/types/tipos.types";
import { rolService } from "@/services/rolService";
import { Rol } from "@/types/rol.types";
import {
  LIST_TIPO_MAQUINARIAS,
  LIST_TIPO_COMBUSTIBLES,
  LIST_OBRAS,
  LIST_CARGOS,
  LIST_MAQUINARIAS,
  LIST_ROLES,
  LIST_REPORTE_TIPOS,
  LIST_SISTEMA_MAQUINARIAS,
  LIST_RECURSOS,
  LIST_USUARIOS,
  LIST_EMPLEADOS,
  LIST_UNIDADES,
  LIST_TIPO_RECURSOS,
  LIST_COMBUSTIBLES,
  LIST_TANQUEOS_COMBUSTIBLES,
  LIST_RECURSOS_ACTIVOS_FIJOS,
} from "@/graphql/queries";
import { Combustible } from "@/types/combustible.types";
import { TanqueoCombustible } from "@/types/tanqueoCombustible.types";
import { RecursoActivoFijo } from "@/types/recursoActivoFijo.types";

interface Unidad {
  id: string;
  nombre: string;
  codigo: string;
}

interface TipoRecurso {
  id: string;
  nombre: string;
  codigo: string;
}

// Función para cargar datos desde la API
export async function loadDataFromAPI(token: string, query: string) {
  try {
    if (!token) {
      throw new Error("Token de autenticación no proporcionado");
    }

    if (!process.env.NEXT_PUBLIC_GRAPHQL_URL) {
      throw new Error("URL de GraphQL no configurada");
    }

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ query }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Error en la respuesta HTTP:", {
        status: response.status,
        statusText: response.statusText,
        body: errorText,
      });
      throw new Error(`Error HTTP ${response.status}: ${response.statusText}`);
    }

    const result = await response.json();

    if (result.errors) {
      console.error("Errores GraphQL:", result.errors);
      throw new Error(
        result.errors[0]?.message || "Error en la operación GraphQL"
      );
    }

    if (!result.data) {
      throw new Error("La respuesta no contiene datos");
    }

    // Extraer los datos de la respuesta GraphQL
    const queryName = Object.keys(result.data)[0];
    if (!queryName) {
      throw new Error(
        "No se encontró el nombre de la consulta en la respuesta"
      );
    }

    const data = result.data[queryName];
    if (!Array.isArray(data)) {
      throw new Error(`La respuesta para ${queryName} no es un array`);
    }

    return data;
  } catch (error) {
    console.error("Error en loadDataFromAPI:", error);
    throw error;
  }
}

/**
 * Función para cargar todos los datos iniciales al iniciar sesión
 * @returns Promise<void>
 */
export async function loadInitialData() {
  try {
    const token = getCookie("auth_token");
    if (!token) {
      throw new Error("No hay token de autenticación");
    }

    // Inicializar la base de datos antes de comenzar
    const db = await initDB();

    // Verificar que todos los stores necesarios existan
    const requiredStores = [
      DBStore.ROLES,
      DBStore.TIPO_MAQUINARIAS,
      DBStore.TIPO_COMBUSTIBLES,
      DBStore.OBRAS,
      DBStore.CARGOS,
      DBStore.MAQUINARIAS,
      DBStore.REPORTE_TIPOS,
      DBStore.SISTEMA_MAQUINARIAS,
      DBStore.RECURSOS,
      DBStore.USUARIOS,
      DBStore.EMPLEADOS,
      DBStore.ACCESOS_BY_ROL,
      DBStore.UNIDADES,
      DBStore.TIPO_RECURSOS,
      DBStore.COMBUSTIBLES,
      DBStore.TANQUEOS_COMBUSTIBLES,
      DBStore.RECURSOS_ACTIVOS_FIJOS,
    ];

    const existingStores = Array.from(db.objectStoreNames);
    const missingStores = requiredStores.filter(
      (store) => !existingStores.includes(store)
    );

    if (missingStores.length > 0) {
      await closeDB();
      const newDb = await initDB();
      if (newDb.version !== db.version) {
        await syncAllData();
        return;
      }
    }

    // Verificar si ya existen datos en IndexedDB
    try {
      const roles = await getItems<Rol>(DBStore.ROLES);
      if (roles.length > 0) {
        // Cargar accesos por rol si no existen
        const accesosByRol = await getItems(DBStore.ACCESOS_BY_ROL);
        if (accesosByRol.length === 0) {
          // Cargar accesos en paralelo para todos los roles
          await Promise.all(
            roles.map(async (rol) => {
              try {
                const accesos = await rolService.getAccesosByRol(rol.id);
                if (accesos && accesos.length > 0) {
                  await saveAccesosByRol(rol.id, accesos);
                }
              } catch (error) {
                console.error(
                  `Error al cargar accesos para el rol ${rol.id}:`,
                  error
                );
              }
            })
          );
        }
        return;
      }
    } catch (loadError) {
      console.error("Error al verificar datos existentes:", loadError);
      await syncAllData();
      return;
    }

    // Si no hay datos, proceder con la carga inicial
    await syncAllData();
  } catch (error) {
    console.error("Error al cargar datos iniciales:", error);
    await syncAllData();
    return;
  }
}

/**
 * Función para sincronizar manualmente todos los datos
 * @returns Promise<void>
 */
export async function syncAllData() {
  try {
    const token = getCookie("auth_token");
    if (!token) {
      throw new Error("No hay token de autenticación");
    }

    console.log("Iniciando sincronización completa de datos...");

    // Cerrar la base de datos antes de comenzar
    await closeDB();
    console.log("Base de datos cerrada para sincronización");

    // Función auxiliar para manejar la sincronización de cada tipo de dato
    const syncData = async <T extends { id: string }>(
      storeName: DBStore,
      query: string,
      dataName: string
    ): Promise<void> => {
      try {
        console.log(`Sincronizando ${dataName}...`);
        const data = (await loadDataFromAPI(token, query)) as T[];
        await saveItems<T>(storeName, data);
        console.log(`${dataName} sincronizados:`, data.length);
      } catch (error) {
        console.error(`Error al sincronizar ${dataName}:`, error);
        throw error; // Re-lanzar el error para manejarlo en el nivel superior
      }
    };

    // Sincronizar cada tipo de dato
    await syncData<Rol>(DBStore.ROLES, LIST_ROLES, "roles");
    await syncData<TipoMaquinaria>(
      DBStore.TIPO_MAQUINARIAS,
      LIST_TIPO_MAQUINARIAS,
      "tipos de maquinaria"
    );
    await syncData<TipoCombustible>(
      DBStore.TIPO_COMBUSTIBLES,
      LIST_TIPO_COMBUSTIBLES,
      "tipos de combustible"
    );
    await syncData<Obra>(DBStore.OBRAS, LIST_OBRAS, "obras");
    await syncData<Cargo>(DBStore.CARGOS, LIST_CARGOS, "cargos");
    await syncData<Maquinaria>(
      DBStore.MAQUINARIAS,
      LIST_MAQUINARIAS,
      "maquinarias"
    );
    await syncData<TipoReporte>(
      DBStore.REPORTE_TIPOS,
      LIST_REPORTE_TIPOS,
      "tipos de reporte"
    );
    await syncData<SistemaMaquinaria>(
      DBStore.SISTEMA_MAQUINARIAS,
      LIST_SISTEMA_MAQUINARIAS,
      "sistemas de maquinaria"
    );
    await syncData<Recurso>(DBStore.RECURSOS, LIST_RECURSOS, "recursos");
    await syncData<Usuario>(DBStore.USUARIOS, LIST_USUARIOS, "usuarios");
    await syncData<Empleado>(DBStore.EMPLEADOS, LIST_EMPLEADOS, "empleados");
    await syncData<Unidad>(DBStore.UNIDADES, LIST_UNIDADES, "unidades");
    await syncData<TipoRecurso>(
      DBStore.TIPO_RECURSOS,
      LIST_TIPO_RECURSOS,
      "tipos de recurso"
    );

    await syncData<Combustible>(
      DBStore.COMBUSTIBLES,
      LIST_COMBUSTIBLES,
      "combustibles"
    );
    await syncData<TanqueoCombustible>(
      DBStore.TANQUEOS_COMBUSTIBLES,
      LIST_TANQUEOS_COMBUSTIBLES,
      "tanqueos de combustible"
    );
    await syncData<RecursoActivoFijo>(
      DBStore.RECURSOS_ACTIVOS_FIJOS,
      LIST_RECURSOS_ACTIVOS_FIJOS,
      "recursos activos fijos"
    );

    // Cargar accesos por rol
    console.log("Sincronizando accesos por rol...");
    const roles = await getItems<Rol>(DBStore.ROLES);
    for (const rol of roles) {
      try {
        const accesos = await rolService.getAccesosByRol(rol.id);
        if (accesos && accesos.length > 0) {
          await saveAccesosByRol(rol.id, accesos);
          console.log(
            `Accesos sincronizados para el rol ${rol.id}:`,
            accesos.length
          );
        }
      } catch (error) {
        console.error(
          `Error al sincronizar accesos para el rol ${rol.id}:`,
          error
        );
        // Continuar con el siguiente rol aunque haya error
      }
    }

    console.log("Sincronización completa finalizada exitosamente");
  } catch (error) {
    console.error("Error durante la sincronización:", error);
    // Asegurarse de que la base de datos esté cerrada en caso de error
    await closeDB();
    throw error;
  }
}

/**
 * Hook para obtener y cachear datos de tipos
 * @param storeName Nombre del store en IndexedDB
 * @param queryKey Clave para el caché
 * @param graphqlQuery Consulta GraphQL a ejecutar
 * @returns Datos y estado de carga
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

  useEffect(() => {
    const loadData = async () => {
      if (!isAuthenticated) {
        setIsLoading(false);
        return;
      }

      try {
        // Inicializar IndexedDB
        await initDB();

        // Intentar obtener datos del caché
        const cachedData = await getItems<T>(storeName);

        if (cachedData.length > 0) {
          setData(cachedData);
          setIsLoading(false);
          return;
        }

        // Si no hay datos en caché, obtener de la API
        const token = getCookie("auth_token");
        if (!token) {
          setError(new Error("No hay token de autenticación"));
          setIsLoading(false);
          return;
        }

        const apiData = await loadDataFromAPI(token, graphqlQuery);

        // Guardar en IndexedDB para uso futuro
        await saveItems<T>(storeName, apiData);

        setData(apiData);
      } catch (err) {
        setError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [storeName, queryKey, graphqlQuery, isAuthenticated]);

  return { data, isLoading, error };
}

/**
 * Hook para obtener y cachear los tipos de maquinaria
 * @returns Datos de tipos de maquinaria y estado de carga
 */
export function useTipoMaquinaria() {
  return useTiposData<TipoMaquinaria>(
    DBStore.TIPO_MAQUINARIAS,
    "tipoMaquinarias",
    LIST_TIPO_MAQUINARIAS
  );
}

/**
 * Hook para obtener y cachear los tipos de combustible
 * @returns Datos de tipos de combustible y estado de carga
 */
export function useTipoCombustible() {
  return useTiposData<TipoCombustible>(
    DBStore.TIPO_COMBUSTIBLES,
    "tipoCombustibles",
    LIST_TIPO_COMBUSTIBLES
  );
}

/**
 * Hook para obtener y cachear las obras
 * @returns Datos de obras y estado de carga
 */
export function useObra() {
  return useTiposData<Obra>(DBStore.OBRAS, "obras", LIST_OBRAS);
}

/**
 * Hook para obtener y cachear los cargos
 * @returns Datos de cargos y estado de carga
 */
export function useCargo() {
  return useTiposData<Cargo>(DBStore.CARGOS, "cargos", LIST_CARGOS);
}

/**
 * Hook para obtener y cachear los tipos de reporte
 * @returns Datos de tipos de reporte y estado de carga
 */
export function useReporteTipos() {
  return useTiposData<TipoReporte>(
    DBStore.REPORTE_TIPOS,
    "reporteTipos",
    LIST_REPORTE_TIPOS
  );
}

/**
 * Hook para obtener y cachear los sistemas de maquinaria
 * @returns Datos de sistemas de maquinaria y estado de carga
 */
export function useSistemaMaquinarias() {
  return useTiposData<SistemaMaquinaria>(
    DBStore.SISTEMA_MAQUINARIAS,
    "sistemaMaquinarias",
    LIST_SISTEMA_MAQUINARIAS
  );
}

/**
 * Hook para obtener y cachear los recursos
 * @returns Datos de recursos y estado de carga
 */
export function useRecurso() {
  return useTiposData<Recurso>(DBStore.RECURSOS, "recursos", LIST_RECURSOS);
}

/**
 * Hook para obtener y cachear los usuarios
 * @returns Datos de usuarios y estado de carga
 */
export function useUsuarios() {
  return useTiposData<Usuario>(DBStore.USUARIOS, "usuarios", LIST_USUARIOS);
}

/**
 * Hook para obtener y cachear los empleados
 * @returns Datos de empleados y estado de carga
 */
export function useEmpleados() {
  return useTiposData<Empleado>(DBStore.EMPLEADOS, "empleados", LIST_EMPLEADOS);
}

/**
 * Hook para obtener y cachear las maquinarias
 * @returns Datos de maquinarias y estado de carga
 */
export function useMaquinarias() {
  return useTiposData<Maquinaria>(
    DBStore.MAQUINARIAS,
    "maquinarias",
    LIST_MAQUINARIAS
  );
}

/**
 * Hook para obtener y cachear las unidades
 * @returns Datos de unidades y estado de carga
 */
export function useUnidades() {
  return useTiposData<Unidad>(DBStore.UNIDADES, "unidades", LIST_UNIDADES);
}

/**
 * Hook para obtener y cachear los tipos de recurso
 * @returns Datos de tipos de recurso y estado de carga
 */
export function useTipoRecursos() {
  return useTiposData<TipoRecurso>(
    DBStore.TIPO_RECURSOS,
    "tipoRecursos",
    LIST_TIPO_RECURSOS
  );
}

/**
 * Hook para cargar todos los datos iniciales necesarios al iniciar sesión
 * @returns Estado de carga de los datos iniciales
 */
export function useInitialData() {
  const { isAuthenticated } = useAuth();

  const { isLoading: isLoadingTipoMaquinaria, data: tipoMaquinarias } =
    useTipoMaquinaria();
  const { isLoading: isLoadingTipoCombustible, data: tipoCombustibles } =
    useTipoCombustible();
  const { isLoading: isLoadingObras, data: obras } = useObra();
  const { isLoading: isLoadingCargos, data: cargos } = useCargo();
  const { isLoading: isLoadingReporteTipos, data: reporteTipos } =
    useReporteTipos();
  const { isLoading: isLoadingSistemaMaquinarias, data: sistemaMaquinarias } =
    useSistemaMaquinarias();
  const { isLoading: isLoadingRecursos, data: recursos } = useRecurso();
  const { isLoading: isLoadingUsuarios, data: usuarios } = useUsuarios();
  const { isLoading: isLoadingEmpleados, data: empleados } = useEmpleados();
  const { isLoading: isLoadingUnidades, data: unidades } = useUnidades();
  const { isLoading: isLoadingTipoRecursos, data: tipoRecursos } =
    useTipoRecursos();

  // Verificar si todos los datos están cargados
  const isLoading =
    isAuthenticated &&
    (isLoadingTipoMaquinaria ||
      isLoadingTipoCombustible ||
      isLoadingObras ||
      isLoadingCargos ||
      isLoadingReporteTipos ||
      isLoadingSistemaMaquinarias ||
      isLoadingRecursos ||
      isLoadingUsuarios ||
      isLoadingEmpleados ||
      isLoadingUnidades ||
      isLoadingTipoRecursos);

  // Verificar si todos los datos están disponibles
  const isDataLoaded =
    isAuthenticated &&
    tipoMaquinarias?.length > 0 &&
    tipoCombustibles?.length > 0 &&
    obras?.length > 0 &&
    cargos?.length > 0 &&
    reporteTipos?.length > 0 &&
    sistemaMaquinarias?.length > 0 &&
    recursos?.length > 0 &&
    usuarios?.length > 0 &&
    empleados?.length > 0 &&
    unidades?.length > 0 &&
    tipoRecursos?.length > 0;

  return {
    isLoading,
    isDataLoaded,
  };
}
