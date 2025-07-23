import { useRouter } from "next/navigation";
import { getCookie } from "@/lib/client-cookies";

const CREATE_REPORTE_ALMACEN = `
  mutation addAlmacenCombustible(
    $user_id: String!
    $reportante_id: String!
    $responsable_id: String!
    $personal_id: String!
    $obra_id: String!
    $combustible_id: String!
    $tanqueo_id: String!
    $almacenajes: [String!]!
    $cantidad_galones: Float!
    $foto_almacenaje: Upload
    $imagenes_sustento: [Upload!]
    $notas_incidente: String
    $imagenes_incidente: [Upload!]
    $fecha_inicio: Date!
    $fecha_fin: Date!
  ) {
    addAlmacenCombustible(
      user_id: $user_id
      reportante_id: $reportante_id
      responsable_id: $responsable_id
      personal_id: $personal_id
      obra_id: $obra_id
      combustible_id: $combustible_id
      tanqueo_id: $tanqueo_id
      almacenajes: $almacenajes
      cantidad_galones: $cantidad_galones
      foto_almacenaje: $foto_almacenaje
      imagenes_sustento: $imagenes_sustento
      notas_incidente: $notas_incidente
      imagenes_incidente: $imagenes_incidente
      fecha_inicio: $fecha_inicio
      fecha_fin: $fecha_fin
    ) {
      status
      message
      data {
        id
      }
    }
  }
`;

interface AlmacenajeInput {
  user_id: string;
  reportante_id: string;
  responsable_id: string;
  personal_id: string;
  obra_id: string;
  combustible_id: string;
  tanqueo_id: string;
  almacenajes: string[];
  cantidad_galones: number;
  foto_almacenaje: File;
  imagenes_sustento: File[];
  notas_incidente?: string;
  imagenes_incidente?: File[];
  fecha_inicio: string;
  fecha_fin: string;
}

// Función auxiliar para validar datos de almacenaje
const validarInformeAlmacenaje = (reporteAlmacenaje: AlmacenajeInput) => {
  // Solo validar campos opcionales que podrían causar problemas
  if (
    reporteAlmacenaje.almacenajes &&
    reporteAlmacenaje.almacenajes.length === 0
  ) {
    throw new Error("almacenajes no puede estar vacío si se proporciona");
  }
};

// Función auxiliar para transformar archivos a formato Upload
const transformToUpload = async (file: File) => {
  return {
    filename: file.name,
    mimetype: file.type,
    encoding: "7bit",
    createReadStream: () => {
      const stream = new ReadableStream({
        start(controller) {
          file.arrayBuffer().then((buffer) => {
            controller.enqueue(new Uint8Array(buffer));
            controller.close();
          });
        },
      });
      return stream;
    },
  };
};

export const useSincronizarAlmacenaje = () => {
  const router = useRouter();

  const createReporteAlmacenaje = async (
    reporteAlmacenaje: AlmacenajeInput
  ) => {
    try {
      const token = getCookie("auth_token");
      if (!token) {
        throw new Error("No hay token de autenticación");
      }

      // Validar datos requeridos
      validarInformeAlmacenaje(reporteAlmacenaje);

      // Transformar foto almacenaje a formato Upload
      const fotoAlmacenajeUpload = await transformToUpload(
        reporteAlmacenaje.foto_almacenaje
      );

      // Transformar imágenes de sustento a formato Upload
      const imagenesSustentoUpload = await Promise.all(
        reporteAlmacenaje.imagenes_sustento?.map(async (img: File) => {
          return await transformToUpload(img);
        }) || []
      );

      // Transformar imágenes de incidente a formato Upload (opcional)
      const imagenesIncidenteUpload = await Promise.all(
        reporteAlmacenaje.imagenes_incidente?.map(async (img: File) => {
          return await transformToUpload(img);
        }) || []
      );

      const formData = new FormData();
      formData.append(
        "operations",
        JSON.stringify({
          query: CREATE_REPORTE_ALMACEN,
          variables: {
            ...reporteAlmacenaje,
            foto_almacenaje: null,
            imagenes_sustento: [],
            imagenes_incidente: [],
          },
        })
      );

      // Crear el mapa de archivos
      const mapObject: Record<string, string[]> = {};
      let fileIndex = 0;

      // Mapear foto almacenaje
      mapObject[fileIndex.toString()] = [`variables.foto_almacenaje`];
      fileIndex++;

      // Mapear imágenes de sustento
      imagenesSustentoUpload.forEach((_: any, index: number) => {
        mapObject[fileIndex.toString()] = [
          `variables.imagenes_sustento.${index}`,
        ];
        fileIndex++;
      });

      // Mapear imágenes de incidente
      imagenesIncidenteUpload.forEach((_: any, index: number) => {
        mapObject[fileIndex.toString()] = [
          `variables.imagenes_incidente.${index}`,
        ];
        fileIndex++;
      });

      formData.append("map", JSON.stringify(mapObject));

      // Función auxiliar para procesar un archivo y agregarlo al FormData
      const processFile = async (upload: any, index: number): Promise<void> => {
        return new Promise((resolve, reject) => {
          const stream = upload.createReadStream();
          const reader = stream.getReader();
          const chunks: Uint8Array[] = [];

          reader
            .read()
            .then(function processText({
              done,
              value,
            }: {
              done: boolean;
              value: Uint8Array | undefined;
            }): Promise<void> {
              if (done) {
                const blob = new Blob(chunks, { type: upload.mimetype });
                formData.append(index.toString(), blob, upload.filename);
                resolve();
                return Promise.resolve();
              }
              chunks.push(value!);
              return reader.read().then(processText);
            })
            .catch(reject);
        });
      };

      // Procesar foto almacenaje
      const fotoAlmacenajePromise = processFile(fotoAlmacenajeUpload, 0);

      // Procesar imágenes de sustento
      const imagenesSustentoPromises = imagenesSustentoUpload.map(
        (upload: any, index: number) => processFile(upload, 1 + index)
      );

      // Procesar imágenes de incidente
      const imagenesIncidentePromises = imagenesIncidenteUpload.map(
        (upload: any, index: number) =>
          processFile(upload, 1 + imagenesSustentoUpload.length + index)
      );

      // Esperar a que todos los archivos se procesen
      await Promise.all([
        fotoAlmacenajePromise,
        ...imagenesSustentoPromises,
        ...imagenesIncidentePromises,
      ]);

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      if (response.status === 401) {
        // Token expirado o inválido
        router.push("/login");
        throw new Error(
          "Sesión expirada. Por favor, inicie sesión nuevamente."
        );
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(
          errorData?.errors?.[0]?.message || `Error HTTP: ${response.status}`
        );
      }

      const result = await response.json();

      if (result.errors) {
        throw new Error(
          result.errors[0]?.message || "Error en la operación GraphQL"
        );
      }

      return result.data.addAlmacenCombustible;
    } catch (error) {
      console.error("Error al crear informe de almacenaje:", error);
      throw error;
    }
  };

  return {
    createReporteAlmacenaje,
  };
};
