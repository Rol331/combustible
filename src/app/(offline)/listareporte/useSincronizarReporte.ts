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
    }
  }
`;

export const useSincronizarReporte = () => {
  const router = useRouter();

  const createReporteCompleto = async (reporte: ReporteMaquinariaCompletoInput) => {
    try {
      const token = getCookie('auth_token');
      if (!token) {
        throw new Error('No hay token de autenticación');
      }

      const formData = new FormData();
      formData.append('operations', JSON.stringify({
        query: CREATE_REPORTE_COMPLETO,
        variables: {
          data: {
            ...reporte,
            sistemas_maquinaria: reporte.sistemas_maquinaria || [],
            archivos: reporte.archivos?.map(archivo => ({
              tipo: archivo.tipo || (archivo.file ? 'documento' : ''),
              file: null
            })) || []
          }
        }
      }));

      formData.append('map', JSON.stringify(
        reporte.archivos?.reduce((acc, archivo, index) => ({
          ...acc,
          [index]: [`variables.data.archivos.${index}.file`]
        }), {}) || {}
      ));

      const archivosPromises = reporte.archivos?.map(async (archivo, index) => {
        if (archivo.file) {
          const file = await archivo.file;
          const stream = file.createReadStream();
          const chunks = [];
          for await (const chunk of stream) {
            chunks.push(chunk);
          }
          const blob = new Blob(chunks, { type: file.mimetype });
          formData.append(index.toString(), blob, file.filename);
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
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.errors) {
        throw new Error(result.errors[0]?.message || 'Error en la operación GraphQL');
      }

      return result.data.createReporteCompleto;
    } catch (error) {
      console.error('Error al crear reporte completo:', error);
      throw error;
    }
  };

  return {
    createReporteCompleto,
  };
}; 