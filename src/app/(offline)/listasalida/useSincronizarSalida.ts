import { getCookie } from "@/lib/client-cookies";
import { useRouter } from "next/navigation";
import { SalidaCombustibleInput } from "../salida/salida.type";

const CREATE_REPORTE_SALIDA_COMBUSTIBLE = `
  mutation addSalidaCombustible(
    $user_id: String!
    $reportante_id: String!
    $combustible_id: String!
    $cantidad_galones: Float!
    $notas: String
    $foto_equipo: Upload
    $imagenes: [Upload!]
    $fecha_creacion: Date!
    $horometro: Float
    $responsable_id: String!
    $personal_id: String!
    $tanqueo_id: String!
    $recurso_activo_fijo_id: String
    $maquinaria_id: String
    $tipo_equipo: String!
    $obra_id: String!
    $nombre_equipo_nuevo: String
    $imagenes_sustento: [Upload!]!
  ) {
    addSalidaCombustible(
      user_id: $user_id
      reportante_id: $reportante_id
      combustible_id: $combustible_id
      cantidad_galones: $cantidad_galones
      notas: $notas
      foto_equipo: $foto_equipo
      imagenes: $imagenes
      fecha_creacion: $fecha_creacion
      horometro: $horometro
      responsable_id: $responsable_id
      personal_id: $personal_id
      tanqueo_id: $tanqueo_id
      recurso_activo_fijo_id: $recurso_activo_fijo_id
      maquinaria_id: $maquinaria_id
      tipo_equipo: $tipo_equipo
      obra_id: $obra_id
      nombre_equipo_nuevo: $nombre_equipo_nuevo
      imagenes_sustento: $imagenes_sustento
    ) {
      id
    }
  }
`;

const validarInformeSalida = (reporteSalida: SalidaCombustibleInput) => {
  try {
    if (!reporteSalida.user_id) {
      throw new Error("El usuario es requerido");
    }

    if (!reporteSalida.reportante_id) {
      throw new Error("El reportante es requerido");
    }

    if (!reporteSalida.responsable_id) {
      throw new Error("El responsable es requerido");
    }

    if (!reporteSalida.personal_id) {
      throw new Error("El empleado recibido es requerido");
    }

    if (!reporteSalida.obra_id) {
      throw new Error("La obra es requerida");
    }

    if (!reporteSalida.combustible_id) {
      throw new Error("El combustible es requerido");
    }

    if (!reporteSalida.tanqueo_id) {
      throw new Error("El tanqueo es requerido");
    }

    if (!reporteSalida.tipo_equipo) {
      throw new Error("La maquinaria es requerida");
    }

    if (!reporteSalida.cantidad_galones) {
      throw new Error("La cantidad de galones es requerida");
    }

    // if (!reporteSalida.horometro) {
    //   throw new Error("El horómetro es requerido");
    // }

    if (
      !reporteSalida.imagenes_sustento ||
      reporteSalida.imagenes_sustento.length === 0
    ) {
      throw new Error("El sustento es requerido");
    }

    // if (!reporteSalida.notas) {
    //   throw new Error("La nota es requerida");
    // }

    // if (!reporteSalida.imagenes || reporteSalida.imagenes.length === 0) {
    //   throw new Error("Debe incluir al menos una imagen de incidente adjunta");
    // }
  } catch (error: any) {
    throw new Error(error.message);
  }
};

// Función para crear un objeto Upload desde un archivo base64
const createUploadFromBase64 = async (
  base64Data: string,
  filename: string,
  mimetype: string = "application/octet-stream"
) => {
  const response = await fetch(base64Data);
  const blob = await response.blob();
  const file = new File([blob], filename, { type: mimetype });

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

// Función para transformar archivos a formato Upload
const transformToUpload = async (fileData: any): Promise<any> => {
  if (typeof fileData === "string") {
    // Si es un string base64, crear Upload con nombre por defecto
    return createUploadFromBase64(fileData, "archivo.pdf", "application/pdf");
  } else if (fileData && typeof fileData === "object") {
    if ("data" in fileData && "filename" in fileData) {
      // Si es un objeto con data y filename
      const mimetype = fileData.mimetype || "application/octet-stream";
      return createUploadFromBase64(fileData.data, fileData.filename, mimetype);
    } else if ("file" in fileData && fileData.file) {
      // Si ya es un objeto Upload, devolverlo tal como está
      return fileData.file;
    }
  }
  throw new Error("Formato de archivo no válido");
};

export const useSincronizarSalida = () => {
  const router = useRouter();

  const createReporteSalidaCombustible = async (
    reporteSalida: SalidaCombustibleInput
  ) => {
    try {
      const token = getCookie("auth_token");
      if (!token) {
        throw new Error("No hay token de autenticación");
      }

      // Validar datos requeridos
      validarInformeSalida(reporteSalida);

      // Transformar imágenes a formato Upload
      const imagenesUpload = await Promise.all(
        reporteSalida.imagenes?.map(async (img) => {
          return await transformToUpload(img);
        }) || []
      );

      // Transformar imágenes de sustento a formato Upload
      const imagenesSustentoUpload = await Promise.all(
        reporteSalida.imagenes_sustento?.map(async (img) => {
          return await transformToUpload(img);
        }) || []
      );

      // Transformar foto equipo a formato Upload (opcional)
      let fotoEquipoUpload = null;
      if (reporteSalida.foto_equipo) {
        fotoEquipoUpload = await transformToUpload(reporteSalida.foto_equipo);
      }

      const formData = new FormData();
      formData.append(
        "operations",
        JSON.stringify({
          query: CREATE_REPORTE_SALIDA_COMBUSTIBLE,
          variables: {
            ...reporteSalida,
            imagenes: [],
            imagenes_sustento: [],
            foto_equipo: null,
          },
        })
      );

      // Crear el mapa de archivos
      const mapObject: Record<string, string[]> = {};
      let fileIndex = 0;

      // Mapear imágenes
      imagenesUpload.forEach((_, index) => {
        mapObject[fileIndex.toString()] = [`variables.imagenes.${index}`];
        fileIndex++;
      });

      // Mapear imágenes de sustento
      imagenesSustentoUpload.forEach((_, index) => {
        mapObject[fileIndex.toString()] = [
          `variables.imagenes_sustento.${index}`,
        ];
        fileIndex++;
      });

      // Mapear foto equipo (si existe)
      if (fotoEquipoUpload) {
        mapObject[fileIndex.toString()] = [`variables.foto_equipo`];
        fileIndex++;
      }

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

      // Procesar todos los archivos de imágenes
      const imagenesPromises = imagenesUpload.map((upload, index) =>
        processFile(upload, index)
      );

      // Procesar imágenes de sustento
      const imagenesSustentoPromises = imagenesSustentoUpload.map(
        (upload, index) => processFile(upload, imagenesUpload.length + index)
      );

      // Procesar foto equipo (si existe)
      let fotoEquipoPromise = Promise.resolve();
      if (fotoEquipoUpload) {
        fotoEquipoPromise = processFile(
          fotoEquipoUpload,
          imagenesUpload.length + imagenesSustentoUpload.length
        );
      }

      // Esperar a que todos los archivos se procesen
      await Promise.all([
        ...imagenesPromises,
        ...imagenesSustentoPromises,
        fotoEquipoPromise,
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

      return result.data.addSalidaCombustible;
    } catch (error) {
      console.error("Error al crear informe completo:", error);
      throw error;
    }
  };

  return {
    createReporteSalidaCombustible,
  };
};
