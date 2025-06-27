export interface RolUsuario {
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

export interface VRolUsuarioInput {
    usuario_id: string;
    rol_id: string;
} 