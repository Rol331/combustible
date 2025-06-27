// Principales
export interface Maquinaria {
  id: string;
  nombre: string;
  codigo: string;
  serie: string;
  obra_id: string;
}

export interface VMaquinariaInput {
  codigo: string;
  serie: string;
  nombre: string;
  descripcion: string;
  tipo_id: string;
  tipo_combustible_id: string;
  modelo: string;
  year: number;
  year_compra: number;
  obra_id: string;
  placa: string;
  estado: boolean;
}

// Otras interfaces

export interface TipoMaquinaria {
  id: string;
  nombre: string;
  descripcion: string;
}

export interface TipoCombustible {
  id: string;
  nombre: string;
  descripcion: string;
}

// Interfaces para los documentos de maquinaria
export interface DocumentoMaquinaria extends Document {
  maquinaria_id: string;
  documento_id: string;
  fecha_inicio: Date;
  fecha_vencimiento: Date;
  estado: boolean;
  url: string;
}

export interface VDocumentoMaquinariaInput {
  maquinaria_id?: string;
  documento_id?: string;
  fecha_inicio?: Date;
  fecha_vencimiento: Date;
  estado?: boolean;
  url?: string;
  file?: Promise<{
    filename: string;
    mimetype: string;
    encoding: string;
    createReadStream: () => NodeJS.ReadableStream;
  }>;
}

export interface Obra {
  id: string;
  titulo: string;
  nombre: string;
}
