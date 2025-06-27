export interface Acceso {
  id: string;
  ruta: string;
  grupo_id: {
    id: string;
    nombre: string;
    orden: number;
  };
  nombre: string;
  tipo: string;
  parent_id: string;
  orden: number;
  icono: string;
  estado: boolean;
}

export interface VAccesoInput {
  ruta: string;
  grupo_id: string;
  nombre: string;
  tipo: string;
  parent_id: string;
  orden: number;
  icono: string;
  estado: boolean;
} 