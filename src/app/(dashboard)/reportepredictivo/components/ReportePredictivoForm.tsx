'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import {
  TrashIcon,
  DocumentIcon,
  TruckIcon,
  UserIcon,
  PaperClipIcon,
  XMarkIcon,
  ArrowsPointingOutIcon,
  ArrowsPointingInIcon,
} from '@heroicons/react/24/outline';
import { useQueryClient } from '@tanstack/react-query';
import Image from 'next/image';

import Button from '@/components/ui/button';
import Input from '@/components/ui/input';
import Select from '@/components/ui/select';
import Textarea from '@/components/ui/textarea';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { useAuth } from '@/context/AuthContext';
import { useMaquinaria } from '@/hooks/useMaquinaria';
import { useReportePredictivo } from '@/hooks/useReportePredictivo';
import { useReporteTipos } from '@/hooks/useTipos';
import { ReporteMaquinariaCompletoInput } from '@/types/reporte-predictivo.types';
import { ReportePredictivoInputSchema, reportePredictivoInputSchema } from '../schemas/reporte-predictivo.schema';

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
const ALLOWED_FILE_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/jpeg',
  'image/png',
];

interface ReportePredictivoCompletoFormProps {
  onClose: () => void;
  reporte?: ReporteMaquinariaCompletoInput;
  initialMaquinariaId?: string;
  disableMaquinariaSelect?: boolean;
  isCreateOnly?: boolean;
  reporteTipoId?: string;
  onViewImage?: (url: string) => void;
}

type IdValue = string | { id?: string; _id?: string };

interface ArchivoExistente {
  id: string;
  url: string;
  tipo: 'imagen' | 'documento';
  nombre?: string;
}

interface ChecklistItem {
  nombre: string;
  observacion: boolean;
  roles?: string[];
}

interface ChecklistItemState {
  valor: 'bueno' | 'regular' | 'malo' | null | number;
  observacion: string;
  roles?: string[];
}

interface ChecklistSection {
  seccion: string;
  items: ChecklistItem[];
}

const checklist = [
  {
    seccion: 'A. ESTADO DE LA UNIDAD',
    items: [
      { nombre: 'UNIDAD', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'PINTURA', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'CARROCERIA', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'CABINA', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'CHASIS', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
    ] as ChecklistItem[]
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
    ] as ChecklistItem[]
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
      {
        nombre: 'PISO DE JEBE',
        observacion: true,
        roles: ['supervisor', 'mecanico', 'operador']
      },
      {
        nombre: 'ESPEJO INTERIOR',
        observacion: true,
        roles: ['supervisor', 'mecanico', 'operador']
      },
      {
        nombre: 'PARABRISAS DELANTERO',
        observacion: true,
        roles: ['supervisor', 'mecanico', 'operador', 'ssoma']
      },
      {
        nombre: 'PARABRISA POSTERIOR',
        observacion: true,
        roles: ['supervisor', 'mecanico', 'operador', 'ssoma']
      },
      {
        nombre: 'PARABRISAS LATERALES DERECHO',
        observacion: true,
        roles: ['supervisor', 'mecanico', 'operador', 'ssoma']
      },
      {
        nombre: 'PARABRISAS LATERALES IZQUIERDO',
        observacion: true,
        roles: ['supervisor', 'mecanico', 'operador', 'ssoma']
      },
      {
        nombre: 'PUERTAS',
        observacion: true,
        roles: ['supervisor', 'mecanico', 'operador']
      },
      {
        nombre: 'CINTURÓN DE SEGURIDAD',
        observacion: true,
        roles: ['supervisor', 'mecanico', 'operador', 'ssoma']
      },
      {
        nombre: 'BOTONES DE TABLERO',
        observacion: true,
        roles: ['supervisor', 'mecanico', 'operador']
      },
      {
        nombre: 'BOTONES DE LUZ',
        observacion: true,
        roles: ['supervisor', 'mecanico', 'operador']
      },
      {
        nombre: 'TABLERO INDICADORES',
        observacion: true,
        roles: ['supervisor', 'mecanico', 'operador']
      },
      {
        nombre: 'CHAPA DE CONTACTO',
        observacion: true,
        roles: ['supervisor', 'mecanico', 'operador']
      },
      {
        nombre: 'JOSTICK DE DIRECCIÓN',
        observacion: true,
        roles: ['supervisor', 'mecanico', 'operador']
      },
      {
        nombre: 'JOYSTICK DE CUCHARA',
        observacion: true,
        roles: ['supervisor', 'mecanico', 'operador']
      },
      {
        nombre: 'PALANCA DE AVANCE / RETROCESO',
        observacion: true,
        roles: ['supervisor', 'mecanico', 'operador']
      },
      {
        nombre: 'PEDAL / PALANCA DE ACELERACIÓN',
        observacion: true,
        roles: ['supervisor', 'mecanico', 'operador']
      },
      {
        nombre: 'CHAPA DE PUERTA',
        observacion: true,
        roles: ['supervisor', 'mecanico', 'operador']
      }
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
    ] as ChecklistItem[]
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
      { nombre: 'FAJA DE SINCRONIZACIÓN', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'FAJA DE ALTERNADOR', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'FAJA DE VENTILADOR', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'BATERÍA', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'INTERRUPTOR DE CORTE DE BATERÍA', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'ESTRIBOS', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'MANGUERAS HIDRÁULICAS', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'ESCALERAS', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'RADIADOR', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'VENTILADOR', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'CAPOT', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'CHAPA DE COMPUEERTAS', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'PORTA EXTINTOR', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'PORTA TACOS', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] }
    ]
  },
  {
    seccion: 'H. CUCHARA',
    items: [
      { nombre: 'CUCHILLA', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'PERNERIA', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'CILINDROS DE LAVANTE', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'CILINDROS DE CUCHARA', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'PISTON DE LEVANTE', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'PISTON DE CUCHAREO', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] }
    ]
  },
  {
    seccion: 'I. ACCESORIOS',
    items: [
      { nombre: 'EXTINTOR', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'BOTIQUÍN', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'KIT ANTIDERRAME', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'ENGRASADORA MANUAL', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'TACOS', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'PARTES DIARIAS', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'CONOS DE SEGURIDAD', observacion: true, roles: ['supervisor', 'mecanico', 'operador', 'ssoma'] },
      { nombre: 'ESCOBILLA', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] }
    ]
  },
  {
    seccion: 'J. FUNCIONAMIENTO',
    items: [
      { nombre: 'ARRAQUE', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'AVANCE', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'RETROCESO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'ACELERACION', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'FRENADO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'LEVANTE DE CUCHARA', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'CUCHARAREO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'SINCRONIZACIÓN DE MOTOR', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] }
    ]
  },
  {
    seccion: 'K. MEDICION',
    items: [
      { nombre: 'CARGA DE ALTERNADOR', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'PRESIÓN DE SISTEMA HIDRÁULICO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'PRESIÓN DE ACEITE DE MOTOR', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'PRESIÓN DE SISTEMA DE TRANSMISIÓN', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'CILINDRO 01 / INYECTOR 01', observacion: true, roles: ['mecanico'] },
      { nombre: 'CILINDRO 02 / INYECTOR 02', observacion: true, roles: ['mecanico'] },
      { nombre: 'CILINDRO 03 / INYECTOR 03', observacion: true, roles: ['mecanico'] },
      { nombre: 'CILINDRO 04 / INYECTOR 04', observacion: true, roles: ['mecanico'] }
    ]
  },
  {
    seccion: 'L. PUNTOS DE ENGRASE',
    items: [
      { nombre: 'NÚMERO DE PUNTOS DE ENGRASADO', observacion: true },
      { nombre: 'PARTE CUCHARA', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'PARTE BRAZO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] }
    ]
  },
  {
    seccion: 'M. FILTROS',
    items: [
      { nombre: 'AIRE PRIMARIO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'AIRE SECUNDARIO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'COMBUSTIBLE PRIMARIO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'SEPARADOR DE AGUA', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'ACEITE DE MOTOR', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] },
      { nombre: 'TRANSIMISIÓN', observacion: true, roles: ['mecanico'] },
      { nombre: 'HIDRÁULICO', observacion: true, roles: ['mecanico'] },
      { nombre: 'COMBUSTIBLE SECUNDARIO', observacion: true, roles: ['supervisor', 'mecanico', 'operador'] }
    ]
  }
];

export const ReportePredictivoCompletoForm = ({ onClose, reporte, initialMaquinariaId, disableMaquinariaSelect = false, reporteTipoId, onViewImage }: ReportePredictivoCompletoFormProps) => {
  const { user } = useAuth();
  const { maquinarias, isLoadingMaquinarias } = useMaquinaria();
  const { data: reporteTipos, isLoading: isLoadingReporteTipos } = useReporteTipos();
  const { createReporteCompleto, isCreatingCompleto, isUpdatingCompleto, updateReporteCompleto } = useReportePredictivo({});
  const queryClient = useQueryClient();
  
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [existingArchivos, setExistingArchivos] = useState<ArchivoExistente[]>([]);
  const [error, setError] = useState<string>("");
  const [isLoadingMaquinariaEmpleado, setIsLoadingMaquinariaEmpleado] = useState(false);
  const [selectedArchivo, setSelectedArchivo] = useState<ArchivoExistente | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Tabs
  const [activeTab, setActiveTab] = useState<'datos' | 'checklist'>('datos');
  const [selectedRol, setSelectedRol] = useState<string>('');

  // Estado del checklist
  const [checklistState, setChecklistState] = useState<Record<string, Record<string, ChecklistItemState>>>(() => {
    const initialState: Record<string, Record<string, ChecklistItemState>> = {};
    checklist.forEach(seccion => {
      initialState[seccion.seccion] = {};
      seccion.items.forEach(item => {
        initialState[seccion.seccion][item.nombre] = { 
          valor: seccion.seccion === 'B. NIVELES DE FLUIDOS' ? 0 : null, 
          observacion: '',
          roles: item.roles || []
        };
      });
    });
    // Agregar el nivel de combustible al estado inicial
    initialState['NIVEL DE COMBUSTIBLE'] = {
      'NIVEL': { 
        valor: 0, 
        observacion: '',
        roles: ['supervisor', 'mecanico', 'operador', 'ssoma']
      }
    };
    return initialState;
  });

  // 1. Estado para el nivel de combustible
  const [nivelCombustible, setNivelCombustible] = useState(0);

  // 2. Función para convertir el nivel a grados
  function mapNivelToGrados(nivel: number) {
    return (nivel / 75) * 90 - 60;
  }

  const handleChecklistChange = (seccion: string, item: string, valor: 'bueno' | 'regular' | 'malo' | null | number) => {
    setChecklistState((prev) => {
      const newState = {
        ...prev,
        [seccion]: {
          ...prev[seccion],
          [item]: {
            ...prev[seccion][item],
            valor: valor,
          },
        },
      };

      // Si es el nivel de combustible, actualizar también el estado nivelCombustible
      if (seccion === 'NIVEL DE COMBUSTIBLE' && item === 'NIVEL') {
        setNivelCombustible(valor as number);
      }

      return newState;
    });
  };

  const handleChecklistObsChange = (seccion: string, item: string, observacion: string) => {
    setChecklistState((prev) => ({
      ...prev,
      [seccion]: {
        ...prev[seccion],
        [item]: {
          ...prev[seccion][item],
          observacion,
        },
      },
    }));
  };

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    reset
  } = useForm<ReportePredictivoInputSchema>({
    resolver: zodResolver(reportePredictivoInputSchema),
    defaultValues: {
      usuario_id: user?.id || "",
      estado: "pendiente",
      horometro: 0,
      fecha: new Date().toISOString().split('T')[0],
      reporte_tipo_id: reporteTipoId || "",
      maquinaria_id: initialMaquinariaId || "",
      empleado_id: "",
      descripcion: "",
      importancia: "",
    },
    mode: "onChange"
  });

  const maquinariaId = watch("maquinaria_id");

  useEffect(() => {
    if (reporte) {
      try {
        const maquinariaId = typeof reporte.maquinaria_id === 'string' 
          ? reporte.maquinaria_id 
          : reporte.maquinaria_id?.id;

        const empleadoId = typeof reporte.empleado_id === 'string'
          ? reporte.empleado_id
          : reporte.empleado_id?.id;

        const usuarioId = typeof reporte.usuario_id === 'string'
          ? reporte.usuario_id
          : reporte.usuario_id?.id;

        const reporteTipoId = typeof reporte.reporte_tipo_id === 'string'
          ? reporte.reporte_tipo_id
          : reporte.reporte_tipo_id?.id || '';

        reset({
          maquinaria_id: maquinariaId || '',
          empleado_id: empleadoId || '',
          usuario_id: usuarioId || '',
          estado: reporte.estado || 'pendiente',
          reporte_tipo_id: reporteTipoId,
          descripcion: reporte.descripcion || '',
          horometro: reporte.horometro || 0,
          fecha: reporte.fecha ? new Date(reporte.fecha).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          importancia: reporte.importancia || '',
        });

        // Actualizar el checklist con los datos del reporte
        if (reporte.checklist) {
          const newChecklist = { ...checklistState };
          
          // Establecer el rol seleccionado si existe en el checklist
          if ('selectedRol' in reporte.checklist) {
            setSelectedRol(reporte.checklist.selectedRol as string);
          }
          
          Object.entries(reporte.checklist).forEach(([seccion, items]) => {
            if (seccion !== 'selectedRol' && newChecklist[seccion]) {
              Object.entries(items as Record<string, { valor: 'bueno' | 'regular' | 'malo' | number | null; observacion: string; roles?: string[] }>).forEach(([item, data]) => {
                if (newChecklist[seccion][item]) {
                  newChecklist[seccion][item] = {
                    valor: data.valor,
                    observacion: data.observacion || '',
                    roles: data.roles || []
                  };

                  // Si es el nivel de combustible, actualizar también el estado nivelCombustible
                  if (seccion === 'NIVEL DE COMBUSTIBLE' && item === 'NIVEL') {
                    setNivelCombustible(data.valor as number);
                  }
                }
              });
            }
          });

          setChecklistState(newChecklist);
        }

        setExistingArchivos(reporte.archivos?.map((archivo) => ({
          id: archivo.id || '',
          url: archivo.url || '',
          tipo: archivo.tipo as 'imagen' | 'documento',
          nombre: archivo.url ? archivo.url.split('/').pop() || 'Archivo sin nombre' : 'Archivo sin nombre'
        })) || []);
      } catch (error) {
        console.error('Error al procesar los datos del reporte:', error);
        setError('Error al procesar los datos del reporte');
      }
    }
  }, [reporte, reset]);

  useEffect(() => {
    if (maquinariaId) {
      const selectedMaquinaria = maquinarias.find((m) => m.id === maquinariaId);
      if (selectedMaquinaria && selectedMaquinaria.empleado_asignado) {
        setValue("empleado_id", selectedMaquinaria.empleado_asignado.id, { shouldValidate: true });
      }
    }
  }, [maquinariaId, maquinarias, setValue]);

  useEffect(() => {
    setIsLoadingMaquinariaEmpleado(isLoadingMaquinarias);
  }, [isLoadingMaquinarias]);

  useEffect(() => {
    if (!reporte && initialMaquinariaId) {
      setValue("maquinaria_id", initialMaquinariaId, { shouldValidate: true });
    }
  }, [reporte, initialMaquinariaId, setValue]);

  useEffect(() => {
    if (reporteTipoId) {
      setValue("reporte_tipo_id", reporteTipoId, { shouldValidate: true });
    }
  }, [reporteTipoId, setValue]);

  const renderMaquinariaInfo = () => {
    if (isLoadingMaquinariaEmpleado) {
      return (
        <div className="p-2 rounded-lg border border-[var(--border-color)]  text-center">
          <p className="text-xs text-gray-500">
            Cargando detalles de la maquinaria...
          </p>
        </div>
      );
    }

    if (maquinariaId) {
      const selectedMaquinaria = maquinarias.find((m) => m.id === maquinariaId);
      if (selectedMaquinaria) {
        return (
          <div className="rounded-lg border border-[var(--border-color)]">
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--border-color)]">      
              {/* Información de Maquinaria */}
              <div className="flex items-center gap-3 p-2">
                <div className="flex-shrink-0">
                  <TruckIcon className="w-6 h-6 text-cyan-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold ">
                    {selectedMaquinaria.nombre || "-"}
                  </div>
                  <div className="text-xs text-gray-500 ">
                    Código: {selectedMaquinaria.codigo || "-"} | 
                    Placa: {selectedMaquinaria.placa || "-"} | 
                    Obra: {typeof selectedMaquinaria.obra_id === 'string' ? "-" : selectedMaquinaria.obra_id?.nombre || "-"}
                  </div>
                </div>
              </div>

              {/* Información del Operador */}
              <div className="flex items-center gap-3 p-2">
                <div className="flex-shrink-0">
                  <UserIcon className="w-6 h-6 text-cyan-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold ">
                    Operador
                  </div>
                  <div className="text-xs text-gray-600 ">
                    {selectedMaquinaria.empleado_asignado ? (
                      <>
                        {selectedMaquinaria.empleado_asignado.nombres} {selectedMaquinaria.empleado_asignado.apellidos} | 
                        DNI: {selectedMaquinaria.empleado_asignado.dni} | 
                        Fecha Asignación: {new Date(selectedMaquinaria.empleado_asignado.fecha_asignacion).toLocaleDateString("es-ES")} | 
                        Estado: <span className="text-green-500">Activo</span>
                      </>
                    ) : (
                      <span className="text-red-500">No asignado</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      }
    }

    return null;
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files).filter(validateFile);
      setSelectedFiles((prev) => [...prev, ...newFiles]);
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const removeExistingFile = (fileId: string) => {
    setExistingArchivos(existingArchivos.filter(f => f.id !== fileId));
  };

  const handleViewArchivo = (e: React.MouseEvent, archivo: ArchivoExistente) => {
    e.preventDefault();
    e.stopPropagation();
    if (archivo.tipo === 'imagen' && onViewImage) {
      onViewImage(archivo.url);
    } else {
      setSelectedArchivo(archivo);
    }
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  const onSubmit = async (data: ReportePredictivoInputSchema) => {
    try {
      const extractId = (value: IdValue): string => {
        if (typeof value === 'string') return value;
        if (value?.id) return value.id;
        if (value?._id) return value._id;
        throw new Error('No se pudo extraer el ID del valor');
      };

      const reporteCompleto: ReporteMaquinariaCompletoInput = {
        ...data,
        id: reporte?.id,
        maquinaria_id: data.maquinaria_id,
        tipo: "predictivo",
        empleado_id: extractId(data.empleado_id),
        usuario_id: extractId(data.usuario_id),
        reporte_tipo_id: extractId(data.reporte_tipo_id),
        fecha: new Date(data.fecha),
        sistemas_maquinaria: [],
        archivos: [
          ...existingArchivos.map(archivo => ({
            id: archivo.id,
            tipo: archivo.tipo,
            file: null
          })),
          ...selectedFiles.map(file => ({
            tipo: file.type.startsWith("image/") ? "imagen" as const : "documento" as const,
            file: Promise.resolve({
              filename: file.name,
              mimetype: file.type,
              encoding: 'binary',
              createReadStream: () => file.stream() as unknown as NodeJS.ReadableStream
            })
          }))
        ],
        checklist: {
          ...checklistState,
          selectedRol: selectedRol
        }
      };

      if (reporte?.id) {
        await updateReporteCompleto({ 
          id: reporte.id, 
          data: reporteCompleto
        });
      } else {
        await createReporteCompleto(reporteCompleto);
      }

      queryClient.invalidateQueries({ queryKey: ['reportes-predictivo'] });
      onClose();
    } catch (error) {
      console.error("Error al guardar reporte:", error);
      setError("Error al guardar el reporte");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-2" noValidate>
      {error && (
        <div className="p-2 bg-red-100 border border-red-400 text-red-700 rounded text-xs">
          {error}
        </div>
      )}

      {(isLoadingMaquinarias || isLoadingReporteTipos) && (
        <div className="flex items-center justify-center p-4">
          <LoadingSpinner />
          <span className="ml-2 text-sm">Cargando datos...</span>
        </div>
      )}

      {!isLoadingMaquinarias && !isLoadingReporteTipos && (
        <>
          {/* Tabs */}
          <div className="flex gap-2">
            <button
              type="button"
              className={`px-4 py-2 rounded-t-md font-bold text-xs border-b-2 ${activeTab === 'datos' ? 'border-cyan-500 text-cyan-600 bg-white' : 'border-transparent text-gray-500 bg-gray-100'}`}
              onClick={() => setActiveTab('datos')}
            >
              Datos del Reporte
            </button>
            <button
              type="button"
              className={`px-4 py-2 rounded-t-md font-bold text-xs border-b-2 ${activeTab === 'checklist' ? 'border-cyan-500 text-cyan-600 bg-white' : 'border-transparent text-gray-500 bg-gray-100'}`}
              onClick={() => setActiveTab('checklist')}
            >
              Checklist
            </button>
          </div>

          {/* Contenido de los tabs */}
          {activeTab === 'datos' && (
            <>
              {/* Datos de la maquinaria */}
              {renderMaquinariaInfo()}

              {/* Datos del Reporte */}
              <div className="space-y-2">
                <h3 className="font-bold text-xs">
                  Datos del Reporte
                </h3>
                <div className="p-2 rounded-lg border border-[var(--border-color)]">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs font-bold mb-1">Maquinaria <span className="text-red-500">*</span></label>
                      <Select
                        {...register("maquinaria_id")}
                        disabled={isLoadingMaquinarias || disableMaquinariaSelect}
                        className="w-full"
                      >
                        <option className="bg-[var(--background)]" value="">Seleccione una maquinaria</option>
                        {maquinarias.map((maq) => (
                          <option key={maq.id} value={maq.id} className="bg-[var(--background)]">
                            {maq.codigo} | {maq.nombre}
                          </option>
                        ))}
                      </Select>
                      {errors.maquinaria_id?.message && (
                        <p className="mt-1 text-xs text-red-500">{errors.maquinaria_id.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-bold mb-1">Tipo de Reporte <span className="text-red-500">*</span></label>
                      <Select
                        {...register("reporte_tipo_id")}
                        disabled={isLoadingReporteTipos || !!reporte}
                        className="w-full"
                        value={watch("reporte_tipo_id")}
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
                              className="bg-[var(--background)]"
                            >
                              {tipo.nombre}
                            </option>
                          ))}
                      </Select>
                      {errors.reporte_tipo_id?.message && (
                        <p className="mt-1 text-xs text-red-500">{errors.reporte_tipo_id.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-bold mb-1">Importancia <span className="text-red-500">*</span></label>
                      <Select {...register("importancia")} className="w-full">
                        <option value="">Seleccione la importancia</option>
                        <option value="Alta">Alta</option>
                        <option value="Media">Media</option>
                        <option value="Baja">Baja</option>
                      </Select>
                      {errors.importancia?.message && (
                        <p className="mt-1 text-xs text-red-500">{errors.importancia.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-bold mb-1">Ultimo Horómetro <span className="text-red-500">*</span></label>
                      <Input
                        type="number"
                        {...register("horometro", { valueAsNumber: true })}
                        className="w-full"
                      />
                      {errors.horometro?.message && (
                        <p className="mt-1 text-xs text-red-500">{errors.horometro.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-bold mb-1">Fecha <span className="text-red-500">*</span></label>
                      <Input
                        type="date"
                        {...register("fecha")}
                        className="w-full"
                        defaultValue={new Date().toISOString().split('T')[0]}
                      />
                      {errors.fecha?.message && (
                        <p className="mt-1 text-xs text-red-500">{errors.fecha.message}</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Descripción */}
              <div className="">
                <label htmlFor="descripcion" className="block text-xs font-bold mb-2">Descripción <span className="text-red-500">*</span></label>        
                <Textarea
                  {...register("descripcion")}
                  className="w-full"
                  rows={3}
                  placeholder="Ingrese la descripción del reporte..."
                />
                {errors.descripcion?.message && (
                  <p className="text-xs text-red-500">{errors.descripcion.message}</p>
                )}
              </div>

              {/* Archivos */}
              <div className="space-y-2">
                <h3 className="font-bold text-xs">
                  Archivos Adjuntos
                </h3>
                <div className="p-2 rounded-lg border border-[var(--border-color)]">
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
                      className="p-2 rounded-lg transition-colors duration-200 cursor-pointer gap-1.5"
                      type="button"
                      onClick={() => document.getElementById('file-upload')?.click()}
                    >
                      <PaperClipIcon className="w-4 h-4" />
                      Seleccionar archivo
                    </Button>
                  </div>

                  {selectedFiles.length > 0 && (
                    <div className="mt-4 space-y-2">
                      <h4 className="text-xs font-bold">Archivos a subir</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {selectedFiles.map((file, index) => (
                          <div
                            key={`file-${index}-${file.name}`}
                            className="flex items-center justify-between p-1 border border-[var(--border-color)] rounded-md "
                          >
                            <div className="flex items-center gap-2">
                              {file.type.startsWith("image/") ? (
                                <Image
                                  src={URL.createObjectURL(file)}
                                  alt="Vista previa"
                                  width={200}
                                  height={200}
                                  className="w-full h-48 object-cover rounded-lg"
                                />
                              ) : (
                                <DocumentIcon className="w-5 h-5 text-gray-500" />
                              )}
                              <span className="text-xs truncate max-w-[150px]">
                                {file.name}
                              </span>
                            </div>
                            <Button
                              variant="danger"
                              light
                              className="p-1.5 rounded-lg transition-colors duration-200"
                              onClick={() => removeFile(index)}
                            >
                              <TrashIcon className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {existingArchivos.length > 0 && (
                    <div className="mt-4 space-y-2">
                      <h4 className="text-xs font-bold">Archivos existentes</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {existingArchivos.map((archivo) => (
                          <div
                            key={`existing-file-${archivo.id}`}
                            className="flex items-center justify-between p-1 border border-[var(--border-color)] rounded-md"
                          >
                            <div className="flex items-center gap-2">
                              {archivo.tipo === "imagen" ? (
                                <Image
                                  src={archivo.url}
                                  alt="Archivo adjunto"
                                  width={200}
                                  height={200}
                                  className="w-full h-48 object-cover rounded-lg"
                                />
                              ) : (
                                <DocumentIcon className="w-5 h-5 text-gray-500" />
                              )}
                              <button
                                type="button"
                                onClick={(e) => handleViewArchivo(e, archivo)}
                                className="text-xs text-blue-600 hover:text-blue-800 hover:underline cursor-pointer truncate max-w-[150px]"
                                title={archivo.nombre}
                              >
                                {archivo.nombre}
                              </button>
                            </div>
                            <Button
                              variant="danger"
                              light
                              className="p-1.5 rounded-lg transition-colors duration-200"
                              onClick={() => removeExistingFile(archivo.id)}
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
            </>
          )}
          {activeTab === 'checklist' && (
            <div className="p-2 border border-[var(--border-color)] rounded-lg max-h-[65vh] overflow-auto">
              {/* Selector de Rol */}
              <div className="sticky top-0 z-10 flex items-center justify-between gap-4 py-2 px-3 mb-2 bg-white border-b border-[var(--border-color)]">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-medium text-gray-700">Rol:</label>
                  <Select
                    value={selectedRol}
                    onChange={(e) => setSelectedRol(e.target.value)}
                    className="w-48"
                  >
                    <option value="">Seleccionar rol</option>
                    <option value="supervisor">Supervisor</option>
                    <option value="mecanico">Mecánico</option>
                    <option value="operador">Operador</option>
                    <option value="ssoma">SSOMA</option>
                  </Select>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-green-500"></div>
                    <span className="text-xs font-medium text-gray-700">Bueno</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                    <span className="text-xs font-medium text-gray-700">Regular</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-red-500"></div>
                    <span className="text-xs font-medium text-gray-700">Malo</span>
                  </div>
                </div>
              </div>

              {checklist.map(seccion => (
                <div key={seccion.seccion} className="mb-3">
                  <h4 className="font-bold text-xs mb-1.5 px-2 py-1 bg-blue-50 text-blue-500 rounded">{seccion.seccion}</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-3 gap-y-0.5">
                    {seccion.items.map(item => (
                      (!selectedRol || (item.roles && item.roles.includes(selectedRol))) && (
                        <div key={item.nombre} className="flex flex-col sm:flex-row items-start sm:items-center gap-1.5 rounded hover:bg-gray-50 transition-colors px-2 py-1">
                          <span className="text-xs min-w-[140px] flex-1 text-gray-700">{item.nombre}</span>
                          <div className="flex items-center gap-2 w-full sm:w-auto">
                            {seccion.seccion === 'B. NIVELES DE FLUIDOS' ? (
                              <div className="flex flex-col w-full">
                                <input
                                  type="range"
                                  min={0}
                                  max={100}
                                  value={checklistState[seccion.seccion][item.nombre].valor as number}
                                  onChange={e => handleChecklistChange(seccion.seccion, item.nombre, Number(e.target.value))}
                                  className="w-full cursor-pointer text-gray-500"
                                />
                                <div className="text-xs text-gray-500 text-right">
                                  {checklistState[seccion.seccion][item.nombre].valor}%
                                </div>
                              </div>
                            ) : (
                              <>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const currentValue = checklistState[seccion.seccion][item.nombre].valor;
                                      handleChecklistChange(seccion.seccion, item.nombre, currentValue === 'bueno' ? null : 'bueno');
                                    }}
                                    className={`w-4 h-4 rounded-full border-1 flex items-center justify-center cursor-pointer ${
                                      checklistState[seccion.seccion][item.nombre].valor === 'bueno'
                                        ? 'bg-green-500 border-green-500'
                                        : 'border-gray-500 hover:border-green-500'
                                    }`}
                                  >
                                    {checklistState[seccion.seccion][item.nombre].valor === 'bueno' && (
                                      <div className="w-1.5 h-1.5 rounded-full"></div>
                                    )}
                                  </button>
                                </div>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const currentValue = checklistState[seccion.seccion][item.nombre].valor;
                                      handleChecklistChange(seccion.seccion, item.nombre, currentValue === 'regular' ? null : 'regular');
                                    }}
                                    className={`w-4 h-4 rounded-full border-1 flex items-center justify-center cursor-pointer ${
                                      checklistState[seccion.seccion][item.nombre].valor === 'regular'
                                        ? 'bg-yellow-500 border-yellow-500'
                                        : 'border-gray-500 hover:border-yellow-500'
                                    }`}
                                  >
                                    {checklistState[seccion.seccion][item.nombre].valor === 'regular' && (
                                      <div className="w-1.5 h-1.5 rounded-full"></div>
                                    )}
                                  </button>
                                </div>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const currentValue = checklistState[seccion.seccion][item.nombre].valor;
                                      handleChecklistChange(seccion.seccion, item.nombre, currentValue === 'malo' ? null : 'malo');
                                    }}
                                    className={`w-4 h-4 rounded-full border-1 flex items-center justify-center cursor-pointer ${
                                      checklistState[seccion.seccion][item.nombre].valor === 'malo'
                                        ? 'bg-red-500 border-red-500'
                                        : 'border-gray-500 hover:border-red-500'
                                    }`}
                                  >
                                    {checklistState[seccion.seccion][item.nombre].valor === 'malo' && (
                                      <div className="w-1.5 h-1.5 rounded-full"></div>
                                    )}
                                  </button>
                                </div>
                              </>
                            )}
                            {'observacion' in item && item.observacion && (
                              <input
                                type="text"
                                className="border border-[var(--border-color)] rounded px-1.5 py-0.5 text-xs w-full"
                                placeholder="Observación"
                                value={checklistState[seccion.seccion][item.nombre].observacion}
                                onChange={e => handleChecklistObsChange(seccion.seccion, item.nombre, e.target.value)}
                              />
                            )}
                          </div>
                        </div>
                      )
                    ))}
                  </div>
                </div>
              ))}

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
                    onChange={e => handleChecklistChange('NIVEL DE COMBUSTIBLE', 'NIVEL', Number(e.target.value))}
                    className="w-56 mt-4 accent-blue-300"
                  />
                  <div className="text-xs mt-2">
                    {nivelCombustible}% ({nivelCombustible < 20 ? 'E' : nivelCombustible > 80 ? 'F' : 'Medio'})
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Botones de acción */}
          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={isCreatingCompleto || isUpdatingCompleto}
            >
              Cerrar
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={isCreatingCompleto || isUpdatingCompleto}
            >
              {(isCreatingCompleto || isUpdatingCompleto) ? (
                <div className="flex items-center justify-center gap-2">
                  <LoadingSpinner size="sm" />
                  <span>{reporte ? "Actualizando..." : "Creando..."}</span>
                </div>
              ) : (
                reporte ? "Actualizar" : "Crear"
              )}
            </Button>
          </div>
        </>
      )}

      {/* Modal solo para documentos */}
      {selectedArchivo && selectedArchivo.tipo === 'documento' && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
          onClick={() => {
            setSelectedArchivo(null);
            setIsFullscreen(false);
          }}
        >
          <div 
            className="bg-white rounded-lg p-4 max-w-4xl w-full max-h-[90vh] overflow-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">
                Vista de Documento
              </h3>
              <button
                type="button"
                onClick={() => {
                  setSelectedArchivo(null);
                  setIsFullscreen(false);
                }}
                className="p-2 hover:bg-gray-100 rounded-full"
              >
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>
            <div className="flex justify-center">
              <iframe
                src={selectedArchivo.url}
                className="w-full h-[70vh]"
                title="Documento del reporte"
              />
            </div>
          </div>
        </div>
      )}

      {/* Vista de imagen en pantalla completa */}
      {selectedArchivo && selectedArchivo.tipo === 'imagen' && (
        <div 
          className="fixed inset-0 bg-black z-50 flex flex-col"
          onClick={() => {
            setSelectedArchivo(null);
            setIsFullscreen(false);
          }}
        >
          <div 
            className="flex justify-between items-center p-4 bg-black bg-opacity-50"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-white">
              Vista de Imagen
            </h3>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={toggleFullscreen}
                className="p-2 hover:bg-gray-100 rounded-full text-white"
              >
                {isFullscreen ? (
                  <ArrowsPointingInIcon className="w-6 h-6" />
                ) : (
                  <ArrowsPointingOutIcon className="w-6 h-6" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedArchivo(null);
                  setIsFullscreen(false);
                }}
                className="p-2 hover:bg-gray-100 rounded-full text-white"
              >
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>
          </div>
          <div 
            className="flex-1 flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={selectedArchivo.url}
              alt="Imagen del reporte"
              className={`max-w-full max-h-full object-contain ${isFullscreen ? 'w-screen h-screen' : ''}`}
            />
          </div>
        </div>
      )}
    </form>
  );
}; 