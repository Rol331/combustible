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
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { useRouter, useSearchParams } from "next/navigation";
import {
  DBStore,
  getCombustibles,
  getEmpleados,
  getObras,
  getRecursosActivoFijo,
  getTanqueosCombustibles,
  getUsuarios,
  initDB,
  incrementarContadorSeguro,
} from "@/lib/db/indexedDB";
import { Combustible } from "@/types/combustible.types";
import { TanqueoCombustible } from "@/types/tanqueoCombustible.types";
import { Usuario } from "@/types/tipos.types";
import { toast } from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import { SalidaCombustibleInput } from "./salida.type";
import { Empleado } from "@/types/empleado.types";
import { Obra } from "@/types/maquinaria.types";
import { RecursoActivoFijo } from "@/types/recursoActivoFijo.types";
import Image from "next/image";
import Link from "next/link";
import ErrorBoundary from "@/components/common/ErrorBoundary";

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
function SalidaForm() {
  const router = useRouter();
  const { user } = useAuth();
  const [isClient, setIsClient] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const [yo, setYo] = useState(true);
  const searchParams = useSearchParams();
  const isEditing = searchParams.get("edit") !== null;
  const reporteSalidaId = searchParams.get("edit");

  const [salidaCombustible, setSalidaCombustible] =
    useState<SalidaCombustibleInput>({
      user_id: "",
      reportante_id: "",
      combustible_id: "",
      cantidad_galones: 0,
      notas: "",
      imagenes: [],
      horometro: 0,
      responsable_id: "",
      personal_id: "",
      tanqueo_id: "",
      recurso_activo_fijo_id: "",
      maquinaria_id: "",
      tipo_equipo: "",
      equipo_id: "",
      obra_id: "",
      nombre_equipo_nuevo: "",
      imagenes_sustento: [],
      foto_equipo: "",
      codigo: 0,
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
  const [recursosActivoFijo, setRecursosActivoFijo] = useState<
    RecursoActivoFijo[]
  >([]);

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
  const [isEquipoNuevo, setIsEquipoNuevo] = useState(false);

  // Estados para el select con buscador de equipos
  const [showEquipoSearch, setShowEquipoSearch] = useState(false);
  const [equipoSearchTerm, setEquipoSearchTerm] = useState("");
  const [filteredEquipos, setFilteredEquipos] = useState<any[]>([]);

  const [enviarIncidentes, setEnviarIncidentes] = useState(false);
  const [enviarHorometro, setEnviarHorometro] = useState(false);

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

  // Manejar la hidratación del lado del cliente
  useEffect(() => {
    setIsClient(true);
  }, []);

  // Inicializar datos cuando el componente esté en el cliente
  useEffect(() => {
    if (!isClient) return;

    const cargarDatos = async () => {
      try {
        setIsLoading(true);

        // Verificar que IndexedDB esté disponible
        if (typeof window === "undefined" || !window.indexedDB) {
          console.error("IndexedDB no está disponible");
          toast.error("La base de datos local no está disponible");
          return;
        }

        const [
          combustiblesData,
          tanqueosCombustiblesData,
          usuariosData,
          empleadosData,
          obrasData,
          recursosActivoFijoData,
        ] = await Promise.all([
          getCombustibles().catch(() => []),
          getTanqueosCombustibles().catch(() => []),
          getUsuarios().catch(() => []),
          getEmpleados().catch(() => []),
          getObras().catch(() => []),
          getRecursosActivoFijo().catch(() => []),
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
        setRecursosActivoFijo(recursosActivoFijoData);

        if (
          combustiblesData.length === 0 ||
          tanqueosCombustiblesData.length === 0 ||
          usuariosData.length === 0 ||
          empleadosData.length === 0 ||
          obrasData.length === 0 ||
          recursosActivoFijoData.length === 0
        ) {
          toast.error(
            "Algunos datos no están disponibles. El formulario puede tener funcionalidad limitada."
          );
        }
      } catch (error) {
        console.error("Error al cargar los datos de IndexedDB:", error);
        toast.error("Error al cargar los datos. Intente recargar la página.");
      } finally {
        setIsLoading(false);
      }
    };

    cargarDatos();
  }, [isClient, user?.id]);

  // Inicializar usuario_id con el usuario actual cuando esté disponible
  useEffect(() => {
    if (user?.id && isClient) {
      setSalidaCombustible((prev) => ({
        ...prev,
        user_id: user.id,
        reportante_id: user.id,
      }));
    }
  }, [user?.id, isClient]);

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

  // Filtrar equipos basado en el término de búsqueda
  useEffect(() => {
    const equipos = listEquipos;

    console.log({ equipos });
    console.log(equipos.length);
    setFilteredEquipos(
      equipos.filter((equipo) =>
        equipo.label.toLowerCase().includes(equipoSearchTerm.toLowerCase())
      )
    );
  }, [
    equipoSearchTerm,
    salidaCombustible.obra_id,
    salidaCombustible.combustible_id,
    combustibles,
    recursosActivoFijo,
    obras,
  ]);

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
      if (!target.closest(".equipo-search-container")) {
        setShowEquipoSearch(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Filtrar tanqueos por combustible seleccionado
  const tanqueosByCombustible = tanqueosCombustibles.filter((t) =>
    salidaCombustible.combustible_id
      ? t.combustible_id == salidaCombustible.combustible_id
      : true
  );

  // Handlers para el select con buscador de usuarios
  const handleUsuarioSelect = (usuarioId: string) => {
    setSalidaCombustible({
      ...salidaCombustible,
      reportante_id: usuarioId,
    });
    setShowUsuarioSearch(false);
    setUsuarioSearchTerm("");
  };

  // Handlers para el select con buscador de autorizado
  const handleAutorizadoSelect = (usuarioId: string) => {
    setSalidaCombustible({
      ...salidaCombustible,
      responsable_id: usuarioId,
    });
    setShowAutorizadoSearch(false);
    setAutorizadoSearchTerm("");
  };

  // Handlers para el select con buscador de empleados
  const handleEmpleadoSelect = (empleadoId: string) => {
    setSalidaCombustible({
      ...salidaCombustible,
      personal_id: empleadoId,
    });
    setShowEmpleadoSearch(false);
    setEmpleadoSearchTerm("");
  };

  // Handlers para el select con buscador de obras
  const handleObraSelect = (obraId: string) => {
    setSalidaCombustible({
      ...salidaCombustible,
      obra_id: obraId,
    });
    setShowObraSearch(false);
    setObraSearchTerm("");
  };

  const handleObraClear = () => {
    setSalidaCombustible({
      ...salidaCombustible,
      obra_id: "",
    });
  };

  const handleUsuarioClear = () => {
    setSalidaCombustible({
      ...salidaCombustible,
      reportante_id: "",
    });
  };

  const handleAutorizadoClear = () => {
    setSalidaCombustible({
      ...salidaCombustible,
      responsable_id: "",
    });
  };

  const handleEmpleadoClear = () => {
    setSalidaCombustible({
      ...salidaCombustible,
      personal_id: "",
    });
  };

  const handleEquipoClear = () => {
    setSalidaCombustible({
      ...salidaCombustible,
      maquinaria_id: "",
      recurso_activo_fijo_id: "",
    });
  };

  // Handlers para el select con buscador de equipos
  const handleEquipoSelect = (equipoId: string) => {
    changeEquipo(equipoId);
    setShowEquipoSearch(false);
    setEquipoSearchTerm("");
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

        setImagenesIncidentes((prev) => [...prev, ...processedFiles]);

        // Actualizar salidaCombustible.imagenes con los archivos procesados
        const imagenesData = processedFiles.map((file) => ({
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

        setSalidaCombustible((prev) => ({
          ...prev,
          imagenes: [...prev.imagenes, ...imagenesData],
        }));
      } catch (error) {
        console.error("Error al procesar los archivos:", error);
        toast.error(
          "Error al procesar los archivos. Por favor, intente nuevamente."
        );
      }
    }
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

        // Actualizar salidaCombustible.imagenes_sustento con los archivos procesados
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

        setSalidaCombustible((prev) => ({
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

  const removeFile = (
    index: number,
    isOriginal: boolean = false,
    fileId?: string,
    type: "incidentes" | "sustento" = "incidentes"
  ) => {
    if (type === "incidentes") {
      if (isOriginal && fileId) {
        setArchivosOriginales((prev) => prev.filter((_, i) => i !== index));

        // Actualizar salidaCombustible.imagenes eliminando el archivo original
        setSalidaCombustible((prev) => ({
          ...prev,
          imagenes: prev.imagenes.filter((_, i) => i !== index),
        }));
      } else {
        setImagenesIncidentes((prev) => prev.filter((_, i) => i !== index));

        // Actualizar salidaCombustible.imagenes eliminando el archivo nuevo
        // Necesitamos calcular el índice correcto considerando los archivos originales
        const originalFilesCount = archivosOriginales.length;
        const actualIndex = originalFilesCount + index;

        setSalidaCombustible((prev) => ({
          ...prev,
          imagenes: prev.imagenes.filter((_, i) => i !== actualIndex),
        }));
      }
    } else if (type === "sustento") {
      if (isOriginal && fileId) {
        setFotosSustentoOriginales((prev) =>
          prev.filter((_, i) => i !== index)
        );

        // Actualizar salidaCombustible.imagenes_sustento eliminando el archivo original
        setSalidaCombustible((prev) => ({
          ...prev,
          imagenes_sustento: prev.imagenes_sustento.filter(
            (_, i) => i !== index
          ),
        }));
      } else {
        setFotosSustento((prev) => prev.filter((_, i) => i !== index));

        // Actualizar salidaCombustible.imagenes_sustento eliminando el archivo nuevo
        // Necesitamos calcular el índice correcto considerando los archivos originales
        const originalFilesCount = fotosSustentoOriginales.length;
        const actualIndex = originalFilesCount + index;

        setSalidaCombustible((prev) => ({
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
    if (!yo && !salidaCombustible.reportante_id)
      err.usuario = "Seleccione el usuario reportante";
    if (!salidaCombustible.responsable_id)
      err.autorizado = "Seleccione el responsable";
    if (!salidaCombustible.personal_id)
      err.empleadoRecibido = "Seleccione el empleado recibido";
    if (!salidaCombustible.obra_id) err.obra = "Seleccione la obra";
    if (!salidaCombustible.combustible_id)
      err.combustible = "Seleccione el combustible";
    if (!salidaCombustible.tanqueo_id) err.tanque = "Seleccione el tanqueo";
    if (
      !salidaCombustible.maquinaria_id &&
      !salidaCombustible.recurso_activo_fijo_id &&
      !salidaCombustible.nombre_equipo_nuevo
    )
      err.maquinas = "Seleccione la maquinaria o ingrese una nueva";

    // Validar nombre_equipo_nuevo cuando isEquipoNuevo es true
    if (isEquipoNuevo && !salidaCombustible.nombre_equipo_nuevo?.trim()) {
      err.nombre_equipo_nuevo = "Ingrese el nombre del equipo nuevo";
    }

    if (
      !salidaCombustible.cantidad_galones ||
      parseFloat(salidaCombustible.cantidad_galones.toString()) <= 0
    )
      err.galones = "Ingrese la cantidad de galones";

    // Validar horómetro solo si enviarHorometro es true
    if (
      enviarHorometro &&
      (!salidaCombustible.horometro ||
        parseFloat(salidaCombustible.horometro.toString()) <= 0)
    )
      err.horometro = "Ingrese el horómetro/km";

    // Validar foto del equipo solo si enviarHorometro es false
    if (
      !enviarHorometro &&
      !fotoEquipo &&
      !fotoEquipoOriginal &&
      !(
        typeof salidaCombustible.foto_equipo === "object" &&
        salidaCombustible.foto_equipo !== null
      )
    )
      err.fotoEquipo = "Adjunte la foto del equipo";

    if (salidaCombustible.imagenes_sustento.length === 0)
      err.fotoSustento = "Adjunte al menos una foto sustento";
    // Validar notas solo si enviarIncidentes es true
    if (enviarIncidentes && !salidaCombustible?.notas?.trim())
      err.notas = "Ingrese las notas de la salida de combustible";
    // Validar imágenes de incidentes solo si enviarIncidentes es true
    if (enviarIncidentes && salidaCombustible.imagenes.length === 0)
      err.imagenesIncidentes = "Adjunte imágenes de incidentes";
    setErrores(err);
    return Object.keys(err).length === 0;
  };

  // Validación en tiempo real (solo después del primer intento de envío)
  const validarEnTiempoReal = () => {
    if (!hasSubmitted) return;

    const err: any = {};

    // Usuario reportante
    if (!yo && !salidaCombustible.reportante_id) {
      err.usuario = "Seleccione el usuario reportante";
    }

    // Autorizado por
    if (!salidaCombustible.responsable_id) {
      err.autorizado = "Seleccione el responsable";
    }

    // Empleado recibido
    if (!salidaCombustible.personal_id) {
      err.empleadoRecibido = "Seleccione el empleado recibido";
    }

    // Obra
    if (!salidaCombustible.obra_id) {
      err.obra = "Seleccione la obra";
    }

    // Combustible
    if (!salidaCombustible.combustible_id) {
      err.combustible = "Seleccione el combustible";
    }

    // Tanqueo
    if (!salidaCombustible.tanqueo_id) {
      err.tanque = "Seleccione el tanqueo";
    }

    // Maquinaria
    if (
      !salidaCombustible.maquinaria_id &&
      !salidaCombustible.recurso_activo_fijo_id &&
      !salidaCombustible.nombre_equipo_nuevo
    ) {
      err.maquinas = "Seleccione la maquinaria o ingrese una nueva";
    }

    // Validar nombre_equipo_nuevo cuando isEquipoNuevo es true
    if (isEquipoNuevo && !salidaCombustible.nombre_equipo_nuevo?.trim()) {
      err.nombre_equipo_nuevo = "Ingrese el nombre del equipo nuevo";
    }

    // Galones
    if (
      !salidaCombustible.cantidad_galones ||
      parseFloat(salidaCombustible.cantidad_galones.toString()) <= 0
    ) {
      err.galones = "Ingrese la cantidad de galones";
    }

    // Horómetro
    if (
      enviarHorometro &&
      (!salidaCombustible.horometro ||
        parseFloat(salidaCombustible.horometro.toString()) <= 0)
    ) {
      err.horometro = "Ingrese el horómetro";
    }

    // Foto sustento
    if (salidaCombustible.imagenes_sustento.length === 0) {
      err.fotoSustento = "Adjunte al menos una foto sustento";
    }

    // Notas
    if (enviarIncidentes && !salidaCombustible.notas?.trim()) {
      err.notas = "Ingrese las notas de la salida de combustible";
    }

    // Imágenes de incidentes
    if (enviarIncidentes && salidaCombustible.imagenes.length === 0) {
      err.imagenesIncidentes = "Adjunte imágenes de incidentes";
    }

    // Foto del equipo
    if (
      !enviarHorometro &&
      !fotoEquipo &&
      !fotoEquipoOriginal &&
      !(
        typeof salidaCombustible.foto_equipo === "object" &&
        salidaCombustible.foto_equipo !== null
      )
    ) {
      err.fotoEquipo = "Adjunte la foto del equipo";
    }

    setErrores(err);
  };

  // Validar en tiempo real cuando cambien los campos (solo después del primer envío)
  useEffect(() => {
    validarEnTiempoReal();
  }, [
    hasSubmitted,
    yo,
    salidaCombustible.reportante_id,
    salidaCombustible.responsable_id,
    salidaCombustible.personal_id,
    salidaCombustible.obra_id,
    salidaCombustible.combustible_id,
    salidaCombustible.tanqueo_id,
    salidaCombustible.maquinaria_id,
    salidaCombustible.recurso_activo_fijo_id,
    salidaCombustible.nombre_equipo_nuevo,
    salidaCombustible.cantidad_galones,
    salidaCombustible.horometro,
    salidaCombustible.imagenes_sustento.length,
    salidaCombustible.notas,
    salidaCombustible.imagenes.length,
    isEquipoNuevo,
  ]);

  const getSelectedEquipo = ():
    | {
        id: string;
        codigo: string;
        nombre: string;
      }
    | undefined => {
    if (salidaCombustible?.recurso_activo_fijo_id) {
      const foundRecurso = recursosActivoFijo.find(
        (r) => r.recurso_id === salidaCombustible.recurso_activo_fijo_id
      );
      if (foundRecurso) {
        return {
          id: foundRecurso.recurso_id,
          codigo: foundRecurso.recurso_codigo,
          nombre: foundRecurso.recurso_nombre,
        };
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setHasSubmitted(true); // Activar validación en tiempo real
    if (!validar()) return;

    try {
      let equipo = getSelectedEquipo();

      const informeLocal = {
        id: isEditing
          ? reporteSalidaId
            ? reporteSalidaId
            : crypto.randomUUID()
          : crypto.randomUUID(),
        fecha: new Date().toISOString(),
        fecha_inicio: fechaCreacion || new Date().toISOString(),
        fecha_fin: new Date().toISOString(),
        codigo: salidaCombustible?.codigo || 0,
        reportante: usuarios.find(
          (u) => u.id === salidaCombustible.reportante_id
        ),
        combustible: combustibles.find(
          (c) => c.id === salidaCombustible.combustible_id
        ),
        cantidad_galones: salidaCombustible.cantidad_galones,
        notas: salidaCombustible.notas,
        ...(equipo && { equipo }),

        ...(salidaCombustible?.nombre_equipo_nuevo && {
          equipo_nuevo: salidaCombustible.nombre_equipo_nuevo,
        }),
        estado: "pendiente",
        data: { ...salidaCombustible, tipo_equipo: "RECURSO_ACTIVO_FIJO" },
      };

      // Usar una sola transacción para ambas operaciones
      const db = await initDB();

      if (isEditing && reporteSalidaId) {
        // Solo actualizar el informe existente
        const transaction = db.transaction(
          DBStore.REPORTES_SALIDA,
          "readwrite"
        );
        const store = transaction.objectStore(DBStore.REPORTES_SALIDA);
        console.log("actualizando informe");
        await store.put(informeLocal);
      } else {
        // Crear nuevo informe con contador seguro
        const code = await incrementarContadorSeguro("salida_combustible", 1);

        // Crear el informe
        const transaction = db.transaction(
          DBStore.REPORTES_SALIDA,
          "readwrite"
        );
        const reportesStore = transaction.objectStore(DBStore.REPORTES_SALIDA);

        await reportesStore.add({
          ...informeLocal,
          codigo: code,
        });
      }

      toast.success("Reporte guardado localmente");
      router.push("/listasalida");
    } catch (error: any) {
      console.error("Error al guardar el reporte:", error);
      toast.error(
        "Error al guardar el reporte. Por favor, intente nuevamente."
      );
    }
  };

  const listEquipos = recursosActivoFijo
    .filter((recurso) => {
      let obraRelacionada = false;

      if (salidaCombustible.obra_id) {
        obraRelacionada = salidaCombustible.obra_id == recurso.obra_id;
      } else {
        obraRelacionada = obras.some((obra) => obra.id == recurso.obra_id);
      }

      let combustibleRelacionado = false;

      if (salidaCombustible?.combustible_id) {
        if (recurso?.combustible_ids) {
          combustibleRelacionado = recurso?.combustible_ids?.includes(
            salidaCombustible.combustible_id
          );
        }
      } else {
        if (recurso?.combustible_ids && recurso?.combustible_ids?.length > 0) {
          combustibleRelacionado = combustibles.some((combustible) =>
            recurso?.combustible_ids?.includes(combustible.id)
          );
        }
      }

      return obraRelacionada && combustibleRelacionado;
    })
    .map((recurso) => ({
      value: recurso.recurso_id,
      label: recurso.recurso_nombre,
    }));

  const changeEquipo = (value: string) => {
    const recurso = recursosActivoFijo.find((r) => r.recurso_id === value);

    let combustible_id = salidaCombustible.combustible_id || "";

    if (
      recurso?.combustible_ids &&
      recurso?.combustible_ids?.length &&
      recurso?.combustible_ids?.length > 0
    ) {
      combustible_id =
        combustibles.find((c) => recurso?.combustible_ids?.includes(c.id))
          ?.id || "";
    }

    setSalidaCombustible({
      ...salidaCombustible,
      recurso_activo_fijo_id: value,
      maquinaria_id: "",
      equipo_id: value,
      obra_id: salidaCombustible.obra_id || recurso?.obra_id || "",
      combustible_id: combustible_id,
    });
  };

  const changeCombustible = (combustible_id: string) => {
    setSalidaCombustible({
      ...salidaCombustible,
      combustible_id: combustible_id,
      tanqueo_id: "",
      maquinaria_id: "",
      recurso_activo_fijo_id: "",
      equipo_id: "",
    });
  };

  // Cargar informe para edición
  const cargarInformeParaEdicion = useCallback(async () => {
    try {
      if (!reporteSalidaId) {
        console.error("No se proporcionó ID de informe para editar");
        router.push("/listasalida");
        return;
      }

      const db = await initDB();
      const transaction = db.transaction(DBStore.REPORTES_SALIDA, "readonly");
      const store = transaction.objectStore(DBStore.REPORTES_SALIDA);

      const reporteSalida = await new Promise<any>((resolve, reject) => {
        const request = store.get(reporteSalidaId);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => {
          console.error("Error al obtener informe:", request.error);
          reject(request.error);
        };
      });

      if (!reporteSalida) {
        console.error("No se encontró el informe con ID:", reporteSalidaId);
        toast.error("No se encontró el informe a editar");
        router.push("/listasalida");
        return;
      }

      if (reporteSalida.estado === "sincronizado") {
        toast.error("No se puede editar un informe ya sincronizado");
        router.push("/listasalida");
        return;
      }

      setEnviarIncidentes(reporteSalida.data?.notas?.trim() ? true : false);
      setEnviarHorometro(reporteSalida.data?.horometro ? true : false);
      setIsEquipoNuevo(reporteSalida.data?.nombre_equipo_nuevo ? true : false);

      setSalidaCombustible({
        ...reporteSalida.data,
        codigo: reporteSalida?.codigo || 0,
        id: reporteSalida?.id || "",
        maquinaria_id: "",
      });

      setFechaCreacion(
        reporteSalida?.fecha_inicio || reporteSalida?.fecha || ""
      );

      // Procesar imágenes de incidentes originales si existen
      if (
        reporteSalida.data.imagenes &&
        reporteSalida.data.imagenes.length > 0 &&
        reporteSalida.estado !== "sincronizado"
      ) {
        const imagenesProcesadas = reporteSalida.data.imagenes.map(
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

        setArchivosOriginales(imagenesProcesadas);
      }

      // Procesar fotos de sustento originales si existen
      if (
        reporteSalida.data.imagenes_sustento &&
        reporteSalida.data.imagenes_sustento.length > 0 &&
        reporteSalida.estado !== "sincronizado"
      ) {
        const fotosSustentoProcesadas =
          reporteSalida.data.imagenes_sustento.map(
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
            }
          );

        setFotosSustentoOriginales(fotosSustentoProcesadas);
      }

      // Procesar foto del equipo original si existe
      if (reporteSalida.data.foto_equipo) {
        // Verificar si es el formato nuevo (objeto) o antiguo (string)
        if (
          typeof reporteSalida.data.foto_equipo === "object" &&
          reporteSalida.data.foto_equipo !== null
        ) {
          // Formato nuevo: ya tiene filename y data
          setSalidaCombustible((prev) => ({
            ...prev,
            foto_equipo: reporteSalida.data.foto_equipo,
          }));
        } else {
          // Formato antiguo: solo string base64, generar nombre genérico
          setFotoEquipoOriginal({
            filename: `foto_equipo_${Date.now()}.jpg`,
            data: reporteSalida.data.foto_equipo,
            mimetype: "image/jpeg",
          });
        }
      }

      // Configurar el estado de enviarHorometro basado en los datos existentes
      if (reporteSalida.data.horometro && reporteSalida.data.horometro > 0) {
        setEnviarHorometro(true);
      } else {
        setEnviarHorometro(false);
      }
    } catch (error) {
      console.error("Error al cargar el informe para edición:", error);
      toast.error("Error al cargar el informe para edición");
    } finally {
      // setIsLoading(false);
    }
  }, [router, reporteSalidaId]);

  useEffect(() => {
    if (isEditing && reporteSalidaId) {
      cargarInformeParaEdicion();
    }
  }, [isEditing, reporteSalidaId, cargarInformeParaEdicion]);

  // No renderizar hasta que esté en el cliente
  if (!isClient) {
    return <SalidaFormSkeleton />;
  }

  // Mostrar skeleton mientras se cargan los datos
  if (isLoading) {
    return <SalidaFormSkeleton />;
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-gray-900 via-gray-950 to-gray-800 p-2">
      {/* Header */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-3 flex items-center justify-between shadow-sm hover:shadow-md transition-all duration-300 w-full max-w-xl mb-4">
        <div className="flex items-center gap-1">
          <div className="bg-gray-800 px-2 py-0.5 rounded-md text-red-500 font-bold">
            <FireIcon className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xs font-semibold text-white">
              {isEditing ? "Editar" : "Crear"} reporte de salida de combustible
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {isEditing && (
            <>
              {/* codigo de salida de combustible */}
              <div className="bg-gradient-to-r from-gray-800 to-gray-900 px-3 py-1.5 rounded-lg shadow-lg border border-gray-700/50 backdrop-blur-sm">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                  <span className="text-xs font-bold text-gray-200 tracking-wider">
                    {salidaCombustible?.codigo
                      ? "RS" +
                        String(salidaCombustible?.codigo).padStart(3, "0")
                      : salidaCombustible?.id || "RSXXX"}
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
                    setSalidaCombustible({
                      ...salidaCombustible,
                      reportante_id: user?.id || "",
                    });
                  } else {
                    // Cuando se desmarca "Yo", limpiar el reportante_id
                    setSalidaCombustible({
                      ...salidaCombustible,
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
                    (u) => u.id === salidaCombustible.reportante_id
                  ) ? (
                    <>
                      <span className="text-sm font-medium text-white">
                        {
                          usuarios.find(
                            (u) => u.id === salidaCombustible.reportante_id
                          )?.nombres
                        }{" "}
                        {
                          usuarios.find(
                            (u) => u.id === salidaCombustible.reportante_id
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
                  {salidaCombustible.reportante_id && (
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
                  (u) => u.id === salidaCombustible.responsable_id
                ) ? (
                  <>
                    <span className="text-sm font-medium text-white">
                      {
                        usuarios.find(
                          (u) => u.id === salidaCombustible.responsable_id
                        )?.nombres
                      }{" "}
                      {
                        usuarios.find(
                          (u) => u.id === salidaCombustible.responsable_id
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
                {salidaCombustible.responsable_id && (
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
                  (e) => e.id === salidaCombustible.personal_id
                ) ? (
                  <>
                    <span className="text-sm font-medium text-white">
                      {
                        empleados.find(
                          (e) => e.id === salidaCombustible.personal_id
                        )?.nombres
                      }{" "}
                      {
                        empleados.find(
                          (e) => e.id === salidaCombustible.personal_id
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
                {salidaCombustible.personal_id && (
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
                {obras.find((o) => o.id === salidaCombustible.obra_id) ? (
                  <>
                    <span className="text-sm font-medium text-white">
                      {
                        obras.find((o) => o.id === salidaCombustible.obra_id)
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
                {salidaCombustible.obra_id && (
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
              value={salidaCombustible.combustible_id}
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
              disabled={!salidaCombustible.combustible_id}
              value={salidaCombustible.tanqueo_id}
              onChange={(e) =>
                setSalidaCombustible({
                  ...salidaCombustible,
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

        {/* Equipos */}
        <div>
          <label className="block text-sm font-medium text-zinc-200">
            Maquinaria *
          </label>
          {!isEquipoNuevo ? (
            <div>
              <div className="flex items-center gap-2">
                {salidaCombustible.obra_id &&
                  salidaCombustible.combustible_id &&
                  listEquipos.length == 0 && (
                    <p className="text-xs text-red-500 p-2">
                      No hay maquinarias disponibles para esta obra y
                      combustible, cambie de obra o combustible
                    </p>
                  )}
              </div>
              <div className="flex items-center gap-2 mt-2">
                <div className="relative equipo-search-container flex-1">
                  <div
                    className={`w-full bg-gray-800 border rounded-lg p-2 text-zinc-100 focus:ring-2 focus:ring-green-500 focus:border-green-500 transition cursor-pointer flex items-center justify-between ${
                      hasSubmitted && errores.maquinas
                        ? "!border-red-500 focus:!ring-red-500"
                        : "border-zinc-700 focus:ring-blue-500"
                    }`}
                    onClick={() => setShowEquipoSearch(!showEquipoSearch)}
                  >
                    <div className="flex flex-col">
                      {(() => {
                        const equipos = listEquipos;
                        const selectedEquipo = equipos.find(
                          (equipo) =>
                            equipo.value ===
                            (salidaCombustible.recurso_activo_fijo_id ||
                              salidaCombustible.maquinaria_id)
                        );
                        return selectedEquipo ? (
                          <span className="text-sm font-medium text-white">
                            {selectedEquipo.label}
                          </span>
                        ) : (
                          <span className="text-sm text-zinc-500">
                            Seleccione la maquinaria
                          </span>
                        );
                      })()}
                    </div>
                    <div className="flex items-center gap-2">
                      {(salidaCombustible.recurso_activo_fijo_id ||
                        salidaCombustible.maquinaria_id) && (
                        <XMarkIcon
                          className="w-4 h-4 text-zinc-400 hover:text-red-400 cursor-pointer transition-colors"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEquipoClear();
                          }}
                        />
                      )}
                      <MagnifyingGlassIcon className="w-4 h-4 text-zinc-400" />
                    </div>
                  </div>

                  {showEquipoSearch && (
                    <div className="absolute z-10 w-full mt-1 bg-gray-900 border border-gray-800 rounded-lg shadow-lg">
                      <div className="p-2 border-b border-gray-800">
                        <input
                          type="text"
                          className="w-full p-2 text-sm bg-gray-800 border border-zinc-700 rounded-lg text-white placeholder-zinc-500"
                          placeholder="Buscar maquinaria..."
                          value={equipoSearchTerm}
                          onChange={(e) => setEquipoSearchTerm(e.target.value)}
                          onClick={(e) => e.stopPropagation()}
                        />
                      </div>
                      <div className="max-h-60 overflow-y-auto">
                        {filteredEquipos.length === 0 ? (
                          <div className="p-2 text-sm text-center text-zinc-500">
                            No se encontraron equipos
                          </div>
                        ) : (
                          filteredEquipos.map((equipo) => (
                            <div
                              key={equipo.value}
                              className="p-2 hover:bg-gray-800 cursor-pointer text-sm border-b border-gray-800"
                              onClick={() => handleEquipoSelect(equipo.value)}
                            >
                              <div className="font-medium text-white">
                                {equipo.label}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsEquipoNuevo(true);
                    setEquipoSearchTerm("");
                    setSalidaCombustible({
                      ...salidaCombustible,
                      maquinaria_id: "",
                      recurso_activo_fijo_id: "",
                    });
                  }}
                  className="text-blue-400 hover:bg-blue-900/30 rounded-full p-1 transition"
                  title="Agregar equipo nuevo"
                >
                  {/* Icono de agregar EQUIPO NUEVO*/}
                  <PlusIcon className="w-5 h-5" />
                </button>
              </div>

              {hasSubmitted &&
                !isEquipoNuevo &&
                salidaCombustible.obra_id &&
                salidaCombustible.combustible_id &&
                listEquipos.length > 0 && (
                  <div>
                    {errores.maquinas && (
                      <p className="text-xs text-red-500">{errores.maquinas}</p>
                    )}
                  </div>
                )}
            </div>
          ) : (
            <div>
              <div className="flex items-center gap-2 mt-2">
                <input
                  type="text"
                  className={`flex-1 bg-gray-800 border rounded-lg p-2 text-zinc-100 focus:ring-2 transition ${
                    hasSubmitted && errores.nombre_equipo_nuevo
                      ? "!border-red-500 !focus:ring-red-500 !focus:border-red-500"
                      : "border-zinc-700 focus:ring-blue-500 focus:border-blue-500"
                  }`}
                  value={salidaCombustible.nombre_equipo_nuevo}
                  onChange={(e) =>
                    setSalidaCombustible({
                      ...salidaCombustible,
                      nombre_equipo_nuevo: e.target.value,
                    })
                  }
                  placeholder="Ingrese la maquinaria"
                />
                <button
                  type="button"
                  onClick={() => {
                    setIsEquipoNuevo(false);
                    setSalidaCombustible({
                      ...salidaCombustible,
                      nombre_equipo_nuevo: "",
                    });
                  }}
                  className="text-red-400 hover:bg-red-900/30 rounded-full p-1 transition"
                  title="Eliminar equipo nuevo"
                >
                  {/* Icono de eliminar EQUIPO NUEVO*/}
                  <TrashIcon className="w-5 h-5" />
                </button>
              </div>
              {/* Error nombre_equipo_nuevo */}
              <div>
                {hasSubmitted &&
                  isEquipoNuevo &&
                  errores.nombre_equipo_nuevo && (
                    <p className="text-xs text-red-500">
                      {errores.nombre_equipo_nuevo}
                    </p>
                  )}
              </div>
            </div>
          )}
        </div>

        {/* Cantidad de Galones*/}
        <div className="flex flex-col sm:flex-row gap-2">
          {/* Div para Cantidad de Galones */}
          <div className="flex-1">
            <label className="block text-sm font-medium text-zinc-200">
              Cantidad de Galones *
            </label>

            {/* Input Cantidad de Galones */}
            <input
              type="number"
              step="0.01"
              className={`w-full bg-gray-800 border rounded-lg p-2 text-zinc-100 mt-1 focus:ring-2 focus:border-green-500 transition ${
                hasSubmitted && errores.galones
                  ? "!border-red-500 focus:!ring-red-500"
                  : "border-zinc-700 focus:ring-blue-500"
              }`}
              value={salidaCombustible.cantidad_galones.toString()}
              onChange={(e) =>
                setSalidaCombustible({
                  ...salidaCombustible,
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

        {/* Horometro */}
        <div>
          {/* Checkbox de Horometro  */}
          <div className="flex items-center gap-1">
            <input
              type="checkbox"
              checked={enviarHorometro}
              onChange={() => {
                const newValue = !enviarHorometro;
                setEnviarHorometro(newValue);

                if (newValue) {
                  // Si se marca horómetro, limpiar foto del equipo
                  setSalidaCombustible((prev) => ({
                    ...prev,
                    foto_equipo: "",
                  }));
                  setFotoEquipo(null);
                  setFotoEquipoOriginal(null);
                  // Limpiar errores de foto del equipo
                  setErrores((prev: any) => ({
                    ...prev,
                    fotoEquipo: undefined,
                  }));
                } else {
                  // Si se desmarca horómetro, limpiar horómetro
                  setSalidaCombustible((prev) => ({
                    ...prev,
                    horometro: 0,
                  }));
                  // Limpiar errores de horómetro
                  setErrores((prev: any) => ({
                    ...prev,
                    horometro: undefined,
                  }));
                }
              }}
              id="enviarHorometro"
              className="accent-blue-500 w-4 h-4"
            />
            <label
              htmlFor="enviarHorometro"
              className="text-sm text-zinc-300 cursor-pointer"
            >
              Incluir Horometro/Km
            </label>
          </div>

          {enviarHorometro ? (
            <>
              {/*Div para Horometro */}
              <div className="flex-1">
                <label className="block text-sm font-medium text-zinc-200 pt-2">
                  Horometro/km {enviarHorometro ? "(*)" : ""}
                </label>
                {/* Input Horometro */}
                <input
                  type="number"
                  step="0.01"
                  className={`w-full bg-gray-800 border rounded-lg p-2 text-zinc-100 mt-1 focus:ring-2 focus:border-green-500 transition ${
                    hasSubmitted && enviarHorometro && errores.horometro
                      ? "!border-red-500 focus:!ring-red-500"
                      : "border-zinc-700 focus:ring-blue-500"
                  }`}
                  value={salidaCombustible?.horometro?.toString() || ""}
                  onChange={(e) =>
                    setSalidaCombustible({
                      ...salidaCombustible,
                      horometro: parseFloat(e.target.value) || 0,
                    })
                  }
                  min={0}
                />
                {hasSubmitted && enviarHorometro && errores.horometro && (
                  <p className="text-xs text-red-400 mt-1">
                    {errores.horometro}
                  </p>
                )}
              </div>
            </>
          ) : (
            <>
              <label className="block text-sm font-medium text-zinc-200 pt-2">
                Foto del Equipo {!enviarHorometro ? "(*)" : ""}
              </label>
              <div className="mt-2">
                {/* Vista previa de archivo existente */}
                {(fotoEquipo ||
                  fotoEquipoOriginal ||
                  (typeof salidaCombustible.foto_equipo === "object" &&
                    salidaCombustible.foto_equipo !== null)) && (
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
                              alt="Vista previa del equipo"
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
                              alt="Vista previa del equipo"
                              fill
                              className="object-cover"
                              onError={(e) => {
                                const target = e.target as HTMLImageElement;
                                target.src = "/placeholder-image.png";
                              }}
                            />
                          ) : typeof salidaCombustible.foto_equipo ===
                              "object" &&
                            salidaCombustible.foto_equipo !== null ? (
                            <Image
                              src={
                                (
                                  salidaCombustible.foto_equipo as {
                                    filename: string;
                                    data: string;
                                  }
                                ).data
                              }
                              alt="Vista previa del equipo"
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
                              : typeof salidaCombustible.foto_equipo ===
                                  "object" &&
                                salidaCombustible.foto_equipo !== null
                              ? (
                                  salidaCombustible.foto_equipo as {
                                    filename: string;
                                    data: string;
                                  }
                                ).filename
                              : "Archivo de foto del equipo"}
                          </p>
                          <p className="text-xs text-zinc-400 truncate">
                            {fotoEquipo
                              ? "Archivo seleccionado"
                              : "Foto existente"}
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
                            // Descargar la imagen del equipo
                            let imageData = "";
                            let filename = "";

                            if (fotoEquipo) {
                              imageData =
                                (fotoEquipo as any).base64Data ||
                                URL.createObjectURL(fotoEquipo);
                              filename = fotoEquipo.name;
                            } else if (fotoEquipoOriginal) {
                              imageData = fotoEquipoOriginal.data;
                              filename = fotoEquipoOriginal.filename;
                            } else if (
                              typeof salidaCombustible.foto_equipo ===
                                "object" &&
                              salidaCombustible.foto_equipo !== null
                            ) {
                              imageData = (
                                salidaCombustible.foto_equipo as {
                                  filename: string;
                                  data: string;
                                }
                              ).data;
                              filename = (
                                salidaCombustible.foto_equipo as {
                                  filename: string;
                                  data: string;
                                }
                              ).filename;
                            }

                            if (imageData) {
                              const link = document.createElement("a");
                              link.href = imageData;
                              link.download = filename;
                              link.target = "_blank";
                              document.body.appendChild(link);
                              link.click();
                              document.body.removeChild(link);
                            }
                          }}
                          className="text-green-400 hover:text-green-300 transition-colors p-1.5 rounded hover:bg-green-900/20 cursor-pointer"
                          title="Descargar imagen"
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
                        <button
                          type="button"
                          onClick={() => {
                            setFotoEquipo(null);
                            setFotoEquipoOriginal(null);
                            setSalidaCombustible({
                              ...salidaCombustible,
                              foto_equipo: "",
                            });
                            // Validar en tiempo real
                            setErrores((prev: any) => ({
                              ...prev,
                              fotoEquipo: "Adjunte la foto del equipo",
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
                  !(
                    typeof salidaCombustible.foto_equipo === "object" &&
                    salidaCombustible.foto_equipo !== null
                  ) && (
                    <div
                      className={`relative bg-gray-800 border-2 border-dashed rounded-lg p-4 transition-all duration-300 hover:border-blue-500 hover:bg-gray-750 focus-within:border-blue-500 focus-within:bg-gray-750 ${
                        hasSubmitted && !enviarHorometro && errores.fotoEquipo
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
                                  setSalidaCombustible({
                                    ...salidaCombustible,
                                    foto_equipo: {
                                      filename: file.name,
                                      data: base64Data,
                                    },
                                  });
                                  // Validar en tiempo real
                                  setErrores((prev: any) => ({
                                    ...prev,
                                    fotoEquipo: undefined,
                                  }));
                                }
                              };
                              reader.readAsDataURL(file);
                            }
                          } else {
                            // Si no hay archivo seleccionado, limpiar el estado
                            setFotoEquipo(null);
                            setSalidaCombustible({
                              ...salidaCombustible,
                              foto_equipo: "",
                            });
                            // Validar en tiempo real
                            setErrores((prev: any) => ({
                              ...prev,
                              fotoEquipo: "Adjunte la foto del equipo",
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
                {hasSubmitted && !enviarHorometro && errores.fotoEquipo && (
                  <p className="text-xs text-red-400 mt-1">
                    {errores.fotoEquipo}
                  </p>
                )}
              </div>
            </>
          )}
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
                            <>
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
                                title="Descargar imagen"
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
                            </>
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
                            <>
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
                                title="Descargar imagen"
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
                            </>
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
                    setSalidaCombustible((prev) => ({
                      ...prev,
                      notas: "",
                    }));
                    setImagenesIncidentes([]);
                    setArchivosOriginales([]);
                    setSalidaCombustible((prev) => ({
                      ...prev,
                      imagenes: [],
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
                  value={salidaCombustible.notas}
                  onChange={(e) =>
                    setSalidaCombustible({
                      ...salidaCombustible,
                      notas: e.target.value,
                    })
                  }
                  maxLength={500}
                  placeholder="Ingrese las notas de la salida de combustible"
                />
                <div className="text-xs text-zinc-500 text-right">
                  {salidaCombustible?.notas?.length || 0}/500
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
                                <>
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
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (file.originalFile?.data) {
                                        const link =
                                          document.createElement("a");
                                        link.href = file.originalFile.data;
                                        link.download = file.filename;
                                        link.target = "_blank";
                                        document.body.appendChild(link);
                                        link.click();
                                        document.body.removeChild(link);
                                      }
                                    }}
                                    className="text-green-400 hover:text-green-300 transition-colors p-1.5 rounded hover:bg-green-900/20 cursor-pointer"
                                    title="Descargar imagen"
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
                                </>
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
                                <>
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
                                    title="Descargar imagen"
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
                                </>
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
                  alt="Vista previa del equipo"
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
                  alt="Vista previa del equipo"
                  fill
                  className="object-contain"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = "/placeholder-image.png";
                  }}
                />
              ) : typeof salidaCombustible.foto_equipo === "object" &&
                salidaCombustible.foto_equipo !== null ? (
                <Image
                  src={
                    (
                      salidaCombustible.foto_equipo as {
                        filename: string;
                        data: string;
                      }
                    ).data
                  }
                  alt="Vista previa del equipo"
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
                  : typeof salidaCombustible.foto_equipo === "object" &&
                    salidaCombustible.foto_equipo !== null
                  ? (
                      salidaCombustible.foto_equipo as {
                        filename: string;
                        data: string;
                      }
                    ).filename
                  : "Archivo de foto del equipo"}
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

            {/* Imagen en pantalla completa*/}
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
function SalidaFormSkeleton() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-950 to-gray-800 p-4">
      <div className="w-full max-w-lg space-y-4">
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-3 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-1">
            <div className="bg-gray-800 px-2 py-0.5 rounded-md text-red-500 font-bold">
              SC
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
export default function ReporteSalidaPage() {
  return (
    <Suspense fallback={<SalidaFormSkeleton />}>
      <ErrorBoundary>
        <SalidaForm />
      </ErrorBoundary>
    </Suspense>
  );
}
