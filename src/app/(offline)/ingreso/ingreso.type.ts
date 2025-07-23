export interface IngresoCombustibleInput {
  id?: string;
  codigo?: number;
  user_id: string;
  reportante_id: string;
  combustible_id: string;
  tanqueo_id: string;
  cantidad_galones: number;
  tipo_guia_remision: string;
  fecha_creacion?: string;
  fecha_inicio?: string;
  fecha_fin?: string;
  obra_id: string;
  guia_remision:
    | string
    | {
        filename: string;
        data: string; // Base64 data
      };
  notas: string;
  ordenes_compra: string[];
  documentos: {
    id?: string;
    url?: string;
    tipo?: "imagen" | "documento";
    file?: {
      filename: string;
      mimetype: string;
      encoding: string;
      data: string; // Base64 data
      createReadStream?: () => NodeJS.ReadableStream;
    } | null;
  }[];
  imagenes: {
    id?: string;
    url?: string;
    tipo?: "imagen" | "documento";
    file?: {
      filename: string;
      mimetype: string;
      encoding: string;
      data: string; // Base64 data
      createReadStream?: () => NodeJS.ReadableStream;
    } | null;
  }[];
  ids_OC?: string[];
}
