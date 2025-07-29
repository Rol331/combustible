import { useRouter } from "next/navigation";
import { getCookie } from "@/lib/client-cookies";

const CREATE_REPORTE_KIMBO = `
   mutation addReporteKimbo(
    $reportante_id: String!
    $usuario_id: String!
    $nivel_kimbo: Float!
    $estado: String!
    $fecha_inicio: Date!
    $fecha_fin: Date!
    $imagenes: [Upload]
    $obra_id: String!
  ) {
    addReporteKimbo(
      reportante_id: $reportante_id
      usuario_id: $usuario_id
      nivel_kimbo: $nivel_kimbo
      estado: $estado
      fecha_inicio: $fecha_inicio
      fecha_fin: $fecha_fin
      imagenes: $imagenes
      obra_id: $obra_id
    ) {
      status
      message
      data {
        id
      }
    }
  }
`;

interface KimboInput {
  reportante_id: string;
  usuario_id: string;
  nivel_kimbo: number;
  estado: string;
  fecha_inicio: string;
  fecha_fin: string;
  imagenes: File[];
  obra_id: string;
}

// Función auxiliar para transformar File a formato Upload con timeout
const transformToUpload = async (file: File) => {
  try {
    console.log(`Transformando archivo: ${file.name} (${file.size} bytes)`);

    return {
      filename: file.name,
      mimetype: file.type,
      encoding: "7bit",
      createReadStream: () => {
        const stream = new ReadableStream({
          start(controller) {
            file
              .arrayBuffer()
              .then((buffer) => {
                controller.enqueue(new Uint8Array(buffer));
                controller.close();
              })
              .catch((error) => {
                controller.error(error);
              });
          },
        });
        return stream;
      },
    };
  } catch (error) {
    console.error(`Error transformando archivo ${file.name}:`, error);
    throw new Error(
      `Error transformando archivo ${file.name}: ${
        error instanceof Error ? error.message : "Error desconocido"
      }`
    );
  }
};

export const useSincronizarKimbo = () => {
  const router = useRouter();

  const createReporteKimbo = async (reporteKimbo: KimboInput) => {
    try {
      const token = getCookie("auth_token");
      if (!token) {
        throw new Error("No hay token de autenticación");
      }

      console.log("Iniciando procesamiento de archivos de kimbo...");

      // Transformar imágenes a formato Upload con timeout
      console.log(
        `Procesando ${reporteKimbo.imagenes?.length || 0} imágenes...`
      );
      const imagenesUpload = await Promise.all(
        reporteKimbo.imagenes?.map(async (img, index) => {
          console.log(
            `Procesando imagen ${index + 1}/${
              reporteKimbo.imagenes?.length || 0
            }: ${img.name}`
          );
          return await transformToUpload(img);
        }) || []
      );

      console.log("Preparando FormData...");

      const formData = new FormData();
      formData.append(
        "operations",
        JSON.stringify({
          query: CREATE_REPORTE_KIMBO,
          variables: {
            reportante_id: reporteKimbo.reportante_id,
            usuario_id: reporteKimbo.usuario_id,
            nivel_kimbo: reporteKimbo.nivel_kimbo,
            estado: reporteKimbo.estado,
            fecha_inicio: reporteKimbo.fecha_inicio,
            fecha_fin: reporteKimbo.fecha_fin,
            imagenes: [],
            obra_id: reporteKimbo.obra_id,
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

      formData.append("map", JSON.stringify(mapObject));

      // Función auxiliar para procesar un archivo y agregarlo al FormData con timeout
      const processFile = async (upload: any, index: number): Promise<void> => {
        return new Promise((resolve, reject) => {
          const timeout = setTimeout(() => {
            reject(new Error(`Timeout procesando archivo ${upload.filename}`));
          }, 15000); // 15 segundos timeout

          try {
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
                  clearTimeout(timeout);
                  const blob = new Blob(chunks, { type: upload.mimetype });
                  formData.append(index.toString(), blob, upload.filename);
                  resolve();
                  return Promise.resolve();
                }
                chunks.push(value!);
                return reader.read().then(processText);
              })
              .catch((error: any) => {
                clearTimeout(timeout);
                reject(error);
              });
          } catch (error) {
            clearTimeout(timeout);
            reject(error);
          }
        });
      };

      console.log("Procesando archivos para FormData...");

      // Procesar todos los archivos de imágenes
      const imagenesPromises = imagenesUpload.map((upload, index) =>
        processFile(upload, index)
      );

      // Esperar a que todos los archivos se procesen
      await Promise.all(imagenesPromises);

      console.log("Archivos procesados, enviando petición al servidor...");

      // Crear un AbortController para timeout de la petición
      // Aumentar timeout para manejar múltiples imágenes
      const totalFiles = imagenesUpload.length;
      const timeoutPerFile = 5000; // 5 segundos por archivo
      const baseTimeout = 30000; // 30 segundos base
      const dynamicTimeout = Math.max(baseTimeout, totalFiles * timeoutPerFile);

      console.log(
        `Timeout configurado: ${dynamicTimeout}ms para ${totalFiles} archivos`
      );

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), dynamicTimeout);

      try {
        console.log(
          `Iniciando petición HTTP con timeout de ${dynamicTimeout}ms...`
        );
        const startTime = Date.now();

        const response = await fetch(
          `${process.env.NEXT_PUBLIC_GRAPHQL_URL}/graphql`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
            },
            body: formData,
            signal: controller.signal,
          }
        );

        const endTime = Date.now();
        const duration = endTime - startTime;
        console.log(`Petición HTTP completada en ${duration}ms`);

        clearTimeout(timeoutId);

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

        console.log("Sincronización de kimbo completada exitosamente");
        return result.data.addReporteKimbo;
      } catch (error: unknown) {
        clearTimeout(timeoutId);
        if (error instanceof Error && error.name === "AbortError") {
          throw new Error(
            "La petición tardó demasiado tiempo. Verifique su conexión a internet."
          );
        }
        throw error;
      }
    } catch (error) {
      console.error("Error al crear reporte kimbo:", error);
      throw error;
    }
  };

  return {
    createReporteKimbo,
  };
};
