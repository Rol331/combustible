import { ReporteMaquinariaCompletoInput } from "@/types/reporte-maquinaria.types";
import { getCookie } from "@/lib/client-cookies";
import { useRouter } from "next/navigation";

const CREATE_REPORTE_COMPLETO = `
  mutation createReporteCompleto($data: ReporteMaquinariaCompletoInput!) {
    createReporteCompleto(data: $data) {
      id
      maquinaria_id
      empleado_id
      usuario_id
      estado
      reporte_tipo_id
      descripcion
      horometro
      fecha
      importancia
      codigo_ot
    }
  }
`;

export const useSincronizarReporte = () => {
  const router = useRouter();

  const createReporteCompleto = async (informe: ReporteMaquinariaCompletoInput) => {
    try {
      const token = getCookie('auth_token');
      if (!token) {
        throw new Error('No hay token de autenticación');
      }

      // Validar datos requeridos
      if (!informe.maquinaria_id) {
        throw new Error('El ID de maquinaria es requerido');
      }

      if (!informe.reporte_tipo_id) {
        throw new Error('El tipo de informe es requerido');
      }

      if (!informe.descripcion) {
        throw new Error('La descripción es requerida');
      }

      if (!informe.archivos || informe.archivos.length === 0) {
        throw new Error('Debe incluir al menos un archivo');
      }

      if (!informe.actividades || informe.actividades.length === 0) {
        throw new Error('Debe incluir al menos una actividad');
      }

      const formData = new FormData();
      formData.append('operations', JSON.stringify({
        query: CREATE_REPORTE_COMPLETO,
        variables: {
          data: {
            ...informe,
            sistemas_maquinaria: informe.sistemas_maquinaria || [],
            archivos: informe.archivos?.map(archivo => ({
              tipo: archivo.tipo || (archivo.file ? 'documento' : ''),
              file: null
            })) || []
          }
        }
      }));

      formData.append('map', JSON.stringify(
        informe.archivos?.reduce((acc, archivo, index) => ({
          ...acc,
          [index]: [`variables.data.archivos.${index}.file`]
        }), {}) || {}
      ));

      const archivosPromises = informe.archivos?.map(async (archivo, index) => {
        if (archivo.file) {
          const file = await archivo.file;
          if ('createReadStream' in file) {
            const stream = file.createReadStream();
            const chunks = [];
            for await (const chunk of stream) {
              chunks.push(chunk);
            }
            const blob = new Blob(chunks, { type: file.mimetype });
            formData.append(index.toString(), blob, file.filename);
          }
        }
      }) || [];
      await Promise.all(archivosPromises);

      const response = await fetch(`${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData
      });

      if (response.status === 401) {
        // Token expirado o inválido
        router.push('/login');
        throw new Error('Sesión expirada. Por favor, inicie sesión nuevamente.');
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.errors?.[0]?.message || `Error HTTP: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.errors) {
        throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
      }

      return result.data.createReporteCompleto;
    } catch (error) {
      console.error('Error al crear informe completo:', error);
      throw error;
    }
  };

  return {
    createReporteCompleto,
  };
}; 