export interface Documento {
  id: string;
  nombre: string;
  descripcion: string;
  url: string;
  tipo: string;
  estado: boolean;
}

export interface VDocumentoInput {
  nombre: string;
  descripcion: string;
  url: string;
  tipo: string;
  estado: boolean;
} 