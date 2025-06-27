// Interfaces base
export interface Persona {
  id: string;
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
  tipo?: string;
  maquinaria_id: string | { id: string; nombre: string };
  empleado_id: string | Persona;
  usuario_id: string | Persona;
  estado: 'pendiente' | 'proceso' | 'completado';
  reporte_tipo_id: string | ReporteTipo;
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
    sistema_maquinaria_id: string | SistemaMaquinaria;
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
  partes_revisadas?: string[];
  checklist?: {
    selectedRol?: string;
    [key: string]: {
      [key: string]: { 
        valor: 'bueno' | 'regular' | 'malo' | null | number; 
        observacion: string;
        roles?: string[];
      };
    } | string | undefined;
  };
}

// Interfaces de datos específicos
export interface MaquinariaEmpleadoData {
  maquinarias: { id: string; nombre: string }[];
  empleados: Persona[];
  reporteTipos: ReporteTipo[];
  sistemasMaquinaria: SistemaMaquinaria[];
}

export interface SearchParams {
  search?: string;
  page?: number;
  limit?: number;
  estado?: string;
  fecha_inicio?: Date;
  fecha_fin?: Date;
  reporte_tipo_id?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface InformeInput {
  titulo: string;
  descripcion: string;
  tipo: string;
  fecha: string;
  estado: string;
}

export interface OrdenTrabajoInput {
  titulo: string;
  descripcion: string;
  prioridad: string;
  fecha_inicio: string;
  fecha_fin: string;
  estado: string;
  reporte_id: string;
} 