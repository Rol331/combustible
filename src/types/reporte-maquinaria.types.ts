// Interfaces base
export interface Persona {
  id: string;
  dni: string;
  nombres: string;
  apellidos: string;
}

export interface ReporteTipo {
  id: string;
  nombre: string;
}

export interface SistemaMaquinaria {
  id: string;
  nombre: string;
}

// Interface unificada para el reporte
export interface ReporteMaquinariaCompletoInput {
  id?: string;
  codigo?: string;
  maquinaria_id: string | { 
    id: string; 
    nombre: string; 
    codigo: string; 
    placa: string; 
    obra_id: string | { id: string; nombre: string }; 
    empleado_asignado?: { 
      id: string; 
      nombres: string; 
      apellidos: string; 
      dni: string; 
      fecha_asignacion: string; 
      estado_asignacion: boolean; 
    }; 
  };
  empleado_id: string | { 
    id: string; 
    nombres: string; 
    apellidos: string; 
    dni: string; 
  };
  usuario_id: string | { 
    id: string; 
    nombres: string; 
    apellidos: string; 
  };
  estado: 'pendiente' | 'proceso' | 'completado';
  reporte_tipo_id: string | { 
    id: string; 
    nombre: string; 
  };
  descripcion: string;
  horometro: number;
  fecha: string | Date;
  importancia: string;
  codigo_ot?: string;
  actividades?: {
    id?: string;
    descripcion: string;
  }[];
  sistemas_maquinaria?: {
    id?: string;
    sistema_maquinaria_id?: string;
    nombre?: string;
    descripcion?: string;
  }[];
  archivos?: {
    id?: string;
    url?: string;
    tipo?: 'imagen' | 'documento';
    file?: Promise<{
      filename: string;
      mimetype: string;
      encoding: string;
      createReadStream: () => NodeJS.ReadableStream;
    }> | null;
  }[];
  nivel_combustible?: number;
}

// Interfaces de datos específicos
export interface MaquinariaEmpleadoData {
  id: string;
  fecha: string;
  horometro: number;
  empleado_id: {
    id: string;
    dni: string;
    nombres: string;
    apellidos: string;
    cargo: string;
  };
  maquinaria_id: {
    id: string;
    nombre: string;
    codigo: string;
    serie: string;
    modelo: string;
    year: number;
    tipo_id: {
      id: string;
      nombre: string;
    };
    placa: string;
    obra_id: {
      id: string;
      nombre: string;
    };
  };
}

export interface SearchParams {
  page?: number;
  limit?: number;
  search?: string;
  estado?: string;
  fecha_inicio?: Date;
  fecha_fin?: Date;
  maquinaria_id?: string;
  empleado_id?: string;
  reporte_tipo_id?: string;
}

export interface PaginatedResponse {
  items: ReporteMaquinariaCompletoInput[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}