"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState, useRef, useCallback } from "react";
import { toast } from "react-hot-toast";
import { getUsuarios } from "@/lib/db/indexedDB";
import { Usuario } from "@/types/tipos.types";

// Componentes UI
import Button from "@/components/ui/button";
import Select from "@/components/ui/select";
import { SearchInput, SearchItem } from "@/components/ui/search-input";

// Hooks y contextos
import { useRolUsuario } from "@/hooks/useRolUsuario";
import { searchUsuarios } from "@/lib/db/indexedDB";
import { searchRoles } from "@/lib/db/indexedDB";

// Tipos y esquemas
import { RolUsuario } from "@/types/rol-usuario.types";
import { RolUsuarioInputSchema, rolUsuarioInputSchema } from "../schemas/rol-usuario.schema";
import { Rol } from "@/types/rol.types";

// Componentes auxiliares
const FormField = ({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) => {
  const hasError = Boolean(error);
  const errorMessage = error || '';
  
  return (
    <div className="space-y-1">
      <label className="block text-xs font-medium text-[var(--text-secondary)]">
        {label}
      </label>
      {children}
      {hasError && <p className="text-xs text-red-500">{errorMessage}</p>}
    </div>
  );
};

interface RolUsuarioFormProps {
  rolUsuario?: RolUsuario | null;
  onClose: () => void;
  initialUsuarioId?: string;
  disableUsuarioSelect?: boolean;
  isCreateOnly?: boolean;
  isReadOnly?: boolean;
}

export function RolUsuarioForm({
  rolUsuario,
  onClose,
  initialUsuarioId,
  disableUsuarioSelect = false,
  isCreateOnly = false,
  isReadOnly = false,
}: RolUsuarioFormProps) {
  // Estados principales
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [roles, setRoles] = useState<Rol[]>([]);
  const [selectedUsuario, setSelectedUsuario] = useState<Usuario | null>(null);
  const searchTimeout = useRef<NodeJS.Timeout | undefined>(undefined);

  // Hooks principales
  const {
    createRolUsuario,
    updateRolUsuario,
  } = useRolUsuario();

  // Formulario
  const {
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    reset,
  } = useForm<RolUsuarioInputSchema>({
    resolver: zodResolver(rolUsuarioInputSchema),
    defaultValues: rolUsuario
      ? {
          usuario_id: rolUsuario.usuario_id.id,
          rol_id: rolUsuario.rol_id.id,
        }
      : {
          usuario_id: "",
          rol_id: "",
        },
  });

  // Observar cambios en campos del formulario
  const usuarioId = watch("usuario_id");
  const rolId = watch("rol_id");

  /**
   * Maneja la búsqueda de usuarios
   */
  const handleSearchUsuarios = useCallback(async (query: string) => {
    // Permitir búsqueda con menos de 3 caracteres si es un DNI
    if (query.length < 3 && !/^\d+$/.test(query)) return [];

    if (searchTimeout.current) {
      clearTimeout(searchTimeout.current);
    }

    return new Promise<SearchItem[]>((resolve) => {
      searchTimeout.current = setTimeout(async () => {
        try {
          const resultados = await searchUsuarios(query);
          const usuariosCompletos = await getUsuarios();
          resultados.forEach(item => {
            const usuario = usuariosCompletos.find(u => u.id === item.id);
            if (usuario && !usuarios.find(u => u.id === usuario.id)) {
              setUsuarios(prev => [...prev, usuario]);
            }
          });
          resolve(resultados);
        } catch (error) {
          console.error('Error al buscar usuarios:', error);
          resolve([]);
        }
      }, 300); // Reducido el tiempo de espera para una respuesta más rápida
    });
  }, [usuarios]);

  // Cargar roles al montar el componente
  useEffect(() => {
    const loadRoles = async () => {
      try {
        const resultados = await searchRoles("");
        setRoles(resultados as Rol[]);
      } catch (error) {
        console.error('Error al cargar roles:', error);
      }
    };
    loadRoles();
  }, []);

  // Actualizar usuario seleccionado cuando cambia el ID
  useEffect(() => {
    if (usuarioId) {
      const usuario = usuarios.find(u => u.id === usuarioId);
      if (usuario) {
        setSelectedUsuario(usuario);
      }
    }
  }, [usuarioId, usuarios]);

  /**
   * Maneja el envío del formulario
   */
  const onSubmit = async (data: RolUsuarioInputSchema) => {
    setIsSubmitting(true);
    try {
      console.log('Datos a enviar:', {
        id: rolUsuario?.id,
        data
      });
      
      if (rolUsuario) {
        await updateRolUsuario({ 
          id: rolUsuario.id, 
          data 
        });
      } else {
        await createRolUsuario(data);
        onClose();
      }
    } catch (err) {
      console.error('Error al guardar el rol de usuario:', err);
      toast.error('Error al guardar el rol de usuario');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Efectos
  useEffect(() => {
    if (rolUsuario) {
      reset({
        usuario_id: rolUsuario.usuario_id.id,
        rol_id: rolUsuario.rol_id.id,
      });
    } else if (initialUsuarioId) {
      reset({
        usuario_id: initialUsuarioId,
        rol_id: "",
      });
    } else {
      reset({
        usuario_id: "",
        rol_id: "",
      });
    }
  }, [rolUsuario, reset, initialUsuarioId]);

  useEffect(() => {
    if (isCreateOnly && rolUsuario) {
      onClose();
    }
  }, [isCreateOnly, rolUsuario, onClose]);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 max-w-4xl mx-auto">
      <div className="space-y-3">
        {(!rolUsuario && !disableUsuarioSelect) ? (
          <FormField 
            label="Usuario" 
            error={errors.usuario_id?.message || undefined}
          >
            <div className="space-y-2">
              <SearchInput
                placeholder="Buscar usuario"
                onSearch={handleSearchUsuarios}
                onSelect={(usuario) => {
                  setValue("usuario_id", usuario.id, { shouldValidate: true });
                  const usuarioCompleto = usuarios.find(u => u.id === usuario.id);
                  if (usuarioCompleto) {
                    setSelectedUsuario(usuarioCompleto);
                  }
                }}
                className="w-full"
              />
              {selectedUsuario && (
                <div className="p-3 rounded-lg shadow-sm">
                  <div className="flex items-center space-x-3">
                    <div className="flex-shrink-0 w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-blue-600 font-medium">
                        {selectedUsuario.nombres.charAt(0)}{selectedUsuario.apellidos.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {selectedUsuario.nombres} {selectedUsuario.apellidos}
                      </p>
                      <p className="text-xs text-gray-500">
                        DNI: {selectedUsuario.dni}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </FormField>
        ) : (
          <FormField 
            label="Usuario" 
            error={errors.usuario_id?.message || undefined}
          >
            <div className="p-3 bg-[var(--content-bg)] rounded-lg border border-[var(--border-color)]">
              <div className="flex items-center space-x-3">
                <div className="flex-shrink-0 w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-blue-600 font-medium">
                    {rolUsuario?.usuario_id.nombres.charAt(0)}{rolUsuario?.usuario_id.apellidos.charAt(0)}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium">
                    {rolUsuario?.usuario_id.nombres} {rolUsuario?.usuario_id.apellidos}
                  </p>
                  <p className="text-xs text-gray-400">
                    DNI: {rolUsuario?.usuario_id.dni}
                  </p>
                </div>
              </div>
            </div>
          </FormField>
        )}

        <FormField 
          label="Rol" 
          error={errors.rol_id?.message || undefined}
        >
          <Select
            value={rolId}
            onChange={(e) => setValue("rol_id", e.target.value, { shouldValidate: true })}
            className="w-full"
          >
            <option value="" className="bg-[var(--background)]">Seleccione un rol</option>
            {roles.map((rol) => (
              <option key={rol.id} value={rol.id} className="bg-[var(--background)]">
                {rol.nombre}
              </option>
            ))}
          </Select>
        </FormField>
      </div>

      <div className="flex justify-end gap-2">
        <Button
          variant="secondary"
          onClick={onClose}
          type="button"
          className="cursor-pointer"
        >
          Cancelar
        </Button>
        {!isReadOnly && (
          <Button
            variant="primary"
            type="submit"
            className="cursor-pointer"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Guardando...' : 'Guardar'}
          </Button>
        )}
      </div>
    </form>
  );
} 