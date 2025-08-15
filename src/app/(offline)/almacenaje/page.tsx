"use client";

import { useCallback, useEffect, useState, Suspense } from "react";
import Button from "@/components/ui/button";
import {
  MagnifyingGlassIcon,
  PaperClipIcon,
  PlusIcon,
  TrashIcon,
  DocumentIcon,
  HomeIcon,
  FireIcon,
  ArchiveBoxIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { useRouter, useSearchParams } from "next/navigation";
import {
  DBStore,
  getCombustibles,
  getEmpleados,
  getObras,
  getTanqueosCombustibles,
  getUsuarios,
  initDB,
  incrementarContadorSeguro,
  updateReportesAlmacenaje,
  saveReportesAlmacenaje,
  getReportesAlmacenajeById,
} from "@/lib/db/indexedDB";
import ImageUploadWithCompression from "@/components/ui/ImageUploadWithCompression";
import { Combustible } from "@/types/combustible.types";
import { TanqueoCombustible } from "@/types/tanqueoCombustible.types";
import { Usuario } from "@/types/usuario.types";
import { toast } from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import { Empleado } from "@/types/empleado.types";
import { Obra } from "@/types/maquinaria.types";
import { Almacenaje, AlmacenajeData } from "./almacenaje.type";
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

// Componente que usa useSearchParams
function AlmacenajeForm() {
  const router = useRouter();
  const { user } = useAuth();
  const [isClient, setIsClient] = useState(false);

  const [yo, setYo] = useState(true);
  const searchParams = useSearchParams();
  const isEditing = searchParams.get("edit") !== null;
  const reporteAlmacenajeId = searchParams.get("edit");

  const [almacenajeCombustible, setAlmacenajeCombustible] =
    useState<Almacenaje>({
      id: "",
      user_id: user?.id || "",
      reportante_id: user?.id || "",
      responsable_id: "",
      personal_id: "",
      obra_id: "",
      combustible_id: "",
      tanqueo_id: "",
      almacenajes: [""],
      cantidad_galones: 0,
      foto_almacenaje: {
        filename: "",
        data: "",
      },
      imagenes_sustento: [],
      notas_incidentes: "",
      imagenes_incidentes: [],
    });

  const [fechaCreacion, setFechaCreacion] = useState<string>("");

  const [fotosSustento, setFotosSustento] = useState<File[]>([]);
  const [fotosSustentoOriginales, setFotosSustentoOriginales] = useState<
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
  const [fotoEquipo, setFotoEquipo] = useState<File | null>(null);
  const [fotoEquipoOriginal, setFotoEquipoOriginal] = useState<{
    filename: string;
    data: string;
    mimetype: string;
  } | null>(null);
  const [imagenesIncidentes, setImagenesIncidentes] = useState<File[]>([]);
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
  const [errores, setErrores] = useState<any>({});
  const [hasSubmitted, setHasSubmitted] = useState(false);

  const [combustibles, setCombustibles] = useState<Combustible[]>([]);
  const [tanqueosCombustibles, setTanqueosCombustibles] = useState<
    TanqueoCombustible[]
  >([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [obras, setObras] = useState<Obra[]>([]);

  // Estados para el select con buscador de usuarios
  const [showUsuarioSearch, setShowUsuarioSearch] = useState(false);
  const [usuarioSearchTerm, setUsuarioSearchTerm] = useState("");
  const [filteredUsuarios, setFilteredUsuarios] = useState<Usuario[]>([]);

  // Estados para el select con buscador de autorizado
  const [showAutorizadoSearch, setShowAutorizadoSearch] = useState(false);
  const [autorizadoSearchTerm, setAutorizadoSearchTerm] = useState("");
  const [filteredAutorizados, setFilteredAutorizados] = useState<Usuario[]>([]);

  // Estados para el select con buscador de empleados
  const [showEmpleadoSearch, setShowEmpleadoSearch] = useState(false);
  const [empleadoSearchTerm, setEmpleadoSearchTerm] = useState("");
  const [filteredEmpleados, setFilteredEmpleados] = useState<Empleado[]>([]);

  // Estados para el select con buscador de obras
  const [showObraSearch, setShowObraSearch] = useState(false);
  const [obraSearchTerm, setObraSearchTerm] = useState("");
  const [filteredObras, setFilteredObras] = useState<Obra[]>([]);

  const [enviarIncidentes, setEnviarIncidentes] = useState(false);

  const [noIncidentes, setNoIncidentes] = useState(
    imagenesIncidentes.length < 1 ? true : false
  );

  // Estado para el modal de vista previa
  const [showImageModal, setShowImageModal] = useState(false);
  const [showSustentoModal, setShowSustentoModal] = useState(false);
  const [showIncidentesModal, setShowIncidentesModal] = useState(false);
  const [selectedImage, setSelectedImage] = useState<{
    src: string;
    filename: string;
    size?: number;
  } | null>(null);

  // Handlers para campos dinámicos de Almacenajes
  const handleAlmacenajeChange = (idx: number, value: string) => {
    const newAlmacenajes = almacenajeCombustible.almacenajes.map((v, i) =>
      i === idx ? value : v
    );
    setAlmacenajeCombustible((prev) => ({
      ...prev,
      almacenajes: newAlmacenajes,
    }));
  };
  const handleAddAlmacenaje = () => {
    if (almacenajeCombustible.almacenajes.length < 4) {
      const newAlmacenajes = [...almacenajeCombustible.almacenajes, ""];
      setAlmacenajeCombustible((prev) => ({
        ...prev,
        almacenajes: newAlmacenajes,
      }));
    }
  };
  const handleRemoveAlmacenaje = (idx: number) => {
    const newAlmacenajes = almacenajeCombustible.almacenajes.filter(
      (_, i) => i !== idx
    );
    setAlmacenajeCombustible((prev) => ({
      ...prev,
      almacenajes: newAlmacenajes,
    }));
  };

  // Manejar la hidratación del lado del cliente
  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    const cargarDatos = async () => {
      try {
        const [
          combustiblesData,
          tanqueosCombustiblesData,
          usuariosData,
          empleadosData,
          obrasData,
        ] = await Promise.all([
          getCombustibles(),
          getTanqueosCombustibles(),
          getUsuarios(),
          getEmpleados(),
          getObras(),
        ]);

        setCombustibles(
          combustiblesData.filter((c) => c.id !== "68801e2a55488678d8103803")
        );
        setTanqueosCombustibles(tanqueosCombustiblesData);
        setUsuarios(usuariosData);
        setEmpleados(empleadosData);
        setFilteredUsuarios(usuariosData.filter((u) => u.id !== user?.id));
        setFilteredEmpleados(empleadosData);
        setObras(obrasData);
        if (
          combustiblesData.length === 0 ||
          tanqueosCombustiblesData.length === 0 ||
          usuariosData.length === 0 ||
          empleadosData.length === 0 ||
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

  // Filtrar autorizados basado en el término de búsqueda
  useEffect(() => {
    setFilteredAutorizados(
      usuarios.filter((u) =>
        `${u.nombres} ${u.apellidos}`
          .toLowerCase()
          .includes(autorizadoSearchTerm.toLowerCase())
      )
    );
  }, [autorizadoSearchTerm, usuarios]);

  // Filtrar empleados basado en el término de búsqueda
  useEffect(() => {
    setFilteredEmpleados(
      empleados.filter((e) =>
        `${e.nombres} ${e.apellidos}`
          .toLowerCase()
          .includes(empleadoSearchTerm.toLowerCase())
      )
    );
  }, [empleadoSearchTerm, empleados]);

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
      if (!target.closest(".autorizado-search-container")) {
        setShowAutorizadoSearch(false);
      }
      if (!target.closest(".empleado-search-container")) {
        setShowEmpleadoSearch(false);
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

  // Inicializar usuario_id con el usuario actual
  useEffect(() => {
    if (user?.id) {
      setAlmacenajeCombustible((prev) => ({
        ...prev,
        user_id: user.id,
        reportante_id: user.id,
      }));
    }
  }, [user?.id]);

  // Validar en tiempo real cuando cambien los campos (solo después del primer envío)
  useEffect(() => {
    validarEnTiempoReal();
  }, [
    hasSubmitted,
    yo,
    almacenajeCombustible.reportante_id,
    almacenajeCombustible.responsable_id,
    almacenajeCombustible.personal_id,
    almacenajeCombustible.obra_id,
    almacenajeCombustible.combustible_id,
    almacenajeCombustible.tanqueo_id,
    almacenajeCombustible.almacenajes,
    almacenajeCombustible.cantidad_galones,
    almacenajeCombustible.foto_almacenaje.filename,
    almacenajeCombustible.imagenes_sustento.length,
    almacenajeCombustible.notas_incidentes,
    almacenajeCombustible.imagenes_incidentes.length,
    enviarIncidentes,
  ]);

  // Filtrar tanqueos por combustible seleccionado
  const tanqueosByCombustible = tanqueosCombustibles.filter((t) =>
    almacenajeCombustible.combustible_id
      ? t.combustible_id == almacenajeCombustible.combustible_id
      : true
  );

  // Handlers para el select con buscador de usuarios
  const handleUsuarioSelect = (usuarioId: string) => {
    setAlmacenajeCombustible({
      ...almacenajeCombustible,
      reportante_id: usuarioId,
    });
    setShowUsuarioSearch(false);
    setUsuarioSearchTerm("");
  };

  // Handlers para el select con buscador de autorizado
  const handleAutorizadoSelect = (usuarioId: string) => {
    setAlmacenajeCombustible({
      ...almacenajeCombustible,
      responsable_id: usuarioId,
    });
    setShowAutorizadoSearch(false);
    setAutorizadoSearchTerm("");
  };

  // Handlers para el select con buscador de empleados
  const handleEmpleadoSelect = (empleadoId: string) => {
    setAlmacenajeCombustible({
      ...almacenajeCombustible,
      personal_id: empleadoId,
    });
    setShowEmpleadoSearch(false);
    setEmpleadoSearchTerm("");
  };

  // Handlers para el select con buscador de obras
  const handleObraSelect = (obraId: string) => {
    setAlmacenajeCombustible({
      ...almacenajeCombustible,
      obra_id: obraId,
    });
    setShowObraSearch(false);
    setObraSearchTerm("");
  };

  // Clear functions for clearing selections
  const handleUsuarioClear = () => {
    setAlmacenajeCombustible({
      ...almacenajeCombustible,
      reportante_id: "",
    });
  };

  const handleAutorizadoClear = () => {
    setAlmacenajeCombustible({
      ...almacenajeCombustible,
      responsable_id: "",
    });
  };

  const handleEmpleadoClear = () => {
    setAlmacenajeCombustible({
      ...almacenajeCombustible,
      personal_id: "",
    });
  };

  const handleObraClear = () => {
    setAlmacenajeCombustible({
      ...almacenajeCombustible,
      obra_id: "",
    });
  };

  const changeCombustible = (combustible_id: string) => {
    setAlmacenajeCombustible({
      ...almacenajeCombustible,
      combustible_id: combustible_id,
      tanqueo_id: "",
      almacenajes: [""], // Inicializar con un campo vacío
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

  const handleSustentoFileChange = async (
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

        setFotosSustento((prev) => [...prev, ...processedFiles]);

        // Actualizar almacenajeCombustible.imagenes_sustento con los archivos procesados
        const imagenesSustentoData = processedFiles.map((file) => ({
          tipo: file.type.startsWith("image/")
            ? ("imagen" as const)
            : ("documento" as const),
          file: {
            filename: file.name,
            mimetype: file.type,
            encoding: "base64",
            data: (file as any).base64Data,
          },
        }));

        setAlmacenajeCombustible((prev) => ({
          ...prev,
          imagenes_sustento: [
            ...prev.imagenes_sustento,
            ...imagenesSustentoData,
          ],
        }));
      } catch (error) {
        console.error("Error al procesar los archivos de sustento:", error);
        toast.error(
          "Error al procesar los archivos de sustento. Por favor, intente nuevamente."
        );
      }
    }
  };

  const handleIncidentesFileChange = async (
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

        setImagenesIncidentes((prev) => [...prev, ...processedFiles]);

        // Actualizar almacenajeCombustible.imagenes_incidentes con los archivos procesados
        const imagenesIncidentesData = processedFiles.map((file) => ({
          tipo: file.type.startsWith("image/")
            ? ("imagen" as const)
            : ("documento" as const),
          file: {
            filename: file.name,
            mimetype: file.type,
            encoding: "base64",
            data: (file as any).base64Data,
          },
        }));

        setAlmacenajeCombustible((prev) => ({
          ...prev,
          imagenes_incidentes: [
            ...prev.imagenes_incidentes,
            ...imagenesIncidentesData,
          ],
        }));
      } catch (error) {
        console.error("Error al procesar los archivos de incidentes:", error);
        toast.error(
          "Error al procesar los archivos de incidentes. Por favor, intente nuevamente."
        );
      }
    }
  };

  const removeFile = (
    index: number,
    isOriginal: boolean = false,
    fileId?: string,
    type: "incidentes" | "sustento" = "incidentes"
  ) => {
    if (type === "incidentes") {
      if (isOriginal && fileId) {
        setArchivosOriginales((prev) => prev.filter((_, i) => i !== index));

        // Actualizar almacenajeCombustible.imagenes_incidentes eliminando el archivo original
        setAlmacenajeCombustible((prev) => ({
          ...prev,
          imagenes_incidentes: prev.imagenes_incidentes.filter(
            (_, i) => i !== index
          ),
        }));
      } else {
        setImagenesIncidentes((prev) => prev.filter((_, i) => i !== index));

        // Actualizar almacenajeCombustible.imagenes_incidentes eliminando el archivo nuevo
        // Necesitamos calcular el índice correcto considerando los archivos originales
        const originalFilesCount = archivosOriginales.length;
        const actualIndex = originalFilesCount + index;

        setAlmacenajeCombustible((prev) => ({
          ...prev,
          imagenes_incidentes: prev.imagenes_incidentes.filter(
            (_, i) => i !== actualIndex
          ),
        }));
      }
    } else if (type === "sustento") {
      if (isOriginal && fileId) {
        setFotosSustentoOriginales((prev) =>
          prev.filter((_, i) => i !== index)
        );

        // Actualizar almacenajeCombustible.imagenes_sustento eliminando el archivo original
        setAlmacenajeCombustible((prev) => ({
          ...prev,
          imagenes_sustento: prev.imagenes_sustento.filter(
            (_, i) => i !== index
          ),
        }));
      } else {
        setFotosSustento((prev) => prev.filter((_, i) => i !== index));

        // Actualizar almacenajeCombustible.imagenes_sustento eliminando el archivo nuevo
        // Necesitamos calcular el índice correcto considerando los archivos originales
        const originalFilesCount = fotosSustentoOriginales.length;
        const actualIndex = originalFilesCount + index;

        setAlmacenajeCombustible((prev) => ({
          ...prev,
          imagenes_sustento: prev.imagenes_sustento.filter(
            (_, i) => i !== actualIndex
          ),
        }));
      }
    }
  };

  // Validación simple
  const validar = () => {
    const err: any = {};
    if (!yo && !almacenajeCombustible.reportante_id)
      err.usuario = "Seleccione el usuario reportante";
    if (!almacenajeCombustible.responsable_id)
      err.autorizado = "Seleccione el responsable";
    if (!almacenajeCombustible.personal_id)
      err.empleadoRecibido = "Seleccione el empleado recibido";
    if (!almacenajeCombustible.obra_id) err.obra = "Seleccione la obra";
    if (!almacenajeCombustible.combustible_id)
      err.combustible = "Seleccione el combustible";
    if (!almacenajeCombustible.tanqueo_id) err.tanque = "Seleccione el tanqueo";
    if (
      almacenajeCombustible.almacenajes.length === 0 ||
      (almacenajeCombustible.almacenajes.length === 1 &&
        !almacenajeCombustible.almacenajes[0].trim())
    )
      err.almacenajes = "Ingrese al menos un almacenaje";
    // Validar almacenajes solo si hay más de uno
    if (
      almacenajeCombustible.almacenajes.length > 1 &&
      almacenajeCombustible.almacenajes.some((c) => !c.trim())
    )
      err.almacenajes =
        "Todos los almacenajes son obligatorios cuando hay múltiples almacenajes";
    if (
      !almacenajeCombustible.cantidad_galones ||
      parseFloat(almacenajeCombustible.cantidad_galones.toString()) <= 0
    )
      err.galones = "Ingrese la cantidad de galones";
    if (!almacenajeCombustible.foto_almacenaje.filename)
      err.fotoAlmacenaje = "Adjunte la foto del almacenaje";
    if (almacenajeCombustible.imagenes_sustento.length === 0)
      err.fotoSustento = "Adjunte al menos una foto sustento";
    // Validar notas solo si enviarIncidentes es true
    if (enviarIncidentes && !almacenajeCombustible?.notas_incidentes?.trim())
      err.notas = "Ingrese las notas del almacenaje de combustible";
    // Validar imágenes de incidentes solo si enviarIncidentes es true
    if (
      enviarIncidentes &&
      almacenajeCombustible.imagenes_incidentes.length === 0
    )
      err.imagenesIncidentes = "Adjunte imágenes de incidentes";
    setErrores(err);
    return Object.keys(err).length === 0;
  };

  const validarEnTiempoReal = () => {
    if (!hasSubmitted) return;

    const err: any = {};

    // Usuario reportante
    if (!yo && !almacenajeCombustible.reportante_id) {
      err.usuario = "Seleccione el usuario reportante";
    }

    // Responsable
    if (!almacenajeCombustible.responsable_id) {
      err.autorizado = "Seleccione el responsable";
    }

    // Empleado recibido
    if (!almacenajeCombustible.personal_id) {
      err.empleadoRecibido = "Seleccione el empleado recibido";
    }

    // Obra
    if (!almacenajeCombustible.obra_id) {
      err.obra = "Seleccione la obra";
    }

    // Combustible
    if (!almacenajeCombustible.combustible_id) {
      err.combustible = "Seleccione el combustible";
    }

    // Tanqueo
    if (!almacenajeCombustible.tanqueo_id) {
      err.tanque = "Seleccione el tanqueo";
    }

    // Almacenajes
    if (
      almacenajeCombustible.almacenajes.length === 0 ||
      (almacenajeCombustible.almacenajes.length === 1 &&
        !almacenajeCombustible.almacenajes[0].trim())
    ) {
      err.almacenajes = "Ingrese al menos un almacenaje";
    } else if (
      almacenajeCombustible.almacenajes.length > 1 &&
      almacenajeCombustible.almacenajes.some((c) => !c.trim())
    ) {
      err.almacenajes =
        "Todos los almacenajes son obligatorios cuando hay múltiples almacenajes";
    }

    // Cantidad de galones
    if (
      !almacenajeCombustible.cantidad_galones ||
      parseFloat(almacenajeCombustible.cantidad_galones.toString()) <= 0
    ) {
      err.galones = "Ingrese la cantidad de galones";
    }

    // Foto del almacenaje
    if (!almacenajeCombustible.foto_almacenaje.filename) {
      err.fotoAlmacenaje = "Adjunte la foto del almacenaje";
    }

    // Fotos de sustento
    if (almacenajeCombustible.imagenes_sustento.length === 0) {
      err.fotoSustento = "Adjunte al menos una foto sustento";
    }

    // Notas de incidentes (solo si enviarIncidentes es true)
    if (enviarIncidentes && !almacenajeCombustible?.notas_incidentes?.trim()) {
      err.notas = "Ingrese las notas del almacenaje de combustible";
    }

    // Imágenes de incidentes (solo si enviarIncidentes es true)
    if (
      enviarIncidentes &&
      almacenajeCombustible.imagenes_incidentes.length === 0
    ) {
      err.imagenesIncidentes = "Adjunte imágenes de incidentes";
    }

    setErrores(err);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setHasSubmitted(true);
    if (!validar()) return;

    try {
      const informeLocal: AlmacenajeData = {
        id: isEditing ? reporteAlmacenajeId || "" : crypto.randomUUID(),
        fecha_inicio: fechaCreacion || new Date().toISOString(),
        fecha_fin: new Date().toISOString(),
        reportante: usuarios.find(
          (u) => u.id === almacenajeCombustible.reportante_id
        ) as Usuario,
        combustible: combustibles.find(
          (c) => c.id === almacenajeCombustible.combustible_id
        ) as Combustible,
        cantidad_galones: almacenajeCombustible.cantidad_galones,
        notas: almacenajeCombustible.notas_incidentes || "",
        almacenajes: almacenajeCombustible.almacenajes,
        codigo: almacenajeCombustible?.codigo || 0,
        estado: "pendiente",
        data: almacenajeCombustible,
      };

      if (isEditing && reporteAlmacenajeId) {
        // Solo actualizar el informe existente
        await updateReportesAlmacenaje(informeLocal);
      } else {
        // Crear el informe
        await saveReportesAlmacenaje(informeLocal);
      }

      toast.success("Reporte guardado localmente");
      router.push("/listaalmacenaje");
    } catch (error) {
      console.error("Error al guardar el reporte:", error);
      toast.error(
        "Error al guardar el reporte. Por favor, intente nuevamente."
      );
    }
  };

  const cargarInformeParaEdicion = useCallback(async () => {
    try {
      if (!reporteAlmacenajeId) {
        console.error("No se proporcionó ID de informe para editar");
        router.push("/listaalmacenaje");
        return;
      }

      const reporteAlmacenaje = await getReportesAlmacenajeById(
        reporteAlmacenajeId
      );

      if (!reporteAlmacenaje) {
        console.error("No se encontró el informe con ID:", reporteAlmacenajeId);
        toast.error("No se encontró el informe a editar");
        router.push("/listaalmacenaje");
        return;
      }

      if (reporteAlmacenaje.estado === "sincronizado") {
        toast.error("No se puede editar un informe ya sincronizado");
        router.push("/listaalmacenaje");
        return;
      }

      setEnviarIncidentes(
        reporteAlmacenaje.data?.notas_incidentes?.trim() ? true : false
      );

      setAlmacenajeCombustible({
        ...reporteAlmacenaje.data,
        codigo: reporteAlmacenaje?.codigo || 0,
        id: reporteAlmacenaje?.id || "",
      });

      setYo(reporteAlmacenaje.data.reportante_id === user?.id);

      setFechaCreacion(reporteAlmacenaje?.fecha_inicio || "");

      // Procesar imágenes de incidentes originales si existen
      if (
        reporteAlmacenaje.data.imagenes_incidentes &&
        reporteAlmacenaje.data.imagenes_incidentes.length > 0 &&
        reporteAlmacenaje.estado !== "sincronizado"
      ) {
        const imagenesProcesadas =
          reporteAlmacenaje.data.imagenes_incidentes.map((imagen) => {
            const esImagen =
              imagen.tipo === "imagen" ||
              (imagen.file?.mimetype &&
                imagen.file.mimetype.startsWith("image/"));

            const nombreArchivo =
              imagen.file?.filename ||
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
          });

        setArchivosOriginales(imagenesProcesadas);
      }

      // Procesar fotos de sustento originales si existen
      if (
        reporteAlmacenaje.data.imagenes_sustento &&
        reporteAlmacenaje.data.imagenes_sustento.length > 0 &&
        reporteAlmacenaje.estado !== "sincronizado"
      ) {
        const fotosSustentoProcesadas =
          reporteAlmacenaje.data.imagenes_sustento.map((imagen) => {
            const esImagen =
              imagen.tipo === "imagen" ||
              (imagen.file?.mimetype &&
                imagen.file.mimetype.startsWith("image/"));

            const nombreArchivo =
              imagen.file?.filename ||
              `foto_sustento_${Date.now()}.${esImagen ? "jpg" : "pdf"}`;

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
          });

        setFotosSustentoOriginales(fotosSustentoProcesadas);
      }

      // Procesar foto del almacenaje original si existe
      if (reporteAlmacenaje.data.foto_almacenaje) {
        // Verificar si es el formato nuevo (objeto) o antiguo (string)
        if (
          typeof reporteAlmacenaje.data.foto_almacenaje === "object" &&
          reporteAlmacenaje.data.foto_almacenaje !== null
        ) {
          // Formato nuevo: ya tiene filename y data
          setAlmacenajeCombustible((prev) => ({
            ...prev,
            foto_almacenaje: reporteAlmacenaje.data.foto_almacenaje,
          }));
        } else {
          // Formato antiguo: solo string base64, generar nombre genérico
          setFotoEquipoOriginal({
            filename: `foto_almacenaje_${Date.now()}.jpg`,
            data: reporteAlmacenaje.data.foto_almacenaje,
            mimetype: "image/jpeg",
          });
        }
      }
    } catch (error) {
      console.error("Error al cargar el informe para edición:", error);
      toast.error("Error al cargar el informe para edición");
    }
  }, [router, reporteAlmacenajeId, user?.id]);

  useEffect(() => {
    if (isEditing && reporteAlmacenajeId) {
      cargarInformeParaEdicion();
    }
  }, [isEditing, reporteAlmacenajeId, cargarInformeParaEdicion]);

  // No renderizar hasta que esté en el cliente
  if (!isClient) {
    return <AlmacenajeFormSkeleton />;
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-gray-900 via-gray-950 to-gray-800 p-2">
      {/* Header */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-3 flex items-center justify-between shadow-sm hover:shadow-md transition-all duration-300 w-full max-w-xl mb-4">
        <div className="flex items-center gap-1">
          <div className="bg-gray-800 px-2 py-0.5 rounded-md text-yellow-500 font-bold">
            <ArchiveBoxIcon className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xs font-semibold text-white">
              {isEditing ? "Editar" : "Crear"} reporte de almacenaje de
              combustible
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {isEditing && (
            <>
              {/* codigo de almacenaje de combustible */}
              <div className="bg-gradient-to-r from-gray-800 to-gray-900 px-3 py-1.5 rounded-lg shadow-lg border border-gray-700/50 backdrop-blur-sm">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></div>
                  <span className="text-xs font-bold text-gray-200 tracking-wider">
                    {almacenajeCombustible?.codigo
                      ? "RA" +
                        String(almacenajeCombustible.codigo).padStart(3, "0")
                      : almacenajeCombustible?.id || "RAXXX"}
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
        className="bg-gray-900 rounded-xl shadow-2xl p-6 sm:p-8 w-full max-w-xl space-y-5 border border-gray-800"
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
                    setAlmacenajeCombustible({
                      ...almacenajeCombustible,
                      reportante_id: user?.id || "",
                    });
                  } else {
                    // Cuando se desmarca "Yo", limpiar el reportante_id
                    setAlmacenajeCombustible({
                      ...almacenajeCombustible,
                      reportante_id: "",
                    });
                  }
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
                className={`mt-2 w-full bg-gray-800 border rounded-lg p-2 text-zinc-100 focus:ring-2 focus:border-green-500 transition cursor-pointer flex items-center justify-between ${
                  hasSubmitted && errores.usuario
                    ? "!border-red-500 focus:!ring-red-500"
                    : "border-zinc-700 focus:ring-blue-500"
                }`}
                onClick={() => setShowUsuarioSearch(!showUsuarioSearch)}
              >
                <div className="flex flex-col">
                  {usuarios.find(
                    (u) => u.id === almacenajeCombustible.reportante_id
                  ) ? (
                    <>
                      <span className="text-sm font-medium text-white">
                        {
                          usuarios.find(
                            (u) => u.id === almacenajeCombustible.reportante_id
                          )?.nombres
                        }{" "}
                        {
                          usuarios.find(
                            (u) => u.id === almacenajeCombustible.reportante_id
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
                  {almacenajeCombustible.reportante_id && (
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
          {hasSubmitted && errores.usuario && (
            <p className="text-xs text-red-400 mt-1">{errores.usuario}</p>
          )}
        </div>

        {/* Autorizado por */}
        <div>
          <label className="block text-sm font-medium text-zinc-200">
            Autorizado por *
          </label>
          <div className="relative autorizado-search-container">
            <div
              className={`mt-2 w-full bg-gray-800 border rounded-lg p-2 text-zinc-100 focus:ring-2 focus:border-green-500 transition cursor-pointer flex items-center justify-between ${
                hasSubmitted && errores.autorizado
                  ? "!border-red-500 focus:!ring-red-500"
                  : "border-zinc-700 focus:ring-blue-500"
              }`}
              onClick={() => setShowAutorizadoSearch(!showAutorizadoSearch)}
            >
              <div className="flex flex-col">
                {usuarios.find(
                  (u) => u.id === almacenajeCombustible.responsable_id
                ) ? (
                  <>
                    <span className="text-sm font-medium text-white">
                      {
                        usuarios.find(
                          (u) => u.id === almacenajeCombustible.responsable_id
                        )?.nombres
                      }{" "}
                      {
                        usuarios.find(
                          (u) => u.id === almacenajeCombustible.responsable_id
                        )?.apellidos
                      }
                    </span>
                  </>
                ) : (
                  <span className="text-sm text-zinc-500">
                    Seleccione el usuario autorizado
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {almacenajeCombustible.responsable_id && (
                  <XMarkIcon
                    className="w-4 h-4 text-zinc-400 hover:text-red-400 cursor-pointer transition-colors"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAutorizadoClear();
                    }}
                  />
                )}
                <MagnifyingGlassIcon className="w-4 h-4 text-zinc-400" />
              </div>
            </div>

            {showAutorizadoSearch && (
              <div className="absolute z-10 w-full mt-1 bg-gray-900 border border-gray-800 rounded-lg shadow-lg">
                <div className="p-2 border-b border-gray-800">
                  <input
                    type="text"
                    className="w-full p-2 text-sm bg-gray-800 border border-zinc-700 rounded-lg text-white placeholder-zinc-500"
                    placeholder="Buscar usuario..."
                    value={autorizadoSearchTerm}
                    onChange={(e) => setAutorizadoSearchTerm(e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
                <div className="max-h-60 overflow-y-auto">
                  {filteredAutorizados.length === 0 ? (
                    <div className="p-2 text-sm text-center text-zinc-500">
                      No se encontraron usuarios
                    </div>
                  ) : (
                    filteredAutorizados.map((u) => (
                      <div
                        key={u.id}
                        className="p-2 hover:bg-gray-800 cursor-pointer text-sm border-b border-gray-800"
                        onClick={() => handleAutorizadoSelect(u.id)}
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
          {hasSubmitted && errores.autorizado && (
            <p className="text-xs text-red-400 mt-1">{errores.autorizado}</p>
          )}
        </div>

        {/* Empleado Recibido */}
        <div>
          <label className="block text-sm font-medium text-zinc-200">
            Empleado Recibido *
          </label>
          <div className="relative empleado-search-container">
            <div
              className={`mt-2 w-full bg-gray-800 border rounded-lg p-2 text-zinc-100 focus:ring-2 focus:border-green-500 transition cursor-pointer flex items-center justify-between ${
                hasSubmitted && errores.empleadoRecibido
                  ? "!border-red-500 focus:!ring-red-500"
                  : "border-zinc-700 focus:ring-blue-500"
              }`}
              onClick={() => setShowEmpleadoSearch(!showEmpleadoSearch)}
            >
              <div className="flex flex-col">
                {empleados.find(
                  (e) => e.id === almacenajeCombustible.personal_id
                ) ? (
                  <>
                    <span className="text-sm font-medium text-white">
                      {
                        empleados.find(
                          (e) => e.id === almacenajeCombustible.personal_id
                        )?.nombres
                      }{" "}
                      {
                        empleados.find(
                          (e) => e.id === almacenajeCombustible.personal_id
                        )?.apellidos
                      }
                    </span>
                  </>
                ) : (
                  <span className="text-sm text-zinc-500">
                    Seleccione el empleado recibido
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {almacenajeCombustible.personal_id && (
                  <XMarkIcon
                    className="w-4 h-4 text-zinc-400 hover:text-red-400 cursor-pointer transition-colors"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEmpleadoClear();
                    }}
                  />
                )}
                <MagnifyingGlassIcon className="w-4 h-4 text-zinc-400" />
              </div>
            </div>

            {showEmpleadoSearch && (
              <div className="absolute z-10 w-full mt-1 bg-gray-900 border border-gray-800 rounded-lg shadow-lg">
                <div className="p-2 border-b border-gray-800">
                  <input
                    type="text"
                    className="w-full p-2 text-sm bg-gray-800 border border-zinc-700 rounded-lg text-white placeholder-zinc-500"
                    placeholder="Buscar empleado..."
                    value={empleadoSearchTerm}
                    onChange={(e) => setEmpleadoSearchTerm(e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
                <div className="max-h-60 overflow-y-auto">
                  {filteredEmpleados.length === 0 ? (
                    <div className="p-2 text-sm text-center text-zinc-500">
                      No se encontraron empleados
                    </div>
                  ) : (
                    filteredEmpleados.map((e) => (
                      <div
                        key={e.id}
                        className="p-2 hover:bg-gray-800 cursor-pointer text-sm border-b border-gray-800"
                        onClick={() => handleEmpleadoSelect(e.id)}
                      >
                        <div className="font-medium text-white">
                          {e.nombres} {e.apellidos}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
          {hasSubmitted && errores.empleadoRecibido && (
            <p className="text-xs text-red-400 mt-1">
              {errores.empleadoRecibido}
            </p>
          )}
        </div>

        {/* Obra */}
        <div>
          <label className="block text-sm font-medium text-zinc-200">
            Obra *
          </label>
          <div className="relative obra-search-container">
            <div
              className={`mt-2 w-full bg-gray-800 border rounded-lg p-2 text-zinc-100 focus:ring-2 focus:border-green-500 transition cursor-pointer flex items-center justify-between ${
                hasSubmitted && errores.obra
                  ? "!border-red-500 focus:!ring-red-500"
                  : "border-zinc-700 focus:ring-blue-500"
              }`}
              onClick={() => setShowObraSearch(!showObraSearch)}
            >
              <div className="flex flex-col">
                {obras.find((o) => o.id === almacenajeCombustible.obra_id) ? (
                  <>
                    <span className="text-sm font-medium text-white">
                      {
                        obras.find(
                          (o) => o.id === almacenajeCombustible.obra_id
                        )?.nombre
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
                {almacenajeCombustible.obra_id && (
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
                        className="p-2 hover:bg-gray-800 cursor-pointer text-sm border-b border-gray-800"
                        onClick={() => handleObraSelect(o.id)}
                      >
                        <div className="font-medium text-white">{o.nombre}</div>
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
          <div className="flex-1">
            <label className="block text-sm font-medium text-zinc-200">
              Combustible *
            </label>
            <select
              className={`w-full bg-gray-800 border rounded-lg p-2 text-zinc-100 mt-1 focus:ring-2 focus:border-green-500 transition ${
                hasSubmitted && errores.combustible
                  ? "!border-red-500 focus:!ring-red-500"
                  : "border-zinc-700 focus:ring-blue-500"
              }`}
              value={almacenajeCombustible.combustible_id}
              onChange={(e) => changeCombustible(e.target.value)}
            >
              <option value="">Seleccione el combustible</option>
              {combustibles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
            {hasSubmitted && errores.combustible && (
              <p className="text-xs text-red-400 mt-1">{errores.combustible}</p>
            )}
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-zinc-200">
              Tanqueo *
            </label>
            <select
              className={`w-full bg-gray-800 border rounded-lg p-2 text-zinc-100 mt-1 focus:ring-2 focus:border-green-500 transition ${
                hasSubmitted && errores.tanque
                  ? "!border-red-500 focus:!ring-red-500"
                  : "border-zinc-700 focus:ring-blue-500"
              }`}
              disabled={!almacenajeCombustible.combustible_id}
              value={almacenajeCombustible.tanqueo_id}
              onChange={(e) =>
                setAlmacenajeCombustible({
                  ...almacenajeCombustible,
                  tanqueo_id: e.target.value,
                })
              }
            >
              <option value="">Seleccione el tanqueo</option>
              {tanqueosByCombustible.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nombre}
                </option>
              ))}
            </select>
            {hasSubmitted && errores.tanque && (
              <p className="text-xs text-red-400 mt-1">{errores.tanque}</p>
            )}
          </div>
        </div>

        {/* Almacenajes */}
        <div>
          <label className="block text-sm font-medium text-zinc-200">
            Almacenajes *
          </label>
          <p className="text-xs text-zinc-400 mb-1">
            {almacenajeCombustible.almacenajes.length > 1
              ? "Todos los campos son obligatorios cuando hay múltiples almacenajes."
              : "Al menos un almacenaje es obligatorio."}
          </p>
          {almacenajeCombustible.almacenajes.map((almacenaje, idx) => (
            <div key={idx} className="flex items-center gap-2 mb-2">
              <input
                className={`flex-1 bg-gray-800 border rounded-lg p-2 text-zinc-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition ${
                  hasSubmitted && errores.almacenajes
                    ? "!border-red-500 focus:!ring-red-500 focus:!border-red-500"
                    : "!border-zinc-700"
                }`}
                placeholder="Ingrese el almacenaje"
                value={almacenaje}
                onChange={(e) => handleAlmacenajeChange(idx, e.target.value)}
              />
              {almacenajeCombustible.almacenajes.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveAlmacenaje(idx)}
                  className="text-red-400 hover:bg-red-900/30 rounded-full p-1 transition cursor-pointer"
                  title="Eliminar almacenaje"
                >
                  <TrashIcon className="w-5 h-5" />
                </button>
              )}
              {idx === almacenajeCombustible.almacenajes.length - 1 &&
                almacenajeCombustible.almacenajes.length < 4 && (
                  <button
                    type="button"
                    onClick={handleAddAlmacenaje}
                    className="text-blue-400 hover:bg-blue-900/30 rounded-full p-1 transition cursor-pointer"
                    title="Agregar almacenaje"
                  >
                    <PlusIcon className="w-5 h-5" />
                  </button>
                )}
            </div>
          ))}
          {hasSubmitted && errores.almacenajes && (
            <p className="text-xs text-red-400 mt-1">{errores.almacenajes}</p>
          )}
        </div>

        {/* Cantidad de Galones*/}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1">
            <label className="block text-sm font-medium text-zinc-200">
              Cantidad de Galones *
            </label>
            <input
              type="number"
              step="0.01"
              className={`w-full bg-gray-800 border rounded-lg p-2 text-zinc-100 mt-1 focus:ring-2 focus:border-green-500 transition ${
                hasSubmitted && errores.galones
                  ? "!border-red-500 focus:!ring-red-500"
                  : "border-zinc-700 focus:ring-blue-500"
              }`}
              value={almacenajeCombustible.cantidad_galones.toString()}
              onChange={(e) =>
                setAlmacenajeCombustible({
                  ...almacenajeCombustible,
                  cantidad_galones: parseFloat(e.target.value) || 0,
                })
              }
              min={0}
            />
            {hasSubmitted && errores.galones && (
              <p className="text-xs text-red-400 mt-1">{errores.galones}</p>
            )}
          </div>
        </div>

        {/* Foto de Almacenaje */}
        <div>
          <label className="block text-sm font-medium text-zinc-200">
            Foto del Almacenaje *
          </label>
          <div className="mt-2">
            {/* Vista previa de archivo existente */}
            {(fotoEquipo ||
              fotoEquipoOriginal ||
              almacenajeCombustible.foto_almacenaje.filename) && (
              <div className="mb-3 p-3 bg-gray-800 border border-zinc-700 rounded-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {/* Miniatura */}
                    <div
                      className="relative w-12 h-12 bg-gray-900 rounded overflow-hidden border border-zinc-600 cursor-pointer hover:opacity-80 transition-opacity"
                      onClick={() => setShowImageModal(true)}
                    >
                      {fotoEquipo ? (
                        <Image
                          src={
                            (fotoEquipo as any).base64Data ||
                            URL.createObjectURL(fotoEquipo)
                          }
                          alt="Vista previa del almacenaje"
                          fill
                          className="object-cover"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.src = "/placeholder-image.png";
                          }}
                        />
                      ) : fotoEquipoOriginal ? (
                        <Image
                          src={fotoEquipoOriginal.data}
                          alt="Vista previa del almacenaje"
                          fill
                          className="object-cover"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.src = "/placeholder-image.png";
                          }}
                        />
                      ) : almacenajeCombustible.foto_almacenaje.data ? (
                        <Image
                          src={almacenajeCombustible.foto_almacenaje.data}
                          alt="Vista previa del almacenaje"
                          fill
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

                    {/* Información del archivo */}
                    <div className="flex-1 min-w-0 max-w-[200px]">
                      <p className="text-sm font-semibold text-white truncate">
                        {fotoEquipo
                          ? fotoEquipo.name
                          : fotoEquipoOriginal
                          ? fotoEquipoOriginal.filename
                          : almacenajeCombustible.foto_almacenaje.filename}
                      </p>
                      <p className="text-xs text-zinc-400 truncate">
                        {fotoEquipo ? "Archivo seleccionado" : "Foto existente"}
                      </p>
                    </div>
                  </div>

                  {/* Botones de acción */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowImageModal(true)}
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
                    <button
                      type="button"
                      onClick={() => {
                        // Simular clic en el input de archivo para cambiar
                        const fileInput = document.createElement("input");
                        fileInput.type = "file";
                        fileInput.accept = "image/*";
                        fileInput.onchange = (e) => {
                          const target = e.target as HTMLInputElement;
                          if (target.files && target.files[0]) {
                            const file = target.files[0];
                            if (validateFile(file)) {
                              setFotoEquipo(file);
                              // Convertir archivo a base64 y guardar en estado
                              const reader = new FileReader();
                              reader.onload = () => {
                                const base64Data = reader.result as string;
                                if (base64Data) {
                                  setAlmacenajeCombustible({
                                    ...almacenajeCombustible,
                                    foto_almacenaje: {
                                      filename: file.name,
                                      data: base64Data,
                                    },
                                  });
                                  // Validar en tiempo real
                                  setErrores((prev: any) => ({
                                    ...prev,
                                    fotoAlmacenaje: undefined,
                                  }));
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
                        setFotoEquipo(null);
                        setFotoEquipoOriginal(null);
                        setAlmacenajeCombustible({
                          ...almacenajeCombustible,
                          foto_almacenaje: {
                            filename: "",
                            data: "",
                          },
                        });
                        // Validar en tiempo real
                        setErrores((prev: any) => ({
                          ...prev,
                          fotoAlmacenaje: "Adjunte la foto del almacenaje",
                        }));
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
            {!fotoEquipo &&
              !fotoEquipoOriginal &&
              !almacenajeCombustible.foto_almacenaje.filename && (
                <div
                  className={`relative bg-gray-800 border-2 border-dashed rounded-lg p-4 transition-all duration-300 hover:border-blue-500 hover:bg-gray-750 focus-within:border-blue-500 focus-within:bg-gray-750 ${
                    hasSubmitted && errores.fotoAlmacenaje
                      ? "!border-red-500 hover:!border-red-400"
                      : "border-zinc-600"
                  }`}
                >
                  <input
                    type="file"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        const file = e.target.files[0];
                        if (validateFile(file)) {
                          setFotoEquipo(file);
                          // Convertir archivo a base64 y guardar en estado
                          const reader = new FileReader();
                          reader.onload = () => {
                            const base64Data = reader.result as string;
                            if (base64Data) {
                              setAlmacenajeCombustible({
                                ...almacenajeCombustible,
                                foto_almacenaje: {
                                  filename: file.name,
                                  data: base64Data,
                                },
                              });
                              // Validar en tiempo real
                              setErrores((prev: any) => ({
                                ...prev,
                                fotoAlmacenaje: undefined,
                              }));
                            }
                          };
                          reader.readAsDataURL(file);
                        }
                      } else {
                        // Si no hay archivo seleccionado, limpiar el estado
                        setFotoEquipo(null);
                        setAlmacenajeCombustible({
                          ...almacenajeCombustible,
                          foto_almacenaje: {
                            filename: "",
                            data: "",
                          },
                        });
                        // Validar en tiempo real
                        setErrores((prev: any) => ({
                          ...prev,
                          fotoAlmacenaje: "Adjunte la foto del almacenaje",
                        }));
                      }
                    }}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    accept="image/*"
                  />
                  <div className="flex items-center justify-center gap-2 text-zinc-400">
                    <PaperClipIcon className="w-5 h-5" />
                    <span className="text-sm font-medium">
                      Haz clic para seleccionar archivo
                    </span>
                  </div>
                </div>
              )}
            {hasSubmitted && errores.fotoAlmacenaje && (
              <p className="text-xs text-red-400 mt-1">
                {errores.fotoAlmacenaje}
              </p>
            )}
          </div>
        </div>

        {/* Fotos Sustento Adjuntas */}
        <div>
          <label className="block text-sm font-medium text-zinc-200">
            Fotos Sustento Adjuntas *
          </label>
          <div className="mt-2">
            <div
              className={`bg-gray-900 border rounded-lg p-3 ${
                hasSubmitted && errores.fotoSustento
                  ? "!border-red-500"
                  : "border-gray-800"
              }`}
            >
              <div className="flex justify-end">
                <input
                  type="file"
                  className="hidden"
                  id="sustento-upload"
                  onChange={handleSustentoFileChange}
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
                  multiple
                />
                <Button
                  variant="info"
                  light
                  className="p-2 rounded-lg transition-colors duration-200 cursor-pointer gap-1.5 bg-gray-800 text-zinc-300 hover:bg-zinc-700"
                  type="button"
                  onClick={() =>
                    document.getElementById("sustento-upload")?.click()
                  }
                  title="Seleccionar archivos de sustento"
                >
                  <PaperClipIcon className="w-4 h-4" />
                  Seleccionar archivo
                </Button>
              </div>

              {(fotosSustento.length > 0 ||
                fotosSustentoOriginales.length > 0) && (
                <div className="mt-3 space-y-2">
                  <h4 className="text-xs font-medium text-zinc-400">
                    Archivos de sustento a subir
                  </h4>
                  <div className="grid grid-cols-1 gap-2">
                    {/* Archivos originales de sustento */}
                    {fotosSustentoOriginales.map((file, index) => (
                      <div
                        key={`sustento-original-${file.id || index}`}
                        className="flex items-center justify-between p-2 bg-gray-800 border border-zinc-700 rounded-lg"
                      >
                        <div className="flex items-center gap-2">
                          {file.tipo === "imagen" ? (
                            <div className="relative w-8 h-8 bg-gray-900 rounded overflow-hidden">
                              {file.originalFile?.data ? (
                                <div className="relative w-20 h-20">
                                  <Image
                                    src={file.originalFile.data}
                                    alt={file.filename}
                                    fill
                                    className="object-cover rounded"
                                    onError={(e) => {
                                      const target =
                                        e.target as HTMLImageElement;
                                      target.src = "/placeholder-image.png";
                                    }}
                                  />
                                </div>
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
                                setShowSustentoModal(true);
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
                            onClick={() =>
                              removeFile(index, true, file.id, "sustento")
                            }
                            title="Eliminar archivo"
                          >
                            <TrashIcon className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}

                    {/* Nuevos archivos de sustento */}
                    {fotosSustento.map((file, index) => (
                      <div
                        key={`sustento-new-${index}-${file.name}`}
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
                                setShowSustentoModal(true);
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
                            onClick={() =>
                              removeFile(index, false, undefined, "sustento")
                            }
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
            {hasSubmitted && errores.fotoSustento && (
              <p className="text-xs text-red-400 mt-1">
                {errores.fotoSustento}
              </p>
            )}
          </div>
        </div>

        {/* Incidentes */}
        <div>
          <div className="flex items-center justify-between mt-4 mb-2">
            {/* Checkbox de notas  */}
            <div className="flex items-center gap-1">
              <input
                type="checkbox"
                checked={enviarIncidentes}
                onChange={() => {
                  const newValue = !enviarIncidentes;
                  setEnviarIncidentes(newValue);
                  setNoIncidentes(true);

                  // Si se desmarca el checkbox, limpiar los campos de incidentes
                  if (!newValue) {
                    setAlmacenajeCombustible((prev) => ({
                      ...prev,
                      notas_incidentes: "",
                    }));
                    setImagenesIncidentes([]);
                    setArchivosOriginales([]);
                    setAlmacenajeCombustible((prev) => ({
                      ...prev,
                      imagenes_incidentes: [],
                    }));
                    // Limpiar errores relacionados
                    setErrores((prev: any) => ({
                      ...prev,
                      notas: undefined,
                      imagenesIncidentes: undefined,
                    }));
                  }
                }}
                id="enviarIncidentes"
                className="accent-blue-500 w-4 h-4"
              />
              <label
                htmlFor="enviarIncidentes"
                className="text-sm text-zinc-300 cursor-pointer"
              >
                Reportar Incidente
              </label>
            </div>

            {/* No hay Incidentes */}
            {!enviarIncidentes && (
              <div className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={noIncidentes}
                  onChange={() => {
                    setNoIncidentes(!noIncidentes);
                    setEnviarIncidentes(!enviarIncidentes);
                  }}
                  id="noIncidentes"
                  className="accent-red-500 w-4 h-4"
                />
                <label
                  htmlFor="noIncidentes"
                  className="text-md text-red-300 cursor-pointer"
                >
                  No hay Incidentes
                </label>
              </div>
            )}
          </div>

          {enviarIncidentes && (
            <>
              {/* Notas e Incidentes */}
              <div>
                <label className="block text-sm font-medium text-zinc-200 pt-2">
                  Notas e Incidentes {enviarIncidentes ? "(*)" : ""}
                </label>

                {/* TextArea Incidentes */}
                <textarea
                  className={`w-full bg-gray-800 border rounded-lg p-2 text-zinc-100 mt-1 focus:ring-2 focus:border-green-500 transition ${
                    hasSubmitted && enviarIncidentes && errores.notas
                      ? "!border-red-500 focus:!ring-red-500"
                      : "border-zinc-700 focus:ring-blue-500"
                  }`}
                  value={almacenajeCombustible.notas_incidentes}
                  onChange={(e) =>
                    setAlmacenajeCombustible({
                      ...almacenajeCombustible,
                      notas_incidentes: e.target.value,
                    })
                  }
                  maxLength={500}
                  placeholder="Ingrese las notas del almacenaje de combustible"
                />
                <div className="text-xs text-zinc-500 text-right">
                  {almacenajeCombustible?.notas_incidentes?.length || 0}/500
                </div>
                {hasSubmitted && enviarIncidentes && errores.notas && (
                  <p className="text-xs text-red-400 mt-1">{errores.notas}</p>
                )}
              </div>

              {/* Imágenes de Incidentes Adjuntas */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-white">
                  Imágenes de Incidentes Adjuntas{" "}
                  {enviarIncidentes ? "(*)" : ""}
                </h3>
                <div
                  className={`bg-gray-900 border rounded-lg p-3 ${
                    hasSubmitted &&
                    enviarIncidentes &&
                    errores.imagenesIncidentes
                      ? "!border-red-500"
                      : "border-gray-800"
                  }`}
                >
                  <div className="flex justify-end">
                    <input
                      type="file"
                      className="hidden"
                      id="imagenes-upload"
                      onChange={handleIncidentesFileChange}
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
                      title="Seleccionar archivos de incidentes"
                    >
                      <PaperClipIcon className="w-4 h-4" />
                      Seleccionar archivo
                    </Button>
                  </div>

                  {(imagenesIncidentes.length > 0 ||
                    archivosOriginales.length > 0) && (
                    <div className="mt-3 space-y-2">
                      <h4 className="text-xs font-medium text-zinc-400">
                        Archivos a subir
                      </h4>
                      <div className="grid grid-cols-1 gap-2">
                        {/* Archivos originales */}
                        {archivosOriginales.map((file, index) => (
                          <div
                            key={`original-${file.id || index}`}
                            className="flex items-center justify-between p-2 bg-gray-800 border border-zinc-700 rounded-lg"
                          >
                            <div className="flex items-center gap-2">
                              {file.tipo === "imagen" ? (
                                <div className="relative w-8 h-8 bg-gray-900 rounded overflow-hidden">
                                  {file.originalFile?.data ? (
                                    <div className="relative w-20 h-20">
                                      <Image
                                        src={file.originalFile.data}
                                        alt={file.filename}
                                        fill
                                        className="object-cover rounded"
                                        onError={(e) => {
                                          const target =
                                            e.target as HTMLImageElement;
                                          target.src = "/placeholder-image.png";
                                        }}
                                      />
                                    </div>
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
                                    setShowIncidentesModal(true);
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
                                onClick={() => removeFile(index, true, file.id)}
                                title="Eliminar archivo"
                              >
                                <TrashIcon className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        ))}

                        {/* Nuevos archivos */}
                        {imagenesIncidentes.map((file, index) => (
                          <div
                            key={`new-${index}-${file.name}`}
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
                                    setShowIncidentesModal(true);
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
                {hasSubmitted &&
                  enviarIncidentes &&
                  errores.imagenesIncidentes && (
                    <p className="text-xs text-red-400 mt-1">
                      {errores.imagenesIncidentes}
                    </p>
                  )}
              </div>
            </>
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
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded shadow cursor-pointer transition-all duration-200"
          >
            {isEditing ? "Actualizar Reporte" : "Guardar Reporte"}
          </Button>
        </div>
      </form>

      {/* Modal de vista previa en pantalla completa */}
      {showImageModal && (
        <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4">
          <div className="relative w-full h-full flex items-center justify-center">
            {/* Botón de cerrar */}
            <button
              onClick={() => setShowImageModal(false)}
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
              {fotoEquipo ? (
                <Image
                  src={
                    (fotoEquipo as any).base64Data ||
                    URL.createObjectURL(fotoEquipo)
                  }
                  alt="Vista previa del almacenaje"
                  fill
                  className="object-contain"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = "/placeholder-image.png";
                  }}
                />
              ) : fotoEquipoOriginal ? (
                <Image
                  src={fotoEquipoOriginal.data}
                  alt="Vista previa del almacenaje"
                  fill
                  className="object-contain"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = "/placeholder-image.png";
                  }}
                />
              ) : almacenajeCombustible.foto_almacenaje.data ? (
                <Image
                  src={almacenajeCombustible.foto_almacenaje.data}
                  alt="Vista previa del almacenaje"
                  fill
                  className="object-contain"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = "/placeholder-image.png";
                  }}
                />
              ) : (
                <div className="text-center text-white">
                  <DocumentIcon className="w-24 h-24 mx-auto mb-4 opacity-50" />
                  <p className="text-lg">No hay imagen disponible</p>
                </div>
              )}
            </div>

            {/* Información de la imagen */}
            <div className="absolute bottom-4 left-4 right-4 bg-gray-900 bg-opacity-75 text-white p-3 rounded-lg">
              <p className="text-sm font-medium">
                {fotoEquipo
                  ? fotoEquipo.name
                  : fotoEquipoOriginal
                  ? fotoEquipoOriginal.filename
                  : almacenajeCombustible.foto_almacenaje.filename}
              </p>
              {fotoEquipo && (
                <p className="text-xs text-gray-300">
                  {(fotoEquipo.size / 1024 / 1024).toFixed(2)} MB
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal de vista previa para archivos de sustento */}
      {showSustentoModal && selectedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4">
          <div className="relative w-full h-full flex items-center justify-center">
            {/* Botón de cerrar */}
            <button
              onClick={() => {
                setShowSustentoModal(false);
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

      {/* Modal de vista previa para archivos de incidentes */}
      {showIncidentesModal && selectedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4">
          <div className="relative w-full h-full flex items-center justify-center">
            {/* Botón de cerrar */}
            <button
              onClick={() => {
                setShowIncidentesModal(false);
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
  );
}

// Componente de carga
function AlmacenajeFormSkeleton() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-950 to-gray-800 p-4">
      <div className="w-full max-w-lg space-y-4">
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-3 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-1">
            <div className="bg-gray-800 px-2 py-0.5 rounded-md text-blue-500 font-bold">
              RA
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
export default function ReporteAlmacenajePage() {
  return (
    <Suspense fallback={<AlmacenajeFormSkeleton />}>
      <AlmacenajeForm />
    </Suspense>
  );
}
