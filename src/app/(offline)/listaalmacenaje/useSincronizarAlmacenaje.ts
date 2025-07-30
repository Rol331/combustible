import { useRouter } from "next/navigation";
import { getCookie } from "@/lib/client-cookies";

// Función para obtener MIME type basado en la extensión del archivo
const getMimeTypeFromExtension = (extension?: string): string | null => {
  if (!extension) return null;

  const mimeTypes: Record<string, string> = {
    // Imágenes
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    gif: "image/gif",
    webp: "image/webp",
    svg: "image/svg+xml",
    bmp: "image/bmp",
    ico: "image/x-icon",
    tiff: "image/tiff",
    tif: "image/tiff",
    heic: "image/heic",
    heif: "image/heif",

    // Documentos
    pdf: "application/pdf",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    xls: "application/vnd.ms-excel",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ppt: "application/vnd.ms-powerpoint",
    pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    txt: "text/plain",
    rtf: "application/rtf",
    odt: "application/vnd.oasis.opendocument.text",
    ods: "application/vnd.oasis.opendocument.spreadsheet",
    odp: "application/vnd.oasis.opendocument.presentation",

    // Archivos de texto
    html: "text/html",
    htm: "text/html",
    css: "text/css",
    js: "application/javascript",
    json: "application/json",
    xml: "application/xml",
    yaml: "application/x-yaml",
    yml: "application/x-yaml",

    // Comprimidos
    zip: "application/zip",
    rar: "application/vnd.rar",
    "7z": "application/x-7z-compressed",
    tar: "application/x-tar",
    gz: "application/gzip",
    bz2: "application/x-bzip2",

    // Audio
    mp3: "audio/mpeg",
    wav: "audio/wav",
    ogg: "audio/ogg",
    m4a: "audio/mp4",
    aac: "audio/aac",
    flac: "audio/flac",
    wma: "audio/x-ms-wma",

    // Video
    mp4: "video/mp4",
    avi: "video/x-msvideo",
    mov: "video/quicktime",
    wmv: "video/x-ms-wmv",
    flv: "video/x-flv",
    webm: "video/webm",
    mkv: "video/x-matroska",
    m4v: "video/x-m4v",
    "3gp": "video/3gpp",

    // Otros
    csv: "text/csv",
    tsv: "text/tab-separated-values",
    log: "text/plain",
    md: "text/markdown",
    markdown: "text/markdown",
  };

  return mimeTypes[extension] || null;
};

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

// Función para detectar si es un dispositivo móvil
const isMobileDevice = (): boolean => {
  if (typeof window === "undefined") return false;

  // Detectar móvil por User Agent
  const userAgent =
    navigator.userAgent || navigator.vendor || (window as any).opera;
  const mobileRegex =
    /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i;

  // Detectar por características del dispositivo
  const isMobileByFeatures =
    "ontouchstart" in window ||
    navigator.maxTouchPoints > 0 ||
    (window as any).orientation !== undefined;

  return mobileRegex.test(userAgent) || isMobileByFeatures;
};

// Función para optimizar archivos según su tipo (compatible con móviles)
const optimizeFile = async (file: File): Promise<File> => {
  try {
    // Detectar si es una imagen
    const isImage = file.type.startsWith("image/");
    const isLargeFile = file.size > 1024 * 1024; // Más de 1MB
    const isMobile = isMobileDevice();

    console.log(
      `Optimizando archivo: ${file.name} (${file.size} bytes, tipo: ${file.type}, móvil: ${isMobile})`
    );

    // Si es una imagen grande, comprimirla
    if (isImage && isLargeFile) {
      if (isMobile) {
        return await compressImageMobile(file);
      } else {
        return await compressImage(file);
      }
    }

    // Si es un archivo grande pero no es imagen, verificar si se puede optimizar
    if (isLargeFile && !isImage) {
      console.log(`Archivo grande no optimizable: ${file.name} (${file.type})`);
    }

    // Para archivos pequeños o ya optimizados, devolver tal como están
    return file;
  } catch (error) {
    console.warn(`Error optimizando archivo ${file.name}:`, error);
    return file; // Devolver archivo original si falla la optimización
  }
};

// Función para comprimir imágenes en móviles (más simple y compatible)
const compressImageMobile = async (
  file: File,
  maxWidth: number = 1280, // Resolución más baja para móviles
  maxHeight: number = 720,
  quality: number = 0.6 // Calidad más baja para móviles
): Promise<File> => {
  return new Promise((resolve) => {
    try {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      if (!ctx) {
        console.warn("Canvas 2D no disponible en móvil, devolviendo original");
        resolve(file);
        return;
      }

      const img = new Image();

      img.onload = () => {
        try {
          // Calcular nuevas dimensiones manteniendo proporción
          let { width, height } = img;

          if (width > maxWidth) {
            height = (height * maxWidth) / width;
            width = maxWidth;
          }

          if (height > maxHeight) {
            width = (width * maxHeight) / height;
            height = maxHeight;
          }

          // Configurar canvas con dimensiones más pequeñas para móviles
          canvas.width = width;
          canvas.height = height;

          // Dibujar imagen redimensionada
          ctx.drawImage(img, 0, 0, width, height);

          // Usar toDataURL en lugar de toBlob para mejor compatibilidad móvil
          try {
            const dataURL = canvas.toDataURL("image/jpeg", quality);

            // Convertir dataURL a File
            const byteString = atob(dataURL.split(",")[1]);
            const mimeString = dataURL
              .split(",")[0]
              .split(":")[1]
              .split(";")[0];
            const ab = new ArrayBuffer(byteString.length);
            const ia = new Uint8Array(ab);

            for (let i = 0; i < byteString.length; i++) {
              ia[i] = byteString.charCodeAt(i);
            }

            const blob = new Blob([ab], { type: mimeString });
            const compressedFile = new File([blob], file.name, {
              type: "image/jpeg",
              lastModified: Date.now(),
            });

            const reductionPercent = Math.round(
              (1 - compressedFile.size / file.size) * 100
            );
            console.log(
              `Imagen comprimida (móvil): ${file.size} → ${compressedFile.size} bytes (${reductionPercent}% reducción)`
            );
            resolve(compressedFile);
          } catch (toDataURLError) {
            console.warn(
              "Error con toDataURL, intentando toBlob:",
              toDataURLError
            );

            // Fallback a toBlob si toDataURL falla
            canvas.toBlob(
              (blob) => {
                if (blob) {
                  const compressedFile = new File([blob], file.name, {
                    type: "image/jpeg",
                    lastModified: Date.now(),
                  });
                  const reductionPercent = Math.round(
                    (1 - compressedFile.size / file.size) * 100
                  );
                  console.log(
                    `Imagen comprimida (móvil fallback): ${file.size} → ${compressedFile.size} bytes (${reductionPercent}% reducción)`
                  );
                  resolve(compressedFile);
                } else {
                  console.warn(
                    "No se pudo comprimir la imagen en móvil, devolviendo original"
                  );
                  resolve(file);
                }
              },
              "image/jpeg",
              quality
            );
          }
        } catch (canvasError) {
          console.warn("Error procesando canvas en móvil:", canvasError);
          resolve(file);
        }
      };

      img.onerror = () => {
        console.warn(
          "Error cargando imagen para compresión en móvil, devolviendo original"
        );
        resolve(file);
      };

      // Usar createObjectURL con manejo de errores para móviles
      try {
        const objectURL = URL.createObjectURL(file);
        img.src = objectURL;

        // Limpiar el objectURL después de cargar
        const originalOnload = img.onload;
        img.onload = () => {
          URL.revokeObjectURL(objectURL);
          if (originalOnload) {
            (originalOnload as any)();
          }
        };
      } catch (urlError) {
        console.warn("Error con createObjectURL en móvil:", urlError);
        // Fallback: usar FileReader
        const reader = new FileReader();
        reader.onload = (e) => {
          if (e.target?.result) {
            img.src = e.target.result as string;
          } else {
            resolve(file);
          }
        };
        reader.onerror = () => resolve(file);
        reader.readAsDataURL(file);
      }
    } catch (error) {
      console.warn("Error general en compresión móvil:", error);
      resolve(file);
    }
  });
};

// Función para comprimir imágenes (versión desktop)
const compressImage = async (
  file: File,
  maxWidth: number = 1920,
  maxHeight: number = 1080,
  quality: number = 0.7
): Promise<File> => {
  return new Promise((resolve) => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;
    const img = new Image();

    img.onload = () => {
      // Calcular nuevas dimensiones manteniendo proporción
      let { width, height } = img;

      if (width > maxWidth) {
        height = (height * maxWidth) / width;
        width = maxWidth;
      }

      if (height > maxHeight) {
        width = (width * maxHeight) / height;
        height = maxHeight;
      }

      // Configurar canvas
      canvas.width = width;
      canvas.height = height;

      // Dibujar imagen redimensionada
      ctx.drawImage(img, 0, 0, width, height);

      // Convertir a blob con compresión
      canvas.toBlob(
        (blob) => {
          if (blob) {
            const compressedFile = new File([blob], file.name, {
              type: "image/jpeg",
              lastModified: Date.now(),
            });
            const reductionPercent = Math.round(
              (1 - compressedFile.size / file.size) * 100
            );
            console.log(
              `Imagen comprimida: ${file.size} → ${compressedFile.size} bytes (${reductionPercent}% reducción)`
            );
            resolve(compressedFile);
          } else {
            console.warn(
              "No se pudo comprimir la imagen, devolviendo original"
            );
            resolve(file);
          }
        },
        "image/jpeg",
        quality
      );
    };

    img.onerror = () => {
      console.warn(
        "Error cargando imagen para compresión, devolviendo original"
      );
      resolve(file);
    };

    img.src = URL.createObjectURL(file);
  });
};

// Función auxiliar para transformar File a formato Upload con timeout
const transformToUpload = async (file: File) => {
  try {
    console.log(`Transformando archivo: ${file.name} (${file.size} bytes)`);

    // Optimizar el archivo antes de procesarlo
    const optimizedFile = await optimizeFile(file);

    // Determinar el MIME type apropiado
    let finalMimetype = optimizedFile.type;
    if (!finalMimetype || finalMimetype.trim() === "") {
      // Intentar inferir el MIME type desde la extensión del archivo
      const extension = optimizedFile.name.split(".").pop()?.toLowerCase();
      const inferredMimetype = getMimeTypeFromExtension(extension);

      if (!inferredMimetype) {
        throw new Error(
          `No se pudo determinar el MIME type para el archivo: ${optimizedFile.name}. Asegúrate de que el archivo tenga una extensión válida.`
        );
      }

      finalMimetype = inferredMimetype;
      console.log(`MIME type vacío detectado, asignando: ${finalMimetype}`);
    }

    return {
      filename: optimizedFile.name,
      mimetype: finalMimetype,
      encoding: "7bit",
      createReadStream: () => {
        const stream = new ReadableStream({
          start(controller) {
            optimizedFile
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

      console.log("Iniciando procesamiento de archivos de almacenaje...");

      // Transformar foto almacenaje a formato Upload con timeout
      console.log("Procesando foto de almacenaje...");
      const fotoAlmacenajeUpload = await transformToUpload(
        reporteAlmacenaje.foto_almacenaje
      );

      // Transformar imágenes de sustento a formato Upload con timeout
      console.log(
        `Procesando ${
          reporteAlmacenaje.imagenes_sustento?.length || 0
        } imágenes de sustento...`
      );
      const imagenesSustentoUpload = await Promise.all(
        reporteAlmacenaje.imagenes_sustento?.map(
          async (img: File, index: number) => {
            console.log(
              `Procesando imagen de sustento ${index + 1}/${
                reporteAlmacenaje.imagenes_sustento?.length || 0
              }: ${img.name}`
            );
            return await transformToUpload(img);
          }
        ) || []
      );

      // Transformar imágenes de incidente a formato Upload con timeout (opcional)
      console.log(
        `Procesando ${
          reporteAlmacenaje.imagenes_incidente?.length || 0
        } imágenes de incidente...`
      );
      const imagenesIncidenteUpload = await Promise.all(
        reporteAlmacenaje.imagenes_incidente?.map(
          async (img: File, index: number) => {
            console.log(
              `Procesando imagen de incidente ${index + 1}/${
                reporteAlmacenaje.imagenes_incidente?.length || 0
              }: ${img.name}`
            );
            return await transformToUpload(img);
          }
        ) || []
      );

      console.log("Preparando FormData...");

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

      // Función auxiliar para procesar un archivo y agregarlo al FormData con timeout
      const processFile = async (upload: any, index: number): Promise<void> => {
        return new Promise((resolve, reject) => {
          const timeout = setTimeout(() => {
            reject(new Error(`Timeout procesando archivo ${upload.filename}`));
          }, 10000); // 10 segundos timeout (reducido)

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

      console.log("Archivos procesados, enviando petición al servidor...");

      // Crear un AbortController para timeout de la petición
      // Timeouts más conservadores para evitar problemas en móviles
      const totalFiles =
        imagenesSustentoUpload.length + imagenesIncidenteUpload.length;

      // Para archivos de 2MB, necesitamos menos tiempo
      const fileSizeMB = 2; // Tamaño estimado por archivo (reducido)
      const totalSizeMB = totalFiles * fileSizeMB;
      const timeoutPerMB = 5000; // 5 segundos por MB (más conservador)
      const baseTimeout = 45000; // 45 segundos base (más conservador)
      let dynamicTimeout = Math.max(baseTimeout, totalSizeMB * timeoutPerMB);

      // Ajustar timeout para móviles con conexiones lentas
      const isMobile = isMobileDevice();
      if (isMobile) {
        // En móviles, aumentar el timeout un 25% adicional (más conservador)
        dynamicTimeout = Math.round(dynamicTimeout * 1.25);
        console.log(`Timeout ajustado para móvil: ${dynamicTimeout}ms`);
      }

      console.log(
        `Timeout configurado: ${dynamicTimeout}ms para ${totalFiles} archivos (${totalSizeMB}MB total)`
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

        if (response.status === 503) {
          throw new Error(
            "El servidor está temporalmente no disponible. Intente nuevamente en unos minutos."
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

        console.log("Sincronización de almacenaje completada exitosamente");
        return result.data.addAlmacenCombustible;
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
      console.error("Error al crear informe de almacenaje:", error);
      throw error;
    }
  };

  return {
    createReporteAlmacenaje,
  };
};
