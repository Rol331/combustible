"use client";

import { useForm } from "react-hook-form";
import { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import {
  PaperClipIcon,
  TrashIcon,
  DocumentIcon,
  HomeIcon,
  MagnifyingGlassIcon,
} from "@heroicons/react/24/outline";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import React, { Suspense } from "react";

import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Select from "@/components/ui/select";
import Textarea from "@/components/ui/textarea";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { useAuth } from "@/context/AuthContext";
import { getMaquinarias, getReporteTipos, initDB, DBStore, getReportePredictivo, forceDBUpdate } from '@/lib/db/indexedDB';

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

interface ChecklistItem {
  nombre: string;
  observacion: boolean;
  roles?: string[];
}

interface ChecklistItemState {
  valor: number | 'bueno' | 'regular' | 'malo' | null;
  observacion: string;
  roles: string[];
}

interface ChecklistSection {
  seccion: string;
  items: ChecklistItem[];
}

const checklistSections: ChecklistSection[] = [
  {
    seccion: 'A. ESTADO DE LA UNIDAD',
    items: [
      { nombre: 'UNIDAD', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'PINTURA', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'CARROCERIA', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'CABINA', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'CHASIS', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
    ]
  },
  {
    seccion: 'B. NIVELES DE FLUIDOS',
    items: [
      { nombre: 'ACEITE DE MOTOR', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'ACEITE HIDRÁULICO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'REFRIGERANTE', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'CAJA DE CADENA DERECHO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'CAJA DE CADENA IZQUIERDA', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'CAJA HIDROSTATICA', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
    ]
  },
  {
    seccion: 'NIVEL DE COMBUSTIBLE',
    items: [
      { nombre: 'NIVEL', observacion: false, roles: ['supervisor', 'mecanico', 'operador'] }
    ]
  },
  {
    seccion: 'C. NEUMÁTICOS',
    items: [
      { nombre: 'DELANTERO IZQUIERDO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'DELANTERO DERECHO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'POSTERIOR IZQUIERDO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'POSTERIOR DERECHO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
    ]
  },
  {
    seccion: 'D. AROS/PERNOS/TUERCAS',
    items: [
      { nombre: 'DELANTERO IZQUIERDO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'DELANTERO DERECHO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'POSTERIOR IZQUIERDO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'POSTERIOR DERECHO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
    ]
  },
  {
    seccion: 'E. CABINA',
    items: [
      { nombre: 'LLAVE DE CONTACTO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'ASIENTO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'FORRO DE ASIENTO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'APOYA BRAZOS', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'PISO DE JEBE', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'ESPEJO INTERIOR', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'PARABRISAS DELANTERO', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'PARABRISA POSTERIOR', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'PARABRISAS LATERALES DERECHO', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'PARABRISAS LATERALES IZQUIERDO', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'PUERTAS', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'CINTURÓN DE SEGURIDAD', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'BOTONES DE TABLERO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'BOTONES DE LUZ', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'TABLERO INDICADORES', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'CHAPA DE CONTACTO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'JOSTICK DE DIRECCIÓN', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'JOYSTICK DE CUCHARA', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'PALANCA DE AVANCE / RETROCESO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'PEDAL / PALANCA DE ACELERACIÓN', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'CHAPA DE PUERTA', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] }
    ]
  },
  {
    seccion: 'F. SISTEMA ELECTRICO',
    items: [
      { nombre: 'CIRCULINA', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'FAROS DELANTEROS', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'FAROS POSTERIORES', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'FAROS NEBLINEROS', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'LUZ DE CABINA', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'ALARMA DE RETROCESO', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'FAROS DE RETROCESO', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'FAROS DIRECCIONALES', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'INDICADOR DE COMBUSTIBLE', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'INDICADOR DE LUZ DE TABLERO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'INDICADOR DE ACELERACIÓN', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'AIRE ACONDICIONADO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'CLAXON', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'PLUMILLA DELANTERA', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'PLUMILLA POSTERIOR', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'RADIO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'CIGARRETA', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] }
    ]
  },
  {
    seccion: 'G. EXTERIOR',
    items: [
      { nombre: 'TAPA DE TANQUE DE COMBUSTIBLE', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'TAPA DE TANQUE HIDRÁULICO', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'TAPA DE LLENADO DE ACEITE DE MOTOR', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'VARILLA DE MEDICIÓN DE ACEITE', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'TAPA DE RADIADOR', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'TAPA DE TANQUE REFRIGERANTE', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'TAPA LIMPIAPARABRISAS', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'TAPA DE MOTOR', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'PERNERIA', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'CILINDROS HIDRÁULICOS', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'TANQUE DE COMBUSTIBLE', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'TANQUE HIDRÁULICO', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'FAJA DE SINCRONIZACIÓN', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] }
    ]
  }
];

function ReportePredictivoContent(): React.ReactElement {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isEditing = searchParams.get("edit") !== null;
  const reporteId = searchParams.get("edit");
  const { user } = useAuth();

  const [maquinarias, setMaquinarias] = useState<{
    id: string;
    nombre: string;
    codigo: string;
    placa?: string;
    estado: boolean;
    empleado_asignado?: {
      id: string;
      nombres: string;
      apellidos: string;
      dni: string;
    };
  }[]>([]);
  const [isLoadingMaquinarias, setIsLoadingMaquinarias] = useState(true);
  const [reporteTipos, setReporteTipos] = useState<{
    id: string;
    nombre: string;
  }[]>([]);
  const [isLoadingReporteTipos, setIsLoadingReporteTipos] = useState(true);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [error, setError] = useState<string>("");
  const [isLoading, setIsLoading] = useState(isEditing);
  const [archivosOriginales, setArchivosOriginales] = useState<Array<{
    id: string;
    tipo: "imagen" | "documento";
    url?: string;
    filename: string;
    thumbnailUrl?: string;
    originalFile?: {
      data: string;
      mimetype: string;
    };
  }>>([]);
  const [archivosEliminados, setArchivosEliminados] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [showMaquinariaSearch, setShowMaquinariaSearch] = useState(false);
  const [filteredMaquinarias, setFilteredMaquinarias] = useState(maquinarias.filter(m => m.estado === true));

  const defaultChecklistState = (() => {
    const initialState: Record<string, Record<string, ChecklistItemState>> = {};
    checklistSections.forEach(section => {
      initialState[section.seccion] = {};
      section.items.forEach(item => {
        initialState[section.seccion][item.nombre] = { 
          valor: section.seccion === 'B. NIVELES DE FLUIDOS' || section.seccion === 'NIVEL DE COMBUSTIBLE' ? 0 : null, 
          observacion: '',
          roles: item.roles || []
        };
      });
    });
    return initialState;
  })();

  const [checklistState, setChecklistState] = useState<Record<string, Record<string, ChecklistItemState>>>(defaultChecklistState);
  const [selectedRole, setSelectedRole] = useState<string>('');
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [nivelCombustible, setNivelCombustible] = useState(0);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    getValues,
  } = useForm({
    defaultValues: {
      usuario_id: user?.id || "",
      estado: "pendiente",
      horometro: 0,
      fecha: new Date().toISOString().split('T')[0],
      reporte_tipo_id: "67edaf4d83907ed975bcea4b",
      maquinaria_id: "",
      descripcion: "",
      importancia: "",
    },
  });

  const getChecklistValue = (seccion: string, item: string): number | 'bueno' | 'regular' | 'malo' | null => {
    if (!checklistState[seccion] || !checklistState[seccion][item]) {
      return seccion === 'B. NIVELES DE FLUIDOS' ? 0 : null;
    }
    return checklistState[seccion][item].valor;
  };

  const getChecklistObservacion = (seccion: string, item: string): string => {
    return checklistState[seccion]?.[item]?.observacion ?? '';
  };

  const handleChecklistChange = (seccion: string, item: string, valor: number | 'bueno' | 'regular' | 'malo' | null) => {
    setChecklistState(prev => {
      const newState = { ...prev };
      
      if (!newState[seccion]) {
        newState[seccion] = {};
      }
      
      if (!newState[seccion][item]) {
        newState[seccion][item] = { 
          valor: seccion === 'B. NIVELES DE FLUIDOS' || seccion === 'NIVEL DE COMBUSTIBLE' ? 0 : null,
          observacion: '',
          roles: []
        };
      }
      
      newState[seccion][item] = {
        ...newState[seccion][item],
        valor: seccion === 'B. NIVELES DE FLUIDOS' || seccion === 'NIVEL DE COMBUSTIBLE' ? (valor as number) : valor
      };
      
      return newState;
    });

    if (seccion === 'NIVEL DE COMBUSTIBLE' && item === 'NIVEL') {
      setNivelCombustible(valor as number);
    }
  };

  const handleChecklistObsChange = (seccion: string, item: string, observacion: string) => {
    setChecklistState(prev => {
      const newState = { ...prev };
      
      if (!newState[seccion]) {
        newState[seccion] = {};
      }
      
      if (!newState[seccion][item]) {
        newState[seccion][item] = { 
          valor: seccion === 'B. NIVELES DE FLUIDOS' ? 0 : null,
          observacion: '',
          roles: []
        };
      }
      
      newState[seccion][item] = {
        ...newState[seccion][item],
        observacion
      };
      
      return newState;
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
        const processedFiles = await Promise.all(newFiles.map(async (file) => {
          return new Promise<File>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
              const base64Data = reader.result as string;
              if (!base64Data) {
                reject(new Error(`Error al convertir el archivo ${file.name} a base64`));
                return;
              }
              const fileWithBase64 = Object.assign(file, { base64Data });
              resolve(fileWithBase64);
            };
            reader.onerror = () => {
              reject(new Error(`Error al leer el archivo ${file.name}`));
            };
            reader.readAsDataURL(file);
          });
        }));
        
        setSelectedFiles((prev) => [...prev, ...processedFiles]);
      } catch (error) {
        console.error('Error al procesar los archivos:', error);
        toast.error('Error al procesar los archivos. Por favor, intente nuevamente.');
      }
    }
  };

  const removeFile = (index: number, isOriginal: boolean = false, fileId?: string) => {
    if (isOriginal && fileId) {
      setArchivosEliminados((prev) => [...prev, fileId]);
      setArchivosOriginales((prev) => prev.filter((_, i) => i !== index));
    } else {
      setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const handleMaquinariaSelect = (maquinariaId: string) => {
    setValue("maquinaria_id", maquinariaId, { shouldValidate: true });
    setShowMaquinariaSearch(false);
    setSearchTerm("");
  };

  const onSubmit = async (data: any) => {
    try {
      if (!data.maquinaria_id) {
        toast.error("Debe seleccionar una maquinaria");
        return;
      }

      const processedNewFiles = selectedFiles.map(file => {
        const base64Data = (file as any).base64Data;
        
        if (!base64Data) {
          throw new Error(`No se encontraron datos base64 para el archivo ${file.name}`);
        }

        return {
          tipo: file.type.startsWith("image/") ? "imagen" as const : "documento" as const,
          file: {
            filename: file.name,
            mimetype: file.type,
            encoding: 'binary',
            data: base64Data
          }
        };
      });

      const processedOriginalFiles = archivosOriginales
        .filter(archivo => !archivosEliminados.includes(archivo.id))
        .map(archivo => {
          if (!archivo.originalFile?.data) {
            return null;
          }

          return {
            id: archivo.id,
            tipo: archivo.tipo,
            file: {
              filename: archivo.filename,
              mimetype: archivo.originalFile.mimetype,
              encoding: 'binary',
              data: archivo.originalFile.data
            }
          };
        })
        .filter((file): file is NonNullable<typeof file> => file !== null);

      const archivosValidos = [...processedOriginalFiles, ...processedNewFiles];

      const maquinariaSeleccionada = maquinarias.find(
        (m) => m.id === data.maquinaria_id
      );

      if (!maquinariaSeleccionada) {
        throw new Error("Maquinaria no encontrada");
      }

      // Asegurarse de que el nivel de combustible esté en el checklist
      const checklistConNivelCombustible = {
        ...checklistState,
        'NIVEL DE COMBUSTIBLE': {
          ...checklistState['NIVEL DE COMBUSTIBLE'],
          'NIVEL': {
            valor: nivelCombustible,
            observacion: '',
            roles: ['supervisor', 'mecanico', 'operador']
          }
        },
        selectedRol: selectedRole
      };

      const reporteCompleto = {
        ...data,
        tipo: "predictivo",
        maquinaria_id: data.maquinaria_id,
        empleado_id: maquinariaSeleccionada.empleado_asignado?.id || "",
        usuario_id: data.usuario_id,
        reporte_tipo_id: data.reporte_tipo_id,
        fecha: new Date(data.fecha),
        checklist: checklistConNivelCombustible,
        archivos: archivosValidos
      };

      const reporteLocal = {
        id: isEditing ? reporteId : crypto.randomUUID(),
        fecha: new Date(data.fecha),
        maquinaria: {
          nombre: maquinariaSeleccionada.nombre,
          codigo: maquinariaSeleccionada.codigo,
        },
        descripcion: data.descripcion,
        estado: "pendiente" as const,
        data: reporteCompleto,
      };

      const db = await initDB();
      const transaction = db.transaction(DBStore.REPORTES_PREDICTIVOS, 'readwrite');
      const store = transaction.objectStore(DBStore.REPORTES_PREDICTIVOS);

      if (isEditing) {
        await store.put(reporteLocal);
      } else {
        await store.add(reporteLocal);
      }

      toast.success(isEditing ? "Reporte predictivo actualizado correctamente" : "Reporte predictivo guardado localmente");
      router.push("/listarpredictivo");
      
    } catch (error) {
      console.error("Error al guardar el reporte predictivo:", error);
      setError("Error al guardar el reporte predictivo");
      toast.error("Error al guardar el reporte predictivo");
    }
  };

  useEffect(() => {
    const cargarDatos = async () => {
      try {
        const db = await initDB();
        
        if (!Array.from(db.objectStoreNames).includes(DBStore.REPORTES_PREDICTIVOS)) {
          console.warn('El store de reportes predictivos no existe, forzando actualización de la base de datos...');
          await forceDBUpdate();
          setIsLoading(false);
          return;
        }

        if (isEditing && reporteId) {
          const reporte = await getReportePredictivo(reporteId);
          
          if (reporte) {
            setValue("maquinaria_id", reporte.data.maquinaria_id);
            setValue("reporte_tipo_id", reporte.data.reporte_tipo_id);
            setValue("descripcion", reporte.data.descripcion);
            setValue("horometro", reporte.data.horometro);
            setValue("fecha", new Date(reporte.data.fecha).toISOString().split('T')[0]);
            setValue("importancia", reporte.data.importancia);

            if (reporte.data.checklist) {
              const nuevoChecklistState = { ...defaultChecklistState };
              
              Object.entries(reporte.data.checklist).forEach(([seccion, items]) => {
                if (typeof items === 'object' && items !== null && seccion !== 'selectedRol') {
                  Object.entries(items).forEach(([item, data]) => {
                    if (typeof data === 'object' && data !== null && nuevoChecklistState[seccion]?.[item]) {
                      nuevoChecklistState[seccion][item] = {
                        ...nuevoChecklistState[seccion][item],
                        valor: data.valor ?? defaultChecklistState[seccion][item].valor,
                        observacion: data.observacion ?? '',
                        roles: data.roles ?? []
                      };

                      if (seccion === 'NIVEL DE COMBUSTIBLE' && item === 'NIVEL') {
                        setNivelCombustible(data.valor as number);
                      }
                    }
                  });
                }
              });
              
              setChecklistState(nuevoChecklistState);
              
              if ('selectedRol' in reporte.data.checklist) {
                setSelectedRole(reporte.data.checklist.selectedRol as string);
              }
            }

            if (reporte.data.archivos) {
              setArchivosOriginales(reporte.data.archivos);
            }
          }
        }
      } catch (error) {
        console.error("Error al cargar los datos:", error);
        setError("Error al cargar los datos del reporte");
      } finally {
        setIsLoading(false);
      }
    };

    void cargarDatos();
  }, []);

  useEffect(() => {
    const cargarDatosIniciales = async () => {
      try {
        const [maquinariasData, reporteTiposData] = await Promise.all([
          getMaquinarias(),
          getReporteTipos()
        ]);

        setMaquinarias(maquinariasData);
        setReporteTipos(reporteTiposData);
        setFilteredMaquinarias(maquinariasData.filter(m => m.estado === true));
      } catch (error) {
        console.error("Error al cargar los datos iniciales:", error);
        toast.error("Algunos datos no están disponibles. El formulario puede tener funcionalidad limitada.");
      } finally {
        setIsLoadingMaquinarias(false);
        setIsLoadingReporteTipos(false);
      }
    };

    void cargarDatosIniciales();
  }, []);

  useEffect(() => {
    setFilteredMaquinarias(
      maquinarias
        .filter(m => m.estado === true)
        .filter(m => 
          m.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
          m.codigo.toLowerCase().includes(searchTerm.toLowerCase()) ||
          m.placa?.toLowerCase().includes(searchTerm.toLowerCase())
        )
    );
  }, [searchTerm, maquinarias]);

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  // Función para convertir el nivel a grados
  function mapNivelToGrados(nivel: number) {
    return (nivel / 75) * 90 - 60;
  }

  const handleButtonClick = (seccion: string, item: string, valor: 'bueno' | 'regular' | 'malo') => {
    setChecklistState(prev => ({
      ...prev,
      [seccion]: {
        ...prev[seccion],
        [item]: {
          ...prev[seccion][item],
          valor
        }
      }
    }));
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <div className="max-w-md mx-auto p-3">
        {/* Header */}
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-3 mb-3 flex items-center justify-between shadow-sm hover:shadow-md transition-all duration-300">
          <div className="flex items-center gap-1">
            <div className="bg-gray-800 px-2 py-0.5 rounded-md text-red-500 font-bold">
              V
            </div>
            <div>
              <span className="text-xs font-semibold text-white">
                {isEditing ? "Editar Reporte Predictivo" : "Crear Reporte Predictivo"}
              </span>
            </div>
          </div>
          <Link href="/panel" className="bg-gray-800 p-1.5 rounded-md">
            <HomeIcon className="w-4 h-4 text-gray-300" />
          </Link>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          {error && (
            <div className="p-2 bg-red-900/50 border border-red-800 text-red-400 rounded text-xs">
              {error}
            </div>
          )}

          {/* Datos del Reporte */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-white">Datos del Reporte</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-3">
              <div className="grid grid-cols-1 gap-3">
                {/* Maquinaria Selector */}
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    Maquinaria *
                  </label>
                  <div className="relative">
                    <div 
                      className="w-full p-2 bg-gray-800 border border-zinc-700 rounded-lg cursor-pointer flex items-center justify-between"
                      onClick={() => setShowMaquinariaSearch(!showMaquinariaSearch)}
                    >
                      <div className="flex flex-col">
                        {maquinarias.find(m => m.id === watch("maquinaria_id")) ? (
                          <>
                            <span className="text-xs font-medium text-white">
                              {maquinarias.find(m => m.id === watch("maquinaria_id"))?.codigo}
                            </span>
                            <span className="text-xs text-zinc-400">
                              {maquinarias.find(m => m.id === watch("maquinaria_id"))?.nombre}
                            </span>
                            {maquinarias.find(m => m.id === watch("maquinaria_id"))?.placa && (
                              <span className="text-xs text-zinc-500">
                                Placa: {maquinarias.find(m => m.id === watch("maquinaria_id"))?.placa}
                              </span>
                            )}
                          </>
                        ) : (
                          <span className="text-xs text-zinc-500">Seleccione una maquinaria</span>
                        )}
                      </div>
                      <MagnifyingGlassIcon className="w-4 h-4 text-zinc-400" />
                    </div>
                    
                    {showMaquinariaSearch && (
                      <div className="absolute z-10 w-full mt-1 bg-gray-900 border border-gray-800 rounded-lg shadow-lg">
                        <div className="p-2 border-b border-gray-800">
                          <input
                            type="text"
                            className="w-full p-2 text-xs bg-gray-800 border border-zinc-700 rounded-lg text-white placeholder-zinc-500"
                            placeholder="Buscar maquinaria..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                          />
                        </div>
                        <div className="max-h-60 overflow-y-auto">
                          {filteredMaquinarias.length === 0 ? (
                            <div className="p-2 text-xs text-center text-zinc-500">
                              No se encontraron maquinarias
                            </div>
                          ) : (
                            filteredMaquinarias.map((maq) => (
                              <div
                                key={maq.id}
                                className="p-2 hover:bg-gray-800 cursor-pointer text-xs border-b border-gray-800"
                                onClick={() => handleMaquinariaSelect(maq.id)}
                              >
                                <div className="font-medium text-white">{maq.codigo}</div>
                                <div className="text-zinc-400">{maq.nombre}</div>
                                {maq.placa && (
                                  <div className="text-zinc-500">Placa: {maq.placa}</div>
                                )}
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Tipo de Reporte Selector */}
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    Tipo de Reporte *
                  </label>
                  <Select
                    {...register("reporte_tipo_id")}
                    className="w-full bg-gray-800 border border-zinc-700 text-white text-xs rounded-lg"
                  >
                    <option value="">Seleccione un tipo de reporte</option>
                    {reporteTipos && reporteTipos
                      .filter(tipo => tipo.id !== "67edaf4d83907ed975bcea4b"
                        && tipo.id !== "67edb01583907ed975bcea4d"
                        && tipo.id !== "67edafcf83907ed975bcea4c"
                        && tipo.id !== "6834f39efbb6478a7dd156a5"
                      )
                      .map((tipo) => (
                        <option 
                          key={tipo.id} 
                          value={tipo.id}
                        >
                          {tipo.nombre}
                        </option>
                      ))}
                  </Select>
                </div>

                {/* Otros campos del formulario */}
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    Importancia *
                  </label>
                  <Select 
                    {...register("importancia")} 
                    className="w-full bg-gray-800 border border-zinc-700 text-white text-xs rounded-lg"
                  >
                    <option value="">Seleccione la importancia</option>
                    <option value="Alta">Alta</option>
                    <option value="Media">Media</option>
                    <option value="Baja">Baja</option>
                  </Select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    Ultimo Horómetro *
                  </label>
                  <Input
                    type="number"
                    {...register("horometro", { valueAsNumber: true })}
                    className="w-full bg-gray-800 border border-zinc-700 text-white text-xs rounded-lg"
                    onFocus={(e) => e.target.select()}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Fecha *</label>
                  <Input 
                    type="date" 
                    {...register("fecha")} 
                    value={new Date().toISOString().split('T')[0]} 
                    className="w-full bg-gray-800 border border-zinc-700 text-white text-xs rounded-lg" 
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Descripción */}
          <div className="space-y-2">
            <label htmlFor="descripcion" className="block text-xs font-bold mb-2">Descripción <span className="text-red-500">*</span></label>        
            <Textarea
              {...register("descripcion")}
              className="w-full bg-gray-800 border border-zinc-700 text-white text-xs rounded-lg"
              rows={3}
              placeholder="Ingrese la descripción del reporte..."
            />
            {errors.descripcion?.message && (
              <p className="text-xs text-red-500">{errors.descripcion.message}</p>
            )}
          </div>

          {/* Checklist */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-semibold text-white">Checklist de Inspección</h3>
              <Select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="w-40 bg-gray-800 border border-zinc-700 text-white text-xs rounded-lg"
              >
                <option value="">Seleccione rol</option>
                <option value="supervisor">Supervisor</option>
                <option value="mecanico">Mecánico</option>
                <option value="operador">Operador</option>
                <option value="ssoma">SSOMA</option>
              </Select>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-3">
              {checklistSections.map((section) => {
                const visibleItems = section.items.filter(item => 
                  !selectedRole || item.roles?.includes(selectedRole)
                );

                if (visibleItems.length === 0) return null;

                return (
                  <div key={section.seccion} className="mb-4">
                    <button
                      type="button"
                      onClick={() => toggleSection(section.seccion)}
                      className="w-full flex items-center justify-between p-2 bg-gray-800 rounded-lg hover:bg-gray-700 transition-colors duration-200"
                    >
                      <h4 className="text-xs font-medium text-zinc-400">{section.seccion}</h4>
                      <svg
                        className={`w-4 h-4 text-zinc-400 transform transition-transform duration-200 ${
                          expandedSections[section.seccion] ? 'rotate-180' : ''
                        }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    
                    {expandedSections[section.seccion] && (
                      <div className="mt-2 grid grid-cols-1 gap-2">
                        {visibleItems.map((item) => (
                          <div key={item.nombre} className="flex items-center justify-between gap-1.5 rounded hover:bg-gray-50 transition-colors px-2 py-1">
                            <span className="text-xs text-gray-700">{item.nombre}</span>
                            <div className="flex items-center gap-1">
                              {section.seccion === 'B. NIVELES DE FLUIDOS' ? (
                                <div className="flex flex-col w-full">
                                  <input
                                    type="range"
                                    min={0}
                                    max={100}
                                    value={getChecklistValue(section.seccion, item.nombre) as number}
                                    onChange={e => {
                                      const newValue = Number(e.target.value);
                                      handleChecklistChange(section.seccion, item.nombre, newValue);
                                    }}
                                    className="w-full cursor-pointer text-gray-500"
                                  />
                                  <div className="text-xs text-gray-500 text-right">
                                    {getChecklistValue(section.seccion, item.nombre) as number}%
                                  </div>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const currentValue = getChecklistValue(section.seccion, item.nombre);
                                      handleChecklistChange(section.seccion, item.nombre, currentValue === 'bueno' ? null : 'bueno');
                                    }}
                                    className={`w-4 h-4 rounded-full border-1 flex items-center justify-center cursor-pointer ${
                                      getChecklistValue(section.seccion, item.nombre) === 'bueno'
                                        ? 'bg-green-500 border-green-500'
                                        : 'border-gray-500 hover:border-green-500'
                                    }`}
                                  >
                                    {getChecklistValue(section.seccion, item.nombre) === 'bueno' && (
                                      <div className="w-1.5 h-1.5 rounded-full"></div>
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const currentValue = getChecklistValue(section.seccion, item.nombre);
                                      handleChecklistChange(section.seccion, item.nombre, currentValue === 'regular' ? null : 'regular');
                                    }}
                                    className={`w-4 h-4 rounded-full border-1 flex items-center justify-center cursor-pointer ${
                                      getChecklistValue(section.seccion, item.nombre) === 'regular'
                                        ? 'bg-yellow-500 border-yellow-500'
                                        : 'border-gray-500 hover:border-yellow-500'
                                    }`}
                                  >
                                    {getChecklistValue(section.seccion, item.nombre) === 'regular' && (
                                      <div className="w-1.5 h-1.5 rounded-full"></div>
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const currentValue = getChecklistValue(section.seccion, item.nombre);
                                      handleChecklistChange(section.seccion, item.nombre, currentValue === 'malo' ? null : 'malo');
                                    }}
                                    className={`w-4 h-4 rounded-full border-1 flex items-center justify-center cursor-pointer ${
                                      getChecklistValue(section.seccion, item.nombre) === 'malo'
                                        ? 'bg-red-500 border-red-500'
                                        : 'border-gray-500 hover:border-red-500'
                                    }`}
                                  >
                                    {getChecklistValue(section.seccion, item.nombre) === 'malo' && (
                                      <div className="w-1.5 h-1.5 rounded-full"></div>
                                    )}
                                  </button>
                                </div>
                              )}
                              {'observacion' in item && item.observacion && (
                                <input
                                  type="text"
                                  className="border border-[var(--border-color)] rounded px-1.5 py-0.5 text-xs w-32"
                                  placeholder="Observación"
                                  value={getChecklistObservacion(section.seccion, item.nombre)}
                                  onChange={e => handleChecklistObsChange(section.seccion, item.nombre, e.target.value)}
                                />
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selector visual de nivel de combustible */}
          <div className="mt-6 border-t border-[var(--border-color)] pt-4">
            <h3 className="font-bold text-xs mb-2">Nivel de Combustible</h3>
            <div className="flex flex-col items-center">
              <div style={{ position: 'relative', width: 260, height: 160 }}>
                <Image
                  src="/assets/images/media/medidor.jpg"
                  alt="Nivel de combustible"
                  width={260}
                  height={120}
                  style={{ width: 260, height: 120, display: 'block' }}
                />
                {/* Aguja */}
                <div
                  style={{
                    position: 'absolute',
                    left: 130,
                    bottom: 20,
                    width: 0,
                    height: 100,
                    borderLeft: '5px solid #db0202',
                    borderRadius: '2px',
                    transform: `rotate(${mapNivelToGrados(nivelCombustible)}deg)`,
                    transformOrigin: 'bottom center',
                    zIndex: 2,
                  }}
                />
                {/* Círculo central */}
                <div
                  style={{
                    position: 'absolute',
                    left: 122,
                    bottom: 10,
                    width: 20,
                    height: 20,
                    background: '#222',
                    borderRadius: '50%',
                    zIndex: 3,
                    border: '2px solid #fff',
                  }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={nivelCombustible}
                onChange={e => {
                  const newValue = Number(e.target.value);
                  setNivelCombustible(newValue);
                  handleChecklistChange('NIVEL DE COMBUSTIBLE', 'NIVEL', newValue);
                }}
                className="w-56 mt-4 accent-blue-300"
              />
              <div className="text-xs mt-2">
                {nivelCombustible}% ({nivelCombustible < 20 ? 'E' : nivelCombustible > 80 ? 'F' : 'Medio'})
              </div>
            </div>
          </div>

          {/* Archivos */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-white">Archivos Adjuntos</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-3">
              <div className="flex justify-end">
                <input
                  type="file"
                  className="hidden"
                  id="file-upload"
                  onChange={handleFileChange}
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
                  multiple
                />
                <Button
                  variant="info"
                  light
                  className="p-2 rounded-lg transition-colors duration-200 cursor-pointer gap-1.5 bg-gray-800 text-zinc-300 hover:bg-zinc-700"
                  type="button"
                  onClick={() => document.getElementById("file-upload")?.click()}
                >
                  <PaperClipIcon className="w-4 h-4" />
                  Seleccionar archivo
                </Button>
              </div>

              {(selectedFiles.length > 0 || archivosOriginales.length > 0) && (
                <div className="mt-3 space-y-2">
                  <h4 className="text-xs font-medium text-zinc-400">Archivos a subir</h4>
                  <div className="grid grid-cols-1 gap-2">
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
                                      const target = e.target as HTMLImageElement;
                                      target.src = '/placeholder-image.png';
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
                          <span className="text-xs text-zinc-300 truncate max-w-[150px]">
                            {file.filename}
                          </span>
                        </div>
                        <Button
                          variant="danger"
                          light
                          className="p-1.5 rounded-lg transition-colors duration-200 bg-gray-900 text-red-400 hover:bg-gray-800"
                          onClick={() => removeFile(index, true, file.id)}
                        >
                          <TrashIcon className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}

                    {selectedFiles.map((file, index) => (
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
                                  const target = e.target as HTMLImageElement;
                                  target.src = '/placeholder-image.png';
                                }}
                              />
                            </div>
                          ) : (
                            <DocumentIcon className="w-5 h-5 text-zinc-400" />
                          )}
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
          </div>

          <div className="flex justify-end gap-2 mt-4">
            <Button
              type="button"
              variant="primary"
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-medium rounded-lg transition-all duration-300"
              onClick={handleSubmit(onSubmit)}
            >
              {isEditing ? "Actualizar Reporte" : "Guardar Reporte"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ReportePredictivoPageContent(): React.ReactElement {
  return (
    <Suspense fallback={<div className="flex justify-center items-center h-screen"><LoadingSpinner size="lg" /></div>}>
      <ReportePredictivoContent />
    </Suspense>
  );
}
