import { Maquinaria } from "@/types/maquinaria.types";
import { Rol } from "@/types/rol.types";
import { Empleado, Cargo } from "@/types/empleado.types";
import { TipoMaquinaria, TipoCombustible } from "@/types/maquinaria.types";
import { SistemaMaquinaria } from "@/types/reporte-maquinaria.types";
import { Recurso, Obra, TipoReporte, Usuario } from "@/types/tipos.types";
import { SearchItem } from "@/components/ui/search-input";
import { Acceso } from "@/services/rolService";
import { Combustible } from "@/types/combustible.types";
import { TanqueoCombustible } from "@/types/tanqueoCombustible.types";
import { RecursoActivoFijo } from "@/types/recursoActivoFijo.types";
import { Contador } from "@/types/contadores.types";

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

// Definición de los stores disponibles
export enum DBStore {
  ROLES = "roles",
  CARGOS = "cargos",
  USER_ROLES = "user_roles",
  ACCESOS_BY_ROL = "accesos_by_rol",
  COMBUSTIBLES = "combustibles",
  TANQUEOS_COMBUSTIBLES = "tanqueosCombustibles",
  USUARIOS = "usuarios",
  EMPLEADOS = "empleados",
  OBRAS = "obras",
  MAQUINARIAS = "maquinarias",
  RECURSOS_ACTIVOS_FIJOS = "recursosActivosFijos",
  REPORTES_INGRESO = "reportesIngreso",
  REPORTES_SALIDA = "reportesSalida",
  CONTADORES = "contadores",
}

const DB_NAME = "InaCombustibleDB";
const DB_VERSION = 2;

// Variables para control de estado
let dbInstance: IDBDatabase | null = null;
let initPromise: Promise<IDBDatabase> | null = null;
let isClosing = false;
let isInitialized = false;
let retryCount = 0;
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000;

// Mejorar la verificación del estado de la base de datos
export const checkDBStatus = async (): Promise<boolean> => {
  try {
    const db = await initDB();
    if (!db) return false;

    // Verificar si la base de datos está realmente inicializada
    return db.objectStoreNames.length > 0 && !isClosing && isInitialized;
  } catch (error) {
    console.error("Error al verificar estado de la base de datos:", error);
    return false;
  }
};

// Mejorar la función de actualización forzada
export const forceDBUpdate = async (): Promise<void> => {
  try {
    await closeDB();

    return new Promise((resolve, reject) => {
      const request = indexedDB.deleteDatabase(DB_NAME);

      request.onsuccess = async () => {
        console.log("Base de datos eliminada correctamente");
        try {
          await initDB();
          resolve();
        } catch (error) {
          console.error("Error al reinicializar la base de datos:", error);
          reject(error);
        }
      };

      request.onerror = () => {
        console.error("Error al eliminar la base de datos:", request.error);
        reject(request.error);
      };
    });
  } catch (error) {
    console.error("Error en forceDBUpdate:", error);
    throw error;
  }
};

// Función para manejar errores específicos de IndexedDB
const handleDBError = (error: DOMException | null) => {
  if (!error) return;

  console.error("Error de IndexedDB:", error.name, error.message);

  // Manejar errores específicos
  switch (error.name) {
    case "QuotaExceededError":
      console.error("Se ha excedido la cuota de almacenamiento");
      break;
    case "VersionError":
      console.error("Error de versión de la base de datos");
      break;
    case "InvalidStateError":
      console.error("La base de datos está en un estado inválido");
      break;
    default:
      console.error("Error desconocido:", error);
  }
};

// Función mejorada para cerrar la base de datos
export const closeDB = async (): Promise<void> => {
  if (dbInstance) {
    try {
      isClosing = true;
      dbInstance.close();
      dbInstance = null;
      initPromise = null;
      isInitialized = false;
    } catch (error) {
      console.error("Error al cerrar la base de datos:", error);
    } finally {
      isClosing = false;
    }
  }
};

// Mejorar la inicialización de la base de datos
export const initDB = async (): Promise<IDBDatabase> => {
  if (dbInstance && !isClosing && isInitialized) {
    return dbInstance;
  }

  if (initPromise) {
    return initPromise;
  }

  if (isClosing) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    return initDB();
  }

  initPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = (event) => {
      const error = (event.target as IDBOpenDBRequest).error;
      handleDBError(error);

      if (retryCount < MAX_RETRIES) {
        retryCount++;
        setTimeout(() => {
          initPromise = null;
          isInitialized = false;
          initDB().then(resolve).catch(reject);
        }, RETRY_DELAY * retryCount);
      } else {
        retryCount = 0;
        initPromise = null;
        isInitialized = false;
        reject(error);
      }
    };

    request.onsuccess = (event) => {
      dbInstance = (event.target as IDBOpenDBRequest).result;

      // Manejar eventos de cierre inesperado
      dbInstance.onclose = () => {
        console.warn("La base de datos se cerró inesperadamente");
        dbInstance = null;
        isInitialized = false;
      };

      // Manejar errores de la base de datos
      dbInstance.onerror = (event) => {
        console.error("Error en la base de datos:", event);
      };

      isInitialized = true;
      initPromise = null;
      retryCount = 0;
      resolve(dbInstance);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      // Crear stores si no existen
      if (!db.objectStoreNames.contains(DBStore.MAQUINARIAS)) {
        db.createObjectStore(DBStore.MAQUINARIAS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(DBStore.ROLES)) {
        db.createObjectStore(DBStore.ROLES, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(DBStore.EMPLEADOS)) {
        db.createObjectStore(DBStore.EMPLEADOS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(DBStore.CARGOS)) {
        db.createObjectStore(DBStore.CARGOS, { keyPath: "id" });
      }

      if (!db.objectStoreNames.contains(DBStore.OBRAS)) {
        db.createObjectStore(DBStore.OBRAS, { keyPath: "id" });
      }

      if (!db.objectStoreNames.contains(DBStore.USUARIOS)) {
        db.createObjectStore(DBStore.USUARIOS, { keyPath: "id" });
      }

      if (!db.objectStoreNames.contains(DBStore.USER_ROLES)) {
        db.createObjectStore(DBStore.USER_ROLES, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(DBStore.ACCESOS_BY_ROL)) {
        db.createObjectStore(DBStore.ACCESOS_BY_ROL, { keyPath: "rol_id" });
      }

      if (!db.objectStoreNames.contains(DBStore.COMBUSTIBLES)) {
        db.createObjectStore(DBStore.COMBUSTIBLES, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(DBStore.TANQUEOS_COMBUSTIBLES)) {
        db.createObjectStore(DBStore.TANQUEOS_COMBUSTIBLES, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(DBStore.RECURSOS_ACTIVOS_FIJOS)) {
        db.createObjectStore(DBStore.RECURSOS_ACTIVOS_FIJOS, { keyPath: "id" });
      }

      if (!db.objectStoreNames.contains(DBStore.REPORTES_INGRESO)) {
        db.createObjectStore(DBStore.REPORTES_INGRESO, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(DBStore.REPORTES_SALIDA)) {
        db.createObjectStore(DBStore.REPORTES_SALIDA, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(DBStore.CONTADORES)) {
        db.createObjectStore(DBStore.CONTADORES, { keyPath: "id" });
      }
    };
  });

  return initPromise;
};

// Función mejorada para guardar items
export const saveItems = async <T>(
  storeName: DBStore,
  items: T[]
): Promise<void> => {
  try {
    const db = await initDB();

    if (db.objectStoreNames.length === 0) {
      throw new Error("La base de datos está cerrada");
    }

    // Verificar si el store existe antes de intentar acceder a él
    if (!db.objectStoreNames.contains(storeName)) {
      console.warn(`Store ${storeName} no existe, no se pueden guardar items`);
      return;
    }

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, "readwrite");
      const store = transaction.objectStore(storeName);

      transaction.onerror = () => {
        handleDBError(transaction.error);
        reject(transaction.error);
      };

      transaction.oncomplete = () => {
        resolve();
      };

      const clearRequest = store.clear();

      clearRequest.onsuccess = () => {
        if (items.length === 0) {
          resolve();
          return;
        }

        let completed = 0;
        let hasError = false;

        items.forEach((item) => {
          if (hasError) return;

          const request = store.add(item);
          request.onsuccess = () => {
            completed++;
            if (completed === items.length) {
              resolve();
            }
          };
          request.onerror = () => {
            hasError = true;
            handleDBError(request.error);
            reject(request.error);
          };
        });
      };

      clearRequest.onerror = () => {
        handleDBError(clearRequest.error);
        reject(clearRequest.error);
      };
    });
  } catch (error) {
    console.error("Error en saveItems:", error);
    throw error;
  }
};

export const getItems = async <T>(storeName: DBStore): Promise<T[]> => {
  try {
    const db = await initDB();

    // Verificar si el store existe antes de intentar acceder a él
    if (!db.objectStoreNames.contains(storeName)) {
      console.warn(`Store ${storeName} no existe, retornando array vacío`);
      return [];
    }

    const transaction = db.transaction(storeName, "readonly");
    const store = transaction.objectStore(storeName);

    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => {
        resolve(request.result);
      };
      request.onerror = () => {
        console.error(
          `Error al obtener items del store ${storeName}:`,
          request.error
        );
        reject(request.error);
      };
    });
  } catch (error) {
    console.error(`Error en getItems para ${storeName}:`, error);
    return [];
  }
};

export const getItemById = async <T>(
  storeName: DBStore,
  id: string
): Promise<T | undefined> => {
  try {
    const db = await initDB();

    // Verificar si el store existe antes de intentar acceder a él
    if (!db.objectStoreNames.contains(storeName)) {
      console.warn(`Store ${storeName} no existe, retornando undefined`);
      return undefined;
    }

    const transaction = db.transaction(storeName, "readonly");
    const store = transaction.objectStore(storeName);

    return new Promise((resolve, reject) => {
      const request = store.get(id);
      request.onsuccess = () => {
        resolve(request.result);
      };
      request.onerror = () => {
        console.error(
          `Error al obtener item ${id} del store ${storeName}:`,
          request.error
        );
        reject(request.error);
      };
    });
  } catch (error) {
    console.error(`Error en getItemById para ${storeName}:`, error);
    return undefined;
  }
};

// Funciones específicas para mantener compatibilidad con el código existente
export const saveMaquinarias = async (
  maquinarias: Maquinaria[]
): Promise<void> => {
  return saveItems<Maquinaria>(DBStore.MAQUINARIAS, maquinarias);
};

export const getMaquinarias = async (): Promise<Maquinaria[]> => {
  return getItems<Maquinaria>(DBStore.MAQUINARIAS);
};

export const getMaquinariaById = async (
  id: string
): Promise<Maquinaria | undefined> => {
  return getItemById<Maquinaria>(DBStore.MAQUINARIAS, id);
};

// Funciones específicas para roles
export const saveRoles = async (roles: Rol[]): Promise<void> => {
  return saveItems<Rol>(DBStore.ROLES, roles);
};

export const saveContadores = async (contadores: Contador[]): Promise<void> => {
  return saveItems<Contador>(DBStore.CONTADORES, contadores);
};

export const getContadores = async (): Promise<Contador[]> => {
  return getItems<Contador>(DBStore.CONTADORES);
};

export const getContadorById = async (
  id: string
): Promise<Contador | undefined> => {
  try {
    return await getItemById<Contador>(DBStore.CONTADORES, id);
  } catch (error) {
    console.warn(`Error al obtener contador ${id}:`, error);
    return undefined;
  }
};

// Función específica para manejar contadores de forma segura
export const getContadorSeguro = async (
  id: string,
  valorPorDefecto: number = 0
): Promise<number> => {
  try {
    const contador = await getContadorById(id);
    return contador ? contador.valor : valorPorDefecto;
  } catch (error) {
    console.warn(
      `Error al obtener contador ${id}, usando valor por defecto:`,
      error
    );
    return valorPorDefecto;
  }
};

// Función para incrementar contador de forma segura
export const incrementarContadorSeguro = async (
  id: string,
  valorInicial: number = 1
): Promise<number> => {
  try {
    const db = await initDB();

    // Verificar si el store CONTADORES existe
    if (!db.objectStoreNames.contains(DBStore.CONTADORES)) {
      console.warn("Store CONTADORES no existe, usando valor por defecto");
      return valorInicial;
    }

    const contador = await getContadorById(id);
    const nuevoValor = contador ? contador.valor + 1 : valorInicial;

    // Intentar actualizar el contador
    try {
      const transaction = db.transaction(DBStore.CONTADORES, "readwrite");
      const store = transaction.objectStore(DBStore.CONTADORES);

      if (contador) {
        await store.put({ id, valor: nuevoValor });
      } else {
        await store.add({ id, valor: nuevoValor });
      }
    } catch (updateError) {
      console.warn(
        "Error al actualizar contador, pero continuando:",
        updateError
      );
    }

    return nuevoValor;
  } catch (error) {
    console.warn(
      `Error al incrementar contador ${id}, usando valor por defecto:`,
      error
    );
    return valorInicial;
  }
};

export const getRoles = async (): Promise<Rol[]> => {
  return getItems<Rol>(DBStore.ROLES);
};

export const getRolById = async (id: string): Promise<Rol | undefined> => {
  return getItemById<Rol>(DBStore.ROLES, id);
};

// Funciones específicas para empleados
export const saveEmpleados = async (empleados: Empleado[]): Promise<void> => {
  return saveItems<Empleado>(DBStore.EMPLEADOS, empleados);
};

export const getEmpleados = async (): Promise<Empleado[]> => {
  return getItems<Empleado>(DBStore.EMPLEADOS);
};

export const getEmpleadoById = async (
  id: string
): Promise<Empleado | undefined> => {
  return getItemById<Empleado>(DBStore.EMPLEADOS, id);
};

export const getCombustibles = async (): Promise<Combustible[]> => {
  return getItems<Combustible>(DBStore.COMBUSTIBLES);
};

export const getTanqueosCombustibles = async (): Promise<
  TanqueoCombustible[]
> => {
  return getItems<TanqueoCombustible>(DBStore.TANQUEOS_COMBUSTIBLES);
};

export const getRecursosActivoFijo = async (): Promise<RecursoActivoFijo[]> => {
  return getItems<RecursoActivoFijo>(DBStore.RECURSOS_ACTIVOS_FIJOS);
};

// Funciones específicas para cargos
export const saveCargos = async (cargos: Cargo[]): Promise<void> => {
  return saveItems<Cargo>(DBStore.CARGOS, cargos);
};

export const getCargos = async (): Promise<Cargo[]> => {
  return getItems<Cargo>(DBStore.CARGOS);
};

// Funciones específicas para obras
export const saveObras = async (obras: Obra[]): Promise<void> => {
  await saveItems<Obra>(DBStore.OBRAS, obras);
};

export const getObras = async (): Promise<Obra[]> => {
  return await getItems<Obra>(DBStore.OBRAS);
};

// Añadir las funciones para usuarios
export const getUsuarios = async (): Promise<Usuario[]> => {
  return await getItems<Usuario>(DBStore.USUARIOS);
};

export const saveUsuarios = async (usuarios: Usuario[]): Promise<void> => {
  return saveItems<Usuario>(DBStore.USUARIOS, usuarios);
};

export const searchUsuarios = async (query: string): Promise<SearchItem[]> => {
  const usuarios = await getUsuarios();
  const searchTerms = query
    .toLowerCase()
    .split(" ")
    .filter((term) => term.length > 0);

  return usuarios
    .filter((usuario) => {
      const nombresLower = usuario.nombres.toLowerCase();
      const apellidosLower = usuario.apellidos.toLowerCase();
      const dniLower = usuario.dni.toLowerCase();

      if (searchTerms.length === 0) return true;

      return searchTerms.every(
        (term) =>
          nombresLower.includes(term) ||
          apellidosLower.includes(term) ||
          dniLower.includes(term)
      );
    })
    .map((usuario) => ({
      id: usuario.id,
      nombre: `${usuario.nombres} ${usuario.apellidos} (${usuario.dni})`,
    }));
};

export const searchEmpleados = async (query: string): Promise<SearchItem[]> => {
  const empleados = await getEmpleados();
  const searchTerms = query
    .toLowerCase()
    .split(" ")
    .filter((term) => term.length > 0);

  return empleados
    .filter((empleado) => {
      const nombresLower = empleado.nombres.toLowerCase();
      const apellidosLower = empleado.apellidos.toLowerCase();
      const dniLower = empleado.dni.toLowerCase();

      if (searchTerms.length === 0) return true;

      return searchTerms.every(
        (term) =>
          nombresLower.includes(term) ||
          apellidosLower.includes(term) ||
          dniLower.includes(term)
      );
    })
    .map((empleado) => ({
      id: empleado.id,
      nombre: `${empleado.nombres} ${empleado.apellidos} (${empleado.dni})`,
    }));
};

export const searchRoles = async (query: string): Promise<Rol[]> => {
  const roles = await getRoles();
  const searchTerms = query
    .toLowerCase()
    .split(" ")
    .filter((term) => term.length > 0);

  return roles.filter((rol) => {
    const nombreLower = rol.nombre.toLowerCase();

    if (searchTerms.length === 0) return true;

    return searchTerms.every((term) => nombreLower.includes(term));
  });
};

// Agregar las nuevas funciones para accesos por rol
export const saveAccesosByRol = async (
  rolId: string,
  accesos: Acceso[]
): Promise<void> => {
  try {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(DBStore.ACCESOS_BY_ROL, "readwrite");
      const store = transaction.objectStore(DBStore.ACCESOS_BY_ROL);
      const request = store.put({ rol_id: rolId, accesos });

      request.onsuccess = () => {
        resolve();
      };

      request.onerror = () => {
        reject(request.error);
      };
    });
  } catch (error) {
    console.error("Error al guardar accesos del rol:", error);
    throw error;
  }
};

export const clearAccesosByRol = async (): Promise<void> => {
  try {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(DBStore.ACCESOS_BY_ROL, "readwrite");
      const store = transaction.objectStore(DBStore.ACCESOS_BY_ROL);
      const request = store.clear();

      request.onsuccess = () => {
        resolve();
      };

      request.onerror = () => {
        reject(request.error);
      };
    });
  } catch (error) {
    console.error("Error al limpiar accesos del rol:", error);
    throw error;
  }
};

export const getAccesosByRol = async (rolId: string): Promise<Acceso[]> => {
  try {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(DBStore.ACCESOS_BY_ROL, "readonly");
      const store = transaction.objectStore(DBStore.ACCESOS_BY_ROL);
      const request = store.get(rolId);

      request.onsuccess = () => {
        resolve(request.result?.accesos || []);
      };

      request.onerror = () => {
        reject(request.error);
      };
    });
  } catch (error) {
    console.error("Error al obtener accesos del rol:", error);
    return [];
  }
};

export const getReportesIngreso = async (): Promise<any[]> => {
  const db = await initDB();
  const transaction = db.transaction(DBStore.REPORTES_INGRESO, "readonly");
  const store = transaction.objectStore(DBStore.REPORTES_INGRESO);

  return new Promise((resolve, reject) => {
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

export const getReportesSalida = async (): Promise<any[]> => {
  const db = await initDB();
  const transaction = db.transaction(DBStore.REPORTES_SALIDA, "readonly");
  const store = transaction.objectStore(DBStore.REPORTES_SALIDA);

  return new Promise((resolve, reject) => {
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};
