export interface RolPermisoAcceso {
  id: string;
  acceso_id: string;
  permiso_id: {
    id: string;
    nombre: string;
  };
  rol_id: string;
  rol_nombre?: string;
}

export interface VRolPermisoAccesoInput {
  acceso_id: string;
  permiso_id: string;
  rol_id: string;
} 