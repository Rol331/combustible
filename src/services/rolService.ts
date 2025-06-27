import { GraphQLClient } from "graphql-request";
import { getCookie } from "@/lib/client-cookies";
import {
  initDB,
  DBStore,
  getAccesosByRol as getAccesosFromDB,
  saveAccesosByRol,
} from "@/lib/db/indexedDB";

export interface Rol {
  id: string;
  nombre: string;
  descripcion: string;
}

interface GetRolByUsuarioIdResponse {
  getRolByUsuarioId: UsuarioRol[];
}

interface CachedUserRoles {
  id: string;
  roles: UsuarioRol[];
  timestamp: number;
}

const GET_ROLES_BY_USUARIO = `
  query getRolByUsuarioId($usuario_id: String!) {
    getRolByUsuarioId(usuario_id: $usuario_id) {
      id
      usuario_id {
        id
        nombres
        apellidos
        dni
      }
      rol_id {
        id
        nombre
        descripcion
      }
    }
  }
`;

const GET_ACCESOS_BY_ROL = `
  query getAccesosByRol($rolId: ID!) {
    getAccesosByRol(rolId: $rolId) {
      id
      nombre
      orden
      accesos {
        id
        ruta
        nombre
        tipo
        parent_id
        orden
        icono
        estado
        permisos {
          id
          nombre
        }
      }
    }
  }
`;

export interface UsuarioRol {
  id: string;
  usuario_id: {
    id: string;
    nombres: string;
    apellidos: string;
    dni: string;
  };
  rol_id: {
    id: string;
    nombre: string;
    descripcion: string;
  };
}

export interface Acceso {
  id: string;
  ruta: string;
  nombre: string;
  tipo: "acceso" | "subacceso";
  parent_id: string;
  orden: number;
  icono: string;
  estado: boolean;
  permisos: {
    id: string;
    nombre: string;
  }[];
}

export interface GrupoAcceso {
  id: string;
  nombre: string;
  orden: number;
  accesos: Acceso[];
}

export class RolService {
  private graphqlClient: GraphQLClient;
  private cacheTimeout = 30 * 60 * 1000; // 30 minutos
  private offlineMode = false;
  private lastSuccessfulSync: number = 0;

  constructor() {
    try {
      const token = getCookie("auth_token");
      this.graphqlClient = new GraphQLClient(
        `${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`,
        {
          headers: {
            Authorization: token ? `Bearer ${token}` : "",
          },
        }
      );
    } catch {
      this.graphqlClient = new GraphQLClient(
        `${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`
      );
    }

    // Verificar el estado de la conexión
    if (typeof window !== "undefined") {
      window.addEventListener("online", this.handleOnline.bind(this));
      window.addEventListener("offline", this.handleOffline.bind(this));
      this.offlineMode = !navigator.onLine;

      // Recuperar última sincronización exitosa
      const lastSync = localStorage.getItem("lastRolesSync");
      if (lastSync) {
        this.lastSuccessfulSync = parseInt(lastSync);
      }
    }
  }

  private handleOnline() {
    this.offlineMode = false;
    console.log("Conexión restablecida");
    // Intentar sincronizar datos cuando se restablece la conexión
    // this.syncRoles();
  }

  private handleOffline() {
    this.offlineMode = true;
    console.log("Modo offline activado");
  }

  private async syncRoles() {
    if (!this.offlineMode && typeof window !== "undefined") {
      try {
        const userId = localStorage.getItem("user")
          ? JSON.parse(localStorage.getItem("user")!).id
          : null;
        if (userId) {
          const result =
            await this.graphqlClient.request<GetRolByUsuarioIdResponse>(
              GET_ROLES_BY_USUARIO,
              { usuario_id: userId }
            );

          if (result.getRolByUsuarioId) {
            await this.setCachedRoles(userId, result.getRolByUsuarioId);
            this.lastSuccessfulSync = Date.now();
            localStorage.setItem(
              "lastRolesSync",
              this.lastSuccessfulSync.toString()
            );
            console.log("Roles sincronizados exitosamente");
          }
        }
      } catch (error) {
        console.error("Error al sincronizar roles:", error);
      }
    }
  }

  private async getCachedRoles(
    usuarioId: string
  ): Promise<UsuarioRol[] | null> {
    if (typeof window === "undefined") return null;

    try {
      const db = await initDB();
      const tx = db.transaction(DBStore.USER_ROLES, "readonly");
      const store = tx.objectStore(DBStore.USER_ROLES);

      return new Promise((resolve, reject) => {
        const request = store.get(usuarioId);

        request.onsuccess = () => {
          const cachedData = request.result as CachedUserRoles | undefined;

          if (cachedData && cachedData.timestamp) {
            const now = Date.now();
            const cacheAge = now - cachedData.timestamp;

            // En modo offline, usamos el caché sin importar la edad
            if (this.offlineMode) {
              console.log("Usando caché en modo offline");
              resolve(cachedData.roles);
              return;
            }

            // En modo online, verificamos la edad del caché
            if (cacheAge < this.cacheTimeout) {
              console.log("Usando caché válido");
              resolve(cachedData.roles);
              return;
            }
          }
          resolve(null);
        };

        request.onerror = () => {
          console.error("Error al obtener roles en caché:", request.error);
          reject(request.error);
        };
      });
    } catch (error) {
      console.error("Error al obtener roles en caché:", error);
      return null;
    }
  }

  private async setCachedRoles(
    usuarioId: string,
    roles: UsuarioRol[]
  ): Promise<void> {
    if (typeof window === "undefined") return;

    try {
      const db = await initDB();
      const tx = db.transaction(DBStore.USER_ROLES, "readwrite");
      const store = tx.objectStore(DBStore.USER_ROLES);

      const cachedData: CachedUserRoles = {
        id: usuarioId,
        roles,
        timestamp: Date.now(),
      };

      await store.put(cachedData);
      console.log("Roles guardados en caché");
    } catch (error) {
      console.error("Error al guardar roles en caché:", error);
    }
  }

  async getRolesByUsuario(usuarioId: string): Promise<UsuarioRol[]> {
    try {
      // Intentar obtener roles desde caché
      const cachedRoles = await this.getCachedRoles(usuarioId);

      // Si estamos en modo offline, usamos el caché si existe
      if (this.offlineMode) {
        if (cachedRoles) {
          console.log("Usando caché en modo offline");
          return cachedRoles;
        }
        console.log("No hay caché disponible en modo offline");
        return [];
      }

      // Si estamos online y no hay caché o está expirado, obtener de la API
      if (!cachedRoles) {
        console.log("Obteniendo roles desde la API");
        const result =
          await this.graphqlClient.request<GetRolByUsuarioIdResponse>(
            GET_ROLES_BY_USUARIO,
            { usuario_id: usuarioId }
          );

        if (
          !result.getRolByUsuarioId ||
          result.getRolByUsuarioId.length === 0
        ) {
          console.error("No se encontraron roles para el usuario:", usuarioId);
          return [];
        }

        // Guardar en caché
        await this.setCachedRoles(usuarioId, result.getRolByUsuarioId);
        this.lastSuccessfulSync = Date.now();
        localStorage.setItem(
          "lastRolesSync",
          this.lastSuccessfulSync.toString()
        );

        return result.getRolByUsuarioId;
      }

      return cachedRoles;
    } catch (error) {
      console.error("Error al obtener roles del usuario:", error);

      // Si hay un error y estamos online, intentamos usar el caché
      if (!this.offlineMode) {
        const cachedRoles = await this.getCachedRoles(usuarioId);
        if (cachedRoles) {
          console.log("Usando caché después de error en la API");
          return cachedRoles;
        }
      }

      return [];
    }
  }

  async getAccesosByRol(rolId: string) {
    try {
      // Primero intentar obtener de IndexedDB
      const cachedAccesos = await getAccesosFromDB(rolId);
      if (cachedAccesos && cachedAccesos.length > 0) {
        // console.log('Accesos obtenidos de IndexedDB para rol:', rolId);
        return cachedAccesos;
      }

      // Si no hay datos en caché, obtener de la API
      const token = getCookie("auth_token");
      if (!token) {
        throw new Error("No hay token de autenticación");
      }

      // console.log('Obteniendo accesos desde API para rol:', rolId);
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            query: GET_ACCESOS_BY_ROL,
            variables: { rolId },
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.errors) {
        throw new Error(
          result.errors[0]?.message || "Error en la operación GraphQL"
        );
      }

      const accesos = result.data.getAccesosByRol;

      // Guardar en IndexedDB para uso futuro solo si hay datos
      if (accesos && accesos.length > 0) {
        // console.log('Guardando accesos en IndexedDB para rol:', rolId);
        await saveAccesosByRol(rolId, accesos);
      }

      return accesos;
    } catch (error) {
      console.error("Error al obtener accesos del rol:", error);
      return [];
    }
  }
}

export const rolService = new RolService();
