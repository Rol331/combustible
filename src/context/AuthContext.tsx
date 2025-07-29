"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { UsuarioRol } from "@/services/rolService";
import { authService } from "@/services/authService";
import { rolService } from "@/services/rolService";
import { saveAccesosByRol, clearAccesosByRol } from "@/lib/db/indexedDB";

interface User {
  id: string;
  name: string;
  email: string;
  role?: string;
}

interface AuthContextType {
  user: User | null;
  selectedRole: UsuarioRol | null;
  login: (token: string, userData: User) => Promise<void>;
  logout: () => void;
  setSelectedRole: (rol: UsuarioRol) => Promise<void>;
  isAuthenticated: boolean;
  isOffline: boolean;
  syncAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [selectedRole, setSelectedRole] = useState<UsuarioRol | null>(null);
  const [isOffline, setIsOffline] = useState(false);

  const logout = useCallback(() => {
    if (typeof window === "undefined") return;

    // Eliminar el token de la cookie
    document.cookie =
      "auth_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    document.cookie =
      "selectedRole=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";

    // Eliminar el usuario y rol de localStorage
    localStorage.removeItem("user");
    localStorage.removeItem("selectedRole");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("lastLogin");
    setUser(null);
    setSelectedRole(null);
  }, [setUser, setSelectedRole]);

  const checkAndRestoreSession = useCallback(async () => {
    if (typeof window === "undefined") return;

    try {
      // Primero intentar obtener el token del localStorage (PWA)
      const storedToken = localStorage.getItem("auth_token");
      const refreshTokenData = localStorage.getItem("refresh_token");

      if (!storedToken && !refreshTokenData) return;

      if (refreshTokenData) {
        const { token, expiresAt } = JSON.parse(refreshTokenData);

        // Si el token ha expirado, intentar refrescarlo solo si estamos online
        if (new Date(expiresAt) < new Date()) {
          if (navigator.onLine) {
            try {
              const newToken = await authService.refreshToken();
              if (newToken) {
                // Guardar en ambos lugares para PWA
                document.cookie = `auth_token=${newToken}; path=/; max-age=${
                  30 * 24 * 60 * 60
                }; SameSite=Lax`;
                localStorage.setItem("auth_token", newToken);
              } else {
                logout();
                return;
              }
            } catch (error) {
              console.warn(
                "No se pudo refrescar el token, pero continuando con sesión offline:",
                error
              );
              // No hacer logout si estamos offline, permitir continuar con la sesión existente
            }
          } else {
            console.log(
              "Estamos offline, manteniendo sesión existente sin refrescar token"
            );
            // Si estamos offline, mantener la sesión existente
            document.cookie = `auth_token=${token}; path=/; max-age=${
              30 * 24 * 60 * 60
            }; SameSite=Lax`;
            localStorage.setItem("auth_token", token);
          }
        } else {
          // Si el token no ha expirado, asegurarse de que esté en ambos lugares
          document.cookie = `auth_token=${token}; path=/; max-age=${
            30 * 24 * 60 * 60
          }; SameSite=Lax`;
          localStorage.setItem("auth_token", token);
        }
      }

      // Verificar si hay un usuario almacenado
      const storedUser = localStorage.getItem("user");
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }

      // Verificar si hay un rol seleccionado
      const storedRole = localStorage.getItem("selectedRole");
      if (storedRole) {
        const role = JSON.parse(storedRole);
        setSelectedRole(role);
        document.cookie = `selectedRole=${JSON.stringify(
          role
        )}; path=/; max-age=${30 * 24 * 60 * 60}; SameSite=Lax`;
      }
    } catch (error) {
      console.error("Error al restaurar la sesión:", error);
      // Solo hacer logout si no estamos offline
      if (navigator.onLine) {
        logout();
      } else {
        console.log("Error en sesión offline, manteniendo estado actual");
      }
    }
  }, [logout]);

  useEffect(() => {
    // Solo ejecutar en el cliente
    if (typeof window === "undefined") return;

    // Verificar y restaurar la sesión al iniciar
    checkAndRestoreSession();

    // Manejar cambios en el estado de la conexión
    const handleOnline = () => {
      console.log("🟢 Conexión online detectada");
      setIsOffline(false);
      syncAuth();
    };

    const handleOffline = () => {
      console.log("🔴 Conexión offline detectada");
      setIsOffline(true);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Verificar estado inicial
    const initialOfflineState = !navigator.onLine;
    console.log(
      "Estado inicial de conexión:",
      initialOfflineState ? "🔴 Offline" : "🟢 Online"
    );
    setIsOffline(initialOfflineState);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [checkAndRestoreSession]);

  const syncAuth = async () => {
    if (typeof window === "undefined" || !authService) return;

    try {
      const refreshTokenData = localStorage.getItem("refresh_token");
      if (!refreshTokenData) return;

      const { token, expiresAt } = JSON.parse(refreshTokenData);

      // Si el token ha expirado, intentar refrescarlo
      if (new Date(expiresAt) < new Date()) {
        const newToken = await authService.refreshToken();
        if (newToken) {
          document.cookie = `auth_token=${newToken}; path=/; max-age=${
            30 * 24 * 60 * 60
          }; SameSite=Lax`;
        }
      } else {
        // Si el token no ha expirado, actualizar la cookie con el token actual
        document.cookie = `auth_token=${token}; path=/; max-age=${
          30 * 24 * 60 * 60
        }; SameSite=Lax`;
      }
    } catch (error) {
      console.error("Error al sincronizar autenticación:", error);
    }
  };

  const login = async (token: string, userData: User) => {
    if (typeof window === "undefined") return;

    // Guardar el token en una cookie con expiración de 30 días
    document.cookie = `auth_token=${token}; path=/; max-age=${
      30 * 24 * 60 * 60
    }; SameSite=Lax`;

    // Guardar el usuario en localStorage
    localStorage.setItem("user", JSON.stringify(userData));
    setUser(userData);

    // Guardar timestamp de último login
    localStorage.setItem("lastLogin", Date.now().toString());

    // Cargar roles y accesos después del login
    // try {
    //   if (userData.id) {
    //     // Limpiar la caché de accesos antes de cargar nuevos datos
    //     await clearAccesosByRol();

    //     const roles = await rolService.getRolesByUsuario(userData.id);
    //     if (roles && roles.length > 0) {
    //       // Cargar accesos para cada rol
    //       await Promise.all(
    //         roles.map(async (rol) => {
    //           try {
    //             const accesos = await rolService.getAccesosByRol(rol.rol_id.id);
    //             if (accesos && accesos.length > 0) {
    //               await saveAccesosByRol(rol.rol_id.id, accesos);
    //             }
    //           } catch (error) {
    //             console.error(
    //               `Error al cargar accesos para el rol ${rol.rol_id.id}:`,
    //               error
    //             );
    //           }
    //         })
    //       );
    //     }
    //   }
    // } catch (error) {
    //   console.error(
    //     "Error al cargar roles y accesos después del login:",
    //     error
    //   );
    // }
  };

  const handleSetSelectedRole = async (rol: UsuarioRol) => {
    if (typeof window === "undefined") return;

    return new Promise<void>((resolve) => {
      // Guardar el rol en localStorage
      localStorage.setItem("selectedRole", JSON.stringify(rol));
      // Guardar el rol en una cookie
      document.cookie = `selectedRole=${JSON.stringify(rol)}; path=/; max-age=${
        30 * 24 * 60 * 60
      }; SameSite=Lax`;
      setSelectedRole(rol);
      resolve();
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        selectedRole,
        login,
        logout,
        setSelectedRole: handleSetSelectedRole,
        isAuthenticated:
          !!user ||
          (typeof window !== "undefined" &&
            localStorage.getItem("user") !== null),
        isOffline,
        syncAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth debe ser usado dentro de un AuthProvider");
  }
  return context;
}
