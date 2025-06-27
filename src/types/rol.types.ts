export interface Rol {
  id: string;
  nombre: string;
  descripcion: string;
  created_at: string;
  updated_at: string;
}

export interface VRolInput {
  nombre: string;
  descripcion: string;
}

export interface PermissionsState {
  ver: boolean;
  crear: boolean;
  editar: boolean;
  eliminar: boolean;
}

export type PermissionsMap = Record<string, PermissionsState>;

// Otras interfaces
export interface Permiso {
  id: string;
  nombre: string;
}

export interface PermisosFormateados {
  [key: string]: {
    ver: { id: string; value: boolean };
    crear: { id: string; value: boolean };
    editar: { id: string; value: boolean };
    eliminar: { id: string; value: boolean };
  };
}
