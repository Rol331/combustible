export const LIST_TIPO_MAQUINARIAS = `
  query ListTipoMaquinarias {
    listVTipoMaquinarias {
      id
      nombre
      descripcion
    }
  }
`;

export const LIST_TIPO_COMBUSTIBLES = `
  query ListTipoCombustibles {
    listVTipoCombustibles {
      id
      nombre
      descripcion
    }
  }
`;

export const LIST_OBRAS = `
  query ListObras {
    listObras {
      id
      nombre
      descripcion
      estado
    }
  }
`;

export const LIST_CARGOS = `
  query ListCargos {
    listVCargos {
      id
      nombre
    }
  }
`;

export const LIST_OBRAS_BY_USER = `
  query ListObrasByUser($user_id: String!) {
    getObrasByUsuario(user_id: $user_id) {
    id
    nombre
    descripcion
    estado
    }
  }
`;

export const LIST_MAQUINARIAS = `
  query listVMaquinarias {
    listaMaquinarias {
      id
      nombre
      codigo
      serie
      obra_id
    }
  }
`;

export const LIST_ROLES = `
  query listVRoles {
    listVRoles {
      id
      nombre
      descripcion
    }
  }
`;

export const LIST_REPORTE_TIPOS = `
  query listVReporteTipos {
    listVReporteTipos {
      id
      nombre
    }
  }
`;

export const LIST_SISTEMA_MAQUINARIAS = `
  query listVSistemaMaquinarias {
    listVSistemaMaquinarias {
      id
      nombre
    }
  }
`;

export const LIST_RECURSOS = `
  query listRecurso {
    listRecurso {
      id
      codigo
      nombre
      cantidad
      unidad_id
      precio_actual
      vigente
      tipo_recurso_id
    }
  }
`;

export const LIST_USUARIOS = `
  query getAllUsuarios {
    getAllUsuarios {
      id
      nombres
      apellidos
      dni
    }
  }
`;

export const LIST_EMPLEADOS = `
  query listVEmpleados {
    listVEmpleados {
      id
      dni
      nombres
      apellidos
      telefono
    }
  }
`;

export const LIST_UNIDADES = `
  query listUnidad {
    listUnidad {
      id
      unidad_id
      nombre
      descripcion
    }
  }
`;

export const LIST_TIPO_RECURSOS = `
  query listTipoRecurso {
    listTipoRecurso {
      id
      nombre
      codigo
    }
  }
`;

export const LIST_COMBUSTIBLES = `
  query listCombustibles {
    listCombustibles {
      id
      nombre
    }
  }
`;

export const LIST_TANQUEOS_COMBUSTIBLES = `
  query listTanqueoCombustibles {
    listTanqueoCombustibles {
      id
      nombre
      combustible_id
    }
  }
`;

export const LIST_RECURSOS_ACTIVOS_FIJOS = `
  query listaRecursosActivoFijosByCombustible {
    listaRecursosActivoFijosByCombustible {
      id
      obra_id
      obra_bodega_id
      obra_bodega_nombre
      recurso_id
      recurso_recurso_id
      recurso_codigo
      recurso_nombre
      combustible_ids
    }
  }
`;
