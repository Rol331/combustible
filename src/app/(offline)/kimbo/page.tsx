"use client";
import { useCallback, useEffect, useState, Suspense } from "react";
import Button from "@/components/ui/button";
import {
  PaperClipIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  DocumentIcon,
  HomeIcon,
  CubeIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  Kimbo,
  KimboData,
  KimboImagen,
  KIMBO_CONSTANTS,
  validateImageFile,
  getMimeTypeFromFilename,
} from "./kimbo.type";
import { Usuario } from "@/types/tipos.types";
import { Obra } from "@/types/maquinaria.types";
import {
  getReportesKimboById,
  getUsuarios,
  getObras,
  saveReportesKimbo,
  updateReportesKimbo,
} from "@/lib/db/indexedDB";
import { toast } from "react-hot-toast";
import Image from "next/image";
import Link from "next/link";

// Usar las constantes de la interfaz

function KimboForm() {
  const router = useRouter();
  const { user } = useAuth();
  const [yo, setYo] = useState(true);

  //Parametro para editar
  const searchParams = useSearchParams();
  const isEditing = searchParams.get("edit") !== null;
  const kimboId = searchParams.get("edit");

  const [kimbo, setKimbo] = useState<Kimbo>({
    id: kimboId || "",
    usuario_id: user?.id || "",
    nivel_kimbo: 0,
    obra_id: "", // Campo agregado para la obra
    imagenes: [],
    fecha_creacion: "",
    reportante_id: user?.id || "",
  });

  const [fechaCreacion, setFechaCreacion] = useState<string>("");

  const [imagenesAdjuntas, setImagenesAdjuntas] = useState<File[]>([]);
  const [imagenesOriginales, setImagenesOriginales] = useState<
    Array<{
      id: string;
      tipo: "imagen";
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

  // Handlers para el select con buscador de usuarios
  const handleUsuarioSelect = (usuarioId: string) => {
    setKimbo({
      ...kimbo,
      reportante_id: usuarioId,
    });
    setShowUsuarioSearch(false);
    setUsuarioSearchTerm("");
    // Validar en tiempo real solo si se ha intentado enviar
    if (hasAttemptedSubmit) {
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
    }
  };

  // Handlers para el select con buscador de obras
  const handleObraSelect = (obraId: string) => {
    setKimbo({
      ...kimbo,
      obra_id: obraId,
    });
    setShowObraSearch(false);
    setObraSearchTerm("");
    // Validar en tiempo real solo si se ha intentado enviar
    if (hasAttemptedSubmit) {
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
    }
  };

  // Clear functions for clearing selections
  const handleUsuarioClear = () => {
    setKimbo({
      ...kimbo,
      reportante_id: "",
    });
  };

  const handleObraClear = () => {
    setKimbo({
      ...kimbo,
      obra_id: "",
    });
  };

  const validateFile = (file: File): boolean => {
    const validation = validateImageFile(file);
    if (!validation.isValid) {
      toast.error(validation.error || "Archivo no válido");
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

        // Actualizar el estado kimbo con las imágenes
        const imagenesProcessed: KimboImagen[] = processedFiles.map((file) => ({
          filename: file.name,
          data: (file as any).base64Data,
          mimetype: file.type as any,
          size: file.size,
          uploadedAt: new Date().toISOString(),
          originalName: file.name,
        }));

        setKimbo((prev) => ({
          ...prev,
          imagenes: [...prev.imagenes, ...imagenesProcessed],
        }));

        // Validar en tiempo real solo si se ha intentado enviar
        if (hasAttemptedSubmit) {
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
        }
      } catch (error) {
        console.error("Error al procesar los archivos:", error);
        toast.error(
          "Error al procesar los archivos. Por favor, intente nuevamente."
        );
      }
    }
  };

  const removeFile = (index: number) => {
    setImagenesAdjuntas((prev) => {
      const newFiles = prev.filter((_, i) => i !== index);
      // Actualizar el estado kimbo
      const imagenesProcessed: KimboImagen[] = newFiles.map((file) => ({
        filename: file.name,
        data: (file as any).base64Data,
        mimetype: file.type as any,
        size: file.size,
        uploadedAt: new Date().toISOString(),
        originalName: file.name,
      }));

      // Combinar imágenes originales con las nuevas imágenes procesadas
      const imagenesOriginalesProcessed: KimboImagen[] = imagenesOriginales
        .map((img) => ({
          filename: img.filename,
          data: img.originalFile?.data || "",
          mimetype: getMimeTypeFromFilename(img.filename),
        }))
        .filter((img) => img.data); // Filtrar imágenes sin archivo

      setKimbo((prev) => ({
        ...prev,
        imagenes: [...imagenesOriginalesProcessed, ...imagenesProcessed],
      }));

      // Validar en tiempo real solo si se ha intentado enviar
      if (hasAttemptedSubmit) {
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
      }
      return newFiles;
    });
  };

  const removeImagenOriginal = (index: number) => {
    setImagenesOriginales((prev) => prev.filter((_, i) => i !== index));

    // También actualizar el estado kimbo
    const nuevasImagenesOriginales = imagenesOriginales.filter(
      (_, i) => i !== index
    );
    const imagenesOriginalesProcessed: KimboImagen[] = nuevasImagenesOriginales
      .map((img) => ({
        filename: img.filename,
        data: img.originalFile?.data || "",
        mimetype: getMimeTypeFromFilename(img.filename),
      }))
      .filter((img) => img.data); // Filtrar imágenes sin archivo

    const imagenesAdjuntasProcessed: KimboImagen[] = imagenesAdjuntas.map(
      (file) => ({
        filename: file.name,
        data: (file as any).base64Data,
        mimetype: file.type as any,
        size: file.size,
        uploadedAt: new Date().toISOString(),
        originalName: file.name,
      })
    );

    setKimbo((prev) => ({
      ...prev,
      imagenes: [...imagenesOriginalesProcessed, ...imagenesAdjuntasProcessed],
    }));

    // Validar en tiempo real solo si se ha intentado enviar
    if (hasAttemptedSubmit) {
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
    }
  };

  // Validación simple
  const validar = () => {
    const err: any = {};
    if (!yo && !kimbo.reportante_id)
      err.usuario = "Seleccione el usuario reportante";
    if (!kimbo.nivel_kimbo || parseFloat(kimbo.nivel_kimbo.toString()) <= 0)
      err.nivel_kimbo = "Ingrese un nivel válido del kimbo";
    if (!kimbo.obra_id) err.obra = "Seleccione la obra";
    if (imagenesAdjuntas.length + imagenesOriginales.length === 0)
      err.imagenesAdjuntas = "Adjunte al menos una imagen";
    setErrores(err);
    return Object.keys(err).length === 0;
  };

  // Estado para controlar si se ha intentado enviar el formulario
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);

  // Validación en tiempo real (solo si se ha intentado enviar)
  const validarEnTiempoReal = () => {
    if (!hasAttemptedSubmit) return; // No validar si no se ha intentado enviar

    const err: any = {};

    // Usuario reportante
    if (!yo && !kimbo.reportante_id) {
      err.usuario = "Seleccione el usuario reportante";
    }

    // Nivel del kimbo
    if (!kimbo.nivel_kimbo || parseFloat(kimbo.nivel_kimbo.toString()) <= 0) {
      err.nivel_kimbo = "Ingrese un nivel válido del kimbo";
    }

    // Obra
    if (!kimbo.obra_id) {
      err.obra = "Seleccione la obra";
    }

    // Imágenes
    if (imagenesAdjuntas.length + imagenesOriginales.length === 0) {
      err.imagenesAdjuntas = "Adjunte al menos una imagen";
    }

    setErrores(err);
  };

  // Validar en tiempo real cuando cambien los campos (solo si se ha intentado enviar)
  useEffect(() => {
    validarEnTiempoReal();
  }, [
    hasAttemptedSubmit,
    yo,
    kimbo.reportante_id,
    kimbo.nivel_kimbo,
    kimbo.obra_id,
    imagenesAdjuntas.length,
    imagenesOriginales.length,
  ]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setHasAttemptedSubmit(true); // Activar validación en tiempo real
    if (!validar()) return;

    try {
      const informeLocal: KimboData = {
        id: isEditing ? kimboId || "" : crypto.randomUUID(),
        fecha_inicio: fechaCreacion || new Date().toISOString(),
        fecha_fin: new Date().toISOString(),
        reportante: usuarios.find(
          (u) => u.id === kimbo.reportante_id
        ) as Usuario,
        obra: obras.find((o) => o.id === kimbo.obra_id) as Obra,
        codigo: kimbo?.codigo || 0,
        estado: "pendiente",
        data: kimbo,
      };

      if (isEditing && kimboId) {
        // Solo actualizar el informe existente
        await updateReportesKimbo(informeLocal);
      } else {
        // Crear el informe
        await saveReportesKimbo(informeLocal);
      }

      toast.success("Reporte guardado localmente");
      router.push("/listakimbo");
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
        const [usuariosData, obrasData] = await Promise.all([
          getUsuarios(),
          getObras(),
        ]);
        setUsuarios(usuariosData);
        setObras(obrasData);
        setFilteredUsuarios(usuariosData.filter((u) => u.id !== user?.id));
        setFilteredObras(obrasData);
        if (usuariosData.length === 0 || obrasData.length === 0) {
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
        `${o.nombre}`.toLowerCase().includes(obraSearchTerm.toLowerCase())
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
      setKimbo((prev) => ({
        ...prev,
        user_id: user.id,
        reportante_id: user.id,
      }));
    }
  }, [user?.id]);

  // Cargar informe para edición
  const cargarInformeParaEdicion = useCallback(async () => {
    try {
      if (!kimboId) {
        console.error("No se proporcionó ID de informe para editar");
        router.push("/listakimbo");
        return;
      }

      const reporteKimbo = await getReportesKimboById(kimboId);

      if (!reporteKimbo) {
        console.error("No se encontró el informe con ID:", kimboId);
        toast.error("No se encontró el informe a editar");
        router.push("/listakimbo");
        return;
      }

      if (reporteKimbo.estado === "sincronizado") {
        toast.error("No se puede editar un informe ya sincronizado");
        router.push("/listakimbo");
        return;
      }

      setKimbo({
        ...reporteKimbo.data,
        obra_id: reporteKimbo.data.obra_id || "", // Asegurar que obra_id esté presente
        codigo: reporteKimbo?.codigo || 0,
        id: reporteKimbo?.id || "",
      });

      setYo(reporteKimbo.data.reportante_id === user?.id);

      setFechaCreacion(reporteKimbo?.fecha_inicio || "");

      // Agregar las imagenes originales
      if (reporteKimbo.data.imagenes && reporteKimbo.data.imagenes.length > 0) {
        const imagenesOriginalesData = reporteKimbo.data.imagenes.map(
          (img, index) => ({
            id: `original-${index}`,
            tipo: "imagen" as const,
            filename: img.filename,
            originalFile: {
              data: img.data,
              mimetype: img.mimetype || getMimeTypeFromFilename(img.filename),
            },
          })
        );
        setImagenesOriginales(imagenesOriginalesData);
      }
    } catch (error) {
      console.error("Error al cargar el informe para edición:", error);
      toast.error("Error al cargar el informe para edición");
    } finally {
      // setIsLoading(false);
    }
  }, [router, kimboId]);

  useEffect(() => {
    if (isEditing && kimboId) {
      cargarInformeParaEdicion();
    }
  }, [isEditing, kimboId, cargarInformeParaEdicion]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-950 to-gray-800 p-4">
      <div className="w-full max-w-lg space-y-4">
        {/* Header */}
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-3 flex items-center justify-between shadow-sm hover:shadow-md transition-all duration-300">
          <div className="flex items-center gap-1">
            <div className="bg-gray-800 px-2 py-0.5 rounded-md font-bold">
              <CubeIcon className="h-5 w-5 text-blue-500" />
            </div>
            <div>
              <span className="text-xs font-semibold text-white">
                {isEditing ? "Editar" : "Crear"} reporte de Kimbo
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isEditing && (
              <>
                {/* codigo de kimbo */}
                <div className="bg-gradient-to-r from-gray-800 to-gray-900 px-3 py-1.5 rounded-lg shadow-lg border border-gray-700/50 backdrop-blur-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                    <span className="text-xs font-bold text-gray-200 tracking-wider">
                      {kimbo?.codigo
                        ? "RK" + String(kimbo?.codigo).padStart(3, "0")
                        : kimbo?.id || "RKXXX"}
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
        {/* Formulario */}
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
                      setKimbo({
                        ...kimbo,
                        reportante_id: user?.id || "",
                      });
                    } else {
                      // Cuando se desmarca "Yo", limpiar el reportante_id
                      setKimbo({
                        ...kimbo,
                        reportante_id: "",
                      });
                    }
                    // Validar en tiempo real solo si se ha intentado enviar
                    if (hasAttemptedSubmit) {
                      setTimeout(() => {
                        if (newYo || kimbo.reportante_id) {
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
                  className={`mt-2 w-full bg-gray-800 border rounded-lg p-2 text-zinc-100 focus:ring-2 focus:ring-green-500 focus:border-green-500 transition cursor-pointer flex items-center justify-between ${
                    errores.usuario
                      ? "!border-red-500 focus:!ring-red-500 focus:!border-red-500"
                      : "!border-zinc-700"
                  }`}
                  onClick={() => setShowUsuarioSearch(!showUsuarioSearch)}
                >
                  <div className="flex flex-col">
                    {usuarios.find((u) => u.id === kimbo.reportante_id) ? (
                      <>
                        <span className="text-sm font-medium text-white">
                          {
                            usuarios.find((u) => u.id === kimbo.reportante_id)
                              ?.nombres
                          }{" "}
                          {
                            usuarios.find((u) => u.id === kimbo.reportante_id)
                              ?.apellidos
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
                    {kimbo.reportante_id && (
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
                  {obras.find((o) => o.id === kimbo.obra_id) ? (
                    <>
                      <span className="text-sm font-medium text-white">
                        {obras.find((o) => o.id === kimbo.obra_id)?.nombre}
                      </span>
                    </>
                  ) : (
                    <span className="text-sm text-zinc-500">
                      Seleccione la obra
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {kimbo.obra_id && (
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
                          <div className="font-medium text-white">
                            {o.nombre}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            {errores.obra && (
              <p className="text-xs text-red-400 mt-1">{errores.obra}</p>
            )}
          </div>

          {/* Nivel del kimbo */}
          <div>
            <label className="block text-sm font-medium text-zinc-200">
              Nivel del Kimbo (cm) *
            </label>
            <div className="relative">
              <input
                type="number"
                className={`w-full bg-gray-800 border rounded-lg p-2 pr-12 text-zinc-100 mt-1 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition ${
                  errores.nivel_kimbo
                    ? "!border-red-500 focus:!ring-red-500 focus:!border-red-500"
                    : "!border-zinc-700"
                }`}
                value={kimbo.nivel_kimbo.toString()}
                onChange={(e) => {
                  const newValor = e.target.value;
                  setKimbo({
                    ...kimbo,
                    nivel_kimbo: parseFloat(newValor) || 0,
                  });
                  // Validar en tiempo real solo si se ha intentado enviar
                  if (hasAttemptedSubmit) {
                    setTimeout(() => {
                      if (newValor && parseFloat(newValor) > 0) {
                        setErrores((prev: any) => ({
                          ...prev,
                          nivel_kimbo: undefined,
                        }));
                      } else {
                        setErrores((prev: any) => ({
                          ...prev,
                          nivel_kimbo: "Ingrese un nivel válido del kimbo",
                        }));
                      }
                    }, 100);
                  }
                }}
                min={0}
                step="0.01"
                placeholder="Ingrese el nivel del kimbo"
              />
              <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                <span className="text-sm text-zinc-400">cm</span>
              </div>
            </div>
            {errores.nivel_kimbo && (
              <p className="text-xs text-red-400 mt-1">{errores.nivel_kimbo}</p>
            )}
          </div>

          {/* Imágenes del Kimbo */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-white">
              Imágenes del Kimbo *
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
                  accept=".jpg,.jpeg,.png,.gif,.webp,.bmp,.tiff,.tif"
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
                  Seleccionar imagen
                </Button>
              </div>

              {(imagenesAdjuntas.length > 0 ||
                imagenesOriginales.length > 0) && (
                <div className="mt-3 space-y-2">
                  <h4 className="text-xs font-medium text-zinc-400">
                    Imágenes a subir
                  </h4>
                  <div className="grid grid-cols-1 gap-2">
                    {/* Imágenes originales */}
                    {imagenesOriginales.map((file, index) => (
                      <div
                        key={`original-img-${file.id || index}`}
                        className="flex items-center justify-between p-2 bg-gray-800 border border-zinc-700 rounded-lg"
                      >
                        <div className="flex items-center gap-2">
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
                          <span className="text-xs text-zinc-300 truncate max-w-[150px]">
                            {file.filename}
                          </span>
                        </div>
                        <Button
                          variant="danger"
                          light
                          className="p-1.5 rounded-lg transition-colors duration-200 bg-gray-900 text-red-400 hover:bg-gray-800"
                          onClick={() => removeImagenOriginal(index)}
                        >
                          <TrashIcon className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}

                    {/* Nuevas imágenes */}
                    {imagenesAdjuntas.map((file, index) => (
                      <div
                        key={`new-img-${index}-${file.name}`}
                        className="flex items-center justify-between p-2 bg-gray-800 border border-zinc-700 rounded-lg"
                      >
                        <div className="flex items-center gap-2">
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
                          <span className="text-xs text-zinc-300 truncate max-w-[150px]">
                            {file.name}
                          </span>
                        </div>
                        <Button
                          variant="danger"
                          light
                          className="p-1.5 rounded-lg transition-colors duration-200 bg-gray-900 text-red-400 hover:bg-gray-800"
                          onClick={() => removeFile(index)}
                        >
                          <TrashIcon className="w-4 h-4" />
                        </Button>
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
      </div>
    </div>
  );
}

function KimboFormSkeleton() {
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

export default function KimboPage() {
  return (
    <Suspense fallback={<KimboFormSkeleton />}>
      <KimboForm />
    </Suspense>
  );
}
