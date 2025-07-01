import { getCookie } from "@/lib/client-cookies";
import { useRouter } from "next/navigation";
import { IngresoCombustibleInput } from "../ingreso/ingreso.type";

const CREATE_REPORTE_INGRESO_COMBUSTIBLE = `
   mutation addIngresoCombustible(
    $user_id: String!
    $reportante_id: String!
    $ids_OC: [String!]
    $combustible_id: String!
    $cantidad_galones: Float!
    $documentos: [Upload]
    $imagenes: [Upload]!
    $fecha_creacion: String!
    $notas: String
    $tipo_guia_remision: TipoGuiaRemisionIC
    $guia_remision: Upload
    $tanqueo_id: String!
  ) {
    addIngresoCombustible(
      user_id: $user_id
      reportante_id: $reportante_id
      ids_OC: $ids_OC
      combustible_id: $combustible_id
      cantidad_galones: $cantidad_galones
      documentos: $documentos
      imagenes: $imagenes
      fecha_creacion: $fecha_creacion
      notas: $notas
      tipo_guia_remision: $tipo_guia_remision
      guia_remision: $guia_remision
      tanqueo_id: $tanqueo_id
    ) {
     id
    }
  }
`;

const validarInformeIngreso = (reporteIngreso: IngresoCombustibleInput) => {
  try {
    if (!reporteIngreso.combustible_id) {
      throw new Error("ID de combustible no encontrado");
    }

    if (!reporteIngreso.cantidad_galones) {
      throw new Error("La cantidad de galones es requerida");
    }

    // La guía de remisión es opcional, no se valida aquí

    // if (!reporteIngreso.notas) {
    //   throw new Error("La nota es requerida");
    // }

    if (!reporteIngreso.reportante_id) {
      throw new Error("El reportante es requerido");
    }

    if (!reporteIngreso.tanqueo_id) {
      throw new Error("El tanque es requerido");
    }

    // // El tipo de guía de remisión es requerido solo si hay guía de remisión
    // if (reporteIngreso.guia_remision && !reporteIngreso.tipo_guia_remision) {
    //   throw new Error(
    //     "El tipo de guía de remisión es requerido cuando se incluye una guía de remisión"
    //   );
    // }

    if (!reporteIngreso.user_id) {
      throw new Error("El usuario es requerido");
    }

    if (!reporteIngreso.fecha_creacion) {
      throw new Error("La fecha es requerida");
    }

    // if (!reporteIngreso.documentos || reporteIngreso.documentos.length === 0) {
    //   throw new Error("Debe incluir al menos un documento adjunto");
    // }

    if (!reporteIngreso.imagenes || reporteIngreso.imagenes.length === 0) {
      throw new Error("Debe incluir al menos una imagen adjunta");
    }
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

export const useSincronizarIngreso = () => {
  const router = useRouter();

  const createReporteIngresoCombustible = async (
    reporteIngreso: IngresoCombustibleInput
  ) => {
    try {
      const token = getCookie("auth_token");
      if (!token) {
        throw new Error("No hay token de autenticación");
      }

      // Validar datos requeridos
      validarInformeIngreso(reporteIngreso);

      // Transformar documentos a formato Upload
      const documentosUpload = await Promise.all(
        reporteIngreso.documentos?.map(async (doc) => {
          return await transformToUpload(doc);
        }) || []
      );

      // Transformar imágenes a formato Upload
      const imagenesUpload = await Promise.all(
        reporteIngreso.imagenes?.map(async (img) => {
          return await transformToUpload(img);
        }) || []
      );

      // Transformar guía de remisión a formato Upload (solo si existe)
      let guiaRemisionUpload: any = null;
      if (reporteIngreso.guia_remision) {
        try {
          guiaRemisionUpload = await transformToUpload(
            reporteIngreso.guia_remision
          );
        } catch (error) {
          console.warn("Error al transformar guía de remisión:", error);
          guiaRemisionUpload = null;
        }
      }

      const formData = new FormData();
      formData.append(
        "operations",
        JSON.stringify({
          query: CREATE_REPORTE_INGRESO_COMBUSTIBLE,
          variables: {
            ...reporteIngreso,
            documentos: [],
            imagenes: [],
            guia_remision: guiaRemisionUpload ? null : null, // Se manejará en el mapa si existe
          },
        })
      );

      // Crear el mapa de archivos
      const mapObject: Record<string, string[]> = {};
      let fileIndex = 0;

      // Mapear documentos
      documentosUpload.forEach((_, index) => {
        mapObject[fileIndex.toString()] = [`variables.documentos.${index}`];
        fileIndex++;
      });

      // Mapear imágenes
      imagenesUpload.forEach((_, index) => {
        mapObject[fileIndex.toString()] = [`variables.imagenes.${index}`];
        fileIndex++;
      });

      // Mapear guía de remisión solo si existe
      if (guiaRemisionUpload) {
        mapObject[fileIndex.toString()] = [`variables.guia_remision`];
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

      // Procesar todos los archivos de documentos
      const documentosPromises = documentosUpload.map((upload, index) =>
        processFile(upload, index)
      );

      // Procesar todos los archivos de imágenes
      const documentosCount = documentosUpload.length;
      const imagenesPromises = imagenesUpload.map((upload, index) =>
        processFile(upload, documentosCount + index)
      );

      // Procesar guía de remisión solo si existe
      let guiaPromise: Promise<void> | null = null;
      if (guiaRemisionUpload) {
        const totalFiles = documentosUpload.length + imagenesUpload.length;
        guiaPromise = processFile(guiaRemisionUpload, totalFiles);
      }

      // Esperar a que todos los archivos se procesen
      const allPromises = [...documentosPromises, ...imagenesPromises];
      if (guiaPromise) {
        allPromises.push(guiaPromise);
      }
      await Promise.all(allPromises);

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

      return result.data.addIngresoCombustible;
    } catch (error) {
      console.error("Error al crear informe completo:", error);
      throw error;
    }
  };

  return {
    createReporteIngresoCombustible,
  };
};
