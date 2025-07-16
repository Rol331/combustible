import { Usuario } from "@/types/tipos.types";
import { Obra } from "@/types/maquinaria.types";

// Tipos de imagen soportados
export type ImageMimeType =
  | "image/jpeg"
  | "image/png"
  | "image/gif"
  | "image/webp"
  | "image/bmp"
  | "image/tiff";

// Interfaz para las imágenes con metadatos
export interface KimboImagen {
  filename: string;
  data: string; // Base64 data
  mimetype?: ImageMimeType; // Opcional para compatibilidad con datos existentes
  size?: number; // Tamaño en bytes
  width?: number; // Ancho de la imagen
  height?: number; // Alto de la imagen
  uploadedAt?: string; // Fecha de subida
  originalName?: string; // Nombre original del archivo
}

export interface Kimbo {
  id?: string;
  codigo?: number;
  usuario_id: string;
  nivel_kimbo: number;
  reportante_id: string;
  obra_id: string; // Campo agregado para la obra
  fecha_creacion?: string;
  imagenes: KimboImagen[];
}

export interface KimboData {
  id: string;
  fecha_inicio: string;
  fecha_fin: string;
  reportante: Usuario;
  obra: Obra; // Campo agregado para la obra
  codigo: number;
  estado: string;
  data: Kimbo;
}

// Constantes para validación
export const KIMBO_CONSTANTS = {
  MAX_FILE_SIZE: 50 * 1024 * 1024, // 50MB
  ALLOWED_FILE_TYPES: [
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
    "image/bmp",
    "image/tiff",
  ] as ImageMimeType[],
  MAX_IMAGES: 10, // Máximo número de imágenes por reporte
  MIN_NIVEL_KIMBO: 0,
  MAX_NIVEL_KIMBO: 1000, // Ajusta según tus necesidades
} as const;

// Función helper para validar archivos de imagen
export const validateImageFile = (
  file: File
): { isValid: boolean; error?: string } => {
  if (file.size > KIMBO_CONSTANTS.MAX_FILE_SIZE) {
    return {
      isValid: false,
      error: `El archivo no debe superar los ${
        KIMBO_CONSTANTS.MAX_FILE_SIZE / (1024 * 1024)
      }MB`,
    };
  }

  if (
    !KIMBO_CONSTANTS.ALLOWED_FILE_TYPES.includes(file.type as ImageMimeType)
  ) {
    return {
      isValid: false,
      error: `Solo se permiten archivos de imagen: ${KIMBO_CONSTANTS.ALLOWED_FILE_TYPES.join(
        ", "
      )}`,
    };
  }

  return { isValid: true };
};

// Función helper para detectar el tipo MIME basado en la extensión
export const getMimeTypeFromFilename = (filename: string): ImageMimeType => {
  const extension = filename.toLowerCase().split(".").pop();
  switch (extension) {
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "png":
      return "image/png";
    case "gif":
      return "image/gif";
    case "webp":
      return "image/webp";
    case "bmp":
      return "image/bmp";
    case "tiff":
    case "tif":
      return "image/tiff";
    default:
      return "image/jpeg"; // fallback
  }
};
