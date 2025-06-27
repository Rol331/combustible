export interface Empleado {
  id: string;
  dni: string;
  nombres: string;
  apellidos: string;
  telefono: string;
  contacto: string;
  telefono_secundario: string;
  cargo_id: string | { id: string; nombre: string };
  estado: boolean;
  created_at: string;
  updated_at: string;
}

export interface VEmpleadoInput {
  dni: string;
  nombres: string;
  apellidos: string;
  telefono: string;
  contacto: string;
  telefono_secundario: string;
  cargo_id: string;
  estado: boolean;
}

export interface Cargo {
  id: string;
  nombre: string;
}

export interface VDocumentoEmpleadoInput {
  empleado_id: string;
  documento_id: string;
  fecha: string;
  estado: boolean;
  file?: File;
}

export interface VMaquinariaEmpleadoInput {
  empleado_id: string;
  maquinaria_id: string;
  fecha: string;
  estado: boolean;
}

export interface VMaquinariaEmpleado {
  id: string;
  empleado_id: {
    id: string;
    dni: string;
    nombres: string;
    apellidos: string;
  };
  maquinaria_id: {
    id: string;
    codigo: string;
    serie: string;
    nombre: string;
    placa: string;
  };
  fecha: string;
  estado: boolean;
} 