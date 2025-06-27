export interface Recurso {
    id: string;
    codigo: string;
    nombre: string;
    cantidad: number;
    unidad_id: string;
    precio_actual: number;
    vigente: boolean;
    tipo_recurso_id: string;
}

// Definimos la interfaz para Obra
export interface Obra {
    id: string;
    titulo: string;
    nombre: string;
    descripcion?: string;
    estado: boolean;
    created_at?: string;
    updated_at?: string;
}

// Definimos la interfaz para TipoReporte
export interface TipoReporte {
    id: string;
    nombre: string;
}

export interface Usuario {
    id: string;
    nombres: string;
    apellidos: string;
    dni: string;
}