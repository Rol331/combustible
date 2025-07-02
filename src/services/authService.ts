import { getCookie, AUTH_COOKIE_NAME } from "@/lib/client-cookies";

import { initDB } from "@/lib/db/indexedDB";
import { loadInitialData } from "@/hooks/useTipos";

const API_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL;

interface PendingOperation {
  type: "login" | "refresh";
  timestamp: number;
  data: {
    token?: string;
    usuario?: string;
    contrasenna?: string;
  };
}

class AuthService {
  private refreshPromise: Promise<string> | null = null;
  private pendingOperations: PendingOperation[] = [];

  constructor() {
    // Solo ejecutar en el cliente
    if (typeof window !== "undefined") {
      // Cargar operaciones pendientes al iniciar
      const storedOperations = localStorage.getItem("pendingAuthOperations");
      if (storedOperations) {
        this.pendingOperations = JSON.parse(storedOperations);
      }

      // Intentar procesar operaciones pendientes cuando vuelva a estar online
      window.addEventListener(
        "online",
        this.processPendingOperations.bind(this)
      );
    }
  }

  private async processPendingOperations() {
    if (!navigator.onLine || typeof window === "undefined") return;

    const operations = [...this.pendingOperations];
    this.pendingOperations = [];

    for (const operation of operations) {
      try {
        if (operation.type === "refresh") {
          await this.refreshToken();
        }
      } catch (error) {
        console.error("Error procesando operación pendiente:", error);
        // Si falla, volver a agregar a la cola
        this.pendingOperations.push(operation);
      }
    }

    // Guardar estado actualizado de operaciones pendientes
    if (typeof window !== "undefined") {
      localStorage.setItem(
        "pendingAuthOperations",
        JSON.stringify(this.pendingOperations)
      );
    }
  }

  private addPendingOperation(operation: PendingOperation) {
    if (typeof window === "undefined") return;

    this.pendingOperations.push(operation);
    localStorage.setItem(
      "pendingAuthOperations",
      JSON.stringify(this.pendingOperations)
    );
  }

  async login(usuario: string, contrasenna: string) {
    if (typeof window !== "undefined" && !navigator.onLine) {
      throw new Error(
        "No hay conexión a internet. Por favor, intente nuevamente cuando esté conectado."
      );
    }

    const query = `
      mutation vlogin($usuario: String!, $contrasenna: String!) {
        vlogin(usuario: $usuario, contrasenna: $contrasenna) {
          token
          refreshToken
          usuario
          id
          nombresA
          role {
            id
            nombre
          }
        }
      }
    `;

    try {
      const response = await fetch(`${API_URL}/graphql`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query,
          variables: { usuario, contrasenna },
        }),
      });

      const data = await response.json();

      if (data.errors) {
        throw new Error(data.errors[0].message);
      }

      if (typeof window !== "undefined") {
        // Guardar el token en la cookie con expiración de 30 días
        document.cookie = `auth_token=${
          data.data.vlogin.token
        }; path=/; max-age=${30 * 24 * 60 * 60}; SameSite=Lax`;

        // Guardar el token en localStorage también para PWA
        localStorage.setItem("auth_token", data.data.vlogin.token);

        // Guardar el user_id en localStorage para uso posterior
        localStorage.setItem("user_id", data.data.vlogin.id);

        // Pequeño delay para asegurar que el user_id se guarde
        await new Promise((resolve) => setTimeout(resolve, 100));

        // Inicializar IndexedDB
        await initDB();
        // Cargar datos iniciales después de iniciar sesión
        try {
          await loadInitialData();
          console.log("Datos iniciales cargados correctamente");
        } catch (loadError) {
          console.error("Error al cargar datos iniciales:", loadError);
        }

        // Guardar refresh token en localStorage con expiración de 30 días
        const refreshTokenData = {
          token: data.data.vlogin.refreshToken,
          expiresAt: new Date(
            Date.now() + 30 * 24 * 60 * 60 * 1000
          ).toISOString(),
        };
        localStorage.setItem("refresh_token", JSON.stringify(refreshTokenData));
      }

      return data.data.vlogin;
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : "Error en el inicio de sesión"
      );
    }
  }

  async refreshToken(): Promise<string | null> {
    if (typeof window === "undefined") return null;

    try {
      const refreshTokenData = localStorage.getItem("refresh_token");
      if (!refreshTokenData) return null;

      const { token, expiresAt } = JSON.parse(refreshTokenData);

      // Verificar si el refresh token ha expirado
      if (new Date(expiresAt) < new Date()) {
        localStorage.removeItem("refresh_token");
        localStorage.removeItem("auth_token");
        return null;
      }

      // Si estamos offline, agregar a operaciones pendientes
      if (!navigator.onLine) {
        this.addPendingOperation({
          type: "refresh",
          timestamp: Date.now(),
          data: { token },
        });
        return null;
      }

      const query = `
        mutation RefreshToken($refreshToken: String!) {
          refreshToken(refreshToken: $refreshToken) {
            token
            refreshToken
          }
        }
      `;

      const response = await fetch(`${API_URL}/graphql`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query,
          variables: { refreshToken: token },
        }),
      });

      const data = await response.json();

      if (data.errors) {
        throw new Error(data.errors[0].message);
      }

      const { token: newToken, refreshToken: newRefreshToken } =
        data.data.refreshToken;

      // Actualizar el token en la cookie y localStorage
      document.cookie = `auth_token=${newToken}; path=/; max-age=${
        30 * 24 * 60 * 60
      }; SameSite=Lax`;
      localStorage.setItem("auth_token", newToken);

      // Actualizar el refresh token en localStorage
      const newRefreshTokenData = {
        token: newRefreshToken,
        expiresAt: new Date(
          Date.now() + 30 * 24 * 60 * 60 * 1000
        ).toISOString(),
      };
      localStorage.setItem(
        "refresh_token",
        JSON.stringify(newRefreshTokenData)
      );

      return newToken;
    } catch (error) {
      console.error("Error refreshing token:", error);
      return null;
    }
  }

  logout() {
    if (typeof window === "undefined") return;

    // Eliminar tokens de cookies y localStorage
    document.cookie =
      "auth_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    document.cookie =
      "selectedRole=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    localStorage.removeItem("auth_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user");
    localStorage.removeItem("user_id");
    localStorage.removeItem("selectedRole");
    localStorage.removeItem("pendingAuthOperations");
    this.pendingOperations = [];
  }

  getAuthHeaders() {
    if (typeof window === "undefined") return {};

    // Intentar obtener el token de la cookie primero
    const cookieToken = getCookie(AUTH_COOKIE_NAME);
    if (cookieToken) return { Authorization: `Bearer ${cookieToken}` };

    // Si no hay token en la cookie, intentar obtenerlo del localStorage (para PWA)
    const localStorageToken = localStorage.getItem("auth_token");
    if (localStorageToken)
      return { Authorization: `Bearer ${localStorageToken}` };

    return {};
  }

  async validateToken(token: string): Promise<boolean> {
    // Si estamos offline o en el servidor, asumimos que el token es válido si existe
    if (typeof window === "undefined" || !navigator.onLine) {
      return !!token;
    }

    const query = `
      query ValidateToken {
        validateToken {
          isValid
        }
      }
    `;

    try {
      const response = await fetch(`${API_URL}/graphql`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          query,
        }),
      });

      const data = await response.json();

      if (data.errors) {
        return false;
      }

      return data.data.validateToken.isValid;
    } catch (error) {
      console.error("Error validating token:", error);
      return false;
    }
  }
}

// Exportar una instancia del servicio
export const authService = new AuthService();
