import { z } from "zod";

export interface SistemaMaquinaria {
  id: string;
  nombre: string;
  descripcion?: string;
}

export interface Actividad {
  id?: string;
  descripcion: string;
}

export const actividadSchema = z.object({
  id: z.string().optional(),
  descripcion: z.string().min(1, "La descripción es requerida"),
});

export const sistemaMaquinariaSchema = z.object({
  id: z.string().optional(),
  sistema_maquinaria_id: z.string(),
  descripcion: z.string(),
});

export const informeMaquinariaInputSchema = z.object({
  usuario_id: z.string(),
  estado: z.enum(["pendiente", "sincronizado"]),
  horometro: z.number(),
  fecha: z.string(),
  reporte_tipo_id: z.union([
    z.string(),
    z.object({
      id: z.string(),
      nombre: z.string()
    })
  ]),
  maquinaria_id: z.string(),
  descripcion: z.string().min(1, "La descripción es requerida"),
  importancia: z.enum(["Alta", "Media", "Baja"]),
  codigo_ot: z.string().optional(),
});

export type InformeMaquinariaInputSchema = z.infer<typeof informeMaquinariaInputSchema>;

export interface ArchivoBase64 {
  filename: string;
  mimetype: string;
  encoding: string;
  data: string;
}

export interface ArchivoStream {
  filename: string;
  mimetype: string;
  encoding: string;
  createReadStream: () => NodeJS.ReadableStream;
}

export interface Archivo {
  id?: string;
  tipo: "imagen" | "documento";
  url?: string;
  filename: string;
  thumbnailUrl?: string;
  originalFile?: {
    data: string;
    mimetype: string;
  };
}

export interface InformeMaquinariaCompletoInput extends InformeMaquinariaInputSchema {
  empleado_id: string;
  actividades: Actividad[];
  sistemas_maquinaria: {
    id?: string;
    sistema_maquinaria_id: string;
    descripcion: string;
  }[];
  archivos: {
    id?: string;
    tipo: "imagen" | "documento";
    file: Promise<ArchivoStream> | ArchivoBase64 | null;
  }[];
} 