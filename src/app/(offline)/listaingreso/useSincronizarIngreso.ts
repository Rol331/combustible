import { getCookie } from "@/lib/client-cookies";
import { useRouter } from "next/navigation";
import { IngresoCombustibleInput } from "../ingreso/ingreso.type";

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

const CREATE_REPORTE_INGRESO_COMBUSTIBLE = `
   mutation addIngresoCombustible(
    $user_id: String!
    $reportante_id: String!
    $ids_OC: [String!]
    $combustible_id: String!
    $cantidad_galones: Float!
    $documentos: [Upload]
    $imagenes: [Upload]!
    $fecha_inicio: Date!
    $fecha_fin: Date!
    $notas: String
    $tipo_guia_remision: TipoGuiaRemisionIC
    $guia_remision: Upload
    $tanqueo_id: String!
    $obra_id: String!
  ) {
    addIngresoCombustible(
      user_id: $user_id
      reportante_id: $reportante_id
      ids_OC: $ids_OC
      combustible_id: $combustible_id
      cantidad_galones: $cantidad_galones
      documentos: $documentos
      imagenes: $imagenes
      fecha_inicio: $fecha_inicio
      fecha_fin: $fecha_fin
      notas: $notas
      tipo_guia_remision: $tipo_guia_remision
      guia_remision: $guia_remision
      tanqueo_id: $tanqueo_id
      obra_id: $obra_id
    ) {
      status
      message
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

    if (!reporteIngreso.reportante_id) {
      throw new Error("El reportante es requerido");
    }

    if (!reporteIngreso.tanqueo_id) {
      throw new Error("El tanque es requerido");
    }

    if (!reporteIngreso.user_id) {
      throw new Error("El usuario es requerido");
    }

    if (!reporteIngreso.imagenes || reporteIngreso.imagenes.length === 0) {
      throw new Error("Debe incluir al menos una imagen adjunta");
    }
  } catch (error: any) {
    throw new Error(error.message);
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

// Función para crear un objeto Upload desde un archivo base64 con timeout
const createUploadFromBase64 = async (
  base64Data: string,
  filename: string,
  mimetype?: string
) => {
  try {
    // Agregar timeout de 10 segundos para el procesamiento de archivos
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error("Timeout procesando archivo")), 10000);
    });

    const fetchPromise = fetch(base64Data);
    const response = (await Promise.race([
      fetchPromise,
      timeoutPromise,
    ])) as Response;

    if (!response.ok) {
      throw new Error(`Error al procesar archivo: ${response.status}`);
    }

    const blob = await response.blob();

    // Determinar el MIME type apropiado
    let finalMimetype = mimetype;
    if (!finalMimetype) {
      // Intentar inferir el MIME type desde la extensión del archivo
      const extension = filename.split(".").pop()?.toLowerCase();
      const inferredMimetype = getMimeTypeFromExtension(extension);

      if (!inferredMimetype && !blob.type) {
        throw new Error(
          `No se pudo determinar el MIME type para el archivo: ${filename}. Asegúrate de que el archivo tenga una extensión válida o proporcione un MIME type.`
        );
      }

      finalMimetype = inferredMimetype || blob.type;
    }

    let file = new File([blob], filename, { type: finalMimetype });

    // Optimizar el archivo si es necesario
    console.log(`Procesando archivo: ${filename} (${file.size} bytes)`);
    file = await optimizeFile(file);

    // Validar que el MIME type no esté vacío después de la optimización
    finalMimetype = file.type;
    if (
      !finalMimetype ||
      finalMimetype.trim() === "" ||
      finalMimetype === "application/octet-stream"
    ) {
      // Intentar inferir el MIME type desde la extensión del archivo
      const extension = file.name.split(".").pop()?.toLowerCase();
      const inferredMimetype = getMimeTypeFromExtension(extension);

      if (!inferredMimetype) {
        throw new Error(
          `No se pudo determinar el MIME type para el archivo: ${file.name}. Asegúrate de que el archivo tenga una extensión válida.`
        );
      }

      finalMimetype = inferredMimetype;
      console.log(
        `MIME type vacío/genérico detectado después de optimización, asignando: ${finalMimetype}`
      );
    }

    return {
      filename: file.name,
      mimetype: finalMimetype,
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
    console.error("Error procesando archivo base64:", error);
    throw new Error(
      `Error procesando archivo ${filename}: ${
        error instanceof Error ? error.message : "Error desconocido"
      }`
    );
  }
};

// Función para transformar archivos a formato Upload con timeout
const transformToUpload = async (fileData: any): Promise<any> => {
  try {
    // Si es un File directamente (como en móviles)
    if (fileData instanceof File) {
      console.log(
        `Transformando archivo File: ${fileData.name} (${fileData.size} bytes)`
      );

      // Optimizar el archivo antes de procesarlo
      const optimizedFile = await optimizeFile(fileData);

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
    }

    // Si es un string base64
    if (typeof fileData === "string") {
      // Si es un string base64, crear Upload con nombre por defecto
      return createUploadFromBase64(fileData, "archivo.pdf", "application/pdf");
    } else if (fileData && typeof fileData === "object") {
      // Verificar si tiene la estructura de archivo almacenado (con propiedad 'file')
      if ("file" in fileData && fileData.file) {
        // Si tiene la estructura { file: { data, filename, mimetype, encoding } }
        const fileObj = fileData.file;
        if ("data" in fileObj && "filename" in fileObj) {
          const mimetype = fileObj.mimetype;
          return createUploadFromBase64(
            fileObj.data,
            fileObj.filename,
            mimetype
          );
        }
      } else if ("data" in fileData && "filename" in fileData) {
        // Si es un objeto con data y filename directamente
        const mimetype = fileData.mimetype;
        return createUploadFromBase64(
          fileData.data,
          fileData.filename,
          mimetype
        );
      }
    }
    throw new Error("Formato de archivo no válido");
  } catch (error) {
    console.error("Error transformando archivo:", error);
    throw new Error(
      `Error transformando archivo: ${
        error instanceof Error ? error.message : "Error desconocido"
      }`
    );
  }
};

export const useSincronizarIngreso = () => {
  const router = useRouter();

  const createReporteIngresoCombustible = async (
    reporteIngreso: IngresoCombustibleInput
  ) => {
    console.log("reporteIngreso", reporteIngreso);

    try {
      const token = getCookie("auth_token");
      if (!token) {
        throw new Error("No hay token de autenticación");
      }

      // Validar datos requeridos
      validarInformeIngreso(reporteIngreso);

      console.log("Iniciando procesamiento de archivos de ingreso...");

      // Transformar documentos a formato Upload con timeout
      console.log(
        `Procesando ${reporteIngreso.documentos?.length || 0} documentos...`
      );
      const documentosUpload = await Promise.all(
        reporteIngreso.documentos?.map(async (doc, index) => {
          console.log(
            `Procesando documento ${index + 1}/${
              reporteIngreso.documentos?.length || 0
            }`
          );
          return await transformToUpload(doc);
        }) || []
      );

      // Transformar imágenes a formato Upload con timeout
      console.log(
        `Procesando ${reporteIngreso.imagenes?.length || 0} imágenes...`
      );
      const imagenesUpload = await Promise.all(
        reporteIngreso.imagenes?.map(async (img, index) => {
          console.log(
            `Procesando imagen ${index + 1}/${
              reporteIngreso.imagenes?.length || 0
            }`
          );
          return await transformToUpload(img);
        }) || []
      );

      // Transformar guía de remisión a formato Upload (solo si existe)
      let guiaRemisionUpload: any = null;
      if (reporteIngreso.guia_remision) {
        try {
          console.log("Procesando guía de remisión...");
          guiaRemisionUpload = await transformToUpload(
            reporteIngreso.guia_remision
          );
        } catch (error) {
          console.warn("Error al transformar guía de remisión:", error);
          guiaRemisionUpload = null;
        }
      }

      console.log("Preparando FormData...");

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

      // Función auxiliar para procesar un archivo y agregarlo al FormData con timeout
      const processFile = async (upload: any, index: number): Promise<void> => {
        return new Promise((resolve, reject) => {
          // Timeout más conservador para archivos
          const fileTimeout = Math.max(
            10000, // 10 segundos base (reducido)
            upload.filename ? upload.filename.length * 50 : 10000 // Reducido de 100 a 50
          );
          const timeout = setTimeout(() => {
            reject(new Error(`Timeout procesando archivo ${upload.filename}`));
          }, fileTimeout);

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

      console.log("Archivos procesados, enviando petición al servidor...");

      // Crear un AbortController para timeout de la petición
      // Timeouts más conservadores para evitar problemas en móviles
      const totalFiles =
        documentosUpload.length +
        imagenesUpload.length +
        (guiaRemisionUpload ? 1 : 0);

      // Para archivos de 2MB, necesitamos menos tiempo
      const fileSizeMB = 2; // Tamaño estimado por archivo (reducido)
      const totalSizeMB = totalFiles * fileSizeMB;
      const timeoutPerMB = 5000; // 5 segundos por MB (más conservador)
      const baseTimeout = 60000; // 60 segundos base (igual que almacenaje)
      let dynamicTimeout = Math.max(baseTimeout, totalSizeMB * timeoutPerMB);

      // Ajustar timeout para móviles con conexiones lentas
      const isMobile = isMobileDevice();
      if (isMobile) {
        // En móviles, aumentar el timeout un 25% adicional (igual que almacenaje)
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

        console.log("Sincronización completada exitosamente");
        return result.data.addIngresoCombustible;
      } catch (error: unknown) {
        clearTimeout(timeoutId);
        if (error instanceof Error && error.name === "AbortError") {
          // Detectar si es móvil para mostrar mensaje apropiado
          const isMobileInError = isMobileDevice();
          const timeoutMessage = isMobileInError
            ? "La sincronización tardó demasiado tiempo en móvil. Intente con menos archivos o mejor conexión."
            : "La operación tardó demasiado tiempo. Verifique su conexión a internet.";
          throw new Error(timeoutMessage);
        }
        throw error;
      }
    } catch (error) {
      console.error("Error al crear informe completo:", error);
      throw error;
    }
  };

  return {
    createReporteIngresoCombustible,
  };
};
