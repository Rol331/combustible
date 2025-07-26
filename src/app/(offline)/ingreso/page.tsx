"use client";

import { useCallback, useEffect, useState, Suspense } from "react";
import Button from "@/components/ui/button";

import {
  PaperClipIcon,
  TrashIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  DocumentIcon,
  HomeIcon,
  FireIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { useRouter, useSearchParams } from "next/navigation";
import {
  DBStore,
  getCombustibles,
  getContadorById,
  getTanqueosCombustibles,
  getUsuarios,
  getObras,
  initDB,
  incrementarContadorSeguro,
} from "@/lib/db/indexedDB";
import { Combustible } from "@/types/combustible.types";
import { toast } from "react-hot-toast";
import { IngresoCombustibleInput } from "./ingreso.type";
import { TanqueoCombustible } from "@/types/tanqueoCombustible.types";
import { Usuario } from "@/types/tipos.types";
import { Obra } from "@/types/maquinaria.types";
import { useAuth } from "@/context/AuthContext";
import Image from "next/image";
import Link from "next/link";

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
const ALLOWED_FILE_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "image/jpeg",
  "image/png",
];

// Componente que usa useSearchParams con manejo de hidratación
function IngresoForm() {
  const router = useRouter();
  const { user } = useAuth();
  const [yo, setYo] = useState(true);

  const [isClient, setIsClient] = useState(false);

  // Manejar la hidratación del lado del cliente
  useEffect(() => {
    setIsClient(true);
  }, []);

  const searchParams = useSearchParams();
  const isEditing = searchParams.get("edit") !== null;
  const reporteIngresoId = searchParams.get("edit");

  const [ingresoCombustible, setIngresoCombustible] =
    useState<IngresoCombustibleInput>({
      id: "",
      user_id: user?.id || "",
      reportante_id: user?.id || "",
      combustible_id: "",
      tanqueo_id: "",
      cantidad_galones: 0,
      tipo_guia_remision: "",
      guia_remision: "",
      notas: "",
      documentos: [],
      imagenes: [],
      ordenes_compra: [""],
      obra_id: "",
    });

  const [fechaCreacion, setFechaCreacion] = useState<string>("");

  const [guiaArchivo, setGuiaArchivo] = useState<File | null>(null);
  const [guiaArchivoOriginal, setGuiaArchivoOriginal] = useState<{
    filename: string;
    data: string;
    mimetype: string;
  } | null>(null);
  const [documentosAdjuntos, setDocumentosAdjuntos] = useState<File[]>([]);
  const [imagenesAdjuntas, setImagenesAdjuntas] = useState<File[]>([]);
  const [archivosOriginales, setArchivosOriginales] = useState<
    Array<{
      id: string;
      tipo: "imagen" | "documento";
      url?: string;
      filename: string;
      thumbnailUrl?: string;
      originalFile?: {
        data: string;
        mimetype: string;
      };
    }>
  >([]);
  const [documentosOriginales, setDocumentosOriginales] = useState<
    Array<{
      id: string;
      tipo: "imagen" | "documento";
      url?: string;
      filename: string;
      thumbnailUrl?: string;
      originalFile?: {
        data: string;
        mimetype: string;
      };
    }>
  >([]);
  const [imagenesOriginales, setImagenesOriginales] = useState<
    Array<{
      id: string;
      tipo: "imagen" | "documento";
      url?: string;
      filename: string;
      thumbnailUrl?: string;
      originalFile?: {
        data: string;
        mimetype: string;
      };
    }>
  >([]);
  const [errores, setErrores] = useState<any>({});
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [hasInteractedWithGuiaRemision, setHasInteractedWithGuiaRemision] =
    useState(false);

  const [combustibles, setCombustibles] = useState<Combustible[]>([]);
  const [tanqueosCombustibles, setTanqueosCombustibles] = useState<
    TanqueoCombustible[]
  >([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [obras, setObras] = useState<Obra[]>([]);

  // Estados para el select con buscador de usuarios
  const [showUsuarioSearch, setShowUsuarioSearch] = useState(false);
  const [usuarioSearchTerm, setUsuarioSearchTerm] = useState("");
  const [filteredUsuarios, setFilteredUsuarios] = useState<Usuario[]>([]);

  // Estados para el select con buscador de obras
  const [showObraSearch, setShowObraSearch] = useState(false);
  const [obraSearchTerm, setObraSearchTerm] = useState("");
  const [filteredObras, setFilteredObras] = useState<Obra[]>([]);

  const [enviarGuiaRemision, setEnviarGuiaRemision] = useState(false);
  const [enviarDocumentos, setEnviarDocumentos] = useState(false);
  const [enviarNotas, setEnviarNotas] = useState(false);

  // Estado para el modal de vista previa
  const [showImageModal, setShowImageModal] = useState(false);
  const [showDocumentosModal, setShowDocumentosModal] = useState(false);
  const [selectedImage, setSelectedImage] = useState<{
    src: string;
    filename: string;
    size?: number;
  } | null>(null);

  // Handlers para campos dinámicos de OC
  const handleOCChange = (idx: number, value: string) => {
    const newOrdenesCompra = ingresoCombustible.ordenes_compra.map((v, i) =>
      i === idx ? value : v
    );
    setIngresoCombustible((prev) => ({
      ...prev,
      ordenes_compra: newOrdenesCompra,
    }));
    // Validar en tiempo real
    setTimeout(() => {
      if (
        newOrdenesCompra.length <= 1 ||
        !newOrdenesCompra.some((c) => !c.trim())
      ) {
        setErrores((prev: any) => ({ ...prev, codigosOC: undefined }));
      } else {
        setErrores((prev: any) => ({
          ...prev,
          codigosOC:
            "Todos los códigos OC son obligatorios cuando hay múltiples órdenes de compra",
        }));
      }
    }, 100);
  };
  const handleAddOC = () => {
    if (ingresoCombustible.ordenes_compra.length < 4) {
      const newOrdenesCompra = [...ingresoCombustible.ordenes_compra, ""];
      setIngresoCombustible((prev) => ({
        ...prev,
        ordenes_compra: newOrdenesCompra,
      }));
      // Validar en tiempo real
      setTimeout(() => {
        if (
          newOrdenesCompra.length <= 1 ||
          !newOrdenesCompra.some((c) => !c.trim())
        ) {
          setErrores((prev: any) => ({ ...prev, codigosOC: undefined }));
        } else {
          setErrores((prev: any) => ({
            ...prev,
            codigosOC:
              "Todos los códigos OC son obligatorios cuando hay múltiples órdenes de compra",
          }));
        }
      }, 100);
    }
  };
  const handleRemoveOC = (idx: number) => {
    const newOrdenesCompra = ingresoCombustible.ordenes_compra.filter(
      (_, i) => i !== idx
    );
    setIngresoCombustible((prev) => ({
      ...prev,
      ordenes_compra: newOrdenesCompra,
    }));
    // Validar en tiempo real
    setTimeout(() => {
      if (
        newOrdenesCompra.length <= 1 ||
        !newOrdenesCompra.some((c) => !c.trim())
      ) {
        setErrores((prev: any) => ({ ...prev, codigosOC: undefined }));
      } else {
        setErrores((prev: any) => ({
          ...prev,
          codigosOC:
            "Todos los códigos OC son obligatorios cuando hay múltiples órdenes de compra",
        }));
      }
    }, 100);
  };

  // Handlers para el select con buscador de usuarios
  const handleUsuarioSelect = (usuarioId: string) => {
    setIngresoCombustible({
      ...ingresoCombustible,
      reportante_id: usuarioId,
    });
    setShowUsuarioSearch(false);
    setUsuarioSearchTerm("");
    // Validar en tiempo real
    setTimeout(() => {
      if (yo || usuarioId) {
        setErrores((prev: any) => ({ ...prev, usuario: undefined }));
      } else {
        setErrores((prev: any) => ({
          ...prev,
          usuario: "Seleccione el usuario reportante",
        }));
      }
    }, 100);
  };

  // Handlers para el select con buscador de obras
  const handleObraSelect = (obraId: string) => {
    setIngresoCombustible({
      ...ingresoCombustible,
      obra_id: obraId,
    });
    setShowObraSearch(false);
    setObraSearchTerm("");
    // Validar en tiempo real
    setTimeout(() => {
      if (obraId) {
        setErrores((prev: any) => ({ ...prev, obra: undefined }));
      } else {
        setErrores((prev: any) => ({
          ...prev,
          obra: "Seleccione la obra",
        }));
      }
    }, 100);
  };

  // Clear functions for clearing selections
  const handleUsuarioClear = () => {
    setIngresoCombustible({
      ...ingresoCombustible,
      reportante_id: "",
    });
  };

  const handleObraClear = () => {
    setIngresoCombustible({
      ...ingresoCombustible,
      obra_id: "",
    });
  };

  const validateFile = (file: File): boolean => {
    if (file.size > MAX_FILE_SIZE) {
      toast.error("El archivo no debe superar los 50MB");
      return false;
    }

    if (!ALLOWED_FILE_TYPES.includes(file.type)) {
      toast.error("Tipo de archivo no permitido");
      return false;
    }

    return true;
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files).filter(validateFile);

      try {
        // Convertir cada archivo a base64
        const processedFiles = await Promise.all(
          newFiles.map(async (file) => {
            return new Promise<File>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => {
                const base64Data = reader.result as string;
                if (!base64Data) {
                  reject(
                    new Error(
                      `Error al convertir el archivo ${file.name} a base64`
                    )
                  );
                  return;
                }
                // Crear un nuevo archivo con la propiedad base64
                const fileWithBase64 = Object.assign(file, { base64Data });
                resolve(fileWithBase64);
              };
              reader.onerror = () => {
                reject(new Error(`Error al leer el archivo ${file.name}`));
              };
              reader.readAsDataURL(file);
            });
          })
        );

        setImagenesAdjuntas((prev) => [...prev, ...processedFiles]);

        // Actualizar el estado ingresoCombustible con las imágenes
        const imagenesProcessed = processedFiles.map((file) => ({
          tipo: (file.type.startsWith("image/") ? "imagen" : "documento") as
            | "imagen"
            | "documento",
          file: {
            filename: file.name,
            mimetype: file.type,
            encoding: "binary",
            data: (file as any).base64Data,
          },
        }));

        setIngresoCombustible((prev) => ({
          ...prev,
          imagenes: [...prev.imagenes, ...imagenesProcessed],
        }));

        // Validar en tiempo real
        setTimeout(() => {
          const totalImagenes =
            imagenesAdjuntas.length +
            processedFiles.length +
            imagenesOriginales.length;
          if (totalImagenes > 0) {
            setErrores((prev: any) => ({
              ...prev,
              imagenesAdjuntas: undefined,
            }));
          } else {
            setErrores((prev: any) => ({
              ...prev,
              imagenesAdjuntas: "Adjunte al menos una imagen",
            }));
          }
        }, 100);
      } catch (error) {
        console.error("Error al procesar los archivos:", error);
        toast.error(
          "Error al procesar los archivos. Por favor, intente nuevamente."
        );
      }
    }
  };

  const handleDocumentosChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files).filter(validateFile);

      try {
        // Convertir cada archivo a base64
        const processedFiles = await Promise.all(
          newFiles.map(async (file) => {
            return new Promise<File>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => {
                const base64Data = reader.result as string;
                if (!base64Data) {
                  reject(
                    new Error(
                      `Error al convertir el archivo ${file.name} a base64`
                    )
                  );
                  return;
                }
                // Crear un nuevo archivo con la propiedad base64
                const fileWithBase64 = Object.assign(file, { base64Data });
                resolve(fileWithBase64);
              };
              reader.onerror = () => {
                reject(new Error(`Error al leer el archivo ${file.name}`));
              };
              reader.readAsDataURL(file);
            });
          })
        );

        setDocumentosAdjuntos((prev) => [...prev, ...processedFiles]);

        // Actualizar el estado ingresoCombustible con los documentos
        const documentosProcessed = processedFiles.map((file) => ({
          tipo: (file.type.startsWith("image/") ? "imagen" : "documento") as
            | "imagen"
            | "documento",
          file: {
            filename: file.name,
            mimetype: file.type,
            encoding: "binary",
            data: (file as any).base64Data,
          },
        }));

        setIngresoCombustible((prev) => ({
          ...prev,
          documentos: [...prev.documentos, ...documentosProcessed],
        }));

        // Validar en tiempo real solo si enviarDocumentos es true
        setTimeout(() => {
          const totalDocumentos =
            documentosAdjuntos.length +
            processedFiles.length +
            documentosOriginales.length;
          if (!enviarDocumentos || totalDocumentos > 0) {
            setErrores((prev: any) => ({
              ...prev,
              documentosAdjuntos: undefined,
            }));
          } else {
            setErrores((prev: any) => ({
              ...prev,
              documentosAdjuntas: "Adjunte al menos un documento",
            }));
          }
        }, 100);
      } catch (error) {
        console.error("Error al procesar los documentos:", error);
        toast.error(
          "Error al procesar los documentos. Por favor, intente nuevamente."
        );
      }
    }
  };

  const removeFile = (
    index: number,
    isOriginal: boolean = false,
    fileId?: string
  ) => {
    if (isOriginal && fileId) {
      setArchivosOriginales((prev) => prev.filter((_, i) => i !== index));
    } else {
      setImagenesAdjuntas((prev) => {
        const newFiles = prev.filter((_, i) => i !== index);
        // Actualizar el estado ingresoCombustible
        const imagenesProcessed = newFiles.map((file) => ({
          tipo: (file.type.startsWith("image/") ? "imagen" : "documento") as
            | "imagen"
            | "documento",
          file: {
            filename: file.name,
            mimetype: file.type,
            encoding: "binary",
            data: (file as any).base64Data,
          },
        }));

        // Combinar imágenes originales con las nuevas imágenes procesadas
        const imagenesOriginalesProcessed = imagenesOriginales
          .map((img) => ({
            tipo: img.tipo,
            file: img.originalFile
              ? {
                  filename: img.filename,
                  mimetype: img.originalFile.mimetype,
                  encoding: "binary",
                  data: img.originalFile.data,
                }
              : undefined,
          }))
          .filter((img) => img.file); // Filtrar imágenes sin archivo

        setIngresoCombustible((prev) => ({
          ...prev,
          imagenes: [...imagenesOriginalesProcessed, ...imagenesProcessed],
        }));

        // Validar en tiempo real
        setTimeout(() => {
          const totalImagenes = newFiles.length + imagenesOriginales.length;
          if (totalImagenes > 0) {
            setErrores((prev: any) => ({
              ...prev,
              imagenesAdjuntas: undefined,
            }));
          } else {
            setErrores((prev: any) => ({
              ...prev,
              imagenesAdjuntas: "Adjunte al menos una imagen",
            }));
          }
        }, 100);
        return newFiles;
      });
    }
  };

  const removeDocumento = (index: number) => {
    setDocumentosAdjuntos((prev) => {
      const newFiles = prev.filter((_, i) => i !== index);
      // Actualizar el estado ingresoCombustible
      const documentosProcessed = newFiles.map((file) => ({
        tipo: (file.type.startsWith("image/") ? "imagen" : "documento") as
          | "imagen"
          | "documento",
        file: {
          filename: file.name,
          mimetype: file.type,
          encoding: "binary",
          data: (file as any).base64Data,
        },
      }));

      // Combinar documentos originales con los nuevos documentos procesados
      const documentosOriginalesProcessed = documentosOriginales
        .map((doc) => ({
          tipo: doc.tipo,
          file: doc.originalFile
            ? {
                filename: doc.filename,
                mimetype: doc.originalFile.mimetype,
                encoding: "binary",
                data: doc.originalFile.data,
              }
            : undefined,
        }))
        .filter((doc) => doc.file); // Filtrar documentos sin archivo

      setIngresoCombustible((prev) => ({
        ...prev,
        documentos: [...documentosOriginalesProcessed, ...documentosProcessed],
      }));

      // Validar en tiempo real solo si enviarDocumentos es true
      setTimeout(() => {
        const totalDocumentos = newFiles.length + documentosOriginales.length;
        if (!enviarDocumentos || totalDocumentos > 0) {
          setErrores((prev: any) => ({
            ...prev,
            documentosAdjuntos: undefined,
          }));
        } else {
          setErrores((prev: any) => ({
            ...prev,
            documentosAdjuntas: "Adjunte al menos un documento",
          }));
        }
      }, 100);
      return newFiles;
    });
  };

  const removeDocumentoOriginal = (index: number) => {
    setDocumentosOriginales((prev) => prev.filter((_, i) => i !== index));

    // También actualizar el estado ingresoCombustible
    const nuevosDocumentosOriginales = documentosOriginales.filter(
      (_, i) => i !== index
    );
    const documentosOriginalesProcessed = nuevosDocumentosOriginales
      .map((doc) => ({
        tipo: doc.tipo,
        file: doc.originalFile
          ? {
              filename: doc.filename,
              mimetype: doc.originalFile.mimetype,
              encoding: "binary",
              data: doc.originalFile.data,
            }
          : undefined,
      }))
      .filter((doc) => doc.file); // Filtrar documentos sin archivo

    const documentosAdjuntosProcessed = documentosAdjuntos.map((file) => ({
      tipo: (file.type.startsWith("image/") ? "imagen" : "documento") as
        | "imagen"
        | "documento",
      file: {
        filename: file.name,
        mimetype: file.type,
        encoding: "binary",
        data: (file as any).base64Data,
      },
    }));

    setIngresoCombustible((prev) => ({
      ...prev,
      documentos: [
        ...documentosOriginalesProcessed,
        ...documentosAdjuntosProcessed,
      ],
    }));

    // Validar en tiempo real solo si enviarDocumentos es true
    setTimeout(() => {
      const totalDocumentos =
        documentosAdjuntos.length + nuevosDocumentosOriginales.length;
      if (!enviarDocumentos || totalDocumentos > 0) {
        setErrores((prev: any) => ({
          ...prev,
          documentosAdjuntos: undefined,
        }));
      } else {
        setErrores((prev: any) => ({
          ...prev,
          documentosAdjuntas: "Adjunte al menos un documento",
        }));
      }
    }, 100);
  };

  const removeImagenOriginal = (index: number) => {
    setImagenesOriginales((prev) => prev.filter((_, i) => i !== index));

    // También actualizar el estado ingresoCombustible
    const nuevasImagenesOriginales = imagenesOriginales.filter(
      (_, i) => i !== index
    );
    const imagenesOriginalesProcessed = nuevasImagenesOriginales
      .map((img) => ({
        tipo: img.tipo,
        file: img.originalFile
          ? {
              filename: img.filename,
              mimetype: img.originalFile.mimetype,
              encoding: "binary",
              data: img.originalFile.data,
            }
          : undefined,
      }))
      .filter((img) => img.file); // Filtrar imágenes sin archivo

    const imagenesAdjuntasProcessed = imagenesAdjuntas.map((file) => ({
      tipo: (file.type.startsWith("image/") ? "imagen" : "documento") as
        | "imagen"
        | "documento",
      file: {
        filename: file.name,
        mimetype: file.type,
        encoding: "binary",
        data: (file as any).base64Data,
      },
    }));

    setIngresoCombustible((prev) => ({
      ...prev,
      imagenes: [...imagenesOriginalesProcessed, ...imagenesAdjuntasProcessed],
    }));

    // Validar en tiempo real
    setTimeout(() => {
      const totalImagenes =
        imagenesAdjuntas.length + nuevasImagenesOriginales.length;
      if (totalImagenes > 0) {
        setErrores((prev: any) => ({
          ...prev,
          imagenesAdjuntas: undefined,
        }));
      } else {
        setErrores((prev: any) => ({
          ...prev,
          imagenesAdjuntas: "Adjunte al menos una imagen",
        }));
      }
    }, 100);
  };

  // Validación simple
  const validar = () => {
    const err: any = {};
    if (!yo && !ingresoCombustible.reportante_id)
      err.usuario = "Seleccione el usuario reportante";
    // Validar códigos OC solo si hay más de uno
    if (
      ingresoCombustible.ordenes_compra.length > 1 &&
      ingresoCombustible.ordenes_compra.some((c) => !c.trim())
    )
      err.codigosOC =
        "Todos los códigos OC son obligatorios cuando hay múltiples órdenes de compra";
    if (!ingresoCombustible.obra_id) err.obra = "Seleccione la obra";
    if (!ingresoCombustible.combustible_id)
      err.combustible = "Seleccione el combustible";
    if (!ingresoCombustible.tanqueo_id) err.tanque = "Seleccione el tanqueo";
    if (
      !ingresoCombustible.cantidad_galones ||
      parseFloat(ingresoCombustible.cantidad_galones.toString()) <= 0
    )
      err.galones = "Ingrese una cantidad válida de galones";
    // Validar tipo de guía de remisión solo si enviarGuiaRemision es true
    if (enviarGuiaRemision && !ingresoCombustible.tipo_guia_remision)
      err.tipo_guia_remision = "Seleccione una opción";
    // Validar archivo de guía de remisión solo si enviarGuiaRemision es true
    if (
      enviarGuiaRemision &&
      !guiaArchivo &&
      !guiaArchivoOriginal &&
      !(
        typeof ingresoCombustible.guia_remision === "object" &&
        ingresoCombustible.guia_remision !== null
      )
    )
      err.guiaArchivo = "Adjunte la guía de remisión";
    // Validar documentos solo si enviarDocumentos es true
    if (
      enviarDocumentos &&
      documentosAdjuntos.length + documentosOriginales.length === 0
    )
      err.documentosAdjuntos = "Adjunte al menos un documento";
    if (imagenesAdjuntas.length + imagenesOriginales.length === 0)
      err.imagenesAdjuntas = "Adjunte al menos una imagen";
    // Validar notas solo si enviarNotas es true
    if (enviarNotas && !ingresoCombustible.notas) err.notas = "Ingrese notas";
    setErrores(err);
    return Object.keys(err).length === 0;
  };

  const validarGuiaRemision = () => {
    if (!hasInteractedWithGuiaRemision) {
      return; // No validar si no se ha interactuado
    }

    // Solo validar si enviarGuiaRemision es true
    if (!enviarGuiaRemision) {
      setErrores((prev: any) => ({ ...prev, tipo_guia_remision: undefined }));
      return;
    }

    if (
      ingresoCombustible.tipo_guia_remision &&
      ingresoCombustible.tipo_guia_remision.trim() !== ""
    ) {
      setErrores((prev: any) => ({ ...prev, tipo_guia_remision: undefined }));
    } else {
      setErrores((prev: any) => ({
        ...prev,
        tipo_guia_remision: "Seleccione una opción",
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setHasSubmitted(true); // Activar validación en tiempo real
    if (!validar()) return;

    try {
      console.log(ingresoCombustible);
      const informeLocal = {
        id: isEditing ? reporteIngresoId : crypto.randomUUID(),
        fecha: new Date().toISOString(),
        fecha_inicio: fechaCreacion || new Date().toISOString(),
        fecha_fin: new Date().toISOString(),
        reportante: usuarios.find(
          (u) => u.id === ingresoCombustible.reportante_id
        ),
        combustible: combustibles.find(
          (c) => c.id === ingresoCombustible.combustible_id
        ),
        cantidad_galones: ingresoCombustible.cantidad_galones,
        notas: ingresoCombustible.notas,
        codigo: ingresoCombustible?.codigo || 0,
        codigo_ordenes_compra: ingresoCombustible.ordenes_compra,
        estado: "pendiente",
        data: ingresoCombustible,
      };

      const db = await initDB();

      if (isEditing && reporteIngresoId) {
        // Solo actualizar el informe existente
        const transaction = db.transaction(
          DBStore.REPORTES_INGRESO,
          "readwrite"
        );
        const store = transaction.objectStore(DBStore.REPORTES_INGRESO);
        console.log("actualizando informe");
        await store.put(informeLocal);
      } else {
        // Crear nuevo informe con contador seguro
        const code = await incrementarContadorSeguro("ingreso_combustible", 1);

        // Crear el informe
        const transaction = db.transaction(
          DBStore.REPORTES_INGRESO,
          "readwrite"
        );
        const reportesStore = transaction.objectStore(DBStore.REPORTES_INGRESO);

        await reportesStore.add({
          ...informeLocal,
          codigo: code,
        });
      }

      toast.success("Reporte guardado localmente");
      router.push("/listaingreso");
    } catch (error) {
      console.error("Error al guardar el reporte:", error);
      toast.error(
        "Error al guardar el reporte. Por favor, intente nuevamente."
      );
    }
  };

  useEffect(() => {
    const cargarDatos = async () => {
      try {
        const [
          combustiblesData,
          tanqueosCombustiblesData,
          usuariosData,
          obrasData,
        ] = await Promise.all([
          getCombustibles(),
          getTanqueosCombustibles(),
          getUsuarios(),
          getObras(),
        ]);

        setCombustibles(
          combustiblesData.filter((c) => c.id !== "68801e2a55488678d8103803")
        );
        setTanqueosCombustibles(tanqueosCombustiblesData);
        setUsuarios(usuariosData);
        setObras(obrasData);
        setFilteredUsuarios(usuariosData.filter((u) => u.id !== user?.id));
        setFilteredObras(obrasData);
        if (
          combustiblesData.length === 0 ||
          tanqueosCombustiblesData.length === 0 ||
          usuariosData.length === 0 ||
          obrasData.length === 0
        ) {
          toast.error(
            "Algunos datos no están disponibles. El formulario puede tener funcionalidad limitada."
          );
        }
      } catch (error) {
        console.error("Error al cargar los datos de IndexedDB:", error);
      }
    };

    void cargarDatos();
  }, []);

  // Filtrar usuarios basado en el término de búsqueda
  useEffect(() => {
    setFilteredUsuarios(
      usuarios
        .filter((u) => u.id !== user?.id) // Excluir al usuario actual
        .filter((u) =>
          `${u.nombres} ${u.apellidos}`
            .toLowerCase()
            .includes(usuarioSearchTerm.toLowerCase())
        )
    );
  }, [usuarioSearchTerm, usuarios, user?.id]);

  // Filtrar obras basado en el término de búsqueda
  useEffect(() => {
    setFilteredObras(
      obras.filter((o) =>
        o.nombre.toLowerCase().includes(obraSearchTerm.toLowerCase())
      )
    );
  }, [obraSearchTerm, obras]);

  // Cerrar dropdown cuando se hace clic fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (!target.closest(".usuario-search-container")) {
        setShowUsuarioSearch(false);
      }
      if (!target.closest(".obra-search-container")) {
        setShowObraSearch(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Inicializar user_id con el usuario actual
  useEffect(() => {
    if (user?.id) {
      setIngresoCombustible((prev) => ({
        ...prev,
        user_id: user.id,
        reportante_id: user.id,
      }));
    }
  }, [user?.id]);

  // Validación en tiempo real para guía de remisión (solo si se ha interactuado)
  useEffect(() => {
    if (hasInteractedWithGuiaRemision) {
      validarGuiaRemision();
    }
  }, [
    ingresoCombustible.tipo_guia_remision,
    hasInteractedWithGuiaRemision,
    enviarGuiaRemision,
  ]);

  const tanqueosByCombustible = tanqueosCombustibles.filter((t) =>
    ingresoCombustible.combustible_id
      ? t.combustible_id == ingresoCombustible.combustible_id
      : true
  );

  // Cargar informe para edición
  const cargarInformeParaEdicion = useCallback(async () => {
    try {
      if (!reporteIngresoId) {
        console.error("No se proporcionó ID de informe para editar");
        router.push("/listaingreso");
        return;
      }

      const db = await initDB();
      const transaction = db.transaction(DBStore.REPORTES_INGRESO, "readonly");
      const store = transaction.objectStore(DBStore.REPORTES_INGRESO);

      const reporteIngreso = await new Promise<any>((resolve, reject) => {
        const request = store.get(reporteIngresoId);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => {
          console.error("Error al obtener informe:", request.error);
          reject(request.error);
        };
      });

      if (!reporteIngreso) {
        console.error("No se encontró el informe con ID:", reporteIngresoId);
        toast.error("No se encontró el informe a editar");
        router.push("/listaingreso");
        return;
      }

      if (reporteIngreso.estado === "sincronizado") {
        toast.error("No se puede editar un informe ya sincronizado");
        router.push("/listaingreso");
        return;
      }

      setEnviarGuiaRemision(reporteIngreso.data.guia_remision ? true : false);
      setEnviarDocumentos(
        reporteIngreso.data?.documentos?.length > 0 ? true : false
      );
      setEnviarNotas(reporteIngreso?.data?.notas?.trim() ? true : false);

      setIngresoCombustible({
        ...reporteIngreso.data,
        codigo: reporteIngreso?.codigo || 0,
        id: reporteIngreso?.id || "",
        obra_id: reporteIngreso?.data?.obra_id || "",
      });

      setFechaCreacion(
        reporteIngreso?.fecha_inicio || reporteIngreso?.fecha || ""
      );

      // Procesar documentos originales si existen
      if (
        reporteIngreso.data.documentos &&
        reporteIngreso.data.documentos.length > 0
      ) {
        const documentosProcesados = reporteIngreso.data.documentos.map(
          (documento: {
            id?: string;
            tipo: string;
            url?: string;
            filename?: string;
            file?: {
              data: string;
              mimetype: string;
              filename?: string;
            };
          }) => {
            const esImagen =
              documento.tipo === "imagen" ||
              (documento.file?.mimetype &&
                documento.file.mimetype.startsWith("image/"));

            const nombreArchivo =
              documento.file?.filename ||
              documento.filename ||
              `documento_${Date.now()}.${esImagen ? "jpg" : "pdf"}`;

            return {
              id: documento.id || crypto.randomUUID(),
              filename: nombreArchivo,
              tipo: esImagen ? ("imagen" as const) : ("documento" as const),
              originalFile: documento.file
                ? {
                    data: documento.file.data,
                    mimetype:
                      documento.file.mimetype ||
                      (esImagen ? "image/jpeg" : "application/pdf"),
                  }
                : undefined,
            };
          }
        );

        setDocumentosOriginales(documentosProcesados);
      }

      // Procesar imágenes originales si existen
      if (
        reporteIngreso.data.imagenes &&
        reporteIngreso.data.imagenes.length > 0
      ) {
        const imagenesProcesadas = reporteIngreso.data.imagenes.map(
          (imagen: {
            id?: string;
            tipo: string;
            url?: string;
            filename?: string;
            file?: {
              data: string;
              mimetype: string;
              filename?: string;
            };
          }) => {
            const esImagen =
              imagen.tipo === "imagen" ||
              (imagen.file?.mimetype &&
                imagen.file.mimetype.startsWith("image/"));

            const nombreArchivo =
              imagen.file?.filename ||
              imagen.filename ||
              `imagen_${Date.now()}.${esImagen ? "jpg" : "pdf"}`;

            return {
              id: imagen.id || crypto.randomUUID(),
              filename: nombreArchivo,
              tipo: esImagen ? ("imagen" as const) : ("documento" as const),
              originalFile: imagen.file
                ? {
                    data: imagen.file.data,
                    mimetype:
                      imagen.file.mimetype ||
                      (esImagen ? "image/jpeg" : "application/pdf"),
                  }
                : undefined,
            };
          }
        );

        setImagenesOriginales(imagenesProcesadas);
      }

      // Procesar guía de remisión original si existe
      if (reporteIngreso.data.guia_remision) {
        // Verificar si es el formato nuevo (objeto) o antiguo (string)
        if (
          typeof reporteIngreso.data.guia_remision === "object" &&
          reporteIngreso.data.guia_remision !== null
        ) {
          // Formato nuevo: ya tiene filename y data
          setIngresoCombustible((prev) => ({
            ...prev,
            guia_remision: reporteIngreso.data.guia_remision,
          }));
        } else {
          // Formato antiguo: solo string base64, generar nombre genérico
          setGuiaArchivoOriginal({
            filename: `guia_remision_${Date.now()}.pdf`,
            data: reporteIngreso.data.guia_remision,
            mimetype: "application/pdf",
          });
        }
      }
    } catch (error) {
      console.error("Error al cargar el informe para edición:", error);
      toast.error("Error al cargar el informe para edición");
    } finally {
      // setIsLoading(false);
    }
  }, [router, reporteIngresoId]);

  useEffect(() => {
    if (isEditing && reporteIngresoId) {
      cargarInformeParaEdicion();
    }
  }, [isEditing, reporteIngresoId, cargarInformeParaEdicion]);

  // No renderizar hasta que esté en el cliente
  if (!isClient) {
    return <IngresoFormSkeleton />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-950 to-gray-800 p-4">
      <div className="w-full max-w-lg space-y-4">
        {/* Header */}
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-3 flex items-center justify-between shadow-sm hover:shadow-md transition-all duration-300">
          <div className="flex items-center gap-1">
            <div className="bg-gray-800 px-2 py-0.5 rounded-md text-green-500 font-bold">
              <FireIcon className="h-5 w-5" />
            </div>
            <div>
              <span className="text-xs font-semibold text-white">
                {isEditing ? "Editar" : "Crear"} reporte de ingreso de
                combustible
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isEditing && (
              <>
                {/* codigo de salida de combustible */}
                <div className="bg-gradient-to-r from-gray-800 to-gray-900 px-3 py-1.5 rounded-lg shadow-lg border border-gray-700/50 backdrop-blur-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-xs font-bold text-gray-200 tracking-wider">
                      {ingresoCombustible?.codigo
                        ? "RI" +
                          String(ingresoCombustible?.codigo).padStart(3, "0")
                        : ingresoCombustible?.id || "RIXXX"}
                    </span>
                  </div>
                </div>
              </>
            )}

            {/* Icono de home */}
            <Link href="/panel" className="bg-gray-800 p-1.5 rounded-md">
              <HomeIcon className="w-4 h-4 text-gray-300" />
            </Link>
          </div>
        </div>

        <form
          className="bg-gray-900 rounded-xl shadow-2xl p-8 space-y-5 border border-gray-800"
          onSubmit={handleSubmit}
        >
          {/* Usuario reportante */}
          <div>
            <div className="flex flex-row items-center justify-between gap-2 mb-1 w-full">
              <label className="block text-sm font-medium text-zinc-200 min-w-max">
                Usuario reportante *
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={yo}
                  onChange={() => {
                    const newYo = !yo;
                    setYo(newYo);
                    if (newYo) {
                      // Cuando se marca "Yo", establecer el reportante_id con el usuario actual
                      setIngresoCombustible({
                        ...ingresoCombustible,
                        reportante_id: user?.id || "",
                      });
                    } else {
                      // Cuando se desmarca "Yo", limpiar el reportante_id
                      setIngresoCombustible({
                        ...ingresoCombustible,
                        reportante_id: "",
                      });
                    }
                    // Validar en tiempo real
                    setTimeout(() => {
                      if (newYo || ingresoCombustible.reportante_id) {
                        setErrores((prev: any) => ({
                          ...prev,
                          usuario: undefined,
                        }));
                      } else {
                        setErrores((prev: any) => ({
                          ...prev,
                          usuario: "Seleccione el usuario reportante",
                        }));
                      }
                    }, 100);
                  }}
                  id="yo"
                  className="accent-green-500 w-4 h-4"
                />
                <label
                  htmlFor="yo"
                  className="text-sm text-zinc-300 cursor-pointer"
                >
                  Yo
                </label>
              </div>
            </div>
            {/* select de usuarios */}
            {!yo && (
              <div className="relative usuario-search-container">
                <div
                  className={`mt-2 w-full bg-gray-800 border rounded-lg p-2 text-zinc-100 focus:ring-2 focus:ring-green-500 focus:border-green-500 transition cursor-pointer flex items-center justify-between ${
                    errores.usuario
                      ? "!border-red-500 focus:!ring-red-500 focus:!border-red-500"
                      : "!border-zinc-700"
                  }`}
                  onClick={() => setShowUsuarioSearch(!showUsuarioSearch)}
                >
                  <div className="flex flex-col">
                    {usuarios.find(
                      (u) => u.id === ingresoCombustible.reportante_id
                    ) ? (
                      <>
                        <span className="text-sm font-medium text-white">
                          {
                            usuarios.find(
                              (u) => u.id === ingresoCombustible.reportante_id
                            )?.nombres
                          }{" "}
                          {
                            usuarios.find(
                              (u) => u.id === ingresoCombustible.reportante_id
                            )?.apellidos
                          }
                        </span>
                      </>
                    ) : (
                      <span className="text-sm text-zinc-500">
                        Seleccione el usuario reportante
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {ingresoCombustible.reportante_id && (
                      <XMarkIcon
                        className="w-4 h-4 text-zinc-400 hover:text-red-400 cursor-pointer transition-colors"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleUsuarioClear();
                        }}
                      />
                    )}
                    <MagnifyingGlassIcon className="w-4 h-4 text-zinc-400" />
                  </div>
                </div>

                {showUsuarioSearch && (
                  <div className="absolute z-10 w-full mt-1 bg-gray-900 border border-gray-800 rounded-lg shadow-lg">
                    <div className="p-2 border-b border-gray-800">
                      <input
                        type="text"
                        className="w-full p-2 text-sm bg-gray-800 border border-zinc-700 rounded-lg text-white placeholder-zinc-500"
                        placeholder="Buscar usuario..."
                        value={usuarioSearchTerm}
                        onChange={(e) => setUsuarioSearchTerm(e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                      />
                    </div>
                    <div className="max-h-60 overflow-y-auto">
                      {filteredUsuarios.length === 0 ? (
                        <div className="p-2 text-sm text-center text-zinc-500">
                          No se encontraron usuarios
                        </div>
                      ) : (
                        filteredUsuarios.map((u) => (
                          <div
                            key={u.id}
                            className="p-2 hover:bg-gray-800 cursor-pointer text-sm border-b border-gray-800"
                            onClick={() => handleUsuarioSelect(u.id)}
                          >
                            <div className="font-medium text-white">
                              {u.nombres} {u.apellidos}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
            {errores.usuario && (
              <p className="text-xs text-red-400 mt-1">{errores.usuario}</p>
            )}
          </div>

          {/* Código OC */}
          <div>
            <label className="block text-sm font-medium text-zinc-200">
              Código OC{" "}
              {ingresoCombustible.ordenes_compra.length > 1 ? "*" : ""}
            </label>
            <p className="text-xs text-zinc-400 mb-1">
              {ingresoCombustible.ordenes_compra.length > 1
                ? "Todos los campos son obligatorios cuando hay múltiples órdenes de compra."
                : "Opcional cuando solo hay una orden de compra."}
            </p>
            {ingresoCombustible.ordenes_compra.map((oc, idx) => (
              <div key={idx} className="flex items-center gap-2 mb-2">
                <input
                  className={`flex-1 bg-gray-800 border rounded-lg p-2 text-zinc-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition ${
                    errores.codigosOC
                      ? "!border-red-500 focus:!ring-red-500 focus:!border-red-500"
                      : "!border-zinc-700"
                  }`}
                  placeholder="Ingrese el código de OC"
                  value={oc}
                  onChange={(e) => handleOCChange(idx, e.target.value)}
                />
                {ingresoCombustible.ordenes_compra.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveOC(idx)}
                    className="text-red-400 hover:bg-red-900/30 rounded-full p-1 transition"
                  >
                    <TrashIcon className="w-5 h-5" />
                  </button>
                )}
                {idx === ingresoCombustible.ordenes_compra.length - 1 &&
                  ingresoCombustible.ordenes_compra.length < 4 && (
                    <button
                      type="button"
                      onClick={handleAddOC}
                      className="text-blue-400 hover:bg-blue-900/30 rounded-full p-1 transition"
                    >
                      <PlusIcon className="w-5 h-5" />
                    </button>
                  )}
              </div>
            ))}
            {errores.codigosOC && (
              <p className="text-xs text-red-400 mt-1">{errores.codigosOC}</p>
            )}
          </div>

          {/* Obra */}
          <div>
            <label className="block text-sm font-medium text-zinc-200">
              Obra *
            </label>
            <div className="relative obra-search-container">
              <div
                className={`mt-2 w-full bg-gray-800 border rounded-lg p-2 text-zinc-100 focus:ring-2 focus:ring-green-500 focus:border-green-500 transition cursor-pointer flex items-center justify-between ${
                  errores.obra
                    ? "!border-red-500 focus:!ring-red-500 focus:!border-red-500"
                    : "!border-zinc-700"
                }`}
                onClick={() => setShowObraSearch(!showObraSearch)}
              >
                <div className="flex flex-col">
                  {obras.find((o) => o.id === ingresoCombustible.obra_id) ? (
                    <>
                      <span className="text-sm font-medium text-white">
                        {
                          obras.find((o) => o.id === ingresoCombustible.obra_id)
                            ?.nombre
                        }
                      </span>
                    </>
                  ) : (
                    <span className="text-sm text-zinc-500">
                      Seleccione la obra
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {ingresoCombustible.obra_id && (
                    <XMarkIcon
                      className="w-4 h-4 text-zinc-400 hover:text-red-400 cursor-pointer transition-colors"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleObraClear();
                      }}
                    />
                  )}
                  <MagnifyingGlassIcon className="w-4 h-4 text-zinc-400" />
                </div>
              </div>

              {showObraSearch && (
                <div className="absolute z-10 w-full mt-1 bg-gray-900 border border-gray-800 rounded-lg shadow-lg">
                  <div className="p-2 border-b border-gray-800">
                    <input
                      type="text"
                      className="w-full p-2 text-sm bg-gray-800 border border-zinc-700 rounded-lg text-white placeholder-zinc-500"
                      placeholder="Buscar obra..."
                      value={obraSearchTerm}
                      onChange={(e) => setObraSearchTerm(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                  <div className="max-h-60 overflow-y-auto">
                    {filteredObras.length === 0 ? (
                      <div className="p-2 text-sm text-center text-zinc-500">
                        No se encontraron obras
                      </div>
                    ) : (
                      filteredObras.map((o) => (
                        <div
                          key={o.id}
                          className="p-2 text-sm text-white hover:bg-gray-800 cursor-pointer transition-colors"
                          onClick={() => handleObraSelect(o.id)}
                        >
                          {o.nombre}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            {hasSubmitted && errores.obra && (
              <p className="text-xs text-red-400 mt-1">{errores.obra}</p>
            )}
          </div>

          {/* Combustible y Tanqueo */}
          <div className="flex flex-col sm:flex-row gap-2">
            {/* Combustible */}
            <div className="flex-1">
              <label className="block text-sm font-medium text-zinc-200">
                Combustible *
              </label>
              <select
                className={`w-full bg-gray-800 border rounded-lg p-2 text-zinc-100 mt-1 focus:ring-2 focus:ring-green-500 focus:border-green-500 transition ${
                  errores.combustible
                    ? "!border-red-500 focus:!ring-red-500 focus:!border-red-500"
                    : "!border-zinc-700"
                }`}
                value={ingresoCombustible.combustible_id}
                onChange={(e) => {
                  const newCombustibleId = e.target.value;
                  setIngresoCombustible({
                    ...ingresoCombustible,
                    combustible_id: newCombustibleId,
                  });
                  // Validar en tiempo real usando el valor del evento
                  setTimeout(() => {
                    if (newCombustibleId) {
                      setErrores((prev: any) => ({
                        ...prev,
                        combustible: undefined,
                      }));
                    } else {
                      setErrores((prev: any) => ({
                        ...prev,
                        combustible: "Seleccione el combustible",
                      }));
                    }
                  }, 100);
                }}
              >
                <option value="">Seleccione el combustible</option>
                {combustibles.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
              {errores.combustible && (
                <p className="text-xs text-red-400 mt-1">
                  {errores.combustible}
                </p>
              )}
            </div>

            {/* Tanqueo */}
            <div className="flex-1">
              <label className="block text-sm font-medium text-zinc-200">
                Tanqueo *
              </label>
              <select
                className={`w-full bg-gray-800 border rounded-lg p-2 text-zinc-100 mt-1 focus:ring-2 focus:ring-green-500 focus:border-green-500 transition ${
                  errores.tanque
                    ? "!border-red-500 focus:!ring-red-500 focus:!border-red-500"
                    : "!border-zinc-700"
                }`}
                disabled={!ingresoCombustible.combustible_id}
                value={ingresoCombustible.tanqueo_id}
                onChange={(e) => {
                  const newTanqueoId = e.target.value;
                  setIngresoCombustible({
                    ...ingresoCombustible,
                    tanqueo_id: newTanqueoId,
                  });
                  // Validar en tiempo real usando el valor del evento
                  setTimeout(() => {
                    if (newTanqueoId) {
                      setErrores((prev: any) => ({
                        ...prev,
                        tanque: undefined,
                      }));
                    } else {
                      setErrores((prev: any) => ({
                        ...prev,
                        tanque: "Seleccione el tanqueo",
                      }));
                    }
                  }, 100);
                }}
              >
                <option value="">Seleccione el tanqueo</option>
                {tanqueosByCombustible.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nombre}
                  </option>
                ))}
              </select>
              {errores.tanque && (
                <p className="text-xs text-red-400 mt-1">{errores.tanque}</p>
              )}
            </div>
          </div>

          {/* Cantidad de Galones */}
          <div>
            <label className="block text-sm font-medium text-zinc-200">
              Cantidad de Galones *
            </label>
            <input
              type="number"
              className={`w-full bg-gray-800 border rounded-lg p-2 text-zinc-100 mt-1 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition ${
                errores.galones
                  ? "!border-red-500 focus:!ring-red-500 focus:!border-red-500"
                  : "!border-zinc-700"
              }`}
              value={ingresoCombustible.cantidad_galones.toString()}
              onChange={(e) => {
                const newGalones = e.target.value;
                // setGalones(newGalones);
                setIngresoCombustible({
                  ...ingresoCombustible,
                  cantidad_galones: parseFloat(newGalones) || 0,
                });
                // Validar en tiempo real
                setTimeout(() => {
                  if (newGalones && parseFloat(newGalones) > 0) {
                    setErrores((prev: any) => ({
                      ...prev,
                      galones: undefined,
                    }));
                  } else {
                    setErrores((prev: any) => ({
                      ...prev,
                      galones: "Ingrese una cantidad válida de galones",
                    }));
                  }
                }, 100);
              }}
              min={0}
              step="0.01"
            />
            {errores.galones && (
              <p className="text-xs text-red-400 mt-1">{errores.galones}</p>
            )}
          </div>

          {/* Guía de remisión */}
          <div>
            {/* Checkbox para incluir Guía de Remisión */}
            <div className="flex items-center gap-1">
              <input
                type="checkbox"
                checked={enviarGuiaRemision}
                onChange={() => {
                  const newValue = !enviarGuiaRemision;
                  setEnviarGuiaRemision(newValue);

                  // Si se desmarca el checkbox, limpiar los campos de guía de remisión
                  if (!newValue) {
                    setIngresoCombustible((prev) => ({
                      ...prev,
                      tipo_guia_remision: "",
                      guia_remision: "",
                    }));
                    setGuiaArchivo(null);
                    setGuiaArchivoOriginal(null);
                    setHasInteractedWithGuiaRemision(false);
                    // Limpiar errores relacionados
                    setErrores((prev: any) => ({
                      ...prev,
                      tipo_guia_remision: undefined,
                      guiaArchivo: undefined,
                    }));
                  }
                }}
                id="enviarGuiaRemision"
                className="accent-blue-500 w-4 h-4"
              />
              <label
                htmlFor="enviarGuiaRemision"
                className="text-sm text-zinc-300 cursor-pointer"
              >
                Incluir Guía de Remisión
              </label>
            </div>

            {enviarGuiaRemision && (
              <>
                {/* Titulo de guia de remision */}
                <div className="flex items-center justify-between mb-2 py-2">
                  <label className="block text-sm font-medium text-zinc-200">
                    Guía de remisión (*)
                  </label>
                </div>
                {/* inputs radios para seleccionar el tipo de guia de remision */}
                <div className="grid grid-cols-2 gap-3 mt-2">
                  <label className="relative cursor-pointer group">
                    <input
                      type="radio"
                      name="guiaRemision"
                      value="PROPIO"
                      checked={
                        ingresoCombustible.tipo_guia_remision === "PROPIO"
                      }
                      onChange={(e) => {
                        // setGuiaRemision(e.target.value);
                        setIngresoCombustible({
                          ...ingresoCombustible,
                          tipo_guia_remision: e.target.value,
                        });
                        setHasInteractedWithGuiaRemision(true);
                        // Validar en tiempo real solo si enviarGuiaRemision es true
                        if (enviarGuiaRemision) {
                          setErrores((prev: any) => ({
                            ...prev,
                            tipo_guia_remision: undefined,
                          }));
                        }
                      }}
                      className="sr-only"
                    />
                    <div
                      className={`flex items-center justify-center p-3 rounded-lg border-2 transition-all duration-200 group-hover:scale-105 ${
                        ingresoCombustible.tipo_guia_remision === "PROPIO"
                          ? "border-green-500 bg-green-500/10 text-green-400 shadow-lg shadow-green-500/20"
                          : "border-zinc-700 bg-gray-800 text-zinc-400 hover:border-zinc-600 hover:bg-gray-750"
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded-full border-2 mr-2 flex items-center justify-center transition-all duration-200 ${
                          ingresoCombustible.tipo_guia_remision === "PROPIO"
                            ? "border-green-500 bg-green-500"
                            : "border-zinc-600 bg-transparent"
                        }`}
                      >
                        {ingresoCombustible.tipo_guia_remision === "PROPIO" && (
                          <div className="w-2 h-2 bg-white rounded-full"></div>
                        )}
                      </div>
                      <span className="text-sm font-medium">Propio</span>
                    </div>
                  </label>

                  <label className="relative cursor-pointer group">
                    <input
                      type="radio"
                      name="guiaRemision"
                      value="PROVEEDOR"
                      checked={
                        ingresoCombustible.tipo_guia_remision === "PROVEEDOR"
                      }
                      onChange={(e) => {
                        // setGuiaRemision("proveedor");
                        setIngresoCombustible({
                          ...ingresoCombustible,
                          tipo_guia_remision: e.target.value,
                        });
                        setHasInteractedWithGuiaRemision(true);
                        // Validar en tiempo real solo si enviarGuiaRemision es true
                        if (enviarGuiaRemision) {
                          setErrores((prev: any) => ({
                            ...prev,
                            tipo_guia_remision: undefined,
                          }));
                        }
                      }}
                      className="sr-only"
                    />
                    <div
                      className={`flex items-center justify-center p-3 rounded-lg border-2 transition-all duration-200 group-hover:scale-105 ${
                        ingresoCombustible.tipo_guia_remision === "PROVEEDOR"
                          ? "border-green-500 bg-green-500/10 text-green-400 shadow-lg shadow-green-500/20"
                          : "border-zinc-700 bg-gray-800 text-zinc-400 hover:border-zinc-600 hover:bg-gray-750"
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded-full border-2 mr-2 flex items-center justify-center transition-all duration-200 ${
                          ingresoCombustible.tipo_guia_remision === "PROVEEDOR"
                            ? "border-green-500 bg-green-500"
                            : "border-zinc-600 bg-transparent"
                        }`}
                      >
                        {ingresoCombustible.tipo_guia_remision ===
                          "PROVEEDOR" && (
                          <div className="w-2 h-2 bg-white rounded-full"></div>
                        )}
                      </div>
                      <span className="text-sm font-medium">Proveedor</span>
                    </div>
                  </label>
                </div>
                {enviarGuiaRemision && errores.tipo_guia_remision && (
                  <p className="text-xs text-red-400 mt-1">
                    {errores.tipo_guia_remision}
                  </p>
                )}

                {/* input para subir archivo de guia de remision */}
                <div className="mt-2">
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    Archivo de Guía de Remisión{" "}
                    {enviarGuiaRemision ? "(*)" : ""}
                  </label>
                  <div className="mt-2">
                    {/* Vista previa de archivo existente */}
                    {(guiaArchivo ||
                      guiaArchivoOriginal ||
                      (typeof ingresoCombustible.guia_remision === "object" &&
                        ingresoCombustible.guia_remision !== null)) && (
                      <div className="mb-3 p-3 bg-gray-800 border border-zinc-700 rounded-lg">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            {/* Miniatura */}
                            <div className="relative w-12 h-12 bg-gray-900 rounded overflow-hidden border border-zinc-600">
                              {guiaArchivo ? (
                                guiaArchivo.type.startsWith("image/") ? (
                                  <Image
                                    src={
                                      (guiaArchivo as any).base64Data ||
                                      URL.createObjectURL(guiaArchivo)
                                    }
                                    alt="Vista previa de la guía"
                                    fill
                                    className="object-cover"
                                    onError={(e) => {
                                      const target =
                                        e.target as HTMLImageElement;
                                      target.src = "/placeholder-image.png";
                                    }}
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-zinc-500">
                                    <DocumentIcon className="w-5 h-5" />
                                  </div>
                                )
                              ) : guiaArchivoOriginal ? (
                                guiaArchivoOriginal.mimetype.startsWith(
                                  "image/"
                                ) ? (
                                  <Image
                                    src={guiaArchivoOriginal.data}
                                    alt="Vista previa de la guía"
                                    fill
                                    className="object-cover"
                                    onError={(e) => {
                                      const target =
                                        e.target as HTMLImageElement;
                                      target.src = "/placeholder-image.png";
                                    }}
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-zinc-500">
                                    <DocumentIcon className="w-5 h-5" />
                                  </div>
                                )
                              ) : typeof ingresoCombustible.guia_remision ===
                                  "object" &&
                                ingresoCombustible.guia_remision !== null ? (
                                (() => {
                                  const guiaData =
                                    ingresoCombustible.guia_remision as {
                                      filename: string;
                                      data: string;
                                    };
                                  const isImage =
                                    guiaData.data.startsWith("data:image/");
                                  return isImage ? (
                                    <Image
                                      src={guiaData.data}
                                      alt="Vista previa de la guía"
                                      fill
                                      className="object-cover"
                                      onError={(e) => {
                                        const target =
                                          e.target as HTMLImageElement;
                                        target.src = "/placeholder-image.png";
                                      }}
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-zinc-500">
                                      <DocumentIcon className="w-5 h-5" />
                                    </div>
                                  );
                                })()
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-zinc-500">
                                  <DocumentIcon className="w-5 h-5" />
                                </div>
                              )}
                            </div>

                            {/* Información del archivo */}
                            <div className="flex-1 min-w-0 max-w-[200px]">
                              <p className="text-sm font-semibold text-white truncate">
                                {guiaArchivo
                                  ? guiaArchivo.name
                                  : guiaArchivoOriginal
                                  ? guiaArchivoOriginal.filename
                                  : typeof ingresoCombustible.guia_remision ===
                                      "object" &&
                                    ingresoCombustible.guia_remision !== null
                                  ? (
                                      ingresoCombustible.guia_remision as {
                                        filename: string;
                                        data: string;
                                      }
                                    ).filename
                                  : "Archivo de guía de remisión"}
                              </p>
                              <p className="text-xs text-zinc-400 truncate">
                                {guiaArchivo
                                  ? "Archivo seleccionado"
                                  : "Archivo existente"}
                              </p>
                            </div>
                          </div>

                          {/* Botones de acción */}
                          <div className="flex items-center gap-2">
                            {(() => {
                              const isImage = guiaArchivo
                                ? guiaArchivo.type.startsWith("image/")
                                : guiaArchivoOriginal
                                ? guiaArchivoOriginal.mimetype.startsWith(
                                    "image/"
                                  )
                                : typeof ingresoCombustible.guia_remision ===
                                    "object" &&
                                  ingresoCombustible.guia_remision !== null
                                ? (
                                    ingresoCombustible.guia_remision as {
                                      filename: string;
                                      data: string;
                                    }
                                  ).data.startsWith("data:image/")
                                : false;

                              if (isImage) {
                                return (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const imageSrc = guiaArchivo
                                        ? (guiaArchivo as any).base64Data ||
                                          URL.createObjectURL(guiaArchivo)
                                        : guiaArchivoOriginal
                                        ? guiaArchivoOriginal.data
                                        : (
                                            ingresoCombustible.guia_remision as {
                                              filename: string;
                                              data: string;
                                            }
                                          ).data;

                                      setSelectedImage({
                                        src: imageSrc,
                                        filename: guiaArchivo
                                          ? guiaArchivo.name
                                          : guiaArchivoOriginal
                                          ? guiaArchivoOriginal.filename
                                          : (
                                              ingresoCombustible.guia_remision as {
                                                filename: string;
                                                data: string;
                                              }
                                            ).filename,
                                        size: guiaArchivo?.size,
                                      });
                                      setShowImageModal(true);
                                    }}
                                    className="text-blue-400 hover:text-blue-300 transition-colors p-1.5 rounded hover:bg-blue-900/20 cursor-pointer"
                                    title="Ver imagen"
                                  >
                                    <svg
                                      className="w-4 h-4"
                                      fill="none"
                                      stroke="currentColor"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                                      />
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                                      />
                                    </svg>
                                  </button>
                                );
                              } else {
                                return (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const fileData = guiaArchivo
                                        ? (guiaArchivo as any).base64Data
                                        : guiaArchivoOriginal
                                        ? guiaArchivoOriginal.data
                                        : (
                                            ingresoCombustible.guia_remision as {
                                              filename: string;
                                              data: string;
                                            }
                                          ).data;

                                      const fileName = guiaArchivo
                                        ? guiaArchivo.name
                                        : guiaArchivoOriginal
                                        ? guiaArchivoOriginal.filename
                                        : (
                                            ingresoCombustible.guia_remision as {
                                              filename: string;
                                              data: string;
                                            }
                                          ).filename;

                                      const link = document.createElement("a");
                                      link.href = fileData;
                                      link.download = fileName;
                                      link.target = "_blank";
                                      document.body.appendChild(link);
                                      link.click();
                                      document.body.removeChild(link);
                                    }}
                                    className="text-green-400 hover:text-green-300 transition-colors p-1.5 rounded hover:bg-green-900/20 cursor-pointer"
                                    title="Descargar archivo"
                                  >
                                    <svg
                                      className="w-4 h-4"
                                      fill="none"
                                      stroke="currentColor"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                      />
                                    </svg>
                                  </button>
                                );
                              }
                            })()}
                            <button
                              type="button"
                              onClick={() => {
                                // Simular clic en el input de archivo para cambiar
                                const fileInput =
                                  document.createElement("input");
                                fileInput.type = "file";
                                fileInput.accept =
                                  "image/*,.pdf,.doc,.docx,.xls,.xlsx";
                                fileInput.onchange = (e) => {
                                  const target = e.target as HTMLInputElement;
                                  if (target.files && target.files[0]) {
                                    const file = target.files[0];
                                    if (validateFile(file)) {
                                      setGuiaArchivo(file);
                                      // Convertir archivo a base64 y guardar en estado
                                      const reader = new FileReader();
                                      reader.onload = () => {
                                        const base64Data =
                                          reader.result as string;
                                        if (base64Data) {
                                          setIngresoCombustible({
                                            ...ingresoCombustible,
                                            guia_remision: {
                                              filename: file.name,
                                              data: base64Data,
                                            },
                                          });
                                          // Validar en tiempo real solo si enviarGuiaRemision es true
                                          if (enviarGuiaRemision) {
                                            setErrores((prev: any) => ({
                                              ...prev,
                                              guiaArchivo: undefined,
                                            }));
                                          }
                                        }
                                      };
                                      reader.readAsDataURL(file);
                                    }
                                  }
                                };
                                fileInput.click();
                              }}
                              className="text-green-400 hover:text-green-300 transition-colors p-1.5 rounded hover:bg-green-900/20 cursor-pointer"
                              title="Cambiar archivo"
                            >
                              <svg
                                className="w-4 h-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                                />
                              </svg>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setGuiaArchivo(null);
                                setGuiaArchivoOriginal(null);
                                setIngresoCombustible({
                                  ...ingresoCombustible,
                                  guia_remision: "",
                                });
                                // Validar en tiempo real solo si enviarGuiaRemision es true
                                if (enviarGuiaRemision) {
                                  setErrores((prev: any) => ({
                                    ...prev,
                                    guiaArchivo: "Adjunte la guía de remisión",
                                  }));
                                }
                              }}
                              className="text-red-400 hover:text-red-300 transition-colors p-1.5 rounded hover:bg-red-900/20 cursor-pointer"
                              title="Eliminar archivo"
                            >
                              <TrashIcon className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Área de selección de archivo - solo se muestra cuando NO hay archivo */}
                    {!guiaArchivo &&
                      !guiaArchivoOriginal &&
                      !(
                        typeof ingresoCombustible.guia_remision === "object" &&
                        ingresoCombustible.guia_remision !== null
                      ) && (
                        <div
                          className={`relative bg-gray-800 border-2 border-dashed rounded-lg p-4 transition-all duration-300 hover:border-blue-500 hover:bg-gray-750 focus-within:border-blue-500 focus-within:bg-gray-750 ${
                            enviarGuiaRemision && errores.guiaArchivo
                              ? "!border-red-500 hover:!border-red-400"
                              : "!border-zinc-600"
                          }`}
                        >
                          <input
                            type="file"
                            onChange={(e) => {
                              if (e.target.files && e.target.files[0]) {
                                const file = e.target.files[0];
                                if (validateFile(file)) {
                                  setGuiaArchivo(file);
                                  // Convertir archivo a base64 y guardar en estado
                                  const reader = new FileReader();
                                  reader.onload = () => {
                                    const base64Data = reader.result as string;
                                    if (base64Data) {
                                      setIngresoCombustible({
                                        ...ingresoCombustible,
                                        guia_remision: {
                                          filename: file.name,
                                          data: base64Data,
                                        },
                                      });
                                      // Validar en tiempo real solo si enviarGuiaRemision es true
                                      if (enviarGuiaRemision) {
                                        setErrores((prev: any) => ({
                                          ...prev,
                                          guiaArchivo: undefined,
                                        }));
                                      }
                                    }
                                  };
                                  reader.readAsDataURL(file);
                                }
                              } else {
                                // Si no hay archivo seleccionado, limpiar el estado
                                setGuiaArchivo(null);
                                setIngresoCombustible({
                                  ...ingresoCombustible,
                                  guia_remision: "",
                                });
                                // Validar en tiempo real solo si enviarGuiaRemision es true
                                if (enviarGuiaRemision) {
                                  setErrores((prev: any) => ({
                                    ...prev,
                                    guiaArchivo: "Adjunte la guía de remisión",
                                  }));
                                }
                              }
                            }}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"
                          />
                          <div className="flex items-center justify-center gap-2 text-zinc-400">
                            <PaperClipIcon className="w-5 h-5" />
                            <span className="text-sm font-medium">
                              Haz clic para seleccionar archivo
                            </span>
                          </div>
                        </div>
                      )}
                    {enviarGuiaRemision && errores.guiaArchivo && (
                      <p className="text-xs text-red-400 mt-1">
                        {errores.guiaArchivo}
                      </p>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Documentos Adjuntos */}
          <div className="space-y-2">
            {/* checkbox para Documentos Adjunstos   */}
            <div className="flex items-center gap-1">
              <input
                type="checkbox"
                checked={enviarDocumentos}
                onChange={() => {
                  const newValue = !enviarDocumentos;
                  setEnviarDocumentos(newValue);

                  // Si se desmarca el checkbox, limpiar los campos de documentos
                  if (!newValue) {
                    setDocumentosAdjuntos([]);
                    setDocumentosOriginales([]);
                    setIngresoCombustible((prev) => ({
                      ...prev,
                      documentos: [],
                    }));
                    // Limpiar errores relacionados
                    setErrores((prev: any) => ({
                      ...prev,
                      documentosAdjuntos: undefined,
                    }));
                  }
                }}
                id="enviarDocumentos"
                className="accent-blue-500 w-4 h-4"
              />
              <label
                htmlFor="enviarDocumentos"
                className="text-sm text-zinc-300 cursor-pointer"
              >
                Incluir Archivos/Factura
              </label>
            </div>

            {enviarDocumentos && (
              <>
                {/* Titulo de documentos Adjuntos*/}
                <div className="flex items-center justify-between py-2">
                  <h3 className="text-xs font-semibold text-white">
                    Archivos/Factura {enviarDocumentos ? "(*)" : ""}
                  </h3>
                </div>

                {/* Archivo de Factura Adjunto */}
                <div
                  className={`bg-gray-900 border rounded-lg p-3 ${
                    enviarDocumentos && errores.documentosAdjuntos
                      ? "!border-red-500"
                      : "!border-gray-800"
                  }`}
                >
                  <div className="flex justify-end">
                    <input
                      type="file"
                      className="hidden"
                      id="documentos-upload"
                      onChange={handleDocumentosChange}
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
                      multiple
                    />
                    <Button
                      variant="info"
                      light
                      className="p-2 rounded-lg transition-colors duration-200 cursor-pointer gap-1.5 bg-gray-800 text-zinc-300 hover:bg-zinc-700"
                      type="button"
                      onClick={() =>
                        document.getElementById("documentos-upload")?.click()
                      }
                    >
                      <PaperClipIcon className="w-4 h-4" />
                      Seleccionar archivo
                    </Button>
                  </div>

                  {(documentosAdjuntos.length > 0 ||
                    documentosOriginales.length > 0) && (
                    <div className="mt-3 space-y-2">
                      <h4 className="text-xs font-medium text-zinc-400">
                        Documentos a subir
                      </h4>
                      <div className="grid grid-cols-1 gap-2">
                        {/* Documentos originales */}
                        {documentosOriginales.map((file, index) => (
                          <div
                            key={`original-doc-${file.id || index}`}
                            className="flex items-center justify-between p-2 bg-gray-800 border border-zinc-700 rounded-lg"
                          >
                            <div className="flex items-center gap-2">
                              {file.tipo === "imagen" ? (
                                <div className="relative w-8 h-8 bg-gray-900 rounded overflow-hidden">
                                  {file.originalFile?.data ? (
                                    <Image
                                      src={file.originalFile.data}
                                      alt={file.filename}
                                      width={32}
                                      height={32}
                                      className="object-cover"
                                      onError={(e) => {
                                        const target =
                                          e.target as HTMLImageElement;
                                        target.src = "/placeholder-image.png";
                                      }}
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-zinc-500">
                                      <DocumentIcon className="w-5 h-5" />
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <DocumentIcon className="w-5 h-5 text-zinc-400" />
                              )}
                              <span className="text-xs text-zinc-300 truncate max-w-[200px]">
                                {file.filename}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              {file.tipo === "imagen" ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedImage({
                                      src: file.originalFile?.data || "",
                                      filename: file.filename,
                                    });
                                    setShowDocumentosModal(true);
                                  }}
                                  className="text-blue-400 hover:text-blue-300 transition-colors p-1.5 rounded hover:bg-blue-900/20 cursor-pointer"
                                  title="Ver imagen"
                                >
                                  <svg
                                    className="w-4 h-4"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                                    />
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                                    />
                                  </svg>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (file.originalFile?.data) {
                                      const link = document.createElement("a");
                                      link.href = file.originalFile.data;
                                      link.download = file.filename;
                                      link.target = "_blank";
                                      document.body.appendChild(link);
                                      link.click();
                                      document.body.removeChild(link);
                                    }
                                  }}
                                  className="text-green-400 hover:text-green-300 transition-colors p-1.5 rounded hover:bg-green-900/20 cursor-pointer"
                                  title="Descargar archivo"
                                >
                                  <svg
                                    className="w-4 h-4"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                    />
                                  </svg>
                                </button>
                              )}
                              <Button
                                variant="danger"
                                light
                                className="p-1.5 rounded-lg transition-colors duration-200 bg-gray-900 text-red-400 hover:bg-gray-800 cursor-pointer"
                                onClick={() => removeDocumentoOriginal(index)}
                                title="Eliminar archivo"
                              >
                                <TrashIcon className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        ))}

                        {/* Nuevos documentos */}
                        {documentosAdjuntos.map((file, index) => (
                          <div
                            key={`new-doc-${index}-${file.name}`}
                            className="flex items-center justify-between p-2 bg-gray-800 border border-zinc-700 rounded-lg"
                          >
                            <div className="flex items-center gap-2">
                              {file.type.startsWith("image/") ? (
                                <div className="relative w-8 h-8 bg-gray-900 rounded overflow-hidden">
                                  <Image
                                    src={(file as any).base64Data}
                                    alt={file.name}
                                    width={32}
                                    height={32}
                                    className="object-cover"
                                    onError={(e) => {
                                      const target =
                                        e.target as HTMLImageElement;
                                      target.src = "/placeholder-image.png";
                                    }}
                                  />
                                </div>
                              ) : (
                                <DocumentIcon className="w-5 h-5 text-zinc-400" />
                              )}
                              <span className="text-xs text-zinc-300 truncate max-w-[200px]">
                                {file.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              {file.type.startsWith("image/") ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedImage({
                                      src: (file as any).base64Data,
                                      filename: file.name,
                                      size: file.size,
                                    });
                                    setShowDocumentosModal(true);
                                  }}
                                  className="text-blue-400 hover:text-blue-300 transition-colors p-1.5 rounded hover:bg-blue-900/20 cursor-pointer"
                                  title="Ver imagen"
                                >
                                  <svg
                                    className="w-4 h-4"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                                    />
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                                    />
                                  </svg>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const link = document.createElement("a");
                                    link.href = (file as any).base64Data;
                                    link.download = file.name;
                                    link.target = "_blank";
                                    document.body.appendChild(link);
                                    link.click();
                                    document.body.removeChild(link);
                                  }}
                                  className="text-green-400 hover:text-green-300 transition-colors p-1.5 rounded hover:bg-green-900/20 cursor-pointer"
                                  title="Descargar archivo"
                                >
                                  <svg
                                    className="w-4 h-4"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                    />
                                  </svg>
                                </button>
                              )}
                              <Button
                                variant="danger"
                                light
                                className="p-1.5 rounded-lg transition-colors duration-200 bg-gray-900 text-red-400 hover:bg-gray-800 cursor-pointer"
                                onClick={() => removeDocumento(index)}
                                title="Eliminar archivo"
                              >
                                <TrashIcon className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                {enviarDocumentos && errores.documentosAdjuntos && (
                  <p className="text-xs text-red-400 mt-1">
                    {errores.documentosAdjuntos}
                  </p>
                )}
              </>
            )}
          </div>

          {/* Notas */}
          <div>
            {/* Checkbox de notas  */}
            <div className="flex items-center gap-1">
              <input
                type="checkbox"
                checked={enviarNotas}
                onChange={() => {
                  const newValue = !enviarNotas;
                  setEnviarNotas(newValue);

                  // Si se desmarca el checkbox, limpiar el campo de notas
                  if (!newValue) {
                    setIngresoCombustible((prev) => ({
                      ...prev,
                      notas: "",
                    }));
                    // Limpiar errores relacionados
                    setErrores((prev: any) => ({
                      ...prev,
                      notas: undefined,
                    }));
                  }
                }}
                id="enviarNotas"
                className="accent-blue-500 w-4 h-4"
              />
              <label
                htmlFor="enviarNotas"
                className="text-sm text-zinc-300 cursor-pointer"
              >
                Incluir Notas
              </label>
            </div>

            {enviarNotas && (
              <>
                {/* Titulo Notas y Checkbox en la misma fila */}
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-zinc-200">
                    Notas {enviarNotas ? "(*)" : ""}
                  </label>
                </div>

                {/* input text Notas  */}
                <textarea
                  className={`w-full bg-gray-800 border rounded-lg p-2 text-zinc-100 mt-1 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition ${
                    errores.notas
                      ? "!border-red-500 focus:!ring-red-500 focus:!border-red-500"
                      : "!border-zinc-700"
                  }`}
                  value={ingresoCombustible.notas}
                  onChange={(e) => {
                    setIngresoCombustible({
                      ...ingresoCombustible,
                      notas: e.target.value,
                    });
                    // Validar en tiempo real solo si enviarNotas es true
                    setTimeout(() => {
                      if (!enviarNotas || ingresoCombustible.notas.trim()) {
                        setErrores((prev: any) => ({
                          ...prev,
                          notas: undefined,
                        }));
                      } else {
                        setErrores((prev: any) => ({
                          ...prev,
                          notas: "Ingrese notas",
                        }));
                      }
                    }, 100);
                  }}
                  maxLength={500}
                  placeholder="Ingrese las notas del ingreso de combustible"
                />
                <div className="text-xs text-zinc-500 text-right">
                  {ingresoCombustible.notas.length}/500
                </div>
                {errores.notas && (
                  <p className="text-xs text-red-400 mt-1">{errores.notas}</p>
                )}
              </>
            )}
          </div>

          {/* Imágenes Adjuntas */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-white">
              Imágenes Adjuntas *
            </h3>
            <div
              className={`bg-gray-900 border rounded-lg p-3 ${
                errores.imagenesAdjuntas
                  ? "!border-red-500"
                  : "!border-gray-800"
              }`}
            >
              <div className="flex justify-end">
                <input
                  type="file"
                  className="hidden"
                  id="imagenes-upload"
                  onChange={handleFileChange}
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
                  multiple
                />
                <Button
                  variant="info"
                  light
                  className="p-2 rounded-lg transition-colors duration-200 cursor-pointer gap-1.5 bg-gray-800 text-zinc-300 hover:bg-zinc-700"
                  type="button"
                  onClick={() =>
                    document.getElementById("imagenes-upload")?.click()
                  }
                >
                  <PaperClipIcon className="w-4 h-4" />
                  Seleccionar archivo
                </Button>
              </div>

              {(imagenesAdjuntas.length > 0 ||
                imagenesOriginales.length > 0) && (
                <div className="mt-3 space-y-2">
                  <h4 className="text-xs font-medium text-zinc-400">
                    Archivos a subir
                  </h4>
                  <div className="grid grid-cols-1 gap-2">
                    {/* Imágenes originales */}
                    {imagenesOriginales.map((file, index) => (
                      <div
                        key={`original-img-${file.id || index}`}
                        className="flex items-center justify-between p-2 bg-gray-800 border border-zinc-700 rounded-lg"
                      >
                        <div className="flex items-center gap-2">
                          {file.tipo === "imagen" ? (
                            <div className="relative w-8 h-8 bg-gray-900 rounded overflow-hidden">
                              {file.originalFile?.data ? (
                                <Image
                                  src={file.originalFile.data}
                                  alt={file.filename}
                                  width={32}
                                  height={32}
                                  className="object-cover"
                                  onError={(e) => {
                                    const target = e.target as HTMLImageElement;
                                    target.src = "/placeholder-image.png";
                                  }}
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-zinc-500">
                                  <DocumentIcon className="w-5 h-5" />
                                </div>
                              )}
                            </div>
                          ) : (
                            <DocumentIcon className="w-5 h-5 text-zinc-400" />
                          )}
                          <span className="text-xs text-zinc-300 truncate max-w-[200px]">
                            {file.filename}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          {file.tipo === "imagen" ? (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedImage({
                                  src: file.originalFile?.data || "",
                                  filename: file.filename,
                                });
                                setShowImageModal(true);
                              }}
                              className="text-blue-400 hover:text-blue-300 transition-colors p-1.5 rounded hover:bg-blue-900/20 cursor-pointer"
                              title="Ver imagen"
                            >
                              <svg
                                className="w-4 h-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                                />
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                                />
                              </svg>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                if (file.originalFile?.data) {
                                  const link = document.createElement("a");
                                  link.href = file.originalFile.data;
                                  link.download = file.filename;
                                  link.target = "_blank";
                                  document.body.appendChild(link);
                                  link.click();
                                  document.body.removeChild(link);
                                }
                              }}
                              className="text-green-400 hover:text-green-300 transition-colors p-1.5 rounded hover:bg-green-900/20 cursor-pointer"
                              title="Descargar archivo"
                            >
                              <svg
                                className="w-4 h-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                />
                              </svg>
                            </button>
                          )}
                          <Button
                            variant="danger"
                            light
                            className="p-1.5 rounded-lg transition-colors duration-200 bg-gray-900 text-red-400 hover:bg-gray-800 cursor-pointer"
                            onClick={() => removeImagenOriginal(index)}
                            title="Eliminar archivo"
                          >
                            <TrashIcon className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}

                    {/* Nuevas imágenes */}
                    {imagenesAdjuntas.map((file, index) => (
                      <div
                        key={`new-img-${index}-${file.name}`}
                        className="flex items-center justify-between p-2 bg-gray-800 border border-zinc-700 rounded-lg"
                      >
                        <div className="flex items-center gap-2">
                          {file.type.startsWith("image/") ? (
                            <div className="relative w-8 h-8 bg-gray-900 rounded overflow-hidden">
                              <Image
                                src={(file as any).base64Data}
                                alt={file.name}
                                width={32}
                                height={32}
                                className="object-cover"
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  target.src = "/placeholder-image.png";
                                }}
                              />
                            </div>
                          ) : (
                            <DocumentIcon className="w-5 h-5 text-zinc-400" />
                          )}
                          <span className="text-xs text-zinc-300 truncate max-w-[200px]">
                            {file.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          {file.type.startsWith("image/") ? (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedImage({
                                  src: (file as any).base64Data,
                                  filename: file.name,
                                  size: file.size,
                                });
                                setShowImageModal(true);
                              }}
                              className="text-blue-400 hover:text-blue-300 transition-colors p-1.5 rounded hover:bg-blue-900/20 cursor-pointer"
                              title="Ver imagen"
                            >
                              <svg
                                className="w-4 h-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                                />
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                                />
                              </svg>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                const link = document.createElement("a");
                                link.href = (file as any).base64Data;
                                link.download = file.name;
                                link.target = "_blank";
                                document.body.appendChild(link);
                                link.click();
                                document.body.removeChild(link);
                              }}
                              className="text-green-400 hover:text-green-300 transition-colors p-1.5 rounded hover:bg-green-900/20 cursor-pointer"
                              title="Descargar archivo"
                            >
                              <svg
                                className="w-4 h-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                />
                              </svg>
                            </button>
                          )}
                          <Button
                            variant="danger"
                            light
                            className="p-1.5 rounded-lg transition-colors duration-200 bg-gray-900 text-red-400 hover:bg-gray-800 cursor-pointer"
                            onClick={() => removeFile(index)}
                            title="Eliminar archivo"
                          >
                            <TrashIcon className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            {errores.imagenesAdjuntas && (
              <p className="text-xs text-red-400 mt-1">
                {errores.imagenesAdjuntas}
              </p>
            )}
          </div>

          {/* Botones */}
          <div className="flex justify-end gap-2 mt-4">
            <Button
              type="button"
              variant="danger"
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded shadow cursor-pointer"
              onClick={() => router.back()}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded shadow cursor-pointer"
            >
              {isEditing ? "Actualizar Reporte" : "Guardar Reporte"}
            </Button>
          </div>
        </form>

        {/* Modal de vista previa para imágenes */}
        {showImageModal && selectedImage && (
          <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4">
            <div className="relative w-full h-full flex items-center justify-center">
              {/* Botón de cerrar */}
              <button
                onClick={() => {
                  setShowImageModal(false);
                  setSelectedImage(null);
                }}
                className="absolute top-4 right-4 z-10 bg-gray-900 bg-opacity-75 text-white p-2 rounded-full hover:bg-gray-800 transition-colors cursor-pointer"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>

              {/* Imagen en pantalla completa */}
              <div className="relative w-full h-full flex items-center justify-center">
                <Image
                  src={selectedImage.src}
                  alt={selectedImage.filename}
                  fill
                  className="object-contain"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = "/placeholder-image.png";
                  }}
                />
              </div>

              {/* Información de la imagen */}
              <div className="absolute bottom-4 left-4 right-4 bg-gray-900 bg-opacity-75 text-white p-3 rounded-lg">
                <p className="text-sm font-medium">{selectedImage.filename}</p>
                {selectedImage.size && (
                  <p className="text-xs text-gray-300">
                    {(selectedImage.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Modal de vista previa para documentos */}
        {showDocumentosModal && selectedImage && (
          <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4">
            <div className="relative w-full h-full flex items-center justify-center">
              {/* Botón de cerrar */}
              <button
                onClick={() => {
                  setShowDocumentosModal(false);
                  setSelectedImage(null);
                }}
                className="absolute top-4 right-4 z-10 bg-gray-900 bg-opacity-75 text-white p-2 rounded-full hover:bg-gray-800 transition-colors cursor-pointer"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>

              {/* Imagen en pantalla completa */}
              <div className="relative w-full h-full flex items-center justify-center">
                <Image
                  src={selectedImage.src}
                  alt={selectedImage.filename}
                  fill
                  className="object-contain"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = "/placeholder-image.png";
                  }}
                />
              </div>

              {/* Información de la imagen */}
              <div className="absolute bottom-4 left-4 right-4 bg-gray-900 bg-opacity-75 text-white p-3 rounded-lg">
                <p className="text-sm font-medium">{selectedImage.filename}</p>
                {selectedImage.size && (
                  <p className="text-xs text-gray-300">
                    {(selectedImage.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Componente de carga
function IngresoFormSkeleton() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-950 to-gray-800 p-4">
      <div className="w-full max-w-lg space-y-4">
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-3 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-1">
            <div className="bg-gray-800 px-2 py-0.5 rounded-md text-red-500 font-bold">
              IC
            </div>
            <div>
              <span className="text-xs font-semibold text-white">
                Cargando...
              </span>
            </div>
          </div>
        </div>
        <div className="bg-gray-900 rounded-xl shadow-2xl p-8 space-y-5 border border-gray-800">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-800 rounded w-3/4"></div>
            <div className="h-10 bg-gray-800 rounded"></div>
            <div className="h-4 bg-gray-800 rounded w-1/2"></div>
            <div className="h-10 bg-gray-800 rounded"></div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Componente principal que maneja el Suspense
export default function ReporteIngresoPage() {
  return (
    <Suspense fallback={<IngresoFormSkeleton />}>
      <IngresoForm />
    </Suspense>
  );
}
